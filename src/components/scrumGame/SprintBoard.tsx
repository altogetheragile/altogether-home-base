import { useState, useEffect, useRef } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import type { ScrumState, Story, Developer, DayMove } from './types';
import { sprintStories, availableStories, isSprintOver, deliveredPoints, forecastPoints, changeRequestDue, eventDue, currentEventCard, usualMove } from './engine';
import { devColor } from './config';
import { DevBadge } from './DevBadge';
import { DayMovePicker } from './DayMovePicker';
import { ChangeRequestPanel } from './ChangeRequestPanel';
import { EventCardPanel } from './EventCardPanel';
import { DaySummary } from './DaySummary';
import { DailyScrum } from './DailyScrum';
import { BuildCanvas } from './BuildCanvas';
import { BacklogSidebar } from './BacklogSidebar';
import { LearningTip } from './LearningTip';
import { learningFor, PRACTICE_INLINE } from './learning';
import { FloatingBar } from './FloatingBar';
import { Button } from '@/components/ui/button';
import { FastForward } from 'lucide-react';

interface SprintBoardProps {
  state: ScrumState;
  onAddToSprint: (storyId: string) => void;
  onAcceptChange: () => void;
  onDeclineChange: () => void;
  onChooseEvent: (index: number) => void;
  onRunDay: (move: DayMove) => void;
  onRunToEnd: () => void;
  onReview: () => void;
}

/** Devs working a story, with their roster colour, for the badges on a card. */
function storyDevs(state: ScrumState, storyId: string): { dev: Developer; index: number }[] {
  return state.team
    .map((dev, index) => ({ dev, index }))
    .filter(({ dev }) => state.assignments[dev.id] === storyId);
}

function StoryCard({ s, devs }: { s: Story; devs: { dev: Developer; index: number }[] }) {
  const worked = s.points - s.effortRemaining;
  return (
    <div className="rounded-md border border-border bg-card p-2 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate">{s.title}</span>
        <span className="shrink-0 font-mono text-xs text-muted-foreground">{s.points} pts</span>
      </div>
      {s.status === 'doing' && (
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: `${(worked / s.points) * 100}%` }} />
        </div>
      )}
      {devs.length > 0 && (
        <div className="mt-1.5 flex items-center gap-1">
          {devs.map(({ dev, index }) => (
            <DevBadge key={dev.id} initials={dev.initials} colorClass={devColor(index)} size="sm" title={dev.name} />
          ))}
        </div>
      )}
    </div>
  );
}

function Column({ title, stories, render }: { title: string; stories: Story[]; render: (s: Story) => React.ReactNode }) {
  return (
    <div className="flex flex-col">
      <div className="rounded-t-lg border border-b-0 border-border bg-muted px-3 py-2">
        <h3 className="text-sm font-semibold">{title} <span className="font-normal text-muted-foreground">({stories.length})</span></h3>
      </div>
      <div className="flex-1 space-y-1.5 rounded-b-lg border border-border bg-card/50 p-2 min-h-[64px]">
        {stories.length === 0 && <div className="py-4 text-center text-xs text-muted-foreground/40">-</div>}
        {stories.map(render)}
      </div>
    </div>
  );
}

/** The Sprint board: To Do / Doing / Done, played day by day. Each day is a Daily
 *  Scrum - assign Developers to the stories they'll swarm, then Run Day. A burndown
 *  tracks remaining work; when the timebox runs out, the Sprint is reviewed. */
