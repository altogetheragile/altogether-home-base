import type { ReactNode } from 'react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { Scissors, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import type { Developer, Impediment, Story } from './types';
import { devColor, IMPEDIMENT_EFFECT } from './config';

// The Sprint as a table you play on (3 December 2026). The player is the Scrum Team and each
// decision says whose it is. As the Developers you drag people: onto a card to build it, onto the
// impediment to unblock it, onto Refine to ready the next item, or back to the bench. A To Do card
// dragged into Doing is pulled. Tap a person, then a place, does the same without dragging.

/** Whose decision this is. */
export function Hat({ who }: { who: 'Developers' | 'Scrum Master' | 'Product Owner' | 'Scrum Team' }) {
  return (
    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-foreground">
      As {who === 'Scrum Team' ? 'the Scrum Team' : who === 'Developers' ? 'the Developers' : `the ${who}`}
    </span>
  );
}

export function DevChip({ dev, index, selected, onSelect, disabled }: {
  dev: Developer; index: number; selected: boolean; onSelect: () => void; disabled?: boolean;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `dev:${dev.id}`, disabled });
  return (
    <button
      ref={setNodeRef}
      type="button"
      {...attributes}
      {...listeners}
      onClick={(e) => { e.stopPropagation(); onSelect(); }}
      disabled={disabled}
      aria-pressed={selected}
      aria-label={`${dev.name}${selected ? ', chosen: now choose where' : ''}`}
      title={`${dev.name}: drag, or tap then tap a place`}
      className={cn(
        'flex touch-none select-none items-center gap-1 rounded-full border bg-background py-0.5 pl-0.5 pr-2 text-xs font-medium shadow-sm',
        selected ? 'border-primary ring-2 ring-primary' : 'border-border',
        isDragging && 'opacity-40',
      )}
    >
      <span className={cn('flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white', devColor(index))}>{dev.initials}</span>
      {dev.name}
    </button>
  );
}

/** Anywhere a Developer can be put. Tapping it places the chosen Developer. */
export function Spot({ id, onTap, active, className, children, label }: {
  id: string; onTap?: () => void; active: boolean; className?: string; children: ReactNode; label: string;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      onClick={active ? onTap : undefined}
      role={active ? 'button' : undefined}
      tabIndex={active ? 0 : undefined}
      aria-label={active ? `Place here: ${label}` : undefined}
      onKeyDown={active && onTap ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(); } } : undefined}
      className={cn(className, isOver && 'ring-2 ring-primary', active && 'cursor-pointer ring-1 ring-primary/50')}
    >
      {children}
    </div>
  );
}

/** A police light: two halves that swap once a second while an impediment is costing the team.
 *  Red and blue for a blocker, amber for a distraction. Still when `on` is false, or with reduced
 *  motion (index.css). */
export function PoliceLight({ kind, on, className }: { kind: Impediment['kind']; on: boolean; className?: string }) {
  const [a, b] = kind === 'blocker' ? ['#e11d48', '#2563eb'] : ['#f59e0b', '#f59e0b'];
  return (
    <svg viewBox="-4 -4 48 40" className={cn('shrink-0', className)} role="img" aria-label={on ? 'Alarm: an impediment is costing the team' : 'Impediment in hand'}>
      <rect x="4" y="26" width="32" height="5" rx="1.5" fill="#334155" />
      <path d="M8 26 V16 a12 12 0 0 1 12 -12 V26 Z" fill={a} className={on ? 'aa-beacon-a' : undefined} opacity={on ? undefined : 0.35} style={on ? { filter: `drop-shadow(0 0 4px ${a})` } : undefined} />
      <path d="M20 4 a12 12 0 0 1 12 12 V26 H20 Z" fill={b} className={on ? 'aa-beacon-b' : undefined} opacity={on ? undefined : 0.35} style={on ? { filter: `drop-shadow(0 0 4px ${b})` } : undefined} />
      <path d="M13 12 a8 8 0 0 1 5 -4" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.7" />
    </svg>
  );
}

/** The impediment, as the Scrum Master sees it and as a place a Developer can go. Loud while it is
 *  costing the team: a flashing light, a red (or amber) card and a pulsing edge. Calm once someone
 *  is on it. */
