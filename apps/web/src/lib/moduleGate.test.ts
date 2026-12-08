import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// vi.mock is hoisted above the file's consts, so the stub has to be hoisted with it. It records
// rather than throws: the real notFound() throws to stop rendering, and a throwing stub turns
// every assertion in the file into the same unhelpful error.
const { notFound } = vi.hoisted(() => ({ notFound: vi.fn() }));
vi.mock('next/navigation', () => ({ notFound }));
vi.mock('@/lib/site-settings', () => ({ getSiteSettings: async () => ({}) }));

const { requireModule } = await import('./module-gate');

// The Site answers /about, /coaching, /events, /blog, /exams and /courses. It did not check a
// single flag, so switching About off removed the menu entry and blocked a route nobody is served
// while altogetheragile.com/about carried on rendering. #720 claimed "off means unreachable" and
// that was only true of the App.

beforeEach(() => notFound.mockClear());

describe('a switched-off module', () => {
  it('404s the page', async () => {
    await requireModule('about', { show_about: false });
    expect(notFound, 'a switched-off page still rendered').toHaveBeenCalled();
  });

  it('renders when it is on', async () => {
    await requireModule('about', { show_about: true });
    expect(notFound, 'a switched-on page was 404d').not.toHaveBeenCalled();
  });

  it('falls back to the declared default when the column is null', async () => {
    // exams defaults off, about defaults on. A null must not mean "on" for everything.
    //
    // This used to use `events`, which defaulted off until the defaults were rewritten for a new
    // site: a freelancer's site has Events, and a practice exam bank is this practice's.
    await requireModule('exams', { show_exams: null });
    expect(notFound, 'exams defaults off and was allowed through').toHaveBeenCalled();

    notFound.mockClear();
    await requireModule('about', { show_about: null });
    expect(notFound, 'about defaults on and was 404d').not.toHaveBeenCalled();
  });
});

// Every page under app/ that owns a public route has to be gated or deliberately not. Missing one
// is exactly the fault this file exists for, and it is invisible until someone turns a flag off.
const APP = 'src/app';

/** Every page.tsx under app/, as a route path. */
function pages(dir = APP, route = ''): { route: string; file: string }[] {
  const out: { route: string; file: string }[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...pages(full, `${route}/${entry.name}`));
    else if (entry.name === 'page.tsx') out.push({ route: route || '/', file: full });
  }
  return out;
}

/** Routes with no module behind them, and why. */
const UNGATED = new Set([
  '/',        // the home page. A site without one is not a configuration anyone wants.
  // The setup checklist. Gated harder than any module: it 404s unless you are an admin, so there
  // is nothing for a switch to hide from. A module flag would also be the wrong shape, since it
  // would be one more thing to configure in the page that exists to tell you what to configure.
  '/setup',
  // The same: admin only, 404 to everybody else, so there is nothing for a switch to hide.
  '/sites',
  // Scrum on One Page. It was behind the zoo game's switch, so hiding the game hid the board from
  // visitors while the menu still offered it (Al, 8 December 2026). It is gated on whose site this
  // is instead (isOurSite, held by ourSite.test.ts), which is what kept it off other sites.
  '/scrum-on-one-page',
  '/scrum-on-one-page/[slug]',
]);

describe('every page the Site serves', () => {
  it('is gated on a module, or listed as deliberately always on', () => {
    const loose = pages()
      .filter(({ route, file }) => !UNGATED.has(route) && !readFileSync(file, 'utf8').includes('requireModule('))
      .map(({ route }) => route);
    expect(loose, `no flag in front of: ${loose.join(', ')}`).toEqual([]);
  });

  it('finds pages at all, so a passing result means something', () => {
    expect(pages().length).toBeGreaterThan(5);
  });
});

describe('a page this site has switched off', () => {
  // `generateMetadata` runs before the body and never asked the module, so a site with Practice
  // Exams off answered "Practice Exams - Stream Strategy" in its <title> while the body 404ed:
  // the page denied existing and named itself in the same breath. A crawler reads the title.
  //
  // Found while checking whether a second site had inherited anything it should not have. It had
  // not - but every page it had switched off was announcing itself.
  const gated = () => pages()
    .map(({ route, file }) => ({ route, src: readFileSync(file, 'utf8') }))
    .filter(({ src }) => src.includes('requireModule('));

  it('has pages to check, so a passing result means something', () => {
    expect(gated().length).toBeGreaterThan(8);
  });

  it('says nothing about itself', () => {
    const loud: string[] = [];
    for (const { route, src } of gated()) {
      const at = src.indexOf('export async function generateMetadata');
      // No metadata of its own is fine: there is nothing to leak.
      if (at < 0) continue;
      const body = src.slice(at, src.indexOf('\nexport default', at));
      if (!/moduleHidden\(|isOurSite\(\)/.test(body)) loud.push(route);
    }
    expect(loud, `names itself on a site that switched it off: ${loud.join(', ')}`).toEqual([]);
  });

  it('asks the same question of its title as of its body', () => {
    // The two must not disagree. A title gated on one module and a body on another would be worse
    // than neither, because it would look deliberate.
    const wrong: string[] = [];
    for (const { route, src } of gated()) {
      const at = src.indexOf('export async function generateMetadata');
      if (at < 0) continue;
      const head = src.slice(at, src.indexOf('\nexport default', at));
      const title = head.match(/moduleHidden\('([a-z_]+)'\)/)?.[1];
      const body = src.slice(src.indexOf('\nexport default')).match(/requireModule\('([a-z_]+)'\)/)?.[1];
      if (title && body && title !== body) wrong.push(`${route}: title asks ${title}, body asks ${body}`);
    }
    expect(wrong, wrong.join(' | ')).toEqual([]);
  });
});