export function SprintBoard({ state, onAddToSprint, onAcceptChange, onDeclineChange, onChooseEvent, onRunDay, onRunToEnd, onReview }: SprintBoardProps) {
  const sprint = state.currentSprint;
  const [chosen, setChosen] = useState<{ day: number; move: DayMove } | null>(null);
  // After Run Day the day's dice, any impediment and any event appear at the top, where a player
  // looking at the board never saw them. Bring the top of the Sprint back into view each new day.
  const topRef = useRef<HTMLDivElement>(null);
  const day = sprint?.day ?? 0;
  const shownDay = useRef(day);
  useEffect(() => {
    if (shownDay.current === day) return;
    shownDay.current = day;
    topRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }, [day]);

  if (!sprint) return null;

  const stories = sprintStories(state, sprint.number);
  const todo = stories.filter((s) => s.status === 'todo');
  const doing = stories.filter((s) => s.status === 'doing');
  const done = stories.filter((s) => s.status === 'done');
  const over = isSprintOver(sprint);
  const delivered = deliveredPoints(state, sprint.number);
  const forecast = forecastPoints(state, sprint.number); // the original commitment
  const available = availableStories(state); // Product Backlog items that could be pulled in

  // The Sprint can be reviewed when the timebox is up OR everything forecast is
  // already Done (finishing early is a good outcome, not a dead end).
  const workLeft = todo.length + doing.length > 0;
  const canReview = over || !workLeft;
  // The bench and cards only take assignments while the timebox is still open.
  const locked = over;

  // One contextual coaching point for whatever the board is currently about.
  const boardTrigger = changeRequestDue(state) && state.changeRequest ? 'change-request'
    : state.currentImpediment && !state.currentImpediment.addressed ? 'impediment'
    : !over && available.length > 0 ? 'renegotiate'
    : null;

  // The day's move: the team's usual choice unless the player picks another for today.
  const move: DayMove = chosen && chosen.day === sprint.day ? chosen.move : usualMove(state);
  const setMove = (m: DayMove) => setChosen({ day: sprint.day, move: m });

  // Burndown: ideal straight line vs actual remaining points per day.
  const start = sprint.burndown[0] ?? forecast;
  const data = Array.from({ length: sprint.length + 1 }, (_, i) => ({
    day: i,
    ideal: Math.round((start * (sprint.length - i)) / sprint.length),
    remaining: i < sprint.burndown.length ? sprint.burndown[i] : null,
  }));

  const card = (s: Story) => <StoryCard key={s.id} s={s} devs={storyDevs(state, s.id)} />;

  return (
    <div ref={topRef} className="mx-auto w-full max-w-7xl scroll-mt-20 px-4 py-6 pb-28 space-y-4">
      {/* Compact header: title + the Sprint Goal on one line. The day controls
          live in a sticky bar (below) so they're always reachable. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="text-xl font-bold">
          Sprint {sprint.number} · Day {Math.min(sprint.day, sprint.length)}/{sprint.length}
          {sprint.devDays !== sprint.length && sprint.day === sprint.length && (
            <span className="ml-2 align-middle rounded bg-muted px-1.5 py-0.5 text-[11px] font-normal text-muted-foreground">half day</span>
          )}
        </h1>
        <span className="flex min-w-0 items-center gap-1.5 text-sm">
          <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">Sprint Goal</span>
          <span className="truncate font-medium" title={sprint.goal}>{sprint.goal}</span>
        </span>
        <span className="ml-auto shrink-0 text-xs text-muted-foreground">Funding <strong className="font-mono text-foreground">{state.funding}</strong></span>
        {state.improvements.length > 0 && (
          <span className="w-full text-xs text-muted-foreground">
            <span className="font-semibold uppercase tracking-wide">Trying this Sprint</span> · {state.improvements[state.improvements.length - 1]}
          </span>
        )}
      </div>

      {/* The Daily Scrum: the Developers inspect progress toward the Sprint Goal and choose the
          day's move. They plan who does what themselves. */}
      {!canReview && (
        <div className="space-y-3">
          <DailyScrum state={state} />
          <DayMovePicker state={state} move={move} onChoose={setMove} disabled={locked} />
        </div>
      )}

      {/* ...the Product Owner may raise a change request to decide on together... */}
      {!canReview && changeRequestDue(state) && state.changeRequest && (
        <ChangeRequestPanel
          productOwner={state.productOwner}
          request={state.changeRequest}
          onAccept={onAcceptChange}
          onDecline={onDeclineChange}
          disabled={locked}
        />
      )}

      {/* ...or a mid-Sprint event-card dilemma to decide on. */}
      {!canReview && eventDue(state) && currentEventCard(state) && (
        <EventCardPanel card={currentEventCard(state)!} onChoose={onChooseEvent} disabled={locked} />
      )}

      {/* The lesson from the last event choice - a one-day debrief. */}
      {state.eventLesson && (
        <div className="rounded-lg border border-violet-200 bg-violet-50/70 px-4 py-2 text-xs text-violet-900 dark:border-violet-900/50 dark:bg-violet-950/20 dark:text-violet-200">
          <strong>Lesson:</strong> {state.eventLesson}
        </div>
      )}

      {canReview && (
        <div className="rounded-lg border border-border bg-muted/40 px-5 py-3 text-sm">
          <strong>{over ? 'Sprint over.' : 'Everything forecast is Done.'}</strong> Done: <strong>{delivered}</strong> pts against a forecast of {forecast}
          {' '}({done.length} {done.length === 1 ? 'story' : 'stories'}). {workLeft
            ? 'Unfinished work returns to the Product Backlog.'
            : delivered > forecast
              ? 'You pulled in extra work beyond the forecast - nicely done.'
              : over
                ? 'Everything forecast is Done.'
                : 'Time left? Talk to the Product Owner about pulling more in, or go to the Review.'}
        </div>
      )}

      {/* The dice reveal + Done celebration for the last day run. */}
      <DaySummary state={state} />

      {/* The flow, left to right: Product Backlog -> Scrum board (+ charts) -> Product. */}
      <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)_220px]">
        {/* Product Backlog: pull Ready items across, refine the big ones here. */}
        {/* On a phone the board comes first: it is the work. The Backlog follows it. */}
        <div className="order-2 lg:order-none">
          <BacklogSidebar state={state} onAddToSprint={onAddToSprint} disabled={over} />
        </div>

        {/* The Scrum board, with the charts filling the space below the columns. */}
        <div className="order-1 min-w-0 space-y-4 lg:order-none">
          <div className="grid gap-3 sm:grid-cols-3">
            <Column title="To Do" stories={todo} render={card} />
            <Column title="Doing" stories={doing} render={card} />
            <Column title="Done ✓" stories={done} render={(s) => (
              <StoryCard key={s.id} s={s} devs={[]} />
            )} />
          </div>

          {!canReview && boardTrigger && <LearningTip point={learningFor(boardTrigger)} />}

          {/* Charts: burndown + velocity, filling the middle column. */}
          <div className="grid gap-4 xl:grid-cols-2">
            <div className="rounded-lg border border-border p-3">
              <div className="mb-1 text-xs font-medium">Burndown <span className="font-normal text-muted-foreground">- work left per day · {PRACTICE_INLINE}</span></div>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -12 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <Legend verticalAlign="top" height={24} wrapperStyle={{ fontSize: 11 }} />
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} label={{ value: 'Day', position: 'insideBottom', offset: -2, fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="ideal" name="Ideal" stroke="#94a3b8" strokeDasharray="4 4" dot={false} isAnimationActive={false} />
                  <Line type="monotone" dataKey="remaining" name="Actual" stroke="#3b82f6" strokeWidth={2} connectNulls isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="rounded-lg border border-border p-3">
              <div className="mb-1 text-xs font-medium">Velocity <span className="font-normal text-muted-foreground">- Done per Sprint · {PRACTICE_INLINE}</span></div>
              {state.velocity.length === 0 ? (
                <p className="flex h-[180px] items-center justify-center text-center text-xs text-muted-foreground/60">Velocity appears after your first Sprint.</p>
              ) : (
                <div className="flex h-[180px] items-end gap-2 pt-4">
                  {state.velocity.map((v, i) => (
                    <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1">
                      <span className="text-[10px] font-mono">{v}</span>
                      <div className="w-full max-w-[2.5rem] rounded-t bg-primary" style={{ height: `${Math.max(4, v * 3)}px` }} />
                      <span className="text-[10px] text-muted-foreground">S{i + 1}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* The product assembling: each completed story lights up its component. Last on a phone. */}
        <div className="order-3 lg:order-none">
          <BuildCanvas state={state} compact />
        </div>
      </div>

      {/* Sticky action bar so the day's controls stay in view. */}
      <FloatingBar>
        <span className="text-xs font-medium text-muted-foreground">Day {Math.min(sprint.day, sprint.length)}/{sprint.length}</span>
        {!canReview ? (
          <>
            {sprint.day < sprint.length && (
              <Button variant="outline" size="sm" onClick={onRunToEnd} title="Play the rest of the Sprint with the team's usual move: unblock a blocker, otherwise swarm">
                <FastForward className="mr-1.5 h-4 w-4" /> Run remaining
              </Button>
            )}
            <Button size="sm" onClick={() => onRunDay(move)}>Run Day</Button>
          </>
        ) : (
          <Button size="sm" onClick={onReview}>Sprint Review</Button>
        )}
      </FloatingBar>
    </div>
  );
}
