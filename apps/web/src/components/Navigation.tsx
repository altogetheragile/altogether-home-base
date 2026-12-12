'use client';

import { moduleIsOn } from '@altogether/ui/modules';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from '@/app/actions/signOut';
import { ChevronDown, Menu, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SiteLogo } from '@/components/SiteLogo';
import type { SiteSettings } from '@/lib/site-settings';
import { Editable } from '@/components/edit/Editable';

// The URL is fixed by the file that answers it; the label is not. A freelancer who sells
// "Services" should not have to say "Coaching" because that is what the folder is called, so
// every label here is a copy key an admin can edit. Defaults live in copy/navigation.json.
const TOP_LINKS = [
  { key: 'nav.events', href: '/events', flag: 'show_events' },
  { key: 'nav.coaching', href: '/coaching', flag: 'show_coaching' },
  { key: 'nav.about', href: '/about', flag: 'show_about' },
  { key: 'nav.contact', href: '/contact', flag: 'show_contact' },
  { key: 'nav.testimonials', href: '/testimonials', flag: 'show_testimonials' },
] as const;

const RESOURCE_LINKS = [
  { key: 'nav.knowledge', href: '/knowledge-base', flag: 'show_knowledge' },
  { key: 'nav.blog', href: '/blog', flag: 'show_blog' },
  { key: 'nav.exams', href: '/exams', flag: 'show_exams' },
  // The public Scrum board (Al, 3 December 2026). It has no switch of its own: it shows whenever
  // Resources does.
  { key: 'nav.scrum_on_one_page', href: '/scrum-on-one-page', flag: 'show_resources' },
  { key: 'nav.ai_tools', href: '/ai-tools', flag: 'show_ai_tools' },
  // Its own way in (Al, 2 December 2026). It follows the switch its page is behind, not AI Tools.
  { key: 'nav.coaching_studio', href: '/coach', flag: 'show_coaching_studio' },
  { key: 'nav.mind_maps', href: '/mind-map', flag: 'show_mind_maps' },
  { key: 'nav.flow_game', href: '/flow-game', flag: 'show_flow_game' },
  // Missing here until 6 December 2026, so the games were in the App's menu and not on the Home
  // page's. appAndSiteMenusAgree.test.ts keeps the two lists the same.
  { key: 'nav.zoo_game', href: '/zoo-game', flag: 'show_zoo_game' },
  { key: 'nav.scrum_game', href: '/scrum-game', flag: 'show_scrum_game' },
  { key: 'nav.reading_list', href: '/resources/reading-list', flag: 'show_reading_list' },
] as const;

/** Shipped wording, so this renders correctly in a test and if the copy fetch fails. */
/** Small and quiet: this is a reminder for the person who hid it, not a design feature. */
const HiddenDot = () => (
  <span title="Hidden from visitors" className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-500 align-middle" />
);

const FALLBACK: Record<string, string> = {
  'nav.events': 'Events', 'nav.coaching': 'Coaching', 'nav.about': 'About',
  'nav.contact': 'Contact', 'nav.testimonials': 'Testimonials', 'nav.resources': 'Resources',
  'nav.knowledge': 'Knowledge Base', 'nav.blog': 'Blog', 'nav.exams': 'Practice Exams',
  'nav.scrum_on_one_page': 'Scrum on One Page', 'nav.ai_tools': 'AI Tools', 'nav.coaching_studio': 'Coaching Studio', 'nav.flow_game': 'Flow Game', 'nav.zoo_game': 'Zoo Game', 'nav.scrum_game': 'Scrum Game', 'nav.mind_maps': 'Mind Maps', 'nav.reading_list': 'Reading List',
  'nav.signIn': 'Sign In', 'nav.dashboard': 'Dashboard', 'nav.greeting': 'Hi', 'nav.signOut': 'Sign Out',
};

