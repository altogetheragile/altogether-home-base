import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Al, 6 December 2026: "If I go to coaching studio while logged out I can see everything in the
// resources menu. I do not see all the menu items when I'm on the Home page." The App and the Site
// each draw the header, from their own list, and the Site's had never been given the Zoo Game or
// the Scrum Game. Same links, same switches, same order, or this fails.

const read = (p: string) => readFileSync(resolve(__dirname, '../..', p), 'utf8');
const block = (src: string, name: string) => {
  const start = src.indexOf(`const ${name}`);
  const end = src.slice(start).search(/\](?: as const)?;/); // the Site's list ends "] as const;"
  return src.slice(start, start + end);
};
const links = (src: string, hrefKey: 'to' | 'href') =>
  [...block(src, 'RESOURCE_LINKS').matchAll(new RegExp(`${hrefKey}: '([^']+)', flag: '([^']+)'`, 'g'))].map((m) => `${m[1]} ${m[2]}`);
const keys = (src: string) => [...block(src, 'RESOURCE_LINKS').matchAll(/key: '([^']+)'/g)].map((m) => m[1]);

const app = read('src/components/Navigation.tsx');
const site = read('apps/web/src/components/Navigation.tsx');

describe('the App and the Site show the same Resources menu', () => {
  it('lists the same links, behind the same switches, in the same order', () => {
    expect(links(app, 'to').length).toBeGreaterThan(5);
    expect(links(site, 'href')).toEqual(links(app, 'to'));
  });

  it('gives every link a label an admin can edit, the same key on both sides', () => {
    expect(keys(site)).toEqual(keys(app));
    expect(keys(site)).toHaveLength(links(site, 'href').length);
    const registry = read('packages/ui/src/editor/navigation.ts');
    for (const k of keys(site)) expect(registry).toContain(`"${k}": {`);
  });
});
