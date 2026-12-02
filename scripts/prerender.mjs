/**
 * Post-build SEO prerender script.
 *
 * Generates per-route HTML files with correct <head> meta tags
 * (title, description, canonical, OG, JSON-LD) injected into the
 * SPA shell. No browser needed - fetches page data from Supabase
 * and does string templating.
 *
 * For routes where Playwright is available (local dev), falls back
 * to full browser rendering for richer output.
 *
 * Usage:  node scripts/prerender.mjs
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, rmSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';
import { Resvg } from '@resvg/resvg-js';
import { withBrand } from './lib/brandShell.mjs';
import { withIdentity, SHIPPED } from './lib/shellIdentity.mjs';
import { removeOurFace } from './lib/ourFace.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DIST = resolve(ROOT, 'dist');
/** This deployment's public address.
 *
 *  A second site sets VITE_SITE_URL. Without it every canonical link, og:url and sitemap entry
 *  this script writes points at altogetheragile.com from somebody else's domain, which tells a
 *  crawler the site it is reading is a copy of ours. It was a const for long enough that the
 *  line meant to fix the shell, replaceAll(SHIPPED.url, SITE_URL), was replacing the address
 *  with itself and reporting success.
 *
 *  Matches apps/web/src/lib/seo.tsx, which has read its own env var all along. */
const SITE_URL = (process.env.VITE_SITE_URL || SHIPPED.url).replace(/\/$/, '');

// Routes the Next.js app serves via routing-config rewrites. Skipped in the static-page loop
// below (writing a static file would shadow the rewrite) but kept in STATIC_PAGES so they
// stay in the sitemap. Per-slug blog/exam/course pages are likewise Next-owned.
const CUT_OVER = ['/exams', '/blog', '/events', '/about', '/coaching', '/testimonials', '/contact'];

// Brand TTFs embedded into generated OG images (resvg cannot read the woff2 the site ships).
const OG_FONTS = [
  resolve(__dirname, 'assets/DMSerifDisplay.ttf'),
  resolve(__dirname, 'assets/DMSans.ttf'),
];

