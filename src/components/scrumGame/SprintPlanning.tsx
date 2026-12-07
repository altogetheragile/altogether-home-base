import { useState } from 'react';
import type { ScrumState, Story, Developer, Criterion } from './types';
import { availableStories, suggestPlan, goalValue, howOf, poProposals } from './engine';
import { partNames } from './rocketParts';
import { sprintCapacity, totalPoints, devColor, SPRINT_LENGTH_OPTIONS, storyReady, REFINE_MAX, SPRINT_COST, GOAL_PAY, GOAL_SHARE, isSplittable } from './config';
import { getTheme } from './theme';
import { rewordGoal } from '@/lib/scrum/sprintGoalWording';
import { PlanningPoker } from './PlanningPoker';
import { Hat } from './SprintTable';
import { DevBadge } from './DevBadge';
import { ScrumTeamEditor } from './ScrumTeamEditor';
import { ScrumDodEditor } from './ScrumDodEditor';
import { ProductGoalProgress } from './ProductGoalProgress';
import { StakeholderPanel } from './StakeholderPanel';
import { LearningTip } from './LearningTip';
import { learningFor } from './learning';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Plus, X, ChevronUp, ChevronDown, Scissors, Wand2 } from 'lucide-react';
import { colors, fonts } from '@/theme/colors';
import { Terms } from './Terms';

interface SprintPlanningProps {
  state: ScrumState;
  /** Start the Sprint: the Goal, the items in the order the team will work them, the items that
   *  serve the Goal, and who works on each. */
  onCommit: (goal: string, storyIds: string[], length: number, goalItemIds?: string[], people?: Record<string, string[]>) => void;
  /** Refining in Planning (topic two): size an item, or split one too big for a Sprint. */
  onEstimate: (storyId: string, points: number) => void;
  onSplitStory: (storyId: string) => void;
  onSetTeam: (team: Developer[]) => void;
  onSetDod: (dod: Criterion[]) => void;
  onMoveStory: (storyId: string, dir: 'up' | 'down') => void;
  /** Back to the initial Refinement step - only offered before the first Sprint;
   *  later Sprints refine on the board during the Sprint, so there is no step to
   *  go back to. */
  onBack?: () => void;
}

/** Sprint Planning: name the Sprint Goal and forecast stories from the Product
 *  Backlog into the Sprint, watching the forecast against capacity/velocity so a
 *  forecast beyond capacity is visible before you make it. */
