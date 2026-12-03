import type { ScrumState } from './types';
import { sprintOutlook } from './engine';
import { cn } from '@/lib/utils';
import { CalendarClock } from 'lucide-react';
import { Terms } from './Terms';

interface DailyScrumProps {
  state: ScrumState;
}

const STATUS = {
  ahead: { label: 'Ahead of the plan', tone: 'emerald', hint: 'Consider renegotiating with the Product Owner to pull a little more in.' },
  ontrack: { label: 'On track for the Sprint Goal', tone: 'emerald', hint: 'Keep the plan focused: swarm on the item nearest to Done.' },
  atrisk: { label: 'At risk', tone: 'amber', hint: 'Slipping behind the ideal. Swarm the team, cut work in progress, clear impediments.' },
  behind: { label: 'Behind the plan', tone: 'rose', hint: 'The forecast is at risk. Focus everyone on the fewest items, and talk to the Product Owner about the scope. The Sprint Goal stays.' },
  complete: { label: 'Everything forecast is Done', tone: 'emerald', hint: 'Time left? Talk to the Product Owner about pulling more in, or go to the Review.' },
} as const;

const TONES = {
  emerald: 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30',
  amber: 'border-amber-300 bg-amber-50 dark:bg-amber-950/30',
  rose: 'border-rose-300 bg-rose-50 dark:bg-rose-950/30',
} as const;

const DOT = { emerald: 'bg-emerald-500', amber: 'bg-amber-500', rose: 'bg-rose-500' } as const;

/** The Daily Scrum, performed: the Developers' event. Each day they inspect
 *  progress toward the Sprint Goal, then re-plan the day (who works on what). The
 *  Scrum Master's impediments and any Product Owner change happen around it, not
 *  as part of it. */
export function DailyScrum({ state }: DailyScrumProps) {
  const sprint = state.currentSprint;
  const outlook = sprintOutlook(state);
  if (!sprint || !outlook) return null;
  const s = STATUS[outlook.status];
  const tone = s.tone;

  return (
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-0.5 rounded-lg border px-4 py-2', TONES[tone])}>
      <span className="flex items-center gap-2">
        <CalendarClock className="h-4 w-4 text-primary" />
        <span className="text-sm font-semibold">Daily Scrum</span>
        <span className="text-[11px] text-muted-foreground">the Developers inspect and re-plan</span>
      </span>
      <span className="text-xs text-muted-foreground">
        {outlook.status === 'complete'
          ? 'Everything forecast is Done.'
          : <>Work left: <strong>{outlook.remaining}</strong> pts · an even burn-down would be near <strong>{outlook.ideal}</strong> by now · <strong>{outlook.daysLeft}</strong> day{outlook.daysLeft === 1 ? '' : 's'} to go.</>}
      </span>
      <span className="ml-auto flex items-center gap-1.5">
        <span className={cn('h-2 w-2 rounded-full', DOT[tone])} />
        <span className="text-xs font-medium">{s.label}</span>
      </span>
      <p className="w-full text-xs text-muted-foreground"><Terms text={`${s.hint} Re-plan below, then Run the day.`} /></p>
    </div>
  );
}