export function Navigation({
  settings,
  signedIn = false,
  name = null,
  labels,
  signedInAsAdmin = false,
}: {
  settings: SiteSettings;
  signedIn?: boolean;
  /** Their own name, read from the real session on the server. Null when signed out. */
  name?: string | null;
  /** Menu labels, resolved on the server because getCopy needs a server client. */
  labels?: Record<string, string>;
  /** Whether to show hidden pages, marked. Only ever true for somebody who can unhide them. */
  signedInAsAdmin?: boolean;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const resourcesRef = useRef<HTMLDivElement>(null);
  const resourcesPointer = useRef('');

  // An open Resources menu stayed over the page on Escape and on scroll. It closes on both now.
  useEffect(() => {
    if (!resourcesOpen) return;
    const close = () => setResourcesOpen(false);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    const onOutside = (e: PointerEvent) => { if (!resourcesRef.current?.contains(e.target as Node)) close(); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', close, { passive: true });
    document.addEventListener('pointerdown', onOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', close);
      document.removeEventListener('pointerdown', onOutside);
    };
  }, [resourcesOpen]);

  // Read from the real session on the server (lib/auth.ts), not from the presence cookie this
  // used to trust. /dashboard is still gated by the App; this only decides what the button says.
  const authCta = signedIn
    ? { href: '/dashboard', key: 'nav.dashboard', label: labels?.['nav.dashboard'] || FALLBACK['nav.dashboard'] }
    : { href: '/auth', key: 'nav.signIn', label: labels?.['nav.signIn'] || FALLBACK['nav.signIn'] };

  // One list of defaults, shared with the module gate. They used to disagree, and a site with
  // no settings row showed links to pages that answered 404.
  // show_resources is the whole menu's switch, on unless set off; everything else is a module.
  const flag = (key: string) => key === 'show_resources'
    ? settings.show_resources !== false
    : moduleIsOn(key.replace(/^show_/, ''), settings as Record<string, unknown>);
  const label = (key: string) => labels?.[key] || FALLBACK[key] || '';
  // The comma before the name is added here, and nothing said so. Somebody wrote "Welcome," and
  // the header read "Welcome,, Alun". So one typed at the end is dropped rather than doubled.
  const greeting = `${label('nav.greeting').replace(/[\s,]+$/, '') || FALLBACK['nav.greeting']}, ${name}`;
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

  // A hidden page stays in an admin's menu, marked, because otherwise the only way back to it is
  // to remember the URL. Visitors never see it at all.
  const visible = (l: { flag: string }) => flag(l.flag) || signedInAsAdmin;
  const isHidden = (l: { flag: string }) => !flag(l.flag);
  const topLinks = TOP_LINKS.filter(visible);
  const resourceLinks = settings.show_resources !== false ? RESOURCE_LINKS.filter(visible) : [];

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label={`${settings.company_name ?? 'Home'}, home`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <SiteLogo brand={settings.brand} companyName={settings.company_name} height={36} className="" />
        </Link>

        {/* Desktop nav */}
        <div className="hidden items-center gap-1 md:flex">
          {/* Pens on the desktop menu only. Outside the link, so a click near one opens the drawer
              rather than following the link; the phone menu is a list you tap, not hover. */}
          {topLinks.map((l) => (
            <Editable key={l.href} k={l.key} label="this menu label" outside>
              <Link
                href={l.href}
                className={cn(
                  'rounded-md px-3 py-2 text-sm font-medium transition-colors hover:text-primary',
                  isActive(l.href) ? 'text-primary' : 'text-foreground',
                )}
              >
                {label(l.key)}
                {isHidden(l) && <HiddenDot />}
              </Link>
            </Editable>
          ))}

          {resourceLinks.length > 0 && (
            // Hover opens it for a mouse only. On a touch screen a tap sent a synthetic mouseenter
            // (open) and then the click (toggle: closed), so on an iPad wide enough for this menu it
            // never opened (site review, 12 December 2026). A tap elsewhere closes it.
            <div
              ref={resourcesRef}
              className="relative"
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') setResourcesOpen(true); }}
              onPointerLeave={(e) => { if (e.pointerType === 'mouse') setResourcesOpen(false); }}
            >
              <button
                className="flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium text-foreground transition-colors hover:text-primary"
                aria-expanded={resourcesOpen}
                // A mouse has already opened it by hovering, so its click must not close it again.
                onPointerDown={(e) => { resourcesPointer.current = e.pointerType; }}
                onClick={() => {
                  if (resourcesPointer.current === 'mouse') setResourcesOpen(true);
                  else setResourcesOpen((o) => !o);
                  resourcesPointer.current = '';
                }}
              >
                {label('nav.resources')} <ChevronDown size={16} />
              </button>
              {resourcesOpen && (
                <div className="absolute left-0 top-full min-w-[200px] rounded-md border border-border bg-background py-1 shadow-lg">
                  {resourceLinks.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      className="block px-4 py-2 text-sm text-foreground transition-colors hover:bg-accent hover:text-primary"
                      onClick={() => setResourcesOpen(false)}
                    >
                      {label(l.key)}{isHidden(l) && <HiddenDot />}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {name && (
            <span className="ml-2 hidden text-sm text-muted-foreground lg:inline" data-testid="nav-greeting">
              {greeting}
            </span>
          )}
          {/* A plain anchor, not <Link>: /auth and /dashboard are App-owned URLs this app does
              not serve, so a client transition would prefetch a route that cannot answer and
              then fall back to a full load anyway. */}
          <Editable k={authCta.key} label="this button" outside>
            <a
              href={authCta.href}
              className="ml-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {authCta.label}
            </a>
          </Editable>
          {/* Signing out was only in the App's dashboard menu, so the site itself had no way out:
              somebody signed in as someone else to try it could not get back. A form, so it works
              before the page's JavaScript has loaded. */}
          {signedIn && (
            <form action={signOut} className="flex items-center">
              <Editable k="nav.signOut" label="this button" outside>
                <button type="submit" className="ml-1 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                  {label('nav.signOut')}
                </button>
              </Editable>
            </form>
          )}
        </div>

        {/* Mobile toggle */}
        <button className="md:hidden" onClick={() => setMobileOpen((o) => !o)} aria-label="Toggle menu">
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-border bg-background px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {topLinks.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent" onClick={() => setMobileOpen(false)}>
                {label(l.key)}{isHidden(l) && <HiddenDot />}
              </Link>
            ))}
            {resourceLinks.length > 0 && (
              <>
                <p className="px-3 pt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label('nav.resources')}</p>
                {resourceLinks.map((l) => (
                  <Link key={l.href} href={l.href} className="rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent" onClick={() => setMobileOpen(false)}>
                    {label(l.key)}{isHidden(l) && <HiddenDot />}
                  </Link>
                ))}
              </>
            )}
            {name && (
              <span className="mt-2 px-3 text-sm text-muted-foreground" data-testid="nav-greeting-mobile">
                {greeting}
              </span>
            )}
            <a href={authCta.href} className="mt-2 rounded-md bg-primary px-3 py-2 text-center text-sm font-semibold text-primary-foreground" onClick={() => setMobileOpen(false)}>
              {authCta.label}
            </a>
            {signedIn && (
              <form action={signOut}>
                <button type="submit" className="w-full rounded-md px-3 py-2 text-center text-sm font-medium text-muted-foreground hover:bg-accent">
                  {label('nav.signOut')}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
