import type { ScrumState } from './types';
import {
  incrementStories, deliveredPoints, sprintGoalMet, forecastPoints, productGoalReachable, availableStories,
  canFundNextSprint,
  servesGoal, howOf,
} from './engine';
import { totalValue, GOAL_SHARE, SPRINT_COST } from './config';
import { ProductGoalProgress } from './ProductGoalProgress';
import { StakeholderPanel } from './StakeholderPanel';
import { BuildCanvas } from './BuildCanvas';
import { partNames } from './rocketParts';
import { SprintScorecard } from './SprintScorecard';
import { LearningTip, ExamLink } from './LearningTip';
import { learningFor, PRACTICE_INLINE } from './learning';
import { FloatingBar } from './FloatingBar';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Coins, Check, Trophy } from 'lucide-react';
import { colors, fonts } from '@/theme/colors';

interface SprintReviewProps {
  state: ScrumState;
  onContinue: () => void;
  onEnd: () => void;
}

/** Sprint Review: the Scrum Team and stakeholders inspect the Increment - which
 *  already meets the Definition of Done - and the progress toward the Product Goal,
 *  then decide what's next by adapting the Product Backlog. It is a working session
 *  about the product, not a sign-off gate. */
export function SprintReview({ state, onContinue, onEnd }: SprintReviewProps) {
  const sprint = state.currentSprint;
  if (!sprint) return null;
  const increment = incrementStories(state, sprint.number);
  const forecast = forecastPoints(state, sprint.number);
  const delivered = deliveredPoints(state, sprint.number);
  const valueDelivered = totalValue(increment);
  const met = sprintGoalMet(state, sprint.number);
  const aimed = state.productBacklog.filter((x) => sprint.committedStoryIds.includes(x.id) && servesGoal(sprint, x));
  const aimedTotal = aimed.reduce((n, x) => n + x.value, 0);
  const aimedDone = aimed.filter((x) => x.status === 'done').reduce((n, x) => n + x.value, 0);
  const workLeft = state.productBacklog.some((s) => sprint.committedStoryIds.includes(s.id) && s.status !== 'done');
  const exceeded = delivered > forecast;
  const canEnd = productGoalReachable(state);
  const backlogEmpty = availableStories(state).length === 0 && state.productBacklog.every((s) => s.status === 'done');

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 pb-28 space-y-6">
      <h1 className="text-3xl" style={{ color: colors.deepTeal, fontFamily: fonts.serif, fontWeight: 400 }}>Sprint {sprint.number} Review</h1>
      <p className="-mt-3 text-sm text-muted-foreground">
        The Scrum Team shows {state.productOwner} and the stakeholders the Increment, and together they look at progress toward the Product Goal and what to do next.
      </p>

      <div className={cn(
        'rounded-lg border px-5 py-3',
        met ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30' : 'border-amber-300 bg-amber-50 dark:bg-amber-950/30',
      )}>
        <div className={cn('text-[11px] font-semibold uppercase tracking-wide', met ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400')}>
          Sprint Goal {met ? '· met' : '· not met'}
        </div>
        <p className="text-sm font-medium">{sprint.goal}</p>
        {/* Judged by its outcome, not by counting items: the Product Owner looks at how much of the
            value aimed at the Goal is Done. Scope can flex; an item short can still meet it. */}
        <p className="mt-1 text-sm">
          The stakeholders: {met ? 'met.' : 'not met.'}{' '}
          <span className="text-muted-foreground">{aimedDone} of {aimedTotal} value aimed at the Goal is Done (the Goal needs {Math.round(GOAL_SHARE * 100)}%).</span>
        </p>
        {sprint.pay && (
          // The coins: what the Sprint cost, what the stakeholders paid for the Goal, and how their
          // mood moved it, each arriving in turn (3 December 2026). Only a met Goal pays.
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-sm" aria-label={`Funding now ${state.funding}`}>
            {[
              { label: `−${SPRINT_COST} for the Sprint`, tone: 'bg-muted text-muted-foreground' },
              ...(sprint.pay.goal > 0 ? [{ label: `+${sprint.pay.goal} from the stakeholders for the Goal`, tone: 'bg-emerald-100 text-emerald-800' }] : [{ label: 'nothing for the Goal', tone: 'bg-amber-100 text-amber-800' }]),
              ...(sprint.pay.mood !== 0 ? [{ label: `${sprint.pay.mood > 0 ? '+' : '−'}${Math.abs(sprint.pay.mood)} from the stakeholders\u2019 mood`, tone: 'bg-muted text-muted-foreground' }] : []),
            ].map((c, i) => (
              <span key={c.label} style={{ animationDelay: `${i * 250}ms`, animationFillMode: 'both' }}
                className={cn('flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-50 motion-safe:duration-300', c.tone)}>
                <Coins className="h-3.5 w-3.5" aria-hidden /> {c.label}
              </span>
            ))}
            <span className="flex items-center gap-1 font-semibold">= <Coins className="h-4 w-4" style={{ color: colors.midTeal }} aria-hidden /> {state.funding}</span>
            {!canFundNextSprint(state) && <span className="text-destructive"> Not enough to fund another Sprint.</span>}
          </div>
        )}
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
          <div className="text-xs text-muted-foreground">items in the Increment</div>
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
            <div key={s.id} className="flex items-start gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span className="min-w-0 flex-1">
                <span className="block">{s.title}</span>
                {/* What was added to meet the need, so the stakeholders can see how it was met. */}
                {(partNames(s).length > 0 || howOf(state, s)) && (
                  <span className="mt-0.5 block text-xs text-muted-foreground" data-added={s.id}>
                    {partNames(s).length > 0 && <span className="font-medium text-foreground">Added: {partNames(s).join(' and ')}. </span>}
                    {howOf(state, s)}
                  </span>
                )}
              </span>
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

      <LearningTip point={learningFor(met ? 'review' : 'goal-missed')} />
      <ExamLink />

      <SprintScorecard state={state} sprintNumber={sprint.number} />

      <FloatingBar>
        {canEnd && (
          <Button variant="outline" size="sm" onClick={onEnd}>
            <Trophy className="mr-1.5 h-4 w-4" />
            {backlogEmpty ? 'Product Goal complete' : 'Wrap up'}
          </Button>
        )}
        <Button size="sm" onClick={onContinue}>Continue to Retrospective</Button>
      </FloatingBar>
    </div>
  );
}
