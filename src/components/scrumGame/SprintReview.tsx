import type { ScrumState } from './types';
import {
  incrementStories, deliveredPoints, sprintGoalMet, forecastPoints, productGoalReachable, availableStories,
} from './engine';
import { totalValue } from './config';
import { ProductGoalProgress } from './ProductGoalProgress';
import { StakeholderPanel } from './StakeholderPanel';
import { BuildCanvas } from './BuildCanvas';
import { SprintScorecard } from './SprintScorecard';
import { LearningTip, ExamLink } from './LearningTip';
import { learningFor, PRACTICE_INLINE } from './learning';
import { FloatingBar } from './FloatingBar';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Check, Trophy } from 'lucide-react';

interface SprintReviewProps {
  state: ScrumState;
  onContinue: () => void;
  onEnd: () => void;
  /** The Scrum Team's call: was the Sprint Goal met? */
  onJudgeGoal: (met: boolean) => void;
}

/** Sprint Review: the Scrum Team and stakeholders inspect the Increment - which
 *  already meets the Definition of Done - and the progress toward the Product Goal,
 *  then decide what's next by adapting the Product Backlog. It is a working session
 *  about the product, not a sign-off gate. */
export function SprintReview({ state, onContinue, onEnd, onJudgeGoal }: SprintReviewProps) {
  const sprint = state.currentSprint;
  if (!sprint) return null;
  const increment = incrementStories(state, sprint.number);
  const forecast = forecastPoints(state, sprint.number);
  const delivered = deliveredPoints(state, sprint.number);
  const valueDelivered = totalValue(increment);
  const met = sprintGoalMet(state, sprint.number);
  const judged = sprint.goalMet !== undefined;
  const workLeft = state.productBacklog.some((s) => sprint.committedStoryIds.includes(s.id) && s.status !== 'done');
  const exceeded = delivered > forecast;
  const canEnd = productGoalReachable(state);
  const backlogEmpty = availableStories(state).length === 0 && state.productBacklog.every((s) => s.status === 'done');

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 pb-28 space-y-6">
      <h1 className="text-2xl font-bold">Sprint {sprint.number} Review</h1>
      <p className="-mt-3 text-sm text-muted-foreground">
        The Scrum Team shows {state.productOwner} and the stakeholders the Increment, and together they look at progress toward the Product Goal and what to do next.
      </p>

      <div className={cn(
        'rounded-lg border px-5 py-3',
        !judged ? 'border-border bg-card' : met ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30' : 'border-amber-300 bg-amber-50 dark:bg-amber-950/30',
      )}>
        <div className={cn('text-[11px] font-semibold uppercase tracking-wide', !judged ? 'text-muted-foreground' : met ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400')}>
          Sprint Goal {judged ? (met ? '· met' : '· not met') : ''}
        </div>
        <p className="text-sm font-medium">{sprint.goal}</p>
        {/* The Goal is judged by its outcome, not by counting items: the Guide says it "provides
            flexibility in terms of the exact work needed to achieve it". */}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-sm">Did the team meet the Sprint Goal?</span>
          <Button size="sm" variant={judged && met ? 'default' : 'outline'} onClick={() => onJudgeGoal(true)}>Yes</Button>
          <Button size="sm" variant={judged && !met ? 'default' : 'outline'} onClick={() => onJudgeGoal(false)}>No</Button>
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Judge the outcome, not the item count: a Goal can be met without every item, or missed with most of them Done.
        </p>
      </div>

      {/* The product perspective: progress toward the Product Goal. */}
      <ProductGoalProgress state={state} />

      {/* How the stakeholders feel after this Sprint's Increment. */}
      <StakeholderPanel state={state} />

      {/* The Increment made visible - the product assembled so far. */}
      <BuildCanvas state={state} />

      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-lg border border-border p-3">
          <div className={cn('text-2xl font-bold', exceeded && 'text-emerald-600')}>{delivered}<span className="text-sm font-normal text-muted-foreground"> / {forecast}</span></div>
          <div className="text-xs text-muted-foreground">delivered / forecast</div>
        </div>
        <div className="rounded-lg border border-border p-3">
          <div className="text-2xl font-bold">{increment.length}</div>
          <div className="text-xs text-muted-foreground">stories in the Increment</div>
        </div>
        <div className="rounded-lg border border-border p-3">
          <div className="text-2xl font-bold">{valueDelivered}</div>
          <div className="text-xs text-muted-foreground">value toward the Product Goal</div>
        </div>
      </div>

      {/* The Increment - Done work, which already meets the Definition of Done. */}
      <section className="space-y-2">
        <h2 className="text-sm font-semibold">The Increment <span className="font-normal text-muted-foreground">- meets the Definition of Done</span></h2>
        <div className="space-y-1.5">
          {increment.length === 0 && <p className="text-xs text-muted-foreground/60">Nothing reached Done this Sprint.</p>}
          {increment.map((s) => (
            <div key={s.id} className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm">
              <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span className="flex-1">{s.title}</span>
              <span className="font-mono text-xs text-muted-foreground">{s.points} pts</span>
            </div>
          ))}
        </div>
        {exceeded && (
          <p className="text-xs text-emerald-700">
            The team delivered <strong>{delivered - forecast}</strong> points beyond the forecast by pulling more work in - velocity reflects what was actually finished.
          </p>
        )}
        {workLeft && (
          <p className="text-xs text-amber-700">
            Unfinished work has gone back to the Product Backlog, re-sized to the work that's left. It is not part of the Increment.
          </p>
        )}
      </section>

      {/* Velocity trend across Sprints (this Sprint is recorded). */}
      <section className="space-y-1.5">
        <h2 className="text-sm font-semibold">Velocity <span className="font-normal text-muted-foreground">· {PRACTICE_INLINE}</span></h2>
        <div className="flex items-end gap-2">
          {state.velocity.map((v, i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              <div className="w-8 rounded-t bg-primary" style={{ height: `${Math.max(4, v * 4)}px` }} />
              <span className="text-[10px] text-muted-foreground">S{i + 1}</span>
              <span className="text-[10px] font-mono">{v}</span>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground">Points delivered per Sprint. Your next forecast uses the average.</p>
      </section>

      <LearningTip point={learningFor(judged && !met ? 'goal-missed' : 'review')} />
      <ExamLink />

      <SprintScorecard state={state} sprintNumber={sprint.number} />

      <FloatingBar>
        {canEnd && (
          <Button variant="outline" size="sm" onClick={onEnd}>
            <Trophy className="mr-1.5 h-4 w-4" />
            {backlogEmpty ? 'Product Goal complete' : 'Wrap up'}
          </Button>
        )}
        {!judged && <span className="text-[11px] text-muted-foreground">Say whether the Sprint Goal was met first</span>}
        <Button size="sm" onClick={onContinue} disabled={!judged}>Continue to Retrospective</Button>
      </FloatingBar>
    </div>
  );
}