export function SprintPlanning({ state, onCommit, onSetTeam, onSetDod, onMoveStory, onBack, onEstimate, onSplitStory }: SprintPlanningProps) {
  const sprintNumber = (state.currentSprint?.number ?? state.sprints.length) + 1;
  const [goal, setGoal] = useState('');
  const [reworded, setReworded] = useState<string | null>(null);
  const [topic, setTopic] = useState<'why' | 'what' | 'how'>('why');
  const theme = getTheme(state.theme.id);
  const audience = theme.audience ?? 'customers';
  // Topic one is the team's own Goal (Al, 3 December 2026: "leave it to the team to come up with
  // their own sprint goal... They can draft a goal and use the wizard to refine it"). The game used
  // to offer outcomes tied to item tags, which totalled very different points: one could not fill a
  // Sprint. The wizard only rewords what they wrote; it never writes it for them.
  const rewordIt = () => {
    const out = rewordGoal(goal, goalValue(state, goal), audience);
    setGoal(out.goal);
    setReworded(out.note);
  };
  // The Product Owner's proposals (Al, 7 December 2026: "can the PO propose scrum goals related
  // to the PBL items?"). Taking one puts its words in the box as a draft for the team to change,
  // and marks its items in Topic Two; the Developers still select what they believe they can Do.
  const proposals = poProposals(state);
  const [proposed, setProposed] = useState<Set<string>>(new Set());
  const takeProposal = (p: (typeof proposals)[number]) => {
    setGoal(p.goal);
    setReworded(null);
    setProposed(new Set(p.stories.map((x) => x.id)));
  };
  // An item split after it was proposed is still proposed: its halves are m4a and m4b.
  const isProposed = (id: string) => [...proposed].some((p) => new RegExp(`^${p}[ab]*$`).test(id));
  const [selected, setSelected] = useState<Set<string>>(new Set());
  // The items the team says serve the Goal: every item they select, until they say otherwise.
  const [notForGoal, setNotForGoal] = useState<Set<string>>(new Set());
  const length = state.sprintLength; // development days - the agreed cadence, not a choice made here
  const lengthOpt = SPRINT_LENGTH_OPTIONS.find((o) => o.devDays === length);

  const available = availableStories(state);
  const chosen = available.filter((s) => selected.has(s.id));
  const remaining = available.filter((s) => !selected.has(s.id));
  const committed = totalPoints(chosen);
  const capacity = sprintCapacity(state.velocity, state.team.length, length);
  const over = committed > capacity;
  const goalItems = chosen.filter((x) => !notForGoal.has(x.id));
  const whyDone = goal.trim().length > 0;
  const canStart = whyDone && goalItems.length > 0;
  const TOPICS = [
    { id: 'why' as const, title: 'Why?' },
    { id: 'what' as const, title: 'What?' },
    { id: 'how' as const, title: 'How?' },
  ];
  const reachable = (t: 'why' | 'what' | 'how') => t === 'why' || (t === 'what' && whyDone) || (t === 'how' && canStart);

  // Topic three: the order the Developers will work in, and who works on each item. Most teams
  // start, finish, then start the next, one or two at a time, rather than starting everything on
  // day one and finishing nothing (Al, 3 December 2026).
  const [order, setOrder] = useState<string[]>([]);
  const [people, setPeople] = useState<Record<string, string[]>>({});
  const forGoalFirst = [...chosen].sort((x, y) => Number(notForGoal.has(x.id)) - Number(notForGoal.has(y.id)));
  const ordered = [
    ...order.map((id) => chosen.find((x) => x.id === id)).filter((x): x is Story => !!x),
    ...forGoalFirst.filter((x) => !order.includes(x.id)),
  ];
  const move = (id: string, dir: -1 | 1) => {
    const ids = ordered.map((x) => x.id);
    const i = ids.indexOf(id), j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    setOrder(ids);
  };
  const togglePerson = (itemId: string, devId: string) => setPeople((m) => {
    const on = (m[itemId] ?? []).includes(devId);
    return { ...m, [itemId]: on ? m[itemId].filter((x) => x !== devId) : [...(m[itemId] ?? []), devId] };
  });
  const planForUs = () => { setOrder(ordered.map((x) => x.id)); setPeople(suggestPlan(state.team, ordered)); };
  // Each Developer's items, in order; and what is in progress on day one (each person's first).
  const plannedFor = (devId: string) => ordered.filter((x) => (people[x.id] ?? []).includes(devId));
  const dayOne = new Set(state.team.map((d) => plannedFor(d.id)[0]?.id).filter(Boolean) as string[]);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });

  const Row = ({ s, action }: { s: Story; action: 'add' | 'remove' }) => (
    <button
      type="button"
      onClick={() => toggle(s.id)}
      className="flex w-full items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5 text-left text-sm hover:bg-muted"
    >
      {action === 'add' ? <Plus className="h-3.5 w-3.5 shrink-0 text-muted-foreground" /> : <X className="h-3.5 w-3.5 shrink-0 text-destructive" />}
      <span className="min-w-0 flex-1 line-clamp-2 leading-snug">{s.title}</span>
      <span className="shrink-0 font-mono text-xs">{s.points} pts</span>
      <span className="shrink-0 text-[11px] text-muted-foreground">Value {s.value}</span>
    </button>
  );

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl" style={{ color: colors.deepTeal, fontFamily: fonts.serif, fontWeight: 400 }}>Sprint {sprintNumber} Planning</h1>
        {onBack && <Button variant="outline" size="sm" onClick={onBack}>Back</Button>}
      </div>

      {/* Product Goal - a plain statement on Sprint 1, a progress bar once value
          has started to land (the Product Backlog is ordered toward this Goal). */}
      {state.velocity.length > 0 ? (
        <ProductGoalProgress state={state} />
      ) : (
        <div className="rounded-lg border border-primary/30 bg-primary/5 px-5 py-3">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-primary">Product Goal</div>
          <p className="text-sm font-medium">{state.productGoal}</p>
        </div>
      )}

      {/* Scrum Team - the Developers who'll do the work, plus the Scrum Master who
          keeps their way clear. A bigger team can forecast more, but only pays off
          if there's work to swarm on. */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold">Scrum Team</span>
            <div className="flex -space-x-1.5">
              {state.team.map((d, i) => (
                <DevBadge key={d.id} initials={d.initials} colorClass={devColor(i)} title={d.name} className="ring-2 ring-background" />
              ))}
            </div>
            <span className="text-xs text-muted-foreground">{state.team.length} Developers</span>
          </div>
          <span className="text-xs text-muted-foreground">
            Scrum Master: <span className="font-medium text-foreground">{state.scrumMaster}</span>
          </span>
          <span className="text-xs text-muted-foreground">
            Product Owner: <span className="font-medium text-foreground">{state.productOwner}</span>
          </span>
        </div>
        <ScrumTeamEditor team={state.team} onSave={onSetTeam} />
      </div>

      {/* Definition of Done - the team's quality bar for the Increment, editable. Work is Done
          when it meets it; the Review is not a sign-off. */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">Definition of Done</span>
          <div className="flex flex-wrap gap-1.5">
            {state.definitionOfDone.map((c) => (
              <span key={c.id} className="rounded-full border border-border bg-background px-2 py-0.5 text-[11px] text-muted-foreground">{c.label}</span>
            ))}
          </div>
        </div>
        <ScrumDodEditor dod={state.definitionOfDone} onSave={onSetDod} />
      </div>

      {/* Sprint length - a real cadence choice. Two weeks is the common default.
          The Sprint is the container: Planning, the Daily Scrums, Review and Retro
          all happen inside it, so not every working day is a development day. */}
      {/* The Sprint's length is a fixed cadence, agreed before the first Sprint and changed only at
          a Retrospective. Planning reports it; it does not choose it, because sizing the box to the
          work is backwards. See docs/SCRUM_MODEL.md. */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/30 px-4 py-2.5">
        <span className="text-sm font-semibold">Sprint length</span>
        <span className="rounded-md border border-border bg-background px-3 py-1.5 text-sm font-medium">{lengthOpt?.label ?? `${length} days`}</span>
        {lengthOpt && (
          <span className="text-xs text-muted-foreground">
            {lengthOpt.workingDays} working days - <span className="font-medium text-foreground">{lengthOpt.devDays} for development</span>; the events take the rest.
            Fixed for every Sprint - change it at a Retrospective if the cadence itself is wrong.
          </span>
        )}
      </div>

      {/* Who you're serving - their agendas conflict, so choose what to deliver. */}
      <StakeholderPanel state={state} />

      {state.improvements.length > 0 && (
        <p className="text-xs text-muted-foreground">
          <span className="font-semibold uppercase tracking-wide">Trying this Sprint</span> · {state.improvements[state.improvements.length - 1]}
        </p>
      )}

      {/* Sprint Planning's three topics, in the Guide's order (3 December 2026): why is this Sprint
          valuable, what can be Done, and how will the chosen work get done. One at a time. */}
      <nav aria-label="Sprint Planning topics" className="flex flex-wrap gap-2">
        {TOPICS.map((t, i) => (
          <button key={t.id} type="button" onClick={() => reachable(t.id) && setTopic(t.id)} disabled={!reachable(t.id)}
            aria-current={topic === t.id ? 'step' : undefined}
            className={cn('rounded-full border px-3 py-1 text-xs font-semibold transition-colors disabled:opacity-50',
              topic === t.id ? 'border-primary bg-primary/10 text-foreground' : 'border-border text-muted-foreground hover:bg-muted')}>
            Topic {i + 1}: {t.title}
          </button>
        ))}
      </nav>

      {topic === 'why' && (
        <section className="space-y-3 rounded-lg border border-border p-4" aria-labelledby="topic-why">
          <h2 id="topic-why" className="text-lg font-semibold">Topic One: Why is this Sprint valuable?</h2>
          <div className="space-y-1.5">
            <Hat who="Product Owner" />
            <p className="text-sm text-muted-foreground">
              <Terms text="The Product Owner proposes how the product could increase its value this Sprint. The Product Backlog is ordered toward the Product Goal; the top of it now:" />
            </p>
            <ol className="flex flex-wrap gap-1.5 text-xs">
              {available.slice(0, 4).map((x) => (
                <li key={x.id} className="rounded-full border border-border bg-muted/40 px-2.5 py-0.5">{x.title}</li>
              ))}
            </ol>
            {proposals.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-sm text-muted-foreground">
                  <Terms text="The Product Owner proposes these Sprint Goals, each resting on items near the top. Take one as a draft, change it, or write your own." />
                </p>
                <ul className="grid gap-1.5 sm:grid-cols-3">
                  {proposals.map((p) => (
                    <li key={p.goal}>
                      <button type="button" data-proposal onClick={() => takeProposal(p)}
                        className={cn('h-full w-full rounded-lg border px-3 py-2 text-left transition-colors hover:bg-muted',
                          goal === p.goal ? 'border-primary bg-primary/5' : 'border-border')}>
                        <span className="block text-sm font-medium leading-snug">{p.goal}</span>
                        <span className="mt-1 block text-[11px] leading-snug text-muted-foreground">
                          {p.stories.map((x) => x.title).join('; ')}
                        </span>
                        <span className="mt-1 block font-mono text-[11px] text-muted-foreground">
                          {p.points} pts{p.unsized > 0 && ` + ${p.unsized} to size`}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Hat who="Scrum Team" />
              {/* The zoo game's wizard (src/lib/scrum/sprintGoalWording.ts): it rewords what the team
                  wrote and says what it changed. It does not write a Goal for them. */}
              <Button size="sm" variant="outline" onClick={rewordIt} disabled={!goal.trim()}>
                <Wand2 className="mr-1 h-3.5 w-3.5" /> Reword it for me
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              <Terms text={`Define the Sprint Goal together, in your own words: one outcome for this Sprint, and why it matters to ${audience}. Draft it, then use the wizard to sharpen it.`} />
            </p>
            <textarea id="sprint-goal" value={goal} onChange={(e) => { setGoal(e.target.value); setReworded(null); }} rows={2}
              aria-label="Sprint Goal, in your words" placeholder="One outcome for this Sprint"
              className="w-full resize-none rounded-lg border-2 border-primary/40 bg-background px-3 py-2 text-base font-medium leading-snug outline-none focus:border-primary" />
            {reworded && <p className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs"><span className="font-semibold">Reworded.</span> {reworded}</p>}
            <p className="text-[11px] text-muted-foreground">
              Funding: <strong>{state.funding}</strong>. This Sprint costs {SPRINT_COST}. The stakeholders pay {GOAL_PAY} if the Goal is met: most ({Math.round(GOAL_SHARE * 100)}%) of the value of the items you select for it is Done.
            </p>
          </div>
          <div className="flex justify-end">
            <Button disabled={!whyDone} onClick={() => setTopic('what')}>Next: what can be Done?</Button>
          </div>
        </section>
      )}

      {topic === 'what' && (
        <section className="space-y-3 rounded-lg border border-border p-4" aria-labelledby="topic-what">
          <h2 id="topic-what" className="text-lg font-semibold">Topic Two: What can be Done this Sprint?</h2>
          <p className="text-sm"><span className="font-semibold">Sprint Goal:</span> {goal}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Hat who="Developers" />
            <span className="text-xs text-muted-foreground"><Terms text="Select the items you believe will meet the Sprint Goal, through discussion with the Product Owner. Other work can come too. You can refine an item here to make it ready: Scrum allows it, and a well-refined Product Backlog rarely needs it." /></span>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">Product Backlog <span className="font-normal text-muted-foreground">({remaining.length})</span></h3>
              <p className="text-[11px] text-muted-foreground">Ordered by the Product Owner. In this game, items over {REFINE_MAX} points are too big for one Sprint.{proposed.size > 0 && ' Ringed: the items the Product Owner proposed for this Goal.'}</p>
              <div className="space-y-1.5">
                {remaining.length === 0 && <p className="text-xs text-muted-foreground/60">Everything is in the Sprint.</p>}
                {remaining.map((s, idx) => (
                  <div key={s.id} className="flex items-stretch gap-1">
                    <div className="flex flex-col justify-center">
                      <button type="button" aria-label={`Move ${s.title} up`} disabled={idx === 0} onClick={() => onMoveStory(s.id, 'up')}
                        className="flex h-4 w-5 items-center justify-center rounded text-muted-foreground hover:bg-muted disabled:opacity-30"><ChevronUp className="h-3.5 w-3.5" /></button>
                      <button type="button" aria-label={`Move ${s.title} down`} disabled={idx === remaining.length - 1} onClick={() => onMoveStory(s.id, 'down')}
                        className="flex h-4 w-5 items-center justify-center rounded text-muted-foreground hover:bg-muted disabled:opacity-30"><ChevronDown className="h-3.5 w-3.5" /></button>
                    </div>
                    <div data-proposed={isProposed(s.id) || undefined} className={cn('flex-1 rounded-md', isProposed(s.id) && 'ring-2 ring-primary/50')}>
                      {storyReady(s) ? (
                        <Row s={s} action="add" />
                      ) : !s.estimated ? (
                        <PlanningPoker state={state} story={s} onEstimate={onEstimate} compact />
                      ) : (
                        <button type="button" onClick={() => onSplitStory(s.id)} disabled={!isSplittable(s.points)}
                          className="flex w-full items-center gap-2 rounded-md border border-dashed border-amber-300 bg-amber-50/60 px-2.5 py-1.5 text-left text-sm hover:bg-amber-100 disabled:opacity-60 dark:border-amber-800/50 dark:bg-amber-950/30">
                          <Scissors className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                          <span className="min-w-0 flex-1 line-clamp-2 leading-snug text-muted-foreground">{s.title}</span>
                          <span className="text-[10px] font-medium text-amber-700">too big: split it</span>
                          <span className="shrink-0 font-mono text-xs">{s.points} pts</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
            <section className="space-y-2">
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-semibold">Sprint Backlog <span className="font-normal text-muted-foreground">({chosen.length})</span></h3>
                <span className={cn('text-xs font-mono', over ? 'text-destructive' : 'text-muted-foreground')}>{committed} / {capacity} pts</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div className={cn('h-full rounded-full', over ? 'bg-destructive' : 'bg-primary')} style={{ width: `${Math.min(100, capacity ? (committed / capacity) * 100 : 0)}%` }} />
              </div>
              <div className="space-y-1.5">
                {chosen.length === 0 && <p className="text-xs text-muted-foreground/60">Add items from the Product Backlog.</p>}
                {chosen.map((s) => {
                  const forGoal = !notForGoal.has(s.id);
                  return (
                    <div key={s.id} className="flex items-center gap-1.5">
                      <div data-proposed={isProposed(s.id) || undefined} className={cn('min-w-0 flex-1 rounded-md', isProposed(s.id) && 'ring-2 ring-primary/50')}><Row s={s} action="remove" /></div>
                      <button type="button" aria-pressed={forGoal} title="Does this item serve the Sprint Goal?"
                        onClick={() => setNotForGoal((prev) => { const n = new Set(prev); if (forGoal) n.add(s.id); else n.delete(s.id); return n; })}
                        className={cn('shrink-0 rounded-md border px-2 py-1.5 text-[11px] font-medium', forGoal ? 'border-primary bg-primary/10 text-foreground' : 'border-border text-muted-foreground')}>
                        {forGoal ? 'For the Goal' : 'Not for the Goal'}
                      </button>
                    </div>
                  );
                })}
                {chosen.length > 0 && (
                  <p className="text-[11px] text-muted-foreground">
                    Toward the Sprint Goal: <strong>{totalPoints(goalItems)} pts</strong> in {goalItems.length} {goalItems.length === 1 ? 'item' : 'items'}.
                    {goalItems.length === 0 && ' Select at least one item that serves the Goal.'}
                  </p>
                )}
              </div>
              {over && (
                <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-1.5 text-xs text-destructive">
                  You&apos;re forecasting <strong>{committed} pts</strong> against a capacity of ~{capacity}. Teams that forecast beyond what they can do tend to miss the Sprint Goal and carry unfinished work.
                </p>
              )}
              <p className="text-[11px] text-muted-foreground">
                {state.velocity.length
                  ? `Capacity is your average velocity over ${state.velocity.length} Sprint${state.velocity.length > 1 ? 's' : ''} (velocity is not Scrum, but many agile teams use it).`
                  : `No velocity yet: this is a first-Sprint guess for ${state.team.length} Developers over ${length} development days.`}
              </p>
            </section>
          </div>
          {over && <LearningTip point={learningFor('over-forecast')} />}
          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setTopic('why')}>Back</Button>
            <Button disabled={!canStart} onClick={() => setTopic('how')}>Next: how will it get done?</Button>
          </div>
        </section>
      )}

      {topic === 'how' && (
        <section className="space-y-3 rounded-lg border border-border p-4" aria-labelledby="topic-how">
          <h2 id="topic-how" className="text-lg font-semibold">Topic Three: How will the chosen work get done?</h2>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Hat who="Developers" />
              <span className="text-xs text-muted-foreground">
                <Terms text="Each item says what is needed; under it is what you will add to meet it. Plan the order you will work in, and who works on each item. Most teams start one or two items, finish them, then start the next. A Developer can work on several items over the Sprint." />
              </span>
            </div>
            <Button size="sm" variant="outline" onClick={planForUs}><Wand2 className="mr-1 h-3.5 w-3.5" /> Plan it for us</Button>
          </div>
          <ol className="space-y-2" aria-label="The order you will work in">
            {ordered.map((s, idx) => (
              <li key={s.id} className="flex items-stretch gap-1.5 rounded-md border border-border bg-card p-2">
                <div className="flex flex-col items-center justify-center">
                  <button type="button" aria-label={`Work on ${s.title} sooner`} disabled={idx === 0} onClick={() => move(s.id, -1)}
                    className="flex h-4 w-5 items-center justify-center rounded text-muted-foreground hover:bg-muted disabled:opacity-30"><ChevronUp className="h-3.5 w-3.5" /></button>
                  <span className="font-mono text-[11px] font-semibold text-muted-foreground">{idx + 1}</span>
                  <button type="button" aria-label={`Work on ${s.title} later`} disabled={idx === ordered.length - 1} onClick={() => move(s.id, 1)}
                    className="flex h-4 w-5 items-center justify-center rounded text-muted-foreground hover:bg-muted disabled:opacity-30"><ChevronDown className="h-3.5 w-3.5" /></button>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="line-clamp-2 min-w-0 font-medium leading-snug">{s.title}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      {dayOne.has(s.id) && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">Day one</span>}
                      {!notForGoal.has(s.id) && <span className="text-[10px] text-muted-foreground">For the Goal</span>}
                      <span className="font-mono text-xs text-muted-foreground">{s.points} pts</span>
                    </span>
                  </div>
                  {/* The item is the need; this is what the Developers add to meet it (6 December 2026). */}
                  {howOf(state, s) && (
                    <p className="mt-1 text-xs leading-snug" data-how={s.id}>
                      <span className="font-medium">How: </span>
                      <span className="text-muted-foreground">{howOf(state, s)}</span>
                      {partNames(s).length > 0 && <span className="ml-1 whitespace-nowrap rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium">Adds: {partNames(s).join(' and ')}</span>}
                    </p>
                  )}
                  <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label={`Who works on ${s.title}`}>
                    {state.team.map((d, i) => {
                      const on = (people[s.id] ?? []).includes(d.id);
                      return (
                        <button key={d.id} type="button" aria-pressed={on} onClick={() => togglePerson(s.id, d.id)}
                          className={cn('flex items-center gap-1 rounded-full border py-0.5 pl-0.5 pr-2 text-xs', on ? 'border-primary bg-primary/10 font-medium' : 'border-border text-muted-foreground')}>
                          <span className={cn('flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white', devColor(i))}>{d.initials}</span>{d.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </li>
            ))}
          </ol>
          {/* Each Developer's own sequence, so it is plain that one person works on several items. */}
          {Object.values(people).some((p) => p.length > 0) && (
            <div className="rounded-md border border-border bg-muted/30 px-3 py-2">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Who does what, in order</div>
              <ul className="mt-1 space-y-0.5 text-xs">
                {state.team.map((d) => {
                  const items = plannedFor(d.id);
                  return <li key={d.id}><span className="font-medium">{d.name}:</span> {items.length ? items.map((x) => x.title).join(' → ') : <span className="text-muted-foreground">not planned yet</span>}</li>;
                })}
              </ul>
              <p className="mt-1 text-[11px] text-muted-foreground">On the board you pull each card into Doing and put the people on it, with this plan as your guide. When it is finished, move it to Done and pull the next one.</p>
            </div>
          )}
          {dayOne.size > 2 && (
            <p className="rounded-md border border-amber-400/60 bg-amber-500/[0.06] px-3 py-1.5 text-xs">
              This starts {dayOne.size} items on day one. Starting everything at once tends to finish nothing until late: most teams start one or two, finish, then start the next.
            </p>
          )}
          <p className="text-[11px] text-muted-foreground">
            The Sprint Goal, the items selected and this plan together are the Sprint Backlog. The plan is the Developers&apos; and can change every day.
          </p>
          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setTopic('what')}>Back</Button>
            <Button size="lg" disabled={!canStart}
              onClick={() => onCommit(goal, ordered.map((x) => x.id), length, goalItems.map((x) => x.id), people)}>
              Start Sprint {sprintNumber}
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
