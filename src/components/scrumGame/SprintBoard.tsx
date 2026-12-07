import { useState, useEffect, useRef } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { DndContext, MouseSensor, TouchSensor, useSensor, useSensors, pointerWithin, type DragEndEvent } from '@dnd-kit/core';
import type { ScrumState, Developer } from './types';
import { sprintStories, availableStories, isSprintOver, deliveredPoints, forecastPoints, changeRequestDue, eventDue, currentEventCard, benchedDevs, UNBLOCK_SLOT, REFINE_SLOT, isBuilt, isSlot } from './engine';
import { storyReady, IMPEDIMENT_EFFECT } from './config';
import { Hat, DevChip, Spot, ImpedimentSpot, RefineSpot, BoardCard, BoardColumn, PoliceLight, type PlannedPerson } from './SprintTable';
import { ChangeRequestPanel } from './ChangeRequestPanel';
import { EventCardPanel } from './EventCardPanel';
import { DaySummary } from './DaySummary';
import { DailyScrum } from './DailyScrum';
import { BuildCanvas } from './BuildCanvas';
import { Celebration } from '@/components/zooGame/Celebration';
import { BacklogSidebar } from './BacklogSidebar';
import { LearningTip } from './LearningTip';
import { learningFor, PRACTICE_INLINE } from './learning';
import { FloatingBar } from './FloatingBar';
import { Button } from '@/components/ui/button';
import { FastForward, Coins, LineChart as LineChartIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { colors, fonts } from '@/theme/colors';
import { getTheme } from './theme';
import { Terms } from './Terms';

interface SprintBoardProps {
  state: ScrumState;
  onAddToSprint: (storyId: string) => void;
  onAcceptChange: () => void;
  onDeclineChange: () => void;
  onChooseEvent: (index: number) => void;
  onRunDay: () => void;
  /** As the Developers: put a person on a card (pulling it if it is in To Do), or back on the bench. */
  onAssignDev: (devId: string, storyId: string) => void;
  onUnassignDev: (devId: string) => void;
  /** ...or on the impediment or refinement. */
  onPlaceInSlot: (devId: string, slot: string) => void;
  /** As the Developers: pull a To Do item into Doing. */
  onStartStory: (storyId: string) => void;
  /** As the Developers: move a built item to Done. */
  onMoveToDone: (storyId: string) => void;
  /** As the Scrum Master: escalate a blocker. */
  onEscalate: () => void;
  /** As the Product Owner: order the Product Backlog. */
  onReorder: (storyId: string, toIndex: number) => void;
  onRunToEnd: () => void;
  onReview: () => void;
}

/** The Sprint board: To Do / Doing / Done, played day by day. Each day is a Daily
 *  Scrum - assign Developers to the stories they'll swarm, then Run Day. A burndown
 *  tracks remaining work; when the timebox runs out, the Sprint is reviewed. */
export function SprintBoard({ state, onAddToSprint, onAcceptChange, onDeclineChange, onChooseEvent, onRunDay, onRunToEnd, onReview, onAssignDev, onUnassignDev, onPlaceInSlot, onStartStory, onMoveToDone, onEscalate, onReorder }: SprintBoardProps) {
  const sprint = state.currentSprint;
  const [chosenDev, setChosenDev] = useState<string | null>(null);
  const [showBacklog, setShowBacklog] = useState(false);
  // The burndown is on show: "where has the burndown chart gone?" (Al, 4 December 2026).
  const [showCharts, setShowCharts] = useState(true);
  // Confetti when the player moves an item to Done (the zoo game's Celebration).
  const [cheer, setCheer] = useState(0);
  const finish = (id: string) => { onMoveToDone(id); setCheer((n) => n + 1); };
  // Mouse: a drag starts past 6px, so a click still chooses. Touch: press and hold to drag, so a
  // swipe still scrolls and a tap still chooses (the Flow game's settings, which work on an iPad).
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  );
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

  // Everything in the Sprint is Done with days left: open the Product Backlog so the Developers can
  // see what to pull in next (Al, 6 December 2026: "If devs get the PBIs done and want to pull more
  // from the product backlog - how do we do that?" The drawer started closed and only a line of
  // text said so). It opens once each time the board empties; the player can close it again.
  const inSprint = sprint ? sprintStories(state, sprint.number) : [];
  const allDone = !!sprint && !isSprintOver(sprint) && inSprint.length > 0 && inSprint.every((s) => s.status === 'done');
  const nextReady = allDone ? availableStories(state).find(storyReady) : undefined;
  const ahead = !!nextReady;
  const [wasAhead, setWasAhead] = useState(false);
  if (ahead !== wasAhead) { setWasAhead(ahead); if (ahead) setShowBacklog(true); }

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
  // The bench and cards only take assignments while the timebox is still open. Finished work can
  // still go to Done after it closes: it was built inside the Sprint. Al, 4 December 2026, after
  // Day 9 finished Telemetry: "Telemetry is done but I cannot move it". The dice had said "Move it
  // to Done" and the locked board refused.
  const locked = over;

  // One contextual coaching point for whatever the board is currently about.
  const boardTrigger = changeRequestDue(state) && state.changeRequest ? 'change-request'
    : state.currentImpediment && !state.currentImpediment.addressed ? 'impediment'
    : !over && available.length > 0 ? 'renegotiate'
    : null;

  // Where a Developer can go, by drop id: a card, the impediment, refinement or the bench.
  const place = (devId: string, target: string) => {
    if (target === 'spot:bench') onUnassignDev(devId);
    else if (target === 'spot:unblock') onPlaceInSlot(devId, UNBLOCK_SLOT);
    else if (target === 'spot:refine') onPlaceInSlot(devId, REFINE_SLOT);
    else if (target.startsWith('card:')) onAssignDev(devId, target.slice(5));
    setChosenDev(null);
  };
  const onDragEnd = (e: DragEndEvent) => {
    const from = String(e.active.id);
    const to = e.over ? String(e.over.id) : null;
    if (!to) return;
    if (from.startsWith('card:') && (to === 'col:done' || done.some((x) => `card:${x.id}` === to))) {
      const id = from.slice(5);
      if (doing.some((x) => x.id === id && isBuilt(x))) finish(id);
      return;
    }
    if (locked) return;
    if (from.startsWith('dev:')) place(from.slice(4), to);
    else if (from.startsWith('card:') && (to === 'col:doing' || to.startsWith('card:'))) {
      const id = from.slice(5);
      if (to === 'col:doing' || doing.some((x) => `card:${x.id}` === to)) onStartStory(id);
    } else if (from.startsWith('pbi:') && to.startsWith('pbi:')) {
      onReorder(from.slice(4), available.findIndex((x) => `pbi:${x.id}` === to));
    }
  };
  const tapPlace = (target: string) => { if (chosenDev) place(chosenDev, target); };
  const chip = (dev: Developer) => {
    const index = state.team.findIndex((d) => d.id === dev.id);
    return <DevChip key={dev.id} dev={dev} index={index} selected={chosenDev === dev.id} disabled={locked}
      onSelect={() => setChosenDev((c) => (c === dev.id ? null : dev.id))} />;
  };
  const on = (where: string) => state.team.filter((d) => state.assignments[d.id] === where).map(chip);
  const bench = benchedDevs(state);
  const working = state.team.filter((d) => state.assignments[d.id]).length;
  const nextToRefine = available.find((x) => !storyReady(x))?.title ?? null;
  const imp = state.currentImpediment;

  // Burndown: ideal straight line vs actual remaining points per day.
  const start = sprint.burndown[0] ?? forecast;
  const data = Array.from({ length: sprint.length + 1 }, (_, i) => ({
    day: i,
    ideal: Math.round((start * (sprint.length - i)) / sprint.length),
    remaining: i < sprint.burndown.length ? sprint.burndown[i] : null,
  }));

  // Topic three's plan, kept on every card that is not Done, with where each planned person is now.
  const planFor = (id: string): PlannedPerson[] => (sprint.plannedPeople?.[id] ?? []).flatMap((devId) => {
    const index = state.team.findIndex((d) => d.id === devId);
    if (index < 0) return [];
    const at = state.assignments[devId];
    const elsewhere = at && at !== id ? (isSlot(at) ? (at === UNBLOCK_SLOT ? 'the impediment' : 'Refine') : stories.find((x) => x.id === at)?.title) : undefined;
    const dev = state.team[index];
    return [{ id: devId, name: dev.name, initials: dev.initials, index, here: at === id, elsewhere }];
  });
  const followPlan = (id: string) => planFor(id).filter((p) => !p.here && !p.elsewhere).forEach((p) => onAssignDev(p.id, id));
  const card = (s: (typeof stories)[number]) => (
    <BoardCard key={s.id} s={s} devs={s.status === 'done' ? null : on(s.id)} draggable={(s.status === 'todo' && !locked) || (s.status === 'doing' && isBuilt(s))}
      chosen={!!chosenDev} onTap={() => tapPlace(`card:${s.id}`)}
      plan={s.status === 'done' ? undefined : planFor(s.id)}
      onPlace={locked ? undefined : (devId) => onAssignDev(devId, s.id)}
      onUsePlan={locked ? undefined : () => followPlan(s.id)}
      onDone={s.status === 'doing' && isBuilt(s) ? () => finish(s.id) : undefined} />
  );

  return (
    <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragEnd={onDragEnd}>
    <div ref={topRef} className="mx-auto w-full max-w-7xl scroll-mt-20 px-4 py-3 pb-28 space-y-3">
      {/* The goal bar: the Sprint, the Sprint Goal in full (never cut off), the stakeholders and the
          money, with the Backlog and the charts a press away (3 December 2026 design). */}
      <div className="space-y-1.5 rounded-lg border border-border bg-card px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <h1 className="text-2xl" style={{ color: colors.deepTeal, fontFamily: fonts.serif, fontWeight: 400 }}>
            Sprint {sprint.number} · Day {Math.min(sprint.day, sprint.length)} of {sprint.length}
            {sprint.devDays !== sprint.length && sprint.day === sprint.length && (
              <span className="ml-2 align-middle rounded bg-muted px-1.5 py-0.5 font-sans text-[11px] text-muted-foreground">half day</span>
            )}
          </h1>
          {getTheme(state.theme.id).stakeholders.map((sh) => {
            const v = Math.round(state.satisfaction[sh.id] ?? 50);
            return (
              <span key={sh.id} className="flex items-center gap-1.5 text-xs text-muted-foreground" title={sh.agenda}>
                {sh.name}
                <span className="h-1.5 w-14 overflow-hidden rounded-full bg-muted" aria-label={`${sh.name}: ${v} out of 100`}>
                  <span className="block h-full rounded-full" style={{ width: `${v}%`, backgroundColor: colors.midTeal }} />
                </span>
              </span>
            );
          })}
          <span className="ml-auto flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="flex items-center gap-1.5 text-sm" title="Funding: a Sprint costs money; the stakeholders pay for a met Sprint Goal">
              <Coins className="h-4 w-4" style={{ color: colors.midTeal }} aria-hidden />
              <strong className="font-mono">{state.funding}</strong>
              <span className="text-xs text-muted-foreground">funding</span>
            </span>
            <Button size="sm" variant="outline" aria-expanded={showBacklog} onClick={() => setShowBacklog((v) => !v)}>
              Product Backlog ({available.length})
            </Button>
            <Button size="sm" variant="outline" aria-expanded={showCharts} onClick={() => setShowCharts((v) => !v)}>
              <LineChartIcon className="mr-1 h-4 w-4" /> Charts
            </Button>
          </span>
        </div>
        <p className="text-sm">
          <span className="mr-1.5 text-[11px] font-semibold uppercase tracking-wide" style={{ color: colors.midTeal }}>Sprint Goal</span>
          <span className="font-medium">{sprint.goal}</span>
        </p>
        {state.improvements.length > 0 && (
          <p className="text-xs text-muted-foreground">
            <span className="font-semibold uppercase tracking-wide">Trying this Sprint</span> · {state.improvements[state.improvements.length - 1]}
          </p>
        )}
      </div>

      {/* The Daily Scrum: the Developers inspect progress toward the Sprint Goal and choose the
          day's move. They plan who does what themselves. */}
      {!canReview && <DailyScrum state={state} />}

      {/* The alarm: an impediment costing the team today is said across the top of the board too,
          so it is not missed in the rail. It goes quiet once someone is on it. */}
      {!canReview && imp && !imp.addressed && (
        <div role="alert" className={cn('flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border-2 px-3 py-2',
          imp.kind === 'blocker' ? 'aa-alarm-glow border-rose-500 bg-rose-50 dark:bg-rose-950/40' : 'border-amber-400 bg-amber-50 dark:bg-amber-950/30')}>
          <PoliceLight kind={imp.kind} on className="h-10 w-12" />
          <strong className={cn('text-sm uppercase tracking-wide', imp.kind === 'blocker' ? 'text-rose-700 dark:text-rose-300' : 'text-amber-800 dark:text-amber-300')}>
            {imp.kind === 'blocker' ? 'Blocker' : 'Distraction'}: {imp.title}
          </strong>
          <span className="text-xs font-medium">
            Costs {Math.round((1 - IMPEDIMENT_EFFECT[imp.kind].ignored) * 100)}% of today unless someone deals with it. Put a Developer on it{imp.kind === 'blocker' ? ', or escalate it as the Scrum Master' : ''}, in the Developers' panel.
          </span>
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
          {' '}({done.length} {done.length === 1 ? 'item' : 'items'}). {workLeft
            ? 'Unfinished work returns to the Product Backlog.'
            : delivered > forecast
              ? 'You pulled in extra work beyond the forecast - nicely done.'
              : over
                ? 'Everything forecast is Done.'
                : nextReady
                  ? 'Time left? The Product Backlog is open: agree with the Product Owner to pull in the next ready item, or go to the Review.'
                  : 'Time left? Talk to the Product Owner about pulling more in, or go to the Review.'}
        </div>
      )}

      {/* The flow, left to right: Product Backlog -> Scrum board (+ charts) -> Product. */}
      {/* Left to right: Product Backlog (a drawer) -> Scrum board (+ charts) -> the rail: where the
          Developers can go, the day's dice and the Increment. The board starts high enough to be seen
          at 1280x800 even on a day with an impediment and an event card (3 December 2026). On a phone:
          the places, then the board, then the rest. */}
      <div className={cn('grid gap-4 lg:grid-rows-[auto_1fr] lg:items-start', showBacklog ? 'lg:grid-cols-[240px_minmax(0,1fr)_280px]' : 'lg:grid-cols-[minmax(0,1fr)_280px]')}>
        {showBacklog && (
          <div className="order-3 lg:order-none lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <BacklogSidebar state={state} onAddToSprint={onAddToSprint} disabled={over}
              suggestId={nextReady?.id} daysLeft={sprint.length - sprint.day + 1} />
          </div>
        )}

        {/* As the Developers: who does what today. People stay where they were yesterday, so only
            those who need moving move. */}
        {!canReview && (
          <div className="order-1 space-y-2 rounded-lg border border-border bg-muted/20 p-2.5 lg:order-none lg:row-start-1 lg:[grid-column:-2/-1]">
            <div className="space-y-1">
              <Hat who="Developers" />
              <p className="text-[11px] leading-snug text-muted-foreground">
                <Terms text="Drag a person onto a card, the impediment or Refine (or tap a person, then a place). Drag a To Do card into Doing to start it." />
              </p>
            </div>
            <Spot id="spot:bench" label="the bench" active={!!chosenDev} onTap={() => tapPlace('spot:bench')}
              className="flex min-h-[40px] flex-wrap items-center gap-1.5 rounded-md border border-dashed border-border bg-background px-2 py-1.5">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Not working {bench.length > 0 ? `(${bench.length})` : ''}</span>
              {bench.map(chip)}
            </Spot>
            {imp && (
              <ImpedimentSpot imp={imp} devs={on(UNBLOCK_SLOT)} renderDev chosen={!!chosenDev}
                onTap={() => tapPlace('spot:unblock')} escalate={imp.kind === 'blocker' ? onEscalate : undefined} />
            )}
            <RefineSpot next={nextToRefine} devs={on(REFINE_SLOT)} chosen={!!chosenDev} onTap={() => tapPlace('spot:refine')} />
          </div>
        )}

        {/* The Scrum board, with the charts filling the space below the columns. */}
        <div className={cn('order-2 min-w-0 space-y-4 lg:order-none lg:row-span-2 lg:row-start-1', showBacklog ? 'lg:col-start-2' : 'lg:col-start-1')}>
          <div className="grid gap-3 sm:grid-cols-[repeat(3,minmax(0,1fr))] sm:grid-rows-[auto_1fr] sm:gap-y-0">
            <BoardColumn id="col:todo" title="To Do" count={todo.length}>{todo.map(card)}</BoardColumn>
            <BoardColumn id="col:doing" title="Doing" count={doing.length} hint="Drag a To Do card here, then put people on it">{doing.map(card)}</BoardColumn>
            <BoardColumn id="col:done" title="Done ✓" count={done.length} hint={doing.some(isBuilt) ? 'Drag a finished card here' : undefined}>{done.map(card)}</BoardColumn>
          </div>

          {!canReview && boardTrigger && <LearningTip point={learningFor(boardTrigger)} />}

          {/* Charts: burndown + velocity, behind the Charts button. */}
          {showCharts && <div className="grid gap-4 xl:grid-cols-2">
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
          </div>}
        </div>

        {/* The dice for the last day run, and the Increment growing as items reach Done. */}
        <div className={cn('order-4 space-y-3 lg:order-none lg:[grid-column:-2/-1]', canReview ? 'lg:row-start-1 lg:row-span-2' : 'lg:row-start-2')}>
          <DaySummary state={state} />
          <BuildCanvas state={state} compact />
        </div>
      </div>

      <Celebration trigger={cheer} />

      {/* Sticky action bar so the day's controls stay in view. */}
      <FloatingBar>
        <span className="text-xs font-medium text-muted-foreground">Day {Math.min(sprint.day, sprint.length)}/{sprint.length}</span>
        {!canReview ? (
          <>
            {sprint.day < sprint.length && (
              <Button variant="outline" size="sm" onClick={onRunToEnd} title="Play the rest of the Sprint as a sensible team would: people pull the next work when they finish, a Developer unblocks a blocker">
                <FastForward className="mr-1.5 h-4 w-4" /> Run remaining
              </Button>
            )}
            {working === 0 && <span className="hidden text-[11px] text-muted-foreground sm:inline">Nobody is working yet</span>}
            <Button size="sm" onClick={onRunDay}>Run Day</Button>
          </>
        ) : (
          <Button size="sm" onClick={onReview}>Sprint Review</Button>
        )}
      </FloatingBar>
    </div>
    </DndContext>
  );
}
