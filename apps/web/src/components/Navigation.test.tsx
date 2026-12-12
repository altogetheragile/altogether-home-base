import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { SiteSettings } from '@/lib/site-settings';

vi.mock('next/navigation', () => ({ usePathname: () => '/about' }));
vi.mock('@/app/actions/signOut', () => ({ signOut: vi.fn() }));

const { Navigation } = await import('./Navigation');
const settings = {} as SiteSettings;

// The header was the only thing the presence cookie was ever used for, and all it could say was
// that somebody was signed in. Now it is read from the real session, so it can say who.

describe('the header, signed out', () => {
  it('offers Sign In and greets nobody', () => {
    render(<Navigation settings={settings} />);
    expect(screen.getAllByRole('link', { name: 'Sign In' }).length).toBeGreaterThan(0);
    expect(screen.queryByTestId('nav-greeting')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Dashboard' })).toBeNull();
  });

  it('offers no Sign Out to somebody who is not signed in', () => {
    render(<Navigation settings={settings} />);
    expect(screen.queryByRole('button', { name: 'Sign Out' })).toBeNull();
  });
});

describe('signing out', () => {
  // It was only in the App's dashboard menu. Signed in as somebody else to try their site, there
  // was no way out from the site itself.
  it('is in the header for somebody signed in', () => {
    render(<Navigation settings={settings} signedIn name="Fiona" />);
    expect(screen.getAllByRole('button', { name: 'Sign Out' }).length).toBeGreaterThan(0);
  });
});

describe('the header, signed in', () => {
  it('offers the dashboard and greets them by name', () => {
    render(<Navigation settings={settings} signedIn name="Alun" />);
    expect(screen.getAllByRole('link', { name: 'Dashboard' }).length).toBeGreaterThan(0);
    expect(screen.getByTestId('nav-greeting')).toHaveTextContent('Hi, Alun');
    expect(screen.queryByRole('link', { name: 'Sign In' })).toBeNull();
  });

  it('puts one comma before the name, even when the greeting brings its own', () => {
    // "Welcome," was saved as the greeting, and the header read "Welcome,, Alun".
    render(<Navigation settings={settings} signedIn name="Alun" labels={{ 'nav.greeting': 'Welcome, ' }} />);
    expect(screen.getByTestId('nav-greeting')).toHaveTextContent(/^Welcome, Alun$/);
  });

  it('still offers the dashboard when we hold no name for them', () => {
    render(<Navigation settings={settings} signedIn />);
    expect(screen.getAllByRole('link', { name: 'Dashboard' }).length).toBeGreaterThan(0);
    expect(screen.queryByTestId('nav-greeting')).toBeNull();
  });

  it('sends them to the App with a real navigation, since this app does not serve /dashboard', () => {
    render(<Navigation settings={settings} signedIn name="Alun" />);
    const cta = screen.getAllByRole('link', { name: 'Dashboard' })[0];
    expect(cta.getAttribute('href')).toBe('/dashboard');
  });
});

// Coaching Studio has its own entry under Resources (2 December 2026). It follows the switch its
// page is behind, Projects, not AI Tools: the hub can be hidden while the coach is public.
describe('Coaching Studio under Resources', () => {
  const links = () => screen.queryAllByRole('link', { name: 'Coaching Studio' });

  it('is there while Projects is on, even with AI Tools off', () => {
    render(<Navigation settings={{ show_protected_projects: true, show_ai_tools: false } as SiteSettings} />);
    fireEvent.click(screen.getByRole('button', { name: /Resources/ }));
    expect(links().length).toBeGreaterThan(0);
    expect(links()[0]).toHaveAttribute('href', '/coach');
    expect(screen.queryAllByRole('link', { name: 'AI Tools' })).toHaveLength(0);
  });

  it('is not there while Projects is off', () => {
    render(<Navigation settings={{ show_protected_projects: false } as SiteSettings} />);
    fireEvent.click(screen.getByRole('button', { name: /Resources/ }));
    expect(links()).toHaveLength(0);
  });
});

// Scrum on One Page in Resources (3 December 2026): it has no switch of its own, so it shows
// whenever the Resources menu does.
describe('Scrum on One Page under Resources', () => {
  it('is there by default, linking to the public board', () => {
    render(<Navigation settings={{} as SiteSettings} />);
    fireEvent.click(screen.getByRole('button', { name: /Resources/ }));
    expect(screen.getAllByRole('link', { name: 'Scrum on One Page' })[0]).toHaveAttribute('href', '/scrum-on-one-page');
  });

  it('goes with the Resources menu when that is switched off', () => {
    render(<Navigation settings={{ show_resources: false } as SiteSettings} />);
    expect(screen.queryAllByRole('link', { name: 'Scrum on One Page' })).toHaveLength(0);
  });
});

// On an iPad wide enough for the desktop menu, a tap sent a synthetic mouseenter (open) and then
// the click (toggle: closed), so Resources never opened (site review, 12 December 2026).
describe('the Resources menu', () => {
  const trigger = () => screen.getByRole('button', { name: /Resources/ });
  const isOpen = () => trigger().getAttribute('aria-expanded') === 'true';

  it('opens on a tap, and a second tap closes it', () => {
    render(<Navigation settings={settings} />);
    fireEvent.pointerEnter(trigger().parentElement!, { pointerType: 'touch' });
    fireEvent.pointerDown(trigger(), { pointerType: 'touch' });
    fireEvent.click(trigger());
    expect(isOpen()).toBe(true);
    fireEvent.pointerDown(trigger(), { pointerType: 'touch' });
    fireEvent.click(trigger());
    expect(isOpen()).toBe(false);
  });

  it('opens on mouse hover, and a click does not close it again', () => {
    render(<Navigation settings={settings} />);
    fireEvent.pointerEnter(trigger().parentElement!, { pointerType: 'mouse' });
    expect(isOpen()).toBe(true);
    fireEvent.pointerDown(trigger(), { pointerType: 'mouse' });
    fireEvent.click(trigger());
    expect(isOpen()).toBe(true);
  });

  it('closes on a tap elsewhere', () => {
    render(<Navigation settings={settings} />);
    fireEvent.click(trigger());
    expect(isOpen()).toBe(true);
    fireEvent.pointerDown(document.body, { pointerType: 'touch' });
    expect(isOpen()).toBe(false);
  });
});