export function ImpedimentSpot({ imp, devs, escalate, chosen, onTap, renderDev }: {
  imp: Impediment;
  devs: ReactNode;
  escalate?: () => void;
  chosen: boolean;
  onTap: () => void;
  renderDev: boolean;
}) {
  const pct = (keep: number) => `${Math.round((1 - keep) * 100)}%`;
  const handled = imp.addressed;
  const blocker = imp.kind === 'blocker';
  return (
    <Spot id="spot:unblock" label="unblock the impediment" active={chosen && !handled} onTap={onTap}
      className={cn('rounded-lg px-3 py-2.5',
        handled ? 'border border-border bg-card'
          : blocker ? 'aa-alarm-glow border-2 border-rose-500 bg-rose-50 dark:bg-rose-950/40'
          : 'border-2 border-amber-400 bg-amber-50 dark:bg-amber-950/30')}>
      <div className="flex items-start gap-2.5">
        <PoliceLight kind={imp.kind} on={!handled} className="mt-0.5 h-8 w-10" />
        <div className="min-w-0 flex-1">
          <div className={cn('text-[11px] font-extrabold uppercase tracking-widest', handled ? 'text-muted-foreground' : blocker ? 'text-rose-700 dark:text-rose-300' : 'text-amber-800 dark:text-amber-300')}>
            {handled ? `${blocker ? 'Blocker' : 'Distraction'} in hand` : blocker ? 'Blocker!' : 'Distraction'}
          </div>
          <strong className="block text-sm leading-snug">{imp.title}</strong>
        </div>
      </div>
      <div className="mt-1.5"><Hat who="Scrum Master" /></div>
      <p className="mt-1 text-xs text-muted-foreground">{imp.detail}</p>
      <p className={cn('mt-1 text-xs', !handled && 'font-semibold')}>
        {handled
          ? imp.by === 'sm' ? 'You have escalated it. Nobody leaves the work; it lifts in a day or two.' : 'A Developer is on it today.'
          : <>Left alone it costs {pct(IMPEDIMENT_EFFECT[imp.kind].ignored)} of the team&apos;s day. Drop a Developer here to unblock it today{blocker ? ', or escalate it yourself.' : '.'}</>}
      </p>
      {renderDev && <div className="mt-1.5 flex flex-wrap gap-1.5">{devs}</div>}
      {!handled && escalate && (
        <Button size="sm" variant="outline" className="mt-1.5 h-auto whitespace-normal bg-background py-1 text-left text-xs" onClick={(e) => { e.stopPropagation(); escalate(); }}>
          <ShieldCheck className="mr-1.5 h-3.5 w-3.5" /> Escalate it (two days, nobody leaves the work)
        </Button>
      )}
    </Spot>
  );
}

export function RefineSpot({ next, devs, chosen, onTap }: { next: string | null; devs: ReactNode; chosen: boolean; onTap: () => void }) {
  return (
    <Spot id="spot:refine" label="refine the next item" active={chosen && !!next} onTap={onTap}
      className="rounded-lg border border-dashed border-border bg-card px-3 py-2">
      <div className="flex items-center gap-2 text-sm font-semibold"><Scissors className="h-4 w-4" /> Refine</div>
      <p className="text-xs text-muted-foreground">
        {next ? <>Someone here spends today readying <strong>{next}</strong> for a later Sprint.</> : 'Everything in the Product Backlog is ready.'}
      </p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">{devs}</div>
    </Spot>
  );
}

/** Someone topic three planned onto a card, and where they are now. */
export interface PlannedPerson { id: string; name: string; initials: string; index: number; here: boolean; elsewhere?: string }

