// The facts a site review found disagreeing, settled by Al on 2 December 2026.
//
//   1. Experience is 30 years. The site said 25 in nine places and "nearly 30" in one.
//   2. The coaching is ICF-accredited. Five places said "ICF-aligned".
//   3. (The AgileAI workshop is two days: that is in event_templates, not here. See the .sql beside this.)
//   4. The voice is "I". "We" stays only where it means you and me ("whether we're a good fit").
//   5. SAFe 5 Agilist was extended, so it is not elapsed. The other "(elapsed)" items stay as
//      they are: that convention was Al's choice on 25 September (credentials-brought-up-to-date.mjs).
//
//   node scripts/one-off/site-review-facts.mjs            # shows every change
//   node scripts/one-off/site-review-facts.mjs --apply
//
// Every edit is recorded in site_copy_revisions by the ordinary save path, so any of it can be
// undone from the editor.

import { readFileSync } from 'node:fs';

const env = Object.fromEntries(
  readFileSync(new URL('../../.env', import.meta.url), 'utf8')
    .split('\n').filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')]),
);
const URL_BASE = env.VITE_SUPABASE_URL, KEY = env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL_BASE || !KEY) throw new Error('Need VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env');
const APPLY = process.argv.includes('--apply');
const headers = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };

const EDITS = [
  { key: "about.hero.heading", from: "25 years in.", to: "30 years in.", why: "experience" },
  { key: "about.hero.tags", from: "25+ years experience", to: "30 years' experience", why: "experience" },
  { key: "about.meta.description", from: "25 years of agile experience", to: "30 years of agile experience", why: "experience" },
  { key: "about.story.p4", from: "nearly 30 years of experience", to: "30 years of experience", why: "experience: the one place that was nearly right" },
  { key: "blog.hero.intro", from: "drawn from 25 years", to: "drawn from 30 years", why: "experience" },
  { key: "coaching.approach.p3", from: "bring 25 years", to: "bring 30 years", why: "experience" },
  { key: "coaching.meta.description", from: "ICF-aligned approach with 25 years of experience", to: "ICF-accredited coaching with 30 years of experience", why: "experience and ICF" },
  { key: "coaching.why.items", from: "\"label\": \"25+ years experience\"", to: "\"label\": \"30 years' experience\"", why: "experience" },
  { key: "home.founder.body", from: "spent 25 years", to: "spent 30 years", why: "experience" },
  { key: "home.hero.subtitle", from: "25 years of real experience", to: "30 years of real experience", why: "experience" },
  { key: "home.meta.description", from: "25 years of hands-on experience", to: "30 years of hands-on experience", why: "experience" },
  { key: "about.credentials.list", from: "ICF-aligned coaching practice", to: "ICF-accredited coach", why: "ICF" },
  { key: "about.philosophy.2.principles", from: "ICF-aligned approach throughout", to: "ICF-accredited coaching throughout", why: "ICF" },
  { key: "about.philosophy.items", from: "ICF-aligned approach throughout", to: "ICF-accredited coaching throughout", why: "ICF" },
  { key: "coaching.service.1.includes", from: "ICF-aligned approach throughout", to: "ICF-accredited coaching throughout", why: "ICF" },
  { key: "coaching.services", from: "ICF-aligned approach throughout", to: "ICF-accredited coaching throughout", why: "ICF" },
  { key: "coaching.why.items", from: "\"desc\": \"Coaching approach aligned to International Coaching Federation standards\"", to: "\"desc\": \"Accredited by the International Coaching Federation\"", why: "ICF: the label already said accredited, the description said aligned" },
  { key: "about.credentials.list", from: "SAFe 5 Agilist (elapsed)", to: "SAFe 5 Agilist", why: "extended, so current" },
  { key: "contact.hero.intro", from: "about our courses", to: "about my courses", why: "voice" },
  { key: "contact.hero.intro", from: "we'd love to hear from you", to: "I'd love to hear from you", why: "voice" },
  { key: "exams.about.p2", from: "Our free AgilePM3", to: "My free AgilePM3", why: "voice" },
  { key: "exams.faq.items", from: "Our AgilePM3 Foundation practice papers", to: "My AgilePM3 Foundation practice papers", why: "voice" },
  { key: "exams.faq.items", from: "Yes. Our Professional Scrum Master", to: "Yes. My Professional Scrum Master", why: "voice" },
  { key: "testimonials.hero.heading", from: "What Our Attendees Say", to: "What Attendees Say", why: "voice" },
  { key: "testimonials.hero.intro", from: "attended our courses", to: "attended my courses", why: "voice" },
];

// page, label and hint come back too: an upsert is an insert as far as the not-null constraints
// are concerned, so sending only the key and the value fails on `page` and writes nothing.
const rows = await (await fetch(`${URL_BASE}/rest/v1/site_copy?select=key,page,value,label,hint`, { headers })).json();
const before = Object.fromEntries(rows.map((r) => [r.key, r.value]));
const meta = Object.fromEntries(rows.map((r) => [r.key, { page: r.page, label: r.label ?? '', hint: r.hint ?? '' }]));

// Apply in memory first, so a key edited twice sees the first edit.
const after = { ...before };
const problems = [];
for (const edit of EDITS) {
  const current = after[edit.key];
  if (current === undefined) { problems.push(`${edit.key} is not in the database`); continue; }
  if (!current.includes(edit.from)) {
    problems.push(`${edit.key} does not contain ${JSON.stringify(edit.from)} - it may already have been changed`);
    continue;
  }
  after[edit.key] = current.split(edit.from).join(edit.to);
}

const changed = Object.keys(after).filter((k) => after[k] !== before[k]);

console.log(`\n=== ${EDITS.length} edits across ${changed.length} entries ===\n`);
for (const edit of EDITS) {
  console.log(`  ${edit.key}`);
  console.log(`    - ${edit.from}`);
  console.log(`    + ${edit.to}`);
  console.log(`      (${edit.why})\n`);
}

if (problems.length) {
  console.error('REFUSING TO WRITE. Nothing matched for:\n  ' + problems.join('\n  '));
  process.exit(1);
}

// Nothing may disappear that was not meant to. Every entry should be the same length give or
// take the deliberate edits, so a value replaced wholesale by accident is caught.
for (const key of changed) {
  const drift = Math.abs(after[key].length - before[key].length);
  if (drift > 200) { console.error(`REFUSING: ${key} changed by ${drift} characters, which is more than these edits account for.`); process.exit(1); }
}

if (!APPLY) {
  console.log('Dry run. Nothing written. Re-run with --apply.\n');
  console.log('Left alone on purpose:');
  console.log('  "(elapsed)" on ABC Assessor, Management 3.0 and Scrum Master   Al chose the convention on 25 September');
  console.log('  coaching.chemistry.body, events.help.body                      "we" there means you and me');
  console.log('  Advanced Certified Scrum Master                                the credential\'s own name\n');
} else {
  const body = changed.map((key) => ({ key, ...meta[key], value: after[key] }));
  const res = await fetch(`${URL_BASE}/rest/v1/site_copy?on_conflict=key`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  console.log(`Written. ${changed.length} entries updated, every one undoable from the editor.\n`);
}