// Load .env for local builds (Vercel sets env vars via dashboard)
const envPath = resolve(ROOT, '.env');
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf-8').split('\n')) {
    const m = line.match(/^(\w+)=["']?(.+?)["']?$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

// ── Helpers ──────────────────────────────────────────────────────────

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function truncate(str, len = 160) {
  if (!str) return '';
  return str.length > len ? str.slice(0, len - 1) + '…' : str;
}

/** Format a date to YYYY-MM-DD for <lastmod>; returns '' if invalid/missing. */
function fmtDate(d) {
  if (!d) return '';
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? '' : dt.toISOString().slice(0, 10);
}

// Pages that are prerendered/indexable but kept OUT of the sitemap: interactive
// tool/app pages and boilerplate legal pages have no search value and would only
// dilute crawl focus. They remain reachable via internal links.
const SITEMAP_EXCLUDE = new Set([
  '/impact-map', '/personas', '/coach', '/journey-map', '/story-map', '/mind-map', '/benefits', '/probes',
  '/ways-of-working', '/bmc-generator', '/canvases', '/canvases/business-case',
  '/canvases/product-vision', '/privacy', '/terms', '/cookies',
]);

/** Build a sitemap XML document from [{ loc, lastmod }] entries. */
function buildSitemap(entries) {
  const urls = entries
    .map(({ loc, lastmod }) => {
      const lm = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : '';
      return `  <url>\n    <loc>${loc}</loc>${lm}\n  </url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/** This site's share image and organisation logo, read from site_settings.brand at the start of
 *  the run. The file in public/ is this repository's default; a site that has uploaded its own
 *  should not be advertising ours to every crawler that reads a shared link. */
let BRAND_OG_IMAGE = `${SITE_URL}/og-image.png`;

/** This site's name and one-line description, for the SPA shell's own head. index.html hardcodes
 *  them, and that head is what a browser shows before any JavaScript runs, on every page the App
 *  serves. A second site announced itself as AltogetherAgile in the tab for as long as it took
 *  React to hydrate, and in every link preview of an App page. */
let SITE_COMPANY = SHIPPED.company;
let SITE_TAGLINE = null;

/** This site's palette and logo, written into the shell as CSS custom properties.
 *
 *  The App is client-rendered, so it painted the shipped defaults and corrected itself once
 *  site_settings arrived. On altogetheragile.com that is invisible. On a site with a different
 *  brand it is a flash of somebody else's colours and logo on every first load, which is exactly
 *  what it looks like: a site wearing the wrong clothes for a moment.
 *
 *  Putting the values in the shell's own <style> means the first paint is already right. */
let BRAND_CSS = '';
let BRAND_LOGO = null;
/** This site's own tab icon, if it has stored one. Deliberately the stored value rather than the
 *  resolved one: resolveImages falls back to this repository's kanji, and handing that to the
 *  shell is how a second site came to serve our mark on every page this app answers. */
let BRAND_FAVICON = null;

/** What the header sets where a logo would go, for a site that has not uploaded one. Worked out
 *  from the same rule the two React headers use, so the static shell and the hydrated page agree
 *  and nothing visibly changes when React arrives. */
let WORDMARK = null;
const brandHead = (html) => withBrand(html, { css: BRAND_CSS, logo: BRAND_LOGO });

/** The same shell, told whose site it is. Applied to both copies: dist/_spa.html, which serves
 *  every route nothing else claims, and the base every prerendered route is built from. Only the
 *  second was ever branded, so a prerendered page kept this repository's logo and slogan.
 *
 *  A name equal to the shipped one is passed as nothing rather than replaced with itself, so a
 *  site that has set no name keeps the shell exactly as it is today. */
/** A shipped string with this site's name in it instead of ours. Titles and descriptions below
 *  are written as "<Thing> - Altogether Agile", which on a second site names the wrong company
 *  in the browser tab and in every search result. Only the name is swapped, never a claim. */
const asThisSite = (text) =>
  SITE_COMPANY === SHIPPED.company
    ? text
    : text.replaceAll(SHIPPED.companySpaced, SITE_COMPANY).replaceAll(SHIPPED.company, SITE_COMPANY);

const identityHead = (html) => withIdentity(html, {
  url: SITE_URL,
  company: SITE_COMPANY === SHIPPED.company ? null : SITE_COMPANY,
  tagline: SITE_TAGLINE,
  ogImage: BRAND_OG_IMAGE,
  logo: BRAND_LOGO,
  favicon: BRAND_FAVICON,
  wordmark: WORDMARK,
});

/** Build meta tag block to inject into <head>. */
function buildMetaTags({ title, description, canonical, ogType = 'website', ogImage, jsonLd }) {
  const img = ogImage || BRAND_OG_IMAGE;
  let tags = '';

  // Title - replace the existing <title> tag via a marker
  tags += `<title>${escapeHtml(title)}</title>\n`;
  tags += `    <meta name="description" content="${escapeHtml(description)}" />\n`;
  tags += `    <link rel="canonical" href="${canonical}" />\n`;
  tags += `    <meta property="og:title" content="${escapeHtml(title)}" />\n`;
  tags += `    <meta property="og:description" content="${escapeHtml(description)}" />\n`;
  tags += `    <meta property="og:type" content="${ogType}" />\n`;
  tags += `    <meta property="og:image" content="${img}" />\n`;
  tags += `    <meta property="og:url" content="${canonical}" />\n`;
  tags += `    <meta name="twitter:card" content="summary_large_image" />\n`;
  tags += `    <meta name="twitter:title" content="${escapeHtml(title)}" />\n`;
  tags += `    <meta name="twitter:description" content="${escapeHtml(description)}" />\n`;
  tags += `    <meta name="twitter:image" content="${img}" />\n`;

  if (jsonLd) {
    const blocks = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
    for (const block of blocks) {
      tags += `    <script type="application/ld+json">${JSON.stringify(block)}</script>\n`;
    }
  }

  tags += `    <meta name="prerender-status" content="prerendered" />\n`;

  return tags;
}

/** Inject meta tags into the base HTML shell. */
function injectMeta(baseHtml, metaTags) {
  let html = baseHtml;

  // Remove existing title, description, og:*, twitter:*, canonical from the shell
  html = html.replace(/<title>[^<]*<\/title>\s*/g, '');
  html = html.replace(/<meta\s+name="description"[^>]*>\s*/g, '');
  html = html.replace(/<meta\s+property="og:[^"]*"[^>]*>\s*/g, '');
  html = html.replace(/<meta\s+name="twitter:[^"]*"[^>]*>\s*/g, '');
  html = html.replace(/<link\s+rel="canonical"[^>]*>\s*/g, '');

  // Inject new meta tags after <meta charset>
  html = html.replace(
    /(<meta\s+charset="UTF-8"\s*\/>)/,
    `$1\n    ${metaTags}`
  );

  return html;
}

/** Write HTML to dist/<route>/index.html. */
function writeHtml(route, html) {
  if (route === '/') {
    writeFileSync(resolve(DIST, 'index.html'), html, 'utf-8');
    return;
  }
  const segments = route.replace(/^\//, '').split('/');
  const dir = resolve(DIST, ...segments);
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, 'index.html'), html, 'utf-8');
}

// ── JSON-LD builders ────────────────────────────────────────────────

function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Altogether Agile',
    url: SITE_URL,
    logo: BRAND_OG_IMAGE,
    description: 'Practical agile training and coaching from the co-author of AgilePM3 v2 and AgileBA v3. 80+ techniques, 30 years of hands-on experience, delivered personally.',
    founder: {
      '@type': 'Person',
      name: 'Alun Davies-Baker',
      jobTitle: 'Agile Coach & Trainer',
      // What he is an authority ON. The crawler-facing twin of the same block in
      // src/components/seo/JsonLd.tsx - these two have to say the same thing.
      knowsAbout: ['AgilePM3 v2', 'AgileBA v3', 'Agile Project Management', 'Agile Business Analysis', 'Scrum'],
    },
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'info@altogetheragile.com',
      contactType: 'customer service',
    },
  };
}

function blogPostJsonLd(post) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.seo_title || post.title,
    description: post.seo_description || '',
    url: `${SITE_URL}/blog/${post.slug}`,
    datePublished: post.published_at,
    dateModified: post.updated_at || post.published_at,
    image: post.featured_image_url || BRAND_OG_IMAGE,
    author: { '@type': 'Person', name: 'Alun Davies-Baker' },
    publisher: {
      '@type': 'Organization',
      name: 'Altogether Agile',
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/og-image.png` },
    },
  };
}

function techniqueJsonLd(item) {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: item.name,
    description: item.description || `Learn about ${item.name} - a practical agile technique.`,
    url: `${SITE_URL}/knowledge/${item.slug}`,
    author: { '@type': 'Organization', name: 'Altogether Agile' },
  };
}