export function BoardCard({ s, devs, draggable, chosen, onTap, plan, onPlace, onUsePlan, onDone }: {
  s: Story; devs: ReactNode; draggable: boolean; chosen: boolean; onTap: () => void;
  /** Topic three's plan for this card, kept in sight all Sprint. A guide: nobody is placed by it
   *  unless the player presses (Al, 4 December 2026: "we retain visibility of the plan even if we
   *  decide to change it during the build"). */
  plan?: PlannedPerson[];
  /** Put one planned person on this card. */
  onPlace?: (devId: string) => void;
  /** Put every planned person who is free on this card (pulling it, if it is in To Do). */
  onUsePlan?: () => void;
  /** A built card: move it to Done (drag, or this button). */
  onDone?: () => void;
}) {
  const drag = useDraggable({ id: `card:${s.id}`, disabled: !draggable });
  const drop = useDroppable({ id: `card:${s.id}`, disabled: s.status === 'done' });
  const worked = s.points - s.effortRemaining;
  const built = s.status === 'doing' && s.effortRemaining === 0;
  const active = chosen && s.status !== 'done' && !built;
  return (
    <div
      ref={(n) => { drag.setNodeRef(n); drop.setNodeRef(n); }}
      {...(draggable ? drag.attributes : {})}
      {...(draggable ? drag.listeners : {})}
      onClick={active ? onTap : undefined}
      role={active ? 'button' : undefined}
      aria-label={active ? `Place on ${s.title}` : s.title}
      onKeyDown={active ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(); } } : undefined}
      className={cn(
        'min-w-0 rounded-md border border-border bg-card p-2 text-sm',
        draggable && 'touch-none select-none cursor-grab',
        drop.isOver && 'ring-2 ring-primary',
        active && 'cursor-pointer ring-1 ring-primary/50',
        drag.isDragging && 'opacity-40',
      )}
    >
      {/* Titles are outcomes and can be long: wrap to two lines rather than lose the end of one. */}
      <div className="flex items-start justify-between gap-2">
        <span className="line-clamp-2 min-w-0 leading-snug" title={s.title}>{s.title}</span>
        <span className="mt-0.5 shrink-0 font-mono text-xs text-muted-foreground">{s.points} pts</span>
      </div>
      {s.status === 'doing' && (
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: `${(worked / s.points) * 100}%` }} />
        </div>
      )}
      {plan && plan.length > 0 && !built && (() => {
        const missing = plan.filter((p) => !p.here);
        return (
          <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[11px] text-muted-foreground" aria-label={`The plan for ${s.title}`}>
            <span className="font-semibold uppercase tracking-wide">Plan</span>
            {missing.length === 0 ? <span>· as planned</span> : missing.map((p) => (
              <button key={p.id} type="button" disabled={!onPlace}
                title={p.elsewhere ? `${p.name} is on ${p.elsewhere}: tap to move them here` : `Put ${p.name} on ${s.title}`}
                aria-label={`Put ${p.name} on ${s.title}${p.elsewhere ? ` (now on ${p.elsewhere})` : ''}`}
                onClick={(e) => { e.stopPropagation(); onPlace?.(p.id); }} onPointerDown={(e) => e.stopPropagation()}
                className="flex items-center gap-1 rounded-full border border-dashed border-border py-0.5 pl-0.5 pr-1.5 opacity-70 hover:opacity-100">
                <span className={cn('flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white', devColor(p.index))}>{p.initials}</span>
                {p.name}{p.elsewhere && <span className="italic"> (on {p.elsewhere})</span>}
              </button>
            ))}
            {onUsePlan && missing.some((p) => !p.elsewhere) && (
              <button type="button" onClick={(e) => { e.stopPropagation(); onUsePlan(); }} onPointerDown={(e) => e.stopPropagation()}
                className="ml-auto rounded border border-border bg-background px-1.5 py-0.5 font-medium text-foreground hover:bg-muted">
                Use the plan
              </button>
            )}
          </div>
        );
      })()}
      {built && (
        <div className="mt-1.5 flex items-center justify-between gap-2 rounded bg-primary/10 px-2 py-1">
          <span className="text-[11px] font-semibold">Ready for Done</span>
          {onDone && (
            <Button size="sm" className="h-6 px-2 text-[11px] text-[hsl(var(--primary-foreground))]" onClick={(e) => { e.stopPropagation(); onDone(); }} onPointerDown={(e) => e.stopPropagation()}>
              Move to Done
            </Button>
          )}
        </div>
      )}
      <div className="mt-1.5 flex flex-wrap items-center gap-1">{devs}</div>
    </div>
  );
}

export function BoardColumn({ id, title, count, children, hint }: { id: string; title: string; count: number; children: ReactNode; hint?: string }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    // The three columns share one header row (a subgrid), so their headings are the same height
    // whether or not a column has a hint, and however a hint wraps (Al, 4 December 2026: "The
    // heights of the column heading cells are not equal").
    <div className="flex min-w-0 flex-col sm:row-span-2 sm:grid sm:grid-rows-subgrid">
      <div className="rounded-t-lg border border-b-0 border-border bg-muted px-3 py-2">
        <h3 className="text-sm font-semibold">{title} <span className="font-normal text-muted-foreground">({count})</span></h3>
        {hint && <p className="text-[10px] text-muted-foreground">{hint}</p>}
      </div>
      <div ref={setNodeRef} className={cn('min-h-[64px] flex-1 space-y-1.5 rounded-b-lg border border-border bg-card/50 p-2', isOver && 'ring-2 ring-primary')}>
        {count === 0 && <div className="py-4 text-center text-xs text-muted-foreground/40">-</div>}
        {children}
      </div>
    </div>
  );
}
