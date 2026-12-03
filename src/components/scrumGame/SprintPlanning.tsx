import { useState } from 'react';
import type { ScrumState, Story, Developer, Criterion } from './types';
import { availableStories, goalOptions } from './engine';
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
  onCommit: (goal: string, storyIds: string[], length: number, goalTag?: string, startWith?: Record<string, string>) => void;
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
  const [goalTag, setGoalTag] = useState<string | null>(null);
  const [reworded, setReworded] = useState<string | null>(null);
  const [topic, setTopic] = useState<'why' | 'what' | 'how'>('why');
  const [startWith, setStartWith] = useState<Record<string, string>>({});
  const options = goalOptions(state);
  const theme = getTheme(state.theme.id);
  const audience = theme.audience ?? 'customers';
  const outcome = (theme.tagOutcomes[goalTag ?? ''] ?? 'we move closer to the Product Goal');
  // Topic one's wizard, shared with the zoo game. Nothing written: a first draft that names the
  // outcome, never one item, because a Goal named after an item caps the Sprint at that item (Al,
  // 3 December 2026: "too specific... restricts to a particular PBI"). Something written: their
  // words, reworded, and why.
  const wordIt = () => {
    if (!goal.trim()) {
      setGoal(rewordGoal(`that ${outcome}`, outcome, audience).goal);
      setReworded(null);
      return;
    }
    const out = rewordGoal(goal, outcome, audience);
    setGoal(out.goal);
    setReworded(out.note);
  };
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const length = state.sprintLength; // development days - the agreed cadence, not a choice made here
  const lengthOpt = SPRINT_LENGTH_OPTIONS.find((o) => o.devDays === length);

  const available = availableStories(state);
  const chosen = available.filter((s) => selected.has(s.id));
  const remaining = available.filter((s) => !selected.has(s.id));
  const committed = totalPoints(chosen);
  const capacity = sprintCapacity(state.velocity, state.team.length, length);
  const over = committed > capacity;
  const whyDone = !!goalTag && goal.trim().length > 0;
  const canStart = whyDone && chosen.length > 0;
  const TOPICS = [
    { id: 'why' as const, title: 'Why?' },
    { id: 'what' as const, title: 'What?' },
    { id: 'how' as const, title: 'How?' },
  ];
  const reachable = (t: 'why' | 'what' | 'how') => t === 'why' || (t === 'what' && whyDone) || (t === 'how' && canStart);
  // The Sprint Backlog in the order the Developers would pull it: the Goal's items first.
  const aimed = (x: Story) => (goalTag && (x.tags ?? []).includes(goalTag) ? 0 : 1);
  const ordered = [...chosen].sort((x, y) => aimed(x) - aimed(y));
  // "Plan day one for us": people shared across the chosen items by size, the Goal's items first,
  // at least one on each while there are people to go round.
  const planForUs = () => {
    const plan: Record<string, string> = {};
    const total = ordered.reduce((n, x) => n + x.points, 0) || 1;
    const team = state.team;
    let i = 0;
    for (const item of ordered) {
      const share = Math.max(1, Math.round((item.points / total) * team.length));
      for (let k = 0; k < share && i < team.length; k++) plan[team[i++].id] = item.id;
    }
    while (i < team.length && ordered.length) plan[team[i++].id] = ordered[0].id;
    setStartWith(plan);
  };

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
      <span className="flex-1 truncate">{s.title}</span>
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
            <p className="text-sm text-muted-foreground"><Terms text="Propose how the product could increase its value this Sprint. Which outcome?" /></p>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Sprint Goal">
              {options.map((o) => (
                <button key={o.tag} type="button" role="radio" aria-checked={goalTag === o.tag}
                  onClick={() => { setGoalTag(o.tag); setReworded(null); }}
                  className={cn('rounded-md border px-3 py-1.5 text-left text-sm transition-colors',
                    goalTag === o.tag ? 'border-primary bg-primary/10 font-medium' : 'border-border hover:bg-muted')}>
                  {o.outcome}
                  <span className="ml-1.5 text-[11px] font-normal text-muted-foreground">{o.items} {o.items === 1 ? 'item' : 'items'} in the Product Backlog{o.points > 0 ? ` · ${o.points} pts sized so far` : ''}</span>
                </button>
              ))}
            </div>
          </div>
          {goalTag && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Hat who="Scrum Team" />
                {/* The zoo game's wizard (src/lib/scrum/sprintGoalWording.ts): with nothing written it
                    drafts a Goal; with something written it rewords yours and says what it changed. */}
                <Button size="sm" variant="outline" onClick={wordIt}>
                  <Wand2 className="mr-1 h-3.5 w-3.5" /> {goal.trim() ? 'Reword it for me' : 'Word it for me'}
                </Button>
              </div>
              <p className="text-sm text-muted-foreground"><Terms text={`Define the Sprint Goal together: one outcome, and why it matters to ${audience}.`} /></p>
              <textarea id="sprint-goal" value={goal} onChange={(e) => { setGoal(e.target.value); setReworded(null); }} rows={2}
                aria-label="Sprint Goal, in your words" placeholder="One outcome for this Sprint"
                className="w-full resize-none rounded-lg border-2 border-primary/40 bg-background px-3 py-2 text-base font-medium leading-snug outline-none focus:border-primary" />
              {reworded && <p className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs"><span className="font-semibold">Reworded.</span> {reworded}</p>}
              <p className="text-[11px] text-muted-foreground">
                Funding: <strong>{state.funding}</strong>. This Sprint costs {SPRINT_COST}. The stakeholders pay {GOAL_PAY} if the Goal is met: most ({Math.round(GOAL_SHARE * 100)}%) of the value you forecast toward it is Done.
              </p>
            </div>
          )}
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
            <span className="text-xs text-muted-foreground"><Terms text="Select the items, through discussion with the Product Owner. You can refine an item here to make it ready: Scrum allows it, and a well-refined Product Backlog rarely needs it." /></span>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">Product Backlog <span className="font-normal text-muted-foreground">({remaining.length})</span></h3>
              <p className="text-[11px] text-muted-foreground">Ordered by the Product Owner. In this game, items over {REFINE_MAX} points are too big for one Sprint.</p>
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
                    <div className="flex-1">
                      {storyReady(s) ? (
                        <Row s={s} action="add" />
                      ) : !s.estimated ? (
                        <PlanningPoker state={state} story={s} onEstimate={onEstimate} compact />
                      ) : (
                        <button type="button" onClick={() => onSplitStory(s.id)} disabled={!isSplittable(s.points)}
                          className="flex w-full items-center gap-2 rounded-md border border-dashed border-amber-300 bg-amber-50/60 px-2.5 py-1.5 text-left text-sm hover:bg-amber-100 disabled:opacity-60 dark:border-amber-800/50 dark:bg-amber-950/30">
                          <Scissors className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                          <span className="flex-1 truncate text-muted-foreground">{s.title}</span>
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
                {chosen.map((s) => <Row key={s.id} s={s} action="remove" />)}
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
            <Button disabled={chosen.length === 0} onClick={() => setTopic('how')}>Next: how will it get done?</Button>
          </div>
        </section>
      )}

      {topic === 'how' && (
        <section className="space-y-3 rounded-lg border border-border p-4" aria-labelledby="topic-how">
          <h2 id="topic-how" className="text-lg font-semibold">Topic Three: How will the chosen work get done?</h2>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Hat who="Developers" />
              <span className="text-xs text-muted-foreground"><Terms text="How is the Developers' call alone. Who starts on what on day one? Tap people onto items. You can move them every day." /></span>
            </div>
            <Button size="sm" variant="outline" onClick={planForUs}><Wand2 className="mr-1 h-3.5 w-3.5" /> Plan day one for us</Button>
          </div>
          <div className="space-y-2">
            {ordered.map((s) => (
              <div key={s.id} className="rounded-md border border-border bg-card p-2">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate font-medium">{s.title}</span>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">{s.points} pts</span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label={`Who starts on ${s.title}`}>
                  {state.team.map((d, i) => {
                    const on = startWith[d.id] === s.id;
                    return (
                      <button key={d.id} type="button" aria-pressed={on}
                        onClick={() => setStartWith((m) => { const n = { ...m }; if (on) delete n[d.id]; else n[d.id] = s.id; return n; })}
                        className={cn('flex items-center gap-1 rounded-full border py-0.5 pl-0.5 pr-2 text-xs', on ? 'border-primary bg-primary/10 font-medium' : 'border-border text-muted-foreground')}>
                        <span className={cn('flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white', devColor(i))}>{d.initials}</span>{d.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground">
            The Sprint Goal, the items selected and this plan together are the Sprint Backlog.
            {Object.keys(startWith).length === 0 && ' Nobody is starting on anything yet.'}
          </p>
          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setTopic('what')}>Back</Button>
            <Button size="lg" disabled={!canStart} onClick={() => onCommit(goal, [...selected], length, goalTag ?? undefined, startWith)}>
              Start Sprint {sprintNumber}
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
