import type { ComponentType } from 'react';
import type { ScrumState } from './types';
import { cn } from '@/lib/utils';
import {
  Search, CalendarCheck, Mail, CalendarClock, CalendarX, BellRing, CreditCard,
  ListChecks, Users, Accessibility, LayoutDashboard, BarChart3,
  Link2, ShieldCheck, Package,
  Cpu, Rocket, SatelliteDish, HeartPulse, Orbit, Radio, Navigation,
  Thermometer, Zap, FlaskConical, Fuel,
} from 'lucide-react';

import { getTheme } from './theme';

interface BuildCanvasProps {
  state: ScrumState;
  /** Compact mode for the board (smaller tiles, no big heading). */
  compact?: boolean;
}

/** Which icon each theme visualKey draws with. Unknown keys fall back to a box. */
const ICONS: Record<string, ComponentType<{ className?: string }>> = {
  // Booking Platform
  browse: Search, book: CalendarCheck, email: Mail, reschedule: CalendarClock,
  cancel: CalendarX, reminders: BellRing, pay: CreditCard, manage: ListChecks,
  waitlist: Users, accessibility: Accessibility, admin: LayoutDashboard, analytics: BarChart3,
  partner: Link2, consent: ShieldCheck, group: Users,
  // Mission: Orbit
  flightComputer: Cpu, engine: Rocket, comms: SatelliteDish, lifeSupport: HeartPulse,
  docking: Orbit, telemetry: Radio, guidance: Navigation, heatShield: Thermometer,
  power: Zap, abort: ShieldCheck, payload: FlaskConical, fuel: Fuel,
};

/** The Increment, growing (3 December 2026). Nothing is drawn until it is Done: each item adds its
 *  piece the moment it meets the Definition of Done, in the order it got there. There is no outline
 *  of the finished product to fill in, because the Increment is what exists, not what is planned.
 *  The rocket stacks upward, part on part; the booking journey grows screen by screen, left to right
 *  in the order customers will use them. */
export function BuildCanvas({ state, compact }: BuildCanvasProps) {
  const theme = getTheme(state.theme.id);
  const byId = new Map(state.productBacklog.map((x) => [x.id, x]));
  const order = state.doneOrder ?? [];
  const done = [
    ...order.map((id) => byId.get(id)).filter((x): x is NonNullable<typeof x> => !!x && x.status === 'done'),
    ...state.productBacklog.filter((x) => x.status === 'done' && !order.includes(x.id)),
  ];
  const stack = theme.picture === 'stack';
  const piece = (s: (typeof done)[number], i: number) => {
    const Icon = (s.visualKey && ICONS[s.visualKey]) || Package;
    const latest = i === done.length - 1;
    return stack ? (
      <div key={s.id} title={s.title}
        className={cn('flex w-full items-center gap-2 rounded-md border border-[hsl(var(--aa-deep-teal-hsl)/0.3)] bg-[hsl(var(--aa-sky-teal-hsl))] px-2 py-1 text-xs text-[hsl(var(--aa-deep-teal-hsl))]',
          latest && 'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-500')}>
        <Icon className="h-4 w-4 shrink-0" /><span className="truncate">{s.title}</span>
      </div>
    ) : (
      <div key={s.id} className="flex items-center gap-1">
        {i > 0 && <span aria-hidden className="text-muted-foreground">&rarr;</span>}
        <div title={s.title}
          className={cn('flex h-24 w-16 flex-col items-center justify-center gap-1 rounded-xl border-2 border-[hsl(var(--aa-deep-teal-hsl)/0.4)] bg-white px-1 text-center text-[10px] leading-tight text-[hsl(var(--aa-deep-teal-hsl))]',
            latest && 'motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-75 motion-safe:duration-500')}>
          <span aria-hidden className="mb-0.5 h-1 w-5 rounded-full bg-[hsl(var(--aa-deep-teal-hsl)/0.3)]" />
          <Icon className="h-5 w-5" />
          <span className="line-clamp-3">{s.title}</span>
        </div>
      </div>
    );
  };
  return (
    <section className="space-y-2" aria-label="The Increment so far">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className={cn('font-semibold', compact ? 'text-[11px] uppercase tracking-wide text-muted-foreground' : 'text-sm')}>
          {stack ? 'The rocket so far' : 'The booking journey so far'}
        </h2>
        <span className="font-mono text-[11px] text-muted-foreground">{done.length} Done</span>
      </div>
      <div className="rounded-lg border border-border bg-muted/20 p-3">
        {done.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nothing yet. Each item adds its piece the moment it meets the Definition of Done.</p>
        ) : stack ? (
          <div className="flex flex-col-reverse gap-1">{done.map(piece)}</div>
        ) : (
          <div className="flex flex-wrap items-center gap-1">{done.map(piece)}</div>
        )}
      </div>
    </section>
  );
}
