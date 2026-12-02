import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { SITE_OWNED, isSiteOwned } from './siteOwnedRoutes';

// vercel.json decides who answers a URL. This list has to say the same thing, or the App will
// either render a second implementation of a Site page or send someone on a full page load to a
// URL it owns perfectly well itself.

const rewrites = (): string[] =>
  JSON.parse(readFileSync('config/vercel/routing.json', 'utf8')).rewrites
    .filter((r: { destination: string }) => r.destination.includes('web-next'))
    .map((r: { source: string }) => r.source);

/** `/blog/:path*` and `/blog` are the same claim as far as this list is concerned. */
const base = (source: string) => source.replace(/\/:.*$/, '') || '/';

describe('the list of Site-owned URLs', () => {
  it('matches what the routing config actually rewrites', () => {
    const rewritten = new Set(
      rewrites().filter((s) => !s.startsWith('/_next') && !s.startsWith('/api')).map(base),
    );
    const declared = new Set<string>(SITE_OWNED);
    const missing = [...rewritten].filter((r) => !declared.has(r));
    const extra = [...declared].filter((d) => !rewritten.has(d));
    expect(missing, `rewritten to the Site but not declared here: ${missing.join(', ')}`).toEqual([]);
    expect(extra, `declared here but not rewritten: ${extra.join(', ')}`).toEqual([]);
  });

  it('claims the pages under a prefix rewrite', () => {
    expect(isSiteOwned('/blog/pdca-cycle-explained')).toBe(true);
    expect(isSiteOwned('/exams/agilepm-practitioner-paper-1')).toBe(true);
    // Courses and workshops alike: '/courses' was wrong for half of them and is now a redirect.
    expect(isSiteOwned('/training/agilepm-foundation')).toBe(true);
    expect(isSiteOwned('/courses/agilepm-foundation')).toBe(false);
  });

  // the routing config rewrites `/events` alone, so the detail pages under it are still the App's. Getting
  // this wrong sends a working page on a full load to a URL the Site does not answer.
  it('leaves the event detail pages with the App', () => {
    expect(isSiteOwned('/events')).toBe(true);
    expect(isSiteOwned('/events/some-id')).toBe(false);
    expect(isSiteOwned('/events/learn/a-course')).toBe(false);
  });

  it('does not claim App routes that merely start the same way', () => {
    expect(isSiteOwned('/aboutus')).toBe(false);
    expect(isSiteOwned('/contacts')).toBe(false);
    expect(isSiteOwned('/flow-game')).toBe(false);
  });
});

// The App's Content-Security-Policy blocks inline scripts, and a Next page cannot start without
// them. /training was rewritten to the Site but left on the App's policy, so every course page
// opened by link or refresh was white (2 December 2026). Every Site page gets the Site's policy.
describe('the Site pages get the policy that lets them run', () => {
  const headers = (): { source: string; headers: { key: string; value: string }[] }[] =>
    JSON.parse(readFileSync('config/vercel/routing.json', 'utf8')).headers;
  const policyFor = (path: string) => {
    let csp: string | undefined;
    for (const h of headers()) {
      const re = new RegExp(`^${h.source.replace(/\(\.\*\)/g, '.*')}$`);
      const v = h.headers.find((x) => x.key === 'Content-Security-Policy')?.value;
      if (v && re.test(path)) csp = v; // later rules win, as on Vercel
    }
    return csp ?? '';
  };
  const scriptSrc = (csp: string) => csp.split(';').map((d) => d.trim()).find((d) => d.startsWith('script-src ')) ?? '';

  it.each(SITE_OWNED.filter((r) => r !== '/favicon.ico').flatMap((r) => [r, r === '/' ? '/' : `${r}/a-page`]))(
    '%s allows the inline scripts a Next page needs',
    (path) => {
      expect(scriptSrc(policyFor(path))).toContain("'unsafe-inline'");
    },
  );
});