function courseJsonLd(course) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.title,
    description: truncate(course.description, 300),
    url: `${SITE_URL}/training/${course.slug || course.id}`,
    provider: { '@type': 'Organization', name: 'Altogether Agile', url: SITE_URL },
  };
}

/** Derive the qualification subject from an exam title (drops "- Paper N" / "- Sample"). */
function examSubject(title) {
  return title.replace(/\s*[-–]\s*(Paper|Sample).*$/i, '').trim() || title;
}

function examJsonLd(exam) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Quiz',
    name: exam.title,
    description: truncate(exam.description || `Practice exam: ${exam.title}.`, 300),
    url: `${SITE_URL}/exams/${exam.slug}`,
    educationalUse: 'practice',
    learningResourceType: 'Practice exam',
    isAccessibleForFree: true,
    about: { '@type': 'Thing', name: examSubject(exam.title) },
    provider: { '@type': 'Organization', name: 'Altogether Agile', url: SITE_URL },
  };
}

// ── Per-exam OG image generation ─────────────────────────────────────

/** Greedy word-wrap into at most `maxLines` lines of <= `maxChars`. */
function wrapText(text, maxChars, maxLines = 2) {
  const words = text.split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (cur && (cur + ' ' + w).length > maxChars) {
      lines.push(cur);
      cur = w;
    } else {
      cur = cur ? cur + ' ' + w : w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const head = lines.slice(0, maxLines - 1);
    head.push(lines.slice(maxLines - 1).join(' '));
    return head;
  }
  return lines;
}

