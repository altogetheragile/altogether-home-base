import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { moduleIsOn } from '@altogether/ui/modules';

// Al, 7 December 2026: "What about the Coaching Studio?" Its link and /coach hung on Projects, the
// switch that also guards client projects and the coaching tools, so it could not be hidden alone.

describe('the Coaching Studio has its own switch', () => {
  it('hides the studio and leaves Projects on', () => {
    const s = { show_protected_projects: true, show_coaching_studio: false };
    expect(moduleIsOn('coaching_studio', s)).toBe(false);
    expect(moduleIsOn('protected_projects', s)).toBe(true);
  });

  it('never shows the studio while Projects is off', () => {
    expect(moduleIsOn('coaching_studio', { show_protected_projects: false, show_coaching_studio: true })).toBe(false);
    expect(moduleIsOn('coaching_studio', { show_protected_projects: true, show_coaching_studio: true })).toBe(true);
  });

  it('is what both menus and the /coach page ask', () => {
    const app = readFileSync('src/components/Navigation.tsx', 'utf8');
    const site = readFileSync('apps/web/src/components/Navigation.tsx', 'utf8');
    const routes = readFileSync('src/config/routes.tsx', 'utf8');
    expect(app).toMatch(/to: '\/coach', flag: 'show_coaching_studio'/);
    expect(site).toMatch(/href: '\/coach', flag: 'show_coaching_studio'/);
    expect(routes).toMatch(/path="\/coach"[\s\S]{0,200}feature="protected_projects"[\s\S]{0,80}feature="coaching_studio"/);
  });
});

describe('a site that has never set it', () => {
  it('follows Projects', () => {
    expect(moduleIsOn('coaching_studio', { show_protected_projects: true })).toBe(true);
    expect(moduleIsOn('coaching_studio', {})).toBe(false);
  });
});
