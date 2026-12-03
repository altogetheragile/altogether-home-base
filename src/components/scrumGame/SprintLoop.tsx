import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { BoardIcon } from '@/components/zooGame/board/BoardIcon';
import { BoardPageReader } from '@/components/zooGame/board/ScrumBoard';
import type { BoardIconName } from '@/components/zooGame/board/boardIcons';
import type { ScrumPhase } from './types';

// Where you are in Scrum, on every game screen (3 December 2026). Not a line of five steps: the
// Sprint is "a container for all other events" (Scrum Guide), so it is drawn as one band holding its
// four events, with Product Backlog refinement running alongside, because refinement is ongoing and
// not an event. The icons are the Scrum one-pager's, and each event opens its page.

const EVENTS: { phase: ScrumPhase[]; label: string; icon: BoardIconName; page: string }[] = [
  { phase: ['planning'], label: 'Sprint Planning', icon: 'event_sprint_planning', page: 'sprint-planning' },
  { phase: ['sprint'], label: 'Daily Scrum', icon: 'event_daily_scrum', page: 'daily-scrum' },
  { phase: ['review'], label: 'Sprint Review', icon: 'event_sprint_review', page: 'sprint-review' },
  { phase: ['retro'], label: 'Sprint Retrospective', icon: 'event_sprint_retrospective', page: 'sprint-retrospective' },
];

export function SprintLoop({ phase, sprintNumber }: { phase: ScrumPhase; sprintNumber: number }) {
  const [reading, setReading] = useState<string | null>(null);
  const before = phase === 'refine';
  return (
    <nav aria-label="Where you are in Scrum" className="mx-auto w-full max-w-7xl px-4 pt-3">
      <div className="flex flex-wrap items-stretch gap-2">
        {before && (
          <div className={cn('flex items-center rounded-lg border px-3 py-1.5 text-xs font-semibold',
            before ? 'border-primary bg-primary/10 text-foreground' : 'border-border text-muted-foreground')}
            aria-current={before ? 'step' : undefined}>
            Before the first Sprint
          </div>
        )}
        <div className={cn('min-w-0 flex-1 rounded-lg border-2 px-2 py-1.5', before ? 'border-border opacity-70' : 'border-[hsl(var(--aa-deep-teal-hsl)/0.4)]')}>
          <div className="mb-1 flex items-center gap-1.5 px-1 text-[11px] font-bold uppercase tracking-wide" style={{ color: 'hsl(var(--aa-deep-teal-hsl))' }}>
            <BoardIcon name="event_sprint" className="h-4 w-4" /> Sprint {sprintNumber}
            <button type="button" onClick={() => setReading('sprint')} className="ml-1 font-medium normal-case tracking-normal text-muted-foreground underline-offset-2 hover:underline">what is a Sprint?</button>
          </div>
          <ol className="grid grid-cols-2 gap-1 sm:grid-cols-4">
            {EVENTS.map((e) => {
              const on = e.phase.includes(phase);
              return (
                <li key={e.label}>
                  <button type="button" onClick={() => setReading(e.page)} aria-current={on ? 'step' : undefined}
                    title={`Read about the ${e.label}`} aria-label={`About the ${e.label}${on ? ", where you are now" : ""}`}
                    className={cn('flex w-full items-center gap-1.5 rounded-md px-2 py-0.5 text-left text-xs font-medium transition-colors',
                      on ? 'bg-[hsl(var(--aa-deep-teal-hsl))] text-white' : 'bg-muted/60 text-muted-foreground hover:bg-muted')}>
                    <BoardIcon name={e.icon} className="h-4 w-4 shrink-0" />
                    <span className="truncate">{e.label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <button type="button" onClick={() => setReading('refinement')}
            className="mt-1 w-full rounded border border-dashed border-border px-2 text-left text-[11px] text-muted-foreground hover:bg-muted">
            Product Backlog refinement runs alongside, all through the Sprint. It is ongoing, not an event.
          </button>
        </div>
      </div>
      <Dialog open={!!reading} onOpenChange={(o) => !o && setReading(null)}>
        <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto" aria-describedby={undefined}>
          <DialogTitle className="sr-only">Scrum on one page</DialogTitle>
          {reading && <BoardPageReader startId={reading} onClose={() => setReading(null)} />}
        </DialogContent>
      </Dialog>
    </nav>
  );
}
