import { Ban, AlertTriangle, Users, Wrench, Scissors } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DayMove, ScrumState } from './types';
import { IMPEDIMENT_EFFECT } from './config';
import { availableStories } from './engine';
import { storyReady } from './config';

// The Daily Scrum's one decision (3 December 2026). The Developers plan who does what themselves;
// the player chooses what the team does with the day. Unblocking and refining each take one
// Developer off building, so neither is always right: a distraction is usually worth pushing
// through, a blocker rarely is, and refining pays off in later Sprints, not this one.

const pct = (keep: number) => `${Math.round((1 - keep) * 100)}%`;

export function DayMovePicker({ state, move, onChoose, disabled }: {
  state: ScrumState;
  move: DayMove;
  onChoose: (move: DayMove) => void;
  disabled?: boolean;
}) {
  const imp = state.currentImpediment && !state.currentImpediment.addressed ? state.currentImpediment : null;
  const canRefine = availableStories(state).some((s) => !storyReady(s));
  const options: { id: DayMove; label: string; icon: typeof Users; line: string; off?: boolean }[] = [
    { id: 'swarm', label: 'Swarm', icon: Users, line: imp
      ? `Everyone builds, finishing the nearest item first. The impediment costs ${pct(IMPEDIMENT_EFFECT[imp.kind].ignored)} of today.`
      : 'Everyone builds, finishing the item nearest Done first.' },
    { id: 'unblock', label: 'Unblock', icon: Wrench, off: !imp, line: imp
      ? `One Developer removes it${imp.kind === 'blocker' ? '' : ' for good'}; the rest build.`
      : 'Nothing is in the way today.' },
    { id: 'refine', label: 'Refine', icon: Scissors, off: !canRefine, line: canRefine
      ? 'One Developer readies the next Product Backlog item for a later Sprint; the rest build.'
      : 'Everything in the Product Backlog is ready.' },
  ];

  return (
    <div className="space-y-2 rounded-lg border border-border bg-card px-4 py-3">
      {imp && (
        <div className="flex items-start gap-2 text-sm">
          {imp.kind === 'blocker' ? <Ban className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />}
          <span>
            <strong>{imp.kind === 'blocker' ? 'Blocker' : 'Distraction'}: {imp.title}.</strong>{' '}
            <span className="text-muted-foreground">{imp.detail}</span>
          </span>
        </div>
      )}
      <div role="radiogroup" aria-label="What the team does today" className="grid gap-2 sm:grid-cols-3">
        {options.map((o) => {
          const Icon = o.icon;
          const on = move === o.id;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={disabled || o.off}
              onClick={() => onChoose(o.id)}
              className={cn(
                'rounded-md border px-3 py-2 text-left transition-colors disabled:opacity-50',
                on ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted',
              )}
            >
              <span className="flex items-center gap-1.5 text-sm font-semibold"><Icon className="h-4 w-4" /> {o.label}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{o.line}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