/** Branded 1200x630 social card SVG for an exam. */
function examOgSvg(exam) {
  // Break on " - " so the paper number wraps cleanly, without a dangling hyphen.
  const titleLines = wrapText(exam.title.replace(/\s-\s/g, ' '), 22, 2);
  const stats = [
    exam.total_questions ? `${exam.total_questions} questions` : null,
    exam.pass_mark && exam.total_questions ? `${Math.round((exam.pass_mark / exam.total_questions) * 100)}% to pass` : null,
    exam.duration_minutes ? `${exam.duration_minutes} min` : null,
  ].filter(Boolean).join('   ·   ');

  const titleY = titleLines.length === 1 ? 350 : 312;
  const titleSvg = titleLines
    .map((line, i) => `<text x="80" y="${titleY + i * 84}" font-family="DM Serif Display" font-size="72" fill="#FFFFFF">${escapeHtml(line)}</text>`)
    .join('');
  const statsY = titleY + (titleLines.length - 1) * 84 + 66;

  return `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#004D4D"/>
      <stop offset="1" stop-color="#007A7A"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect x="0" y="0" width="16" height="630" fill="#FF9715"/>
  <text x="80" y="110" font-family="DM Sans" font-size="30" fill="#FFFFFF" letter-spacing="3">ALTOGETHER AGILE</text>
  <text x="80" y="225" font-family="DM Sans" font-size="26" fill="#FF9715" letter-spacing="4">FREE PRACTICE EXAM</text>
  ${titleSvg}
  <text x="80" y="${statsY}" font-family="DM Sans" font-size="30" fill="#B2DFDF">${escapeHtml(stats)}</text>
  <text x="80" y="582" font-family="DM Sans" font-size="26" fill="#D9F2F2">altogetheragile.com/exams</text>
</svg>`;
}

/** Render an exam's OG card to dist/og/exams/<slug>.png; returns the public URL or null. */
function writeExamOgImage(exam) {
  try {
    const png = new Resvg(examOgSvg(exam), {
      fitTo: { mode: 'width', value: 1200 },
      font: { fontFiles: OG_FONTS, loadSystemFonts: false, defaultFontFamily: 'DM Sans' },
    }).render().asPng();
    const dir = resolve(DIST, 'og', 'exams');
    mkdirSync(dir, { recursive: true });
    writeFileSync(resolve(dir, `${exam.slug}.png`), png);
    return `${SITE_URL}/og/exams/${exam.slug}.png`;
  } catch (err) {
    console.warn(`  warn  OG image failed for ${exam.slug}: ${err.message}`);
    return null;
  }
}

function profilePageJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    mainEntity: {
      '@type': 'Person',
      name: 'Alun Davies-Baker',
      jobTitle: 'Agile Coach and Trainer',
      description: 'Founder of Altogether Agile, with 30 years of hands-on agile experience as an ICF-accredited coach and accredited Scrum trainer.',
      url: `${SITE_URL}/about`,
      image: `${SITE_URL}/images/alun.webp`,
      worksFor: { '@type': 'Organization', name: 'Altogether Agile', url: SITE_URL },
    },
  };
}

function coachingServiceJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    serviceType: 'Agile Coaching',
    name: 'Agile Coaching and One-to-One Coaching',
    description: 'Professional one-to-one coaching and agile team coaching with ICF-accredited coaching, drawing on 30 years of hands-on experience.',
    url: `${SITE_URL}/coaching`,
    provider: { '@type': 'Organization', name: 'Altogether Agile', url: SITE_URL },
    areaServed: ['London', 'United Kingdom'],
  };
}

function courseItemListJsonLd(templates) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Agile Training Courses and Workshops',
    itemListElement: templates.map((course, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Course',
        name: course.title,
        description: truncate(course.description, 300),
        url: `${SITE_URL}/training/${course.slug || course.id}`,
        provider: {
          '@type': 'Organization',
          name: 'Altogether Agile',
          url: SITE_URL,
          areaServed: ['London', 'United Kingdom'],
        },
      },
    })),
  };
}

function breadcrumbJsonLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

function faqPageJsonLd(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

// Mirror of EXAM_FAQS in src/pages/Exams.tsx (kept in sync so it is crawler-visible).
const EXAM_FAQS = [
  { q: 'What is the AgilePM Foundation exam?', a: 'The AgilePM Foundation exam is a closed-book, multiple-choice paper that tests your knowledge of the AgilePM framework, including its principles, roles, products, and the agile project lifecycle. It is the entry-level AgilePM qualification and the prerequisite for the AgilePM Practitioner exam.' },
  { q: 'How many questions are in the AgilePM Foundation exam?', a: 'My AgilePM3 Foundation practice papers contain 50 questions to answer in 40 minutes, with a pass mark of 25 out of 50 (50%). They follow the multiple-choice format of the Foundation paper and are based on the latest version of the AgilePM Handbook.' },
  { q: 'Are these AgilePM practice exams free?', a: 'Yes. Every practice paper on this page is free. You can sit a timed mock exam or switch to revision mode and work through the questions at your own pace, with answers and explanations.' },
  { q: 'What is the difference between AgilePM Foundation and Practitioner?', a: 'Foundation tests whether you understand the AgilePM framework and terminology. Practitioner goes further and tests whether you can apply the framework to a realistic project scenario. You need to pass Foundation before taking Practitioner.' },
  { q: 'How should I prepare for the AgilePM Foundation exam?', a: 'Read the AgilePM Handbook, learn the roles, products, and the eight principles, then practise under timed conditions. Sitting full practice papers helps you manage the time limit and spot the topics you still need to revise.' },
  { q: 'Do you offer Scrum Master practice questions?', a: 'Yes. My Professional Scrum Master practice exam has 40 questions to answer in 30 minutes, with a pass mark of 34 out of 40, so you can prepare for the Scrum Master assessment alongside AgilePM.' },
];

// ── Static page definitions ─────────────────────────────────────────

const STATIC_PAGES = {
  '/': {
    title: 'Altogether Agile - Agile Coaching & Training',
    description: 'Practical agile training and coaching from the co-author of AgilePM3 v2 and AgileBA v3. 80+ techniques, 30 years of hands-on experience, delivered personally.',
    ogType: 'website',
    jsonLd: organizationJsonLd(),
  },
  '/events': {
    title: 'Agile Training Courses, London & UK - Altogether Agile',
    description: 'Framework-based agile training: AgilePM, Scrum Master, Product Owner and more. In person across London at your site, or live online across the UK.',
  },
  '/coaching': {
    title: 'Coaching - Altogether Agile',
    description: 'Professional one-to-one coaching and agile team coaching. ICF-accredited coaching with 30 years of experience.',
  },
  '/blog': {
    title: 'Blog - Altogether Agile',
    description: 'Expert insights, practical tips, and thought leadership on agile methodologies, team dynamics, and organizational transformation.',
  },
  '/exams': {
    title: 'AgilePM & Scrum Practice Exams - Altogether Agile',
    description: 'Free AgilePM Foundation and Scrum Master practice exam questions with answers. Timed mock exams and revision mode to prepare for your agile certification.',
  },
  '/about': {
    title: 'About Alun - Altogether Agile',
    description: 'Meet Alun, founder of Altogether Agile. 30 years of agile experience, ICF-accredited coach, and accredited Scrum trainer.',
  },
  '/contact': {
    title: 'Contact - Altogether Agile',
    description: 'Get in touch with Altogether Agile for coaching, training enquiries, or to book a free chemistry session.',
  },
  '/testimonials': {
    title: 'Testimonials - Altogether Agile',
    description: 'Read what clients say about working with Altogether Agile. Real feedback from coaching and training engagements.',
  },
  '/ai-tools': {
    title: 'AI Tools - Altogether Agile',
    description: 'Coached tools for every stage from idea to value: vision, personas, journey and story maps, backlog, retrospectives, probes and benefits.',
  },
  '/impact-map': {
    title: 'Impact Map Builder - Altogether Agile',
    description: 'Build and export Impact Maps (Gojko Adzic): goal, actors, impacts and deliverables, with FreeMind, PNG, PDF, JSON and Markdown export.',
  },
  '/personas': {
    title: 'Persona Studio - Altogether Agile',
    description: 'Build and export a coached persona: a named character with goals, pains and behaviours, grounded in Jobs to Be Done.',
  },
  '/coach': {
    title: 'Coaching Studio - Altogether Agile',
    description: 'A standalone coaching conversation on whatever you bring. Think out loud, then harvest each goal, idea, probe or measure straight into the right tool.',
  },
  '/journey-map': {
    title: 'Journey Map Studio - Altogether Agile',
    description: 'Map a persona journey the Nielsen Norman Group way: scenario and expectations, stages, actions, thoughts, feelings, pains and opportunities. Coached throughout, and it can start your user story map.',
  },
  '/story-map': {
    title: 'User Story Map - Altogether Agile',
    description: 'Build a user story map in Jeff Patton\'s three tiers: activities, the user tasks beneath each, and details in priority order. Slice it into Now, Next and Later, each with its own Product Goal, and send Now to your Product Backlog.',
  },
  '/mind-map': {
    title: 'Mind Map Studio - Altogether Agile',
    description: 'Free mind maps for agile teams: a Product Backlog from Epics to Features to User Stories, a User Story Map, a journey, an Impact Map, an Opportunity Solution Tree or OKRs. Save as .mm for MindManager, XMind or Freeplane.',
  },
  '/benefits': {
    title: 'Benefits Scorecard - Altogether Agile',
    description: 'Track whether the numbers actually moved: each outcome gets a leading indicator, a target, dated readings and a trend line, with a Benefits on a Page PDF.',
  },
  '/probes': {
    title: 'Probe Tracker - Altogether Agile',
    description: 'Run your options as safe-to-fail experiments. A simple kanban moves each probe from Planned to Running to Kept or Killed, with its falsifying signal.',
  },
  '/ways-of-working': {
    title: 'Ways of Working - Altogether Agile',
    description: 'Capture your team working agreements and run short coached retrospectives that produce one improvement action at a time. Export to PNG, PDF, JSON and Markdown.',
  },
  '/bmc-generator': {
    title: 'Business Model Canvas - Altogether Agile',
    description: 'Build a Business Model Canvas through a coaching conversation, in your own words, or generate a draft with AI to refine. Export to PNG and PDF.',
  },
  '/canvases': {
    title: 'Canvas Catalogue - Altogether Agile',
    description: 'Coached strategy canvases: Business Model Canvas, Business Case, and Product Vision. Fill each through a coaching conversation, then export.',
  },
  '/canvases/business-case': {
    title: 'Business Case Canvas - Altogether Agile',
    description: 'Build a coached Business Case: vision, options, costs and benefits, investment appraisal and risk.',
  },
  '/canvases/product-vision': {
    title: 'Product Vision Canvas - Altogether Agile',
    description: 'Shape product direction with a coached Product Vision canvas (after Roman Pichler): vision, target group, needs, product and business goals.',
  },
  '/privacy': {
    title: 'Privacy Policy - Altogether Agile',
    description: 'Altogether Agile privacy policy. How we collect, use, and protect your personal data.',
  },
  '/terms': {
    title: 'Terms & Conditions - Altogether Agile',
    description: 'Terms and conditions for using Altogether Agile services, courses, and website.',
  },
  '/cookies': {
    title: 'Cookie Policy - Altogether Agile',
    description: 'How Altogether Agile uses cookies and similar technologies.',
  },
  // NOTE: there is no /training listing route in the app (only /training/<slug> detail
  // pages). The catalogue lives at /events, and the routing config 301-redirects
  // /courses -> /events, so neither /courses nor /training is prerendered here.
};

// ── Main ─────────────────────────────────────────────────────────────

async function main() {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.warn('\nSupabase env vars not set - skipping prerender\n');
    return;
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  // This site's brand, before anything is written. Absent or malformed leaves the default in
  // place, which is what altogetheragile.com wants.
  try {
    const { data: settings } = await supabase.from('site_settings').select('brand, company_name, company_description').limit(1).maybeSingle();
    const { resolveColors, cssVarsFor, fontVarsFor, logoOf, wordmarkOf, picture } = await import('@altogether/ui/brand');

    // Both shapes: the {src, alt} the editor's picture box writes, and the bare URL that
    // everything seeded before it still is. This read only the second, so an uploaded share
    // image was ignored and a crawler kept being handed this repository's picture.
    const given = settings?.brand?.images?.ogImage;
    const ogSrc = typeof given === 'string' ? picture(given)?.src : null;
    if (ogSrc && /^https?:\/\/\S+$/i.test(ogSrc)) {
      BRAND_OG_IMAGE = ogSrc;
      console.log(`  ok   share image from site_settings.brand`);
    }
    if (settings?.company_name?.trim()) SITE_COMPANY = settings.company_name.trim();
    if (settings?.company_description?.trim()) SITE_TAGLINE = settings.company_description.trim();

    const vars = { ...cssVarsFor(resolveColors(settings?.brand)), ...fontVarsFor(settings?.brand) };
    BRAND_CSS = Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';');
    const ownIcon = settings?.brand?.images?.favicon;
    BRAND_FAVICON = (typeof ownIcon === 'string' ? picture(ownIcon)?.src : null) || null;
    if (BRAND_FAVICON) console.log('  ok   tab icon from site_settings.brand');

    const logo = logoOf(settings?.brand, settings?.company_name);
    BRAND_LOGO = logo.mode === 'image' ? logo.src : null;
    WORDMARK = wordmarkOf(settings?.brand, settings?.company_name);
    console.log(`  ok   brand inlined into the shell (${Object.keys(vars).length / 2} colours)`);
  } catch {
    // Never fail a build over a brand lookup.
  }

  // Read the base HTML shell
  const baseHtml = brandHead(identityHead(readFileSync(resolve(DIST, 'index.html'), 'utf-8')));

  // Fetch all dynamic content in parallel
  const [postsRes, examsRes, templatesRes] = await Promise.all([
    supabase
      .from('blog_posts')
      .select('slug, title, seo_title, seo_description, featured_image_url, published_at, updated_at, content')
      .eq('is_published', true),
    supabase
      .from('exams')
      .select('slug, title, description, seo_title, seo_description, updated_at, total_questions, pass_mark, duration_minutes')
      .eq('status', 'published'),
    supabase
      .from('event_templates')
      .select('id, slug, title, description, seo_title, seo_description, created_at')
      .eq('is_published', true),
  ]);

  const posts = postsRes.data || [];
  const exams = examsRes.data || [];
  const templates = templatesRes.data || [];

  let succeeded = 0;

  // Per-route structured data that depends on runtime data or multiple blocks
  const dynamicJsonLd = {
    '/about': [
      profilePageJsonLd(),
      breadcrumbJsonLd([
        { name: 'Home', url: `${SITE_URL}/` },
        { name: 'About', url: `${SITE_URL}/about` },
      ]),
    ],
    '/events': [
      courseItemListJsonLd(templates),
      breadcrumbJsonLd([
        { name: 'Home', url: `${SITE_URL}/` },
        { name: 'Courses and Workshops', url: `${SITE_URL}/events` },
      ]),
    ],
    '/coaching': [
      coachingServiceJsonLd(),
      breadcrumbJsonLd([
        { name: 'Home', url: `${SITE_URL}/` },
        { name: 'Coaching', url: `${SITE_URL}/coaching` },
      ]),
    ],
    '/exams': [
      faqPageJsonLd(EXAM_FAQS),
      breadcrumbJsonLd([
        { name: 'Home', url: `${SITE_URL}/` },
        { name: 'Practice Exams', url: `${SITE_URL}/exams` },
      ]),
    ],
  };

  // 1. Static pages
  for (const [route, meta] of Object.entries(STATIC_PAGES)) {
    if (CUT_OVER.includes(route)) continue; // Next-owned route — skip so it does not shadow the rewrite
    const tags = buildMetaTags({
      title: asThisSite(meta.title),
      description: asThisSite(meta.description),
      canonical: `${SITE_URL}${route === '/' ? '' : route}`,
      ogType: meta.ogType,
      jsonLd: dynamicJsonLd[route] || meta.jsonLd,
    });
    let html = injectMeta(baseHtml, tags);
    writeHtml(route, html);
    console.log(`  ok   ${route}`);
    succeeded++;
  }

  // Per-slug pages — blog posts (/blog/<slug>), exams (/exams/<slug>) and courses
  // (/training/<slug>) — are Next-owned via rewrites, so their HTML is no longer prerendered
  // here; they still feed the sitemap below. The SPA build does still own the per-exam OG
  // image, which the Next exam pages reference at /og/exams/<slug>.png.
  for (const exam of exams) {
    writeExamOgImage(exam);
    console.log(`  og   /exams/${exam.slug}`);
  }

  // The reading list is listed only while it is switched on: a sitemap naming a page that answers
  // Not Found is the soft-404 this file exists to avoid. Its own query, so a database the column
  // has not reached yet costs this one URL and not the brand read above.
  let readingListOn = false;
  try {
    const { data, error } = await supabase.from('site_settings').select('show_reading_list').limit(1).maybeSingle();
    readingListOn = !error && data?.show_reading_list === true;
  } catch { /* off */ }

  // Sitemap — generated from the same data so new exams/courses/posts auto-appear.
  const sitemapEntries = [
    ...(readingListOn ? [{ loc: `${SITE_URL}/resources/reading-list`, lastmod: '' }] : []),
    ...Object.keys(STATIC_PAGES)
      .filter((route) => !SITEMAP_EXCLUDE.has(route))
      .map((route) => ({
        loc: `${SITE_URL}${route === '/' ? '/' : route}`,
        lastmod: '',
      })),
    ...posts.map((post) => ({
      loc: `${SITE_URL}/blog/${post.slug}`,
      lastmod: fmtDate(post.updated_at || post.published_at),
    })),
    ...exams.map((exam) => ({
      loc: `${SITE_URL}/exams/${exam.slug}`,
      lastmod: fmtDate(exam.updated_at),
    })),
    ...templates.map((course) => ({
      loc: `${SITE_URL}/training/${course.slug || course.id}`,
      lastmod: fmtDate(course.created_at),
    })),
  ];
  writeFileSync(resolve(DIST, 'sitemap.xml'), buildSitemap(sitemapEntries), 'utf-8');
  console.log(`  ok   /sitemap.xml (${sitemapEntries.length} urls)`);

  // HOME CUTOVER: '/' is served by the Next.js app via a rewrite in the routing config.
  // Vite emits dist/index.html, which the filesystem serves for '/' (shadowing the
  // rewrite). Move the SPA shell to dist/_spa.html - the catch-all fallback target in
  // the routing config - and remove dist/index.html so the '/' rewrite is reached. Every
  // other SPA route still resolves: prerendered routes from their own dist/<route>/
  // index.html, the rest via the catch-all rewrite to /_spa.html (byte-identical to
  // the old index.html).
  const indexHtmlPath = resolve(DIST, 'index.html');
  if (existsSync(indexHtmlPath)) {
    // The shell carries this site's name, not this repository's, before it is put in place.
    const before = readFileSync(indexHtmlPath, 'utf-8');
    let shell = identityHead(before);
    shell = brandHead(shell);
    writeFileSync(resolve(DIST, '_spa.html'), shell, 'utf-8');
    if (shell !== before) console.log(`  ok   SPA shell head rewritten for ${SITE_COMPANY}`);
    rmSync(indexHtmlPath);
    console.log('  ok   home cutover: dist/index.html -> dist/_spa.html (/ served by Next)');
  }

  // Last, so nothing above can be reading a file this takes away.
  const gone = removeOurFace(DIST, SITE_URL === SHIPPED.url, { join: resolve, existsSync, rmSync });
  if (gone.length) console.log(`  ok   this repository's own face left out of the build (${gone.join(', ')})`);

  console.log(`\nPrerendered meta tags for ${succeeded} pages\n`);
}

main().catch(err => {
  console.error('Prerender failed:', err);
  process.exit(1);
});
