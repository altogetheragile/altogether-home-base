import type { ScrumState, Sprint, Story, Developer, Impediment, ChangeRequest, DayMove } from './types';
import {
  SPRINT_SEED, totalPoints, totalValue, improvementBonus,
  IMPEDIMENT_CHANCE, IMPEDIMENTS, IMPEDIMENT_EFFECT, BLOCKER_RESOLVE_DAYS,
  CHANGE_REQUEST_CHANCE, CHANGE_REQUESTS, PRODUCT_GOAL_THRESHOLD,
  SPLIT_MAP, isSplittable, REFINE_COST, FIBONACCI, nearestFib,
  SPRINT_COST, GOAL_PAY, GOAL_SHARE, MOOD_SWING, EXPECTED_ROLL, storyReady,
} from './config';
import { ACTIVE_THEME, getTheme } from './theme';

/** The full theme in play, resolved from the state's theme id - the engine reads a
 *  theme's data (stakeholders, events), never a hard-coded one. */
const themeOf = (state: ScrumState) => getTheme(state.theme.id);

/** Clamp a meter to 0-100. */
const clampMeter = (n: number): number => Math.max(0, Math.min(100, n));

/** How each stakeholder's satisfaction shifts after a Sprint: it rises with the
 *  value of the Increment weighted by their agenda (tagWeights), and decays if
 *  nothing on their agenda shipped. Conflicting weights are the prioritisation
 *  tension the Product Owner navigates. */
export function nextSatisfaction(state: ScrumState, sprintNumber: number): Record<string, number> {
  const increment = incrementStories(state, sprintNumber);
  const next: Record<string, number> = { ...state.satisfaction };
  for (const sh of themeOf(state).stakeholders) {
    let gain = 0;
    for (const story of increment) {
      for (const tag of story.tags ?? []) gain += story.value * (sh.tagWeights[tag] ?? 0);
    }
    const delta = gain > 0 ? Math.round(gain) : -sh.neglectDecay;
    next[sh.id] = clampMeter((next[sh.id] ?? 50) + delta);
  }
  return next;
}

// ============= Planning =============

/** Commit the planned stories into a new Sprint and open it for play. The chosen
 *  stories move from the Product Backlog onto the Sprint board (status 'todo',
 *  tagged with the Sprint number); the Sprint Goal is set. Pure and deterministic. */
/** Agree how long a Sprint runs. A fixed-length container is the heartbeat, so this is settled
 *  before the first Sprint and after that only at a Retrospective, applying to the next Sprint.
 *  Never during Sprint Planning: sizing the box to the work is backwards. See docs/SCRUM_MODEL.md. */
export function setSprintLength(state: ScrumState, devDays: number): ScrumState {
  // Setting up means the initial refinement, before any Sprint has run - not Sprint Planning, which
  // happens before the first Sprint too but must never choose the cadence.
  const settingUp = (state.phase === 'intro' || state.phase === 'refine') && state.sprints.length === 0 && !state.currentSprint;
  if (!settingUp && state.phase !== 'retro') return state;
  return { ...state, sprintLength: Math.max(1, Math.round(devDays)) };
}

export function planSprint(state: ScrumState, goal: string, storyIds: string[], devDays = state.sprintLength, goalItemIds?: string[], people: Record<string, string[]> = {}): ScrumState {
  const number = (state.currentSprint?.number ?? state.sprints.length) + 1;
  const committed = new Set(storyIds);
  const productBacklog: Story[] = state.productBacklog.map((s) =>
    committed.has(s.id) ? { ...s, status: 'todo', sprintNumber: number, effortRemaining: s.trueEffort } : s,
  );
  const startPoints = totalPoints(productBacklog.filter((s) => committed.has(s.id)));
  const sprint: Sprint = {
    number,
    goal: goal.trim(),
    length: Math.ceil(devDays), // the last slot is a half day when devDays is fractional
    devDays,
    day: 1,
    committedStoryIds: storyIds,
    forecastPoints: startPoints,
    goalItemIds,
    plannedPeople: Object.keys(people).length > 0 ? people : undefined,
    status: 'active',
    burndown: [startPoints], // day 0: the full commitment
    impedimentsHit: 0,
    impedimentsIgnored: 0,
    refinementLoad: 0,
  };
  const changeRequest = generateChangeRequest(number, sprint.length);
  // A new Sprint starts with everyone on the bench and day 1's impediment (if any)
  // waiting at the Daily Scrum. Remember the chosen length for the next Sprint.
  const planned: ScrumState = {
    ...state,
    phase: 'sprint',
    currentSprint: sprint,
    productBacklog,
    assignments: {},
    sprintLength: devDays, // remember the chosen length for the next Sprint
    funding: state.funding - SPRINT_COST, // the organisation pays for the Sprint up front
    currentImpediment: generateImpediment(number, 1),
    changeRequest,
    // At most one mid-Sprint dilemma: an event card only if there's no change request.
    currentEvent: changeRequest ? null : generateEvent(number, sprint.length, themeOf(state).events.filter((e) => eventFits(productBacklog, e))),
    eventLesson: null,
    lastDay: null,
  };
  // Everything starts in To Do: the player pulls the first items into Doing and puts the people on
  // them; topic three's plan is shown on each card as a guide. Al, 4 December 2026: "Cards
  // should show in To Do and not be in Doing straight away. The user needs something to do."
  return planned;
}

/** An item the Developers have finished building that nobody has moved to Done yet. */
export const isBuilt = (x: Story): boolean => x.status === 'doing' && x.effortRemaining === 0;

/** The player moves a built item to Done: that is when it is Done (and the confetti). */
export function moveToDone(state: ScrumState, storyId: string): ScrumState {
  const item = state.productBacklog.find((x) => x.id === storyId);
  if (!item || !isBuilt(item)) return state;
  const assignments = { ...state.assignments };
  for (const d of Object.keys(assignments)) if (assignments[d] === storyId) delete assignments[d];
  return {
    ...state,
    assignments,
    productBacklog: state.productBacklog.map((x) => (x.id === storyId ? { ...x, status: 'done' as const } : x)),
    doneOrder: [...(state.doneOrder ?? []), storyId],
  };
}

/** Everything built moves to Done: the Review, and a team playing on fast-forward, do not leave
 *  finished work sitting in Doing. */
export const moveAllBuiltToDone = (state: ScrumState): ScrumState =>
  state.productBacklog.filter(isBuilt).reduce((st, x) => moveToDone(st, x.id), state);

/** Whether an item serves the Sprint Goal: one the team selected for it, or any item when the team
 *  named none. */
export const servesGoal = (sprint: Sprint, x: Story): boolean => !sprint.goalItemIds || sprint.goalItemIds.includes(x.id);

/** A Developer's next item in topic three's plan: the first unfinished one, in the order the team
 *  will work, that they are planned onto. */
export function nextPlannedFor(state: ScrumState, devId: string): string | undefined {
  const sprint = state.currentSprint;
  if (!sprint?.plannedPeople) return undefined;
  const open = new Set(state.productBacklog.filter((x) => x.sprintNumber === sprint.number && (x.status === 'todo' || x.status === 'doing')).map((x) => x.id));
  return sprint.committedStoryIds.find((id) => open.has(id) && (sprint.plannedPeople![id] ?? []).includes(devId));
}

/** "Plan it for us": the way most teams work, start, finish, start, finish. The Developers form
 *  two small groups (one, if there are fewer than four), so no more than two items are in progress,
 *  and each next item in the order goes to the group that will be free first. A Developer can work
 *  on several items over the Sprint. */
export function suggestPlan(team: Developer[], ordered: Story[]): Record<string, string[]> {
  if (team.length === 0) return {};
  const half = team.length >= 4 ? Math.ceil(team.length / 2) : team.length;
  const groups = [team.slice(0, half), team.slice(half)].filter((g) => g.length > 0);
  const busy = groups.map(() => 0); // points per person queued for each group
  const plan: Record<string, string[]> = {};
  for (const item of ordered) {
    const g = busy.indexOf(Math.min(...busy));
    plan[item.id] = groups[g].map((d) => d.id);
    busy[g] += item.points / groups[g].length;
  }
  return plan;
}

/** The stories committed to a given Sprint (the Sprint Backlog). */
export const sprintStories = (state: ScrumState, sprintNumber: number): Story[] =>
  state.productBacklog.filter((s) => s.sprintNumber === sprintNumber);

/** The stories still available to plan (not yet pulled into any Sprint). */
export const availableStories = (state: ScrumState): Story[] =>
  state.productBacklog.filter((s) => s.status === 'backlog');

/** Reorder the Product Backlog - the Product Owner's job. Moves a still-unplanned
 *  story one place up or down among the other unplanned items (stories already in
 *  a Sprint keep their place), so ordering by value/priority is a real choice that
 *  drives what planning pulls first. */
export function moveBacklogStory(state: ScrumState, storyId: string, dir: 'up' | 'down'): ScrumState {
  const arr = [...state.productBacklog];
  const i = arr.findIndex((s) => s.id === storyId);
  if (i < 0 || arr[i].status !== 'backlog') return state;
  const step = dir === 'up' ? -1 : 1;
  let j = i + step;
  while (j >= 0 && j < arr.length && arr[j].status !== 'backlog') j += step; // skip non-backlog neighbours
  if (j < 0 || j >= arr.length) return state;
  [arr[i], arr[j]] = [arr[j], arr[i]];
  return { ...state, productBacklog: arr };
}

/** How an item's need is met: what the Developers add. A game saved before items carried this
 *  finds it in the theme, by the item's id (a split half by its parent's id and its letter). */
export function howOf(state: ScrumState, s: Story): string | undefined {
  if (s.how) return s.how;
  const items = getTheme(state.theme.id).items;
  const whole = items.find((i) => i.id === s.id);
  if (whole) return whole.how;
  const m = /^(.+)([ab])$/.exec(s.id);
  const parent = m && items.find((i) => i.id === m[1]);
  return parent?.splits?.[m![2] === 'a' ? 0 : 1]?.how;
}

/** Product Backlog Refinement: split a too-big, still-in-the-Backlog item into two
 *  smaller items in its place. Decomposition is the core refinement skill - small
 *  items are Ready and flow; big ones tend not to finish. Points split per the
 *  SPLIT_MAP; value splits proportionally so the total value is preserved.
 *
 *  When a Sprint is running, the split is refinement done mid-Sprint, so it charges
 *  the team a little effort (REFINE_COST) against the next Run Day - real work takes
 *  real time. In the dedicated Refinement step between Sprints there is no running
 *  Sprint, so it is free. */
export function splitStory(state: ScrumState, storyId: string): ScrumState {
  const i = state.productBacklog.findIndex((s) => s.id === storyId);
  if (i < 0) return state;
  const s = state.productBacklog[i];
  if (s.status !== 'backlog' || !isSplittable(s.points)) return state;
  const [pa, pb] = SPLIT_MAP[s.points];
  const va = Math.round((s.value * pa) / s.points);
  // The real work splits in the same proportion as the estimate (they match for an
  // accurately-sized item), so an inaccurate estimate carries its inaccuracy down.
  const ta = Math.round((s.trueEffort * pa) / s.points);
  // Each half is named for what it achieves, from the theme. An item with no named halves (one that
  // is already a half) falls back to numbering.
  const half = (n: 0 | 1): Pick<Story, 'title' | 'visualKey' | 'splits' | 'how'> => {
    const named = s.splits?.[n];
    // A named half says what it adds; the whole item's sentence would claim the other half's work too.
    return { title: named?.name ?? `${s.title} (${n + 1})`, visualKey: named?.visualKey ?? s.visualKey, splits: undefined, how: named ? named.how : s.how };
  };
  const parts: Story[] = [
    { ...s, ...half(0), id: `${s.id}a`, points: pa, value: va, trueEffort: ta, estimated: true, effortRemaining: ta },
    { ...s, ...half(1), id: `${s.id}b`, points: pb, value: s.value - va, trueEffort: s.trueEffort - ta, estimated: true, effortRemaining: s.trueEffort - ta },
  ];
  const productBacklog = [...state.productBacklog];
  productBacklog.splice(i, 1, ...parts);
  // Charge the refinement to the running Sprint (if any). Free otherwise.
  const sprint = state.currentSprint;
  const currentSprint = sprint && sprint.status === 'active'
    ? { ...sprint, refinementLoad: sprint.refinementLoad + REFINE_COST }
    : sprint;
  return { ...state, productBacklog, currentSprint };
}

// ============= Estimation (the Developers sizing the work) =============

/** A tiny string hash so a story's poker hand is deterministic from its id. */
const hashStr = (str: string): number => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

/** Planning poker: each Developer reveals a Fibonacci card for a story. Cards
 *  cluster around the item's real size but vary a little (people see complexity
 *  differently), so a spread invites the discussion that is the point of the
 *  exercise. Deterministic per (story, Developer). */
export function pokerHand(story: Story, team: Developer[]): { devId: string; card: number }[] {
  const baseIdx = FIBONACCI.indexOf(nearestFib(story.trueEffort));
  return team.map((d, i) => {
    const rng = mulberry32(SPRINT_SEED ^ hashStr(story.id) ^ ((i + 1) * 0x9e3779b1));
    const r = rng();
    const delta = r < 0.5 ? 0 : r < 0.75 ? -1 : 1; // most agree, some one step either way
    const idx = Math.max(0, Math.min(FIBONACCI.length - 1, baseIdx + delta));
    return { devId: d.id, card: FIBONACCI[idx] };
  });
}

/** The team's suggested estimate from a poker hand: the most-common card, breaking
 *  ties toward the larger (conservative) size. A starting point, not a verdict -
 *  the team commits the number it agrees on. */
export function estimateSuggestion(hand: { card: number }[]): number {
  const counts = new Map<number, number>();
  for (const { card } of hand) counts.set(card, (counts.get(card) ?? 0) + 1);
  let best = FIBONACCI[0];
  let bestN = -1;
  for (const [card, n] of counts) {
    if (n > bestN || (n === bestN && card > best)) { best = card; bestN = n; }
  }
  return best;
}

/** The Developers commit an estimate for a still-unsized Backlog item, making it
 *  sizeable and, if small enough, Ready. Estimation is a refinement activity; like
 *  splitting it is free before a Sprint runs and simply readies the item. */
export function estimateStory(state: ScrumState, storyId: string, points: number): ScrumState {
  const i = state.productBacklog.findIndex((s) => s.id === storyId);
  if (i < 0) return state;
  const s = state.productBacklog[i];
  if (s.status !== 'backlog' || s.estimated || !FIBONACCI.includes(points)) return state;
  const productBacklog = [...state.productBacklog];
  productBacklog[i] = { ...s, estimated: true, points, effortRemaining: s.trueEffort };
  return { ...state, productBacklog };
}

// ============= Execution =============

/** Small seeded RNG (mulberry32) so a Sprint's dice are deterministic. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One Developer's effort for a given Sprint day - a small die (1..2), keyed so
 *  it's deterministic per (sprint, day, Developer). Modest, so the timebox binds:
 *  a big story needs more than one person to finish inside a Sprint. */
export function devRoll(sprintNumber: number, day: number, devIndex: number): number {
  const rng = mulberry32(SPRINT_SEED ^ (sprintNumber * 977) ^ (day * 131) ^ ((devIndex + 1) * 6151));
  return Math.floor(rng() * 2) + 1; // 1..2
}

/** Whether a Sprint has run out of days. */
export const isSprintOver = (sprint: Sprint): boolean => sprint.day > sprint.length;

export interface SprintOutlook {
  /** Committed work still remaining (effort points). */
  remaining: number;
  /** Where an even burn-down would have it by now. */
  ideal: number;
  /** Days left in the timebox, including today. */
  daysLeft: number;
  status: 'ahead' | 'ontrack' | 'atrisk' | 'behind' | 'complete';
}

/** The Daily Scrum inspection: are the Developers on track for the Sprint Goal?
 *  Compares the COMMITTED work left against an even burn-down of the forecast (so
 *  extra work pulled in mid-Sprint doesn't distort the read). */
export function sprintOutlook(state: ScrumState): SprintOutlook | null {
  const sprint = state.currentSprint;
  if (!sprint) return null;
  const committed = new Set(sprint.committedStoryIds);
  const remaining = state.productBacklog
    .filter((s) => committed.has(s.id))
    .reduce((n, s) => n + s.effortRemaining, 0);
  const start = sprint.burndown[0] ?? remaining; // the forecast
  const daysDone = sprint.day - 1;
  const daysLeft = Math.max(0, sprint.length - daysDone);
  const ideal = Math.round((start * (sprint.length - daysDone)) / sprint.length);

  let status: SprintOutlook['status'];
  if (remaining === 0) status = 'complete';
  else if (daysLeft === 0) status = 'behind';
  else {
    const ratio = remaining / Math.max(1, ideal);
    status = ratio <= 0.9 ? 'ahead' : ratio <= 1.05 ? 'ontrack' : ratio <= 1.3 ? 'atrisk' : 'behind';
  }
  return { remaining, ideal, daysLeft, status };
}

// ============= Impediments (the Scrum Master's work) =============

/** Deterministically decide the impediment (if any) for a given Sprint day. */
export function generateImpediment(sprintNumber: number, day: number): Impediment | null {
  const rng = mulberry32(SPRINT_SEED ^ (sprintNumber * 4099) ^ (day * 263) ^ 0x9e3779b9);
  if (rng() >= IMPEDIMENT_CHANCE) return null;
  const def = IMPEDIMENTS[Math.floor(rng() * IMPEDIMENTS.length)];
  return {
    id: `imp-${sprintNumber}-${day}`,
    kind: def.kind,
    title: def.title,
    detail: def.detail,
    addressed: false,
    ...(def.kind === 'blocker' ? { daysToResolve: BLOCKER_RESOLVE_DAYS } : {}),
  };
}

/** The Scrum Master acts on today's impediment - reducing the day's hit and, for a
 *  blocker, advancing it toward being resolved. It still costs the mitigated
 *  amount; clearing does not make it free. */
export function clearImpediment(state: ScrumState): ScrumState {
  const imp = state.currentImpediment;
  if (!imp || imp.addressed) return state;
  return { ...state, currentImpediment: { ...imp, addressed: true } };
}

// ============= Change requests (the Product Owner adapting) =============

/** Deterministically decide the Product Owner's change request (if any) for a
 *  Sprint, and which day it surfaces on. */
export function generateChangeRequest(sprintNumber: number, length: number): ChangeRequest | null {
  const rng = mulberry32(SPRINT_SEED ^ (sprintNumber * 7919) ^ 0x51ed2701);
  if (rng() >= CHANGE_REQUEST_CHANCE) return null;
  const def = CHANGE_REQUESTS[Math.floor(rng() * CHANGE_REQUESTS.length)];
  const day = 2 + Math.floor(rng() * Math.max(1, length - 2)); // surfaces between day 2 and length-1
  return { id: `cr-${sprintNumber}`, title: def.title, detail: def.detail, points: def.points, value: def.value, visualKey: def.visualKey, day };
}

/** Whether a change request is live and has reached its day (so the team must decide). */
export const changeRequestDue = (state: ScrumState): boolean =>
  !!state.changeRequest && !!state.currentSprint && state.currentSprint.day >= state.changeRequest.day;

/** The team adapts: pull the Product Owner's change into the Sprint. Like other
 *  mid-Sprint work it joins the board (To Do) but NOT the original commitment, so
 *  the Sprint Goal and the forecast stay honest. */
export function acceptChange(state: ScrumState): ScrumState {
  const cr = state.changeRequest;
  const sprint = state.currentSprint;
  if (!cr || !sprint) return state;
  const story: Story = {
    id: cr.id, title: cr.title, points: cr.points, estimated: true, trueEffort: cr.points,
    value: cr.value, visualKey: cr.visualKey,
    status: 'todo', sprintNumber: sprint.number, effortRemaining: cr.points,
  };
  return { ...state, productBacklog: [...state.productBacklog, story], changeRequest: null };
}

/** The team protects the Sprint Goal: the change waits for a future Sprint. */
export function declineChange(state: ScrumState): ScrumState {
  return { ...state, changeRequest: null };
}

// ============= Event cards (mid-Sprint dilemmas) =============

/** Deterministically draw a mid-Sprint event card (or none) and its day, from the
 *  given theme's events (defaults to the booking theme's). */
export function generateEvent(sprintNumber: number, length: number, events = ACTIVE_THEME.events): { cardId: string; day: number } | null {
  if (events.length === 0) return null;
  const rng = mulberry32(SPRINT_SEED ^ (sprintNumber * 6971) ^ 0x2f9b2a3d);
  if (rng() >= 0.7) return null; // not every Sprint has one
  const card = events[Math.floor(rng() * events.length)];
  const day = 2 + Math.floor(rng() * Math.max(1, length - 2));
  return { cardId: card.id, day };
}

/** The event card in play right now (resolved from the state's theme), or null. */
export const currentEventCard = (state: ScrumState) =>
  state.currentEvent ? themeOf(state).events.find((e) => e.id === state.currentEvent!.cardId) ?? null : null;

/** Whether an event still makes sense: a card that asks to bring an item into the Sprint only fits
 *  while that item is still in the Product Backlog. Offering "Add the telemetry link this Sprint"
 *  when the team had already planned it was a question with no decision in it (3 December 2026). */
export function eventFits(backlog: Story[], card: { choices: { effects: { scopeInjection?: string } }[] }): boolean {
  return card.choices.every((c) => !c.effects.scopeInjection
    || backlog.some((x) => x.id === c.effects.scopeInjection && x.status === 'backlog'));
}

/** Whether an event card is live, has reached its day, and still makes sense (the team may have
 *  pulled its item in themselves since Planning). */
export const eventDue = (state: ScrumState): boolean => {
  const card = currentEventCard(state);
  return !!state.currentEvent && !!state.currentSprint && state.currentSprint.day >= state.currentEvent.day
    && !!card && eventFits(state.productBacklog, card);
};

/** Resolve the team's choice on the current event card: apply its effects (a
 *  satisfaction shift and/or a forced scope injection) and surface the lesson. */
export function chooseEvent(state: ScrumState, index: number): ScrumState {
  const card = currentEventCard(state);
  const choice = card?.choices[index];
  if (!choice) return state;
  let next: ScrumState = state;
  if (choice.effects.satisfaction) {
    const satisfaction = { ...next.satisfaction };
    for (const [id, d] of Object.entries(choice.effects.satisfaction)) {
      satisfaction[id] = clampMeter((satisfaction[id] ?? 50) + d);
    }
    next = { ...next, satisfaction };
  }
  if (choice.effects.scopeInjection) {
    // An item nobody has sized yet is sized by the Developers as it comes in: it used to arrive in
    // To Do at 0 points, adding work that the forecast and the burndown could not see.
    const id = choice.effects.scopeInjection;
    const item = next.productBacklog.find((x) => x.id === id);
    if (item && !item.estimated) next = estimateStory(next, id, estimateSuggestion(pokerHand(item, next.team)));
    next = addToSprint(next, id);
  }
  return { ...next, currentEvent: null, eventLesson: choice.lesson };
}

/** Move a story from To Do into Doing (the team starts it). */
export function startStory(state: ScrumState, storyId: string): ScrumState {
  const productBacklog = state.productBacklog.map((s) =>
    s.id === storyId && s.status === 'todo' ? { ...s, status: 'doing' as const } : s,
  );
  // Nobody joins it by itself: the player puts the people on, with topic three's plan shown on the
  // card as a guide (Al, 4 December 2026: "Devs are not automatically assigned").
  return { ...state, productBacklog };
}

// ============= The team: who works on what =============

/** Developers currently on the bench (assigned to nothing) - idle, doing no work. */
export const benchedDevs = (state: ScrumState): Developer[] =>
  state.team.filter((d) => !state.assignments[d.id]);

/** The Developers swarming a given story right now. */
export const devsOnStory = (state: ScrumState, storyId: string): Developer[] =>
  state.team.filter((d) => state.assignments[d.id] === storyId);

/** Assign a Developer to a story for the Sprint. Assigning to a To Do story pulls
 *  it into Doing (the team starts it). Many Developers on one story = a swarm,
 *  which finishes it fast; spread thin, everything crawls. */
export function assignDev(state: ScrumState, devId: string, storyId: string): ScrumState {
  const sprint = state.currentSprint;
  if (!sprint || !state.team.some((d) => d.id === devId)) return state;
  const story = state.productBacklog.find(
    (s) => s.id === storyId && s.sprintNumber === sprint.number && (s.status === 'todo' || s.status === 'doing'),
  );
  if (!story || isBuilt(story)) return state;
  const productBacklog = story.status === 'todo'
    ? state.productBacklog.map((s) => (s.id === storyId ? { ...s, status: 'doing' as const } : s))
    : state.productBacklog;
  return { ...state, productBacklog, assignments: { ...state.assignments, [devId]: storyId } };
}

/** Send a Developer back to the bench (frees them to be placed elsewhere). */
export function unassignDev(state: ScrumState, devId: string): ScrumState {
  if (!state.assignments[devId]) return state;
  const assignments = { ...state.assignments };
  delete assignments[devId];
  return { ...state, assignments };
}

/** Replace the Definition of Done (the team refining their quality bar). Empty
 *  lines are dropped and each criterion keeps a stable id. */
export function setDefinitionOfDone(state: ScrumState, dod: { id: string; label: string }[]): ScrumState {
  const cleaned = dod
    .map((c) => ({ id: c.id, label: c.label.trim() }))
    .filter((c) => c.label.length > 0);
  return { ...state, definitionOfDone: cleaned };
}

/** Replace the roster (team editor). Any assignments for removed Developers are
 *  dropped so nobody works a story who is no longer on the team. */
export function setTeam(state: ScrumState, team: Developer[]): ScrumState {
  const ids = new Set(team.map((d) => d.id));
  const assignments: Record<string, string> = {};
  for (const [devId, storyId] of Object.entries(state.assignments)) {
    if (ids.has(devId)) assignments[devId] = storyId;
  }
  return { ...state, team, assignments };
}

/** Pull an extra Product Backlog item into the running Sprint - the Developers
 *  renegotiating scope with the PO when they're ahead of the forecast. The story
 *  joins the Sprint board (To Do); it is NOT added to the original commitment, so
 *  the forecast stays honest and actual delivery can exceed it. */
export function addToSprint(state: ScrumState, storyId: string): ScrumState {
  const sprint = state.currentSprint;
  if (!sprint || isSprintOver(sprint)) return state;
  const productBacklog = state.productBacklog.map((s) =>
    s.id === storyId && s.status === 'backlog'
      ? { ...s, status: 'todo' as const, sprintNumber: sprint.number, effortRemaining: s.trueEffort }
      : s,
  );
  return { ...state, productBacklog };
}

/** Run one Sprint day (the Daily Scrum happened; now the team works). Effort comes
 *  only from Developers who are ASSIGNED to a story - each rolls their own die and
 *  applies it to the story they're on, so a swarm finishes work fast and the idle
 *  bench contributes nothing. Stories whose effort reaches zero move to Done, and
 *  the Developers on them are freed back to the bench. */
/** `autoDone` moves finished items straight to Done, for fast-forward and the play test. The
 *  player's own Run Day leaves them built in Doing for the player to move. */
export function runSprintDay(input: ScrumState, autoDone = true): ScrumState {
  if (!input.currentSprint || isSprintOver(input.currentSprint)) return input;
  // Developers placed on the impediment or the refine slot do that today instead of building.
  let state = input;
  const inSlot = (slot: string) => state.team.filter((d) => state.assignments[d.id] === slot);
  if (inSlot(UNBLOCK_SLOT).length > 0 && state.currentImpediment && !state.currentImpediment.addressed) {
    state = { ...state, currentImpediment: { ...state.currentImpediment, addressed: true, by: 'team', daysToResolve: 1 } };
  }
  for (let i = 0; i < inSlot(REFINE_SLOT).length; i++) state = refineNext(state);
  const sprint = state.currentSprint!;

  // Sum each assigned Developer's roll onto their story. Kaizen (accumulated retro
  // improvements) rewards focus: the extra effort goes to the most-swarmed story.
  const effortByStory = new Map<string, number>();
  const rolls: { devId: string; storyId: string; roll: number }[] = [];
  state.team.forEach((dev, i) => {
    const storyId = state.assignments[dev.id];
    if (!storyId || isSlot(storyId)) return; // benched, or unblocking or refining today
    const roll = devRoll(sprint.number, sprint.day, i);
    rolls.push({ devId: dev.id, storyId, roll });
    effortByStory.set(storyId, (effortByStory.get(storyId) ?? 0) + roll);
  });
  const bonus = improvementBonus(state.improvements);
  if (bonus > 0 && effortByStory.size > 0) {
    const swarmLead = [...effortByStory.entries()].sort((a, b) => b[1] - a[1])[0][0];
    effortByStory.set(swarmLead, (effortByStory.get(swarmLead) ?? 0) + bonus);
  }

  // Two things scale today's effort: the final day of a Sprint can be a half day
  // (when devDays is fractional), and a live impediment always costs the team some
  // capacity - less if the Scrum Master addressed it, more if it was ignored. The
  // impediment only "bites" if the team was actually trying to work.
  const imp = state.currentImpediment;
  const working = effortByStory.size > 0;
  const impFactor = imp && working ? IMPEDIMENT_EFFECT[imp.kind][imp.addressed ? 'addressed' : 'ignored'] : 1;
  const dayWeight = sprint.day < sprint.length ? 1 : sprint.devDays - (sprint.length - 1);
  const hit = imp && working && impFactor < 1 ? 1 : 0;
  const ignored = imp && working && !imp.addressed ? 1 : 0;
  if (impFactor !== 1 || dayWeight !== 1) {
    for (const [id, e] of effortByStory) effortByStory.set(id, Math.floor(e * impFactor * dayWeight));
  }

  // Refinement done mid-Sprint takes some of the team's time: any load the team ran
  // up by splitting big items is charged against today's output, spread across the
  // work in progress, then cleared. Refinement is legitimate work - it just isn't free.
  let refinementCost = 0;
  if (sprint.refinementLoad > 0 && effortByStory.size > 0) {
    const total = [...effortByStory.values()].reduce((a, b) => a + b, 0);
    if (total > 0) {
      const spend = Math.min(sprint.refinementLoad, total);
      const factor = (total - spend) / total;
      let after = 0;
      for (const [id, e] of effortByStory) {
        const reduced = Math.floor(e * factor);
        effortByStory.set(id, reduced);
        after += reduced;
      }
      refinementCost = total - after;
    }
  }

  // What each item in Doing took today, for the Retrospective: everyone on it, and the day it aged.
  const peopleOn = new Map<string, number>();
  for (const r of rolls) peopleOn.set(r.storyId, (peopleOn.get(r.storyId) ?? 0) + 1);
  const finished: string[] = [];
  const productBacklog = state.productBacklog.map((s0) => {
    const s = s0.status === 'doing' && s0.sprintNumber === sprint.number
      ? { ...s0, daysInDoing: (s0.daysInDoing ?? 0) + dayWeight, developerDays: (s0.developerDays ?? 0) + (peopleOn.get(s0.id) ?? 0) * dayWeight }
      : s0;
    const work = effortByStory.get(s.id);
    if (!work || s.status !== 'doing') return s;
    const effortRemaining = Math.max(0, s.effortRemaining - work);
    if (effortRemaining === 0) finished.push(s.id);
    return { ...s, effortRemaining, status: effortRemaining === 0 && autoDone ? ('done' as const) : s.status };
  });

  // Developers on a story that just reached Done return to the bench, and so do those who spent
  // the day unblocking or refining: that job is done.
  const assignments = { ...state.assignments };
  for (const devId of Object.keys(assignments)) if (isSlot(assignments[devId])) delete assignments[devId];
  if (finished.length > 0) {
    const done = new Set(finished);
    for (const devId of Object.keys(assignments)) {
      if (done.has(assignments[devId])) delete assignments[devId];
    }
  }

  // Burndown tracks remaining WORK (effort), not just points of unfinished stories,
  // so partial daily progress inside a story shows on the chart rather than the line
  // staying flat until a whole story reaches Done.
  const remaining = productBacklog
    .filter((s) => s.sprintNumber === sprint.number)
    .reduce((n, s) => n + s.effortRemaining, 0);
  const nextDay = sprint.day + 1;
  const next: Sprint = {
    ...sprint,
    day: nextDay,
    burndown: [...sprint.burndown, remaining],
    impedimentsHit: sprint.impedimentsHit + hit,
    impedimentsIgnored: sprint.impedimentsIgnored + ignored,
    refinementLoad: 0, // charged for today; a fresh split will build it up again
  };
  // A blocker persists across days: escalating it (addressed) counts it down and it
  // lifts once resolved; ignoring it keeps it (and its full cost) tomorrow. A
  // distraction is a one-day event. When nothing carries over, roll a fresh one.
  let carried: Impediment | null = null;
  if (imp && imp.kind === 'blocker') {
    if (imp.addressed) {
      const left = (imp.daysToResolve ?? 1) - 1;
      // Escalated by the Scrum Master it stays in hand until it lifts; a Developer clears it in a day.
      if (left > 0) carried = { ...imp, addressed: imp.by === 'sm', daysToResolve: left };
    } else {
      carried = { ...imp, addressed: false };
    }
  }
  const currentImpediment = nextDay <= sprint.length
    ? (carried ?? generateImpediment(sprint.number, nextDay))
    : null;
  const lastDay = {
    day: sprint.day,
    dayWeight,
    impedimentBit: hit === 1,
    impediment: imp && working ? { kind: imp.kind, addressed: imp.addressed } : null,
    rolls,
    completed: finished,
    refinementCost,
  };
  // The event lesson is a one-day debrief; clear it as the next day starts.
  const after: ScrumState = { ...state, currentSprint: next, productBacklog, assignments, currentImpediment, lastDay, eventLesson: null, doneOrder: autoDone ? [...(state.doneOrder ?? []), ...finished] : state.doneOrder };
  // Anyone whose item just reached Done moves to their next item in topic three's plan: start,
  // finish, start the next.
  // Played by hand, freed people wait on the bench for the player to pull the next item.
  if (!autoDone || finished.length === 0 || nextDay > sprint.length) return after;
  // Someone with nothing more planned helps: what is in progress first, then the next item in the
  // plan's order (pullWork). Only when the team made a plan; without one, people return to the
  // bench for the player to place.
  const done = new Set(finished);
  const free: Developer[] = [];
  const moved = after.team.reduce((st, d) => {
    if (!done.has(state.assignments[d.id] ?? '')) return st;
    const nextItem = nextPlannedFor(st, d.id);
    if (!nextItem) { free.push(d); return st; }
    return assignDev(st, d.id, nextItem);
  }, after);
  return free.length > 0 && sprint.plannedPeople ? pullWork(moved, free) : moved;
}

/** Fast-forward the rest of the Sprint with the team's usual move: unblock a blocker, otherwise
 *  swarm. Each day the team re-plans, so nobody sits idle while work is left. */
export const usualMove = (state: ScrumState): DayMove =>
  state.currentImpediment?.kind === 'blocker' && !state.currentImpediment.addressed ? 'unblock' : 'swarm';

export function runRemainingDays(state: ScrumState): ScrumState {
  // Played as a sensible team would, keeping the player's placements: a Developer takes a blocker
  // nobody is dealing with, and anyone on the bench pulls the next work.
  let s = moveAllBuiltToDone(state);
  let guard = 0;
  while (s.currentSprint && !isSprintOver(s.currentSprint) && guard++ < 200) {
    const imp = s.currentImpediment;
    if (imp && imp.kind === 'blocker' && !imp.addressed && !s.team.some((d) => s.assignments[d.id] === UNBLOCK_SLOT)) {
      const who = benchedDevs(s)[0] ?? s.team[s.team.length - 1];
      if (who) s = placeInSlot(s, who.id, UNBLOCK_SLOT);
    }
    s = runSprintDay(pullWork(s));
  }
  return s;
}

// ============= The day's move (3 December 2026) =============
// One decision a day at the Daily Scrum. The Developers plan who does what themselves; the player
// chooses what the team does with the day.
//   swarm   - everyone builds, finishing the item nearest Done first.
//   unblock - one Developer spends the day removing today's impediment; the rest build.
//   refine  - one Developer readies the next item in the Product Backlog; the rest build.
// Unblocking and refining each cost a Developer's day, so neither is always right.

/** Who builds today, and on what: enough people on the item nearest Done to likely finish it,
 *  then the next. A team that finishes things, rather than one that starts everything. */
export function planDay(state: ScrumState, move: DayMove, goalFirst = true): ScrumState {
  const sprint = state.currentSprint;
  if (!sprint) return state;
  let s: ScrumState = { ...state, assignments: {} };
  let builders = [...s.team];
  if (move === 'unblock' && s.currentImpediment && !s.currentImpediment.addressed) {
    s = placeInSlot(s, builders[0].id, UNBLOCK_SLOT);
    builders = builders.slice(1);
  }
  if (move === 'refine' && refineNext(s) !== s) {
    s = placeInSlot(s, builders[0].id, REFINE_SLOT);
    builders = builders.slice(1);
  }
  return pullWork(s, builders, goalFirst);
}

/** How the Developers pull work: finish what is in Doing first (nearest Done first), then start
 *  To Do items in Sprint Backlog order, the Sprint Goal's items first. Enough people on each to
 *  likely finish it today, then the next. */
export function pullWork(state: ScrumState, devs: Developer[] = benchedDevs(state), goalFirst = true): ScrumState {
  const sprint = state.currentSprint;
  if (!sprint) return state;
  const inSprint = state.productBacklog.filter((x) => x.sprintNumber === sprint.number);
  const doing = inSprint.filter((x) => x.status === 'doing').sort((a, b) => a.effortRemaining - b.effortRemaining);
  const forecastOrder = (x: Story) => { const i = sprint.committedStoryIds.indexOf(x.id); return i < 0 ? 999 : i; };
  // The team's own order when they planned one; otherwise the Goal's items first.
  const aimed = (x: Story) => (goalFirst && !sprint.plannedPeople && sprint.goalItemIds?.includes(x.id) ? 0 : 1);
  const todo = inSprint.filter((x) => x.status === 'todo').sort((a, b) => aimed(a) - aimed(b) || forecastOrder(a) - forecastOrder(b));
  const open = [...doing, ...todo];
  let s = state;
  let i = 0;
  for (const item of open) {
    const already = s.team.filter((d) => s.assignments[d.id] === item.id).length;
    for (let need = Math.ceil(item.effortRemaining / EXPECTED_ROLL) - already; need > 0 && i < devs.length; need--) {
      s = assignDev(s, devs[i++].id, item.id);
    }
  }
  while (open.length > 0 && i < devs.length) s = assignDev(s, devs[i++].id, open[0].id);
  return s;
}

// ============= Where a Developer can be placed (3 December 2026) =============
// On a card (building it), on the impediment (unblocking it) or on refinement (readying the next
// Product Backlog item). Placements stay from day to day, so only the people who need moving move.
export const UNBLOCK_SLOT = 'slot:unblock';
export const REFINE_SLOT = 'slot:refine';
export const isSlot = (id: string | undefined): boolean => !!id && id.startsWith('slot:');

/** Put a Developer on the impediment or on refinement, if there is something to do there. */
export function placeInSlot(state: ScrumState, devId: string, slot: string): ScrumState {
  if (!state.currentSprint || !state.team.some((d) => d.id === devId)) return state;
  if (slot === UNBLOCK_SLOT && !(state.currentImpediment && !state.currentImpediment.addressed)) return state;
  if (slot === REFINE_SLOT && !availableStories(state).some((x) => !storyReady(x))) return state;
  return { ...state, assignments: { ...state.assignments, [devId]: slot } };
}

/** The Scrum Master escalates a blocker: nobody is taken off building, but it takes two days to
 *  lift, and only a blocker (something outside the team) can be escalated. A distraction is the
 *  team's call: push on, or have a Developer deal with it. */
export function escalateImpediment(state: ScrumState): ScrumState {
  const imp = state.currentImpediment;
  if (!imp || imp.addressed || imp.kind !== 'blocker') return state;
  const assignments = { ...state.assignments };
  for (const id of Object.keys(assignments)) if (assignments[id] === UNBLOCK_SLOT) delete assignments[id];
  return { ...state, assignments, currentImpediment: { ...imp, addressed: true, by: 'sm', daysToResolve: 2 } };
}

/** The Product Owner orders the Product Backlog: move an item to a new place among those not yet
 *  in a Sprint. */
export function reorderBacklog(state: ScrumState, storyId: string, toIndex: number): ScrumState {
  const open = availableStories(state);
  const from = open.findIndex((x) => x.id === storyId);
  if (from < 0) return state;
  const ids = open.map((x) => x.id);
  ids.splice(from, 1);
  ids.splice(Math.max(0, Math.min(toIndex, ids.length)), 0, storyId);
  const rank = new Map(ids.map((id, i) => [id, i]));
  const openSet = new Set(ids);
  const slots = state.productBacklog.map((x, i) => (openSet.has(x.id) ? i : -1)).filter((i) => i >= 0);
  const next = [...state.productBacklog];
  const ordered = [...open].sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
  slots.forEach((pos, k) => { next[pos] = ordered[k]; });
  return { ...state, productBacklog: next };
}

/** Run a day with the team's chosen move. */
export function runDay(state: ScrumState, move: DayMove, goalFirst = true): ScrumState {
  return runSprintDay(planDay(state, move, goalFirst));
}

/** The highest-ordered item that is not ready, sized and split until it is. The Developer doing it
 *  is the day's cost, so no refinement load is charged on top. */
export function refineNext(state: ScrumState): ScrumState {
  const item = availableStories(state).find((x) => !storyReady(x));
  if (!item) return state;
  const load = state.currentSprint?.refinementLoad ?? 0;
  let s = item.estimated ? state : estimateStory(state, item.id, estimateSuggestion(pokerHand(item, state.team)));
  for (let guard = 0; guard < 6; guard++) {
    const next = availableStories(s).find((x) => x.id === item.id || x.title.startsWith(item.title));
    if (!next || storyReady(next) || !isSplittable(next.points)) break;
    s = splitStory(s, next.id);
  }
  return s.currentSprint ? { ...s, currentSprint: { ...s.currentSprint, refinementLoad: load } } : s;
}

/** What a Sprint Goal the team wrote gives the stakeholders, for the wizard's "so that": the
 *  outcome of the Product Backlog items it talks about. "Browse slots and make a booking" matches
 *  Browse available slots and Book a slot, so it is "customers can book with confidence". Ties go
 *  to the more valuable item. Empty when it names nothing the Backlog knows: the wizard then asks
 *  the team for the value rather than writing "we move closer to the Product Goal" (Al, 3 December
 *  2026: "too generic. It should denote the value the sprint gives stakeholders"). */
export function goalValue(state: ScrumState, goal: string): string {
  const outcomes = themeOf(state).tagOutcomes;
  const stem = (w: string) => w.toLowerCase().replace(/(ings|ing|ed|es|s)$/, '');
  // Everyday words say nothing about which item is meant ("make the team happier" is not Reminders).
  const plain = new Set(['the', 'and', 'for', 'with', 'our', 'can', 'make', 'get', 'let', 'all', 'abl', 'able', 'their', 'them', 'from', 'into', 'that', 'this', 'more', 'have', 'they', 'team', 'people', 'new', 'goal', 'sprint', 'work', 'deliver', 'build', 'finish']);
  const words = (t: string) => new Set(t.split(/[^A-Za-z]+/).filter((w) => w.length >= 3).map(stem).filter((w) => !plain.has(w)));
  const said = words(goal);
  const scored = state.productBacklog
    .filter((x) => (x.tags ?? []).some((t) => outcomes[t]))
    .map((x) => ({ x, n: [...words(x.title.replace(/\s*\(\d+\)$/, ''))].filter((w) => said.has(w)).length }))
    .filter((r) => r.n > 0)
    .sort((a, b) => b.n - a.n || b.x.value - a.x.value);
  const tag = scored[0]?.x.tags?.find((t) => outcomes[t]);
  return tag ? outcomes[tag] : '';
}

/** The Product Owner's judgement: the Goal is met when most of the value aimed at it is Done.
 *  Scope can flex; an item or two short can still meet it. */
export function goalMetByValue(state: ScrumState, sprintNumber: number): boolean {
  const sprint = sprintByNumber(state, sprintNumber);
  if (!sprint?.goalItemIds) return allForecastDone(state, sprintNumber);
  const aimed = state.productBacklog.filter((x) => sprint.committedStoryIds.includes(x.id) && servesGoal(sprint, x));
  const total = totalValue(aimed);
  if (total === 0) return false;
  return totalValue(aimed.filter((x) => x.status === 'done')) >= GOAL_SHARE * total;
}

/** What the Review pays: the Goal, if met, adjusted by how the stakeholders feel. */
export function reviewPay(goalMet: boolean, satisfaction: Record<string, number>): { goal: number; mood: number } {
  const moods = Object.values(satisfaction);
  const avg = moods.length ? moods.reduce((n, m) => n + m, 0) / moods.length : 50;
  return { goal: goalMet ? GOAL_PAY : 0, mood: Math.round(((avg - 50) / 50) * MOOD_SWING) };
}

/** Whether the money will fund another Sprint. */
export const canFundNextSprint = (state: ScrumState): boolean => state.funding >= SPRINT_COST;

/** Points delivered - stories that reached Done (and so meet the Definition of
 *  Done) in a Sprint. This is the Increment, and what velocity is measured in. */
export const deliveredPoints = (state: ScrumState, sprintNumber: number): number =>
  totalPoints(state.productBacklog.filter((s) => s.sprintNumber === sprintNumber && s.status === 'done'));

/** The Increment for a Sprint: the Done stories, each of which already meets the
 *  Definition of Done (that is what makes them Done). */
export const incrementStories = (state: ScrumState, sprintNumber: number): Story[] =>
  state.productBacklog.filter((s) => s.sprintNumber === sprintNumber && s.status === 'done');

export interface SprintScoreItem { label: string; ok: boolean; detail: string; }
export interface SprintScore { stars: number; max: number; items: SprintScoreItem[]; }

/** Rate a Sprint on a few Scrum-healthy dimensions - one star each. A snapshot the
 *  team can read at a glance and try to beat next Sprint. */
export function sprintScore(state: ScrumState, sprintNumber: number): SprintScore {
  const sprint = sprintByNumber(state, sprintNumber);
  const met = sprintGoalMet(state, sprintNumber);
  const forecast = forecastPoints(state, sprintNumber);
  const delivered = deliveredPoints(state, sprintNumber);
  const valueDelivered = totalValue(incrementStories(state, sprintNumber));
  const ignored = sprint?.impedimentsIgnored ?? 0;

  const items: SprintScoreItem[] = [
    { label: 'Sprint Goal met', ok: met, detail: sprint?.goalMet === undefined ? 'Judged at the Review' : met ? 'The stakeholders judged the Sprint Goal met' : 'The stakeholders judged the Sprint Goal missed' },
    { label: 'Forecast held', ok: forecast > 0 && delivered >= forecast, detail: `${delivered} of ${forecast} forecast points Done` },
    { label: 'Impediments acted on', ok: ignored === 0, detail: ignored === 0 ? 'Every impediment was acted on' : `${ignored} impediment day(s) went unaddressed` },
    { label: 'Delivered value', ok: valueDelivered > 0, detail: `${valueDelivered} value delivered toward the Product Goal` },
  ];
  return { stars: items.filter((i) => i.ok).length, max: items.length, items };
}

const sprintByNumber = (state: ScrumState, n: number): Sprint | undefined =>
  state.currentSprint?.number === n ? state.currentSprint : state.sprints.find((s) => s.number === n);

/** Points the team originally FORECAST for a Sprint (its commitment) - distinct
 *  from what it actually delivered, which can be more (scope pulled in) or less. */
export const forecastPoints = (state: ScrumState, sprintNumber: number): number => {
  const sprint = sprintByNumber(state, sprintNumber);
  if (!sprint) return 0;
  if (sprint.forecastPoints !== undefined) return sprint.forecastPoints;
  const committed = new Set(sprint.committedStoryIds);
  return totalPoints(state.productBacklog.filter((s) => committed.has(s.id)));
};

/** Whether the Sprint Goal was met: the team's own judgement at the Review. Not "every item
 *  forecast reached Done" - that is the habit the 2020 Guide set out to break. */
export const sprintGoalMet = (state: ScrumState, sprintNumber: number): boolean =>
  sprintByNumber(state, sprintNumber)?.goalMet === true;
// Settled by the Product Owner at the Review (goalMetByValue), stored on the Sprint.

/** Whether everything forecast into the Sprint is Done. A fact about the items, not the Goal. */
export const allForecastDone = (state: ScrumState, sprintNumber: number): boolean => {
  const sprint = sprintByNumber(state, sprintNumber);
  if (!sprint || sprint.committedStoryIds.length === 0) return false;
  const forecast = new Set(sprint.committedStoryIds);
  return state.productBacklog.filter((s) => forecast.has(s.id)).every((s) => s.status === 'done');
};

/** End the Sprint and open the Review: record velocity (Done points - work is Done
 *  only when it meets the Definition of Done), and return unfinished stories to the
 *  Product Backlog. The Review then inspects the Increment and progress toward the
 *  Product Goal; it is NOT an acceptance gate - Done work already meets the DoD. */
export function reviewSprint(input: ScrumState): ScrumState {
  // Finished work nobody moved across is still finished: it meets the Definition of Done.
  const state = moveAllBuiltToDone(input);
  const sprint = state.currentSprint;
  if (!sprint) return state;
  const velocityPts = deliveredPoints(state, sprint.number);
  const goalMet = goalMetByValue(state, sprint.number);
  const satisfaction = nextSatisfaction(state, sprint.number);
  const pay = reviewPay(goalMet, satisfaction);
  // Unfinished work returns to the Product Backlog re-estimated to the work that
  // is LEFT (the team's re-forecast), not the original whole. Partial progress
  // still earns no velocity - only Done work does - but it isn't thrown away, so a
  // nearly-finished story comes back small. A never-started story is unchanged.
  const productBacklog = state.productBacklog.map((s) =>
    s.sprintNumber === sprint.number && s.status !== 'done'
      ? { ...s, status: 'backlog' as const, sprintNumber: null, points: s.effortRemaining, trueEffort: s.effortRemaining, estimated: true, developerDays: undefined, daysInDoing: undefined }
      : s,
  );
  return {
    ...state,
    phase: 'review',
    velocity: [...state.velocity, velocityPts],
    currentSprint: { ...sprint, status: 'review', goalMet, pay },
    productBacklog,
    funding: state.funding + pay.goal + pay.mood,
    assignments: {},
    currentImpediment: null,
    changeRequest: null,
    currentEvent: null,
    eventLesson: null,
    lastDay: null,
    satisfaction,
  };
}

/** After the Retrospective: carry the chosen improvement forward, file the Sprint
 *  in history, and open Planning for the next one. There is no separate refinement
 *  step between Sprints - the team refined the Backlog DURING the Sprint just gone
 *  (ongoing, on the board), so it goes straight to Planning. The dedicated
 *  Refinement step is a one-time bootstrap: just enough Backlog to start Sprint 1. */
export function startNextSprint(state: ScrumState, improvement: string): ScrumState {
  const sprint = state.currentSprint;
  // The organisation will not fund a Sprint the money cannot pay for: the game ends there.
  if (!canFundNextSprint(state)) {
    return {
      ...state,
      phase: 'final',
      endReason: 'funding',
      improvements: [...state.improvements, improvement],
      sprints: sprint ? [...state.sprints, { ...sprint, status: 'done' as const }] : state.sprints,
      currentSprint: null,
    };
  }
  return {
    ...state,
    phase: 'planning',
    improvements: [...state.improvements, improvement],
    sprints: sprint ? [...state.sprints, { ...sprint, status: 'done' as const }] : state.sprints,
    currentSprint: null,
  };
}

// ============= The Product Goal (across Sprints) =============

/** Total value identified for the product - every story in the Backlog, delivered
 *  or not (grows if the Product Owner's change requests are pulled in). */
export const productGoalTotalValue = (state: ScrumState): number => totalValue(state.productBacklog);

/** Value delivered into the Increment so far - progress toward the Product Goal. */
export const productGoalDeliveredValue = (state: ScrumState): number =>
  totalValue(state.productBacklog.filter((s) => s.status === 'done'));

/** Fraction of the product's value delivered and accepted (0..1). */
export const productGoalProgress = (state: ScrumState): number => {
  const total = productGoalTotalValue(state);
  return total > 0 ? productGoalDeliveredValue(state) / total : 0;
};

/** Whether enough value has been delivered to call the Product Goal achieved -
 *  either the Backlog is fully delivered, or a high share of value is in. It's the
 *  Product Owner's call, so this only ENABLES the wrap-up; it doesn't force it. */
export const productGoalReachable = (state: ScrumState): boolean => {
  const noneLeft = state.productBacklog.every((s) => s.status === 'done');
  return noneLeft || productGoalProgress(state) >= PRODUCT_GOAL_THRESHOLD;
};

/** End the game: the Product Owner declares the Product Goal achieved. Files the
 *  reviewed Sprint and moves to the wrap-up. */
export function endGame(state: ScrumState): ScrumState {
  const sprint = state.currentSprint;
  return {
    ...state,
    phase: 'final',
    endReason: 'product-goal',
    sprints: sprint ? [...state.sprints, { ...sprint, status: 'done' as const }] : state.sprints,
    currentSprint: null,
  };
}

/** The Sprint Goals the Product Owner proposes in Topic One of Sprint Planning: up to `max` of
 *  the theme's proposals that can still be worked toward, nearest the top of the Product Backlog
 *  first, since the Product Owner orders it toward the Product Goal. A proposal stays on offer
 *  while ANY item it rests on has something left to plan (the whole item or one of its halves):
 *  its Goal is not met until the rest is Done. It used to drop out once one item was Done, which
 *  left little to offer after a Sprint or two (Al, 7 December 2026: "There are not enough suggested
 *  Sprint goals for all the PBL items"). `stories` are what is left of its items, in Product Backlog
 *  order, and `points` counts only those already sized. */
export function poProposals(state: ScrumState, max = Infinity): { goal: string; stories: Story[]; points: number; unsized: number }[] {
  const available = availableStories(state);
  const of = (id: string) => available.filter((s) => new RegExp(`^${id}[ab]*$`).test(s.id));
  return (themeOf(state).goalProposals ?? [])
    .map((p) => ({ goal: p.goal, parts: p.itemIds.map(of) }))
    .filter((p) => p.parts.some((x) => x.length > 0))
    .map((p) => {
      const stories = available.filter((s) => p.parts.some((x) => x.includes(s)));
      const sized = stories.filter((s) => s.estimated);
      return { goal: p.goal, stories, points: sized.reduce((n, s) => n + s.points, 0), unsized: stories.length - sized.length };
    })
    .sort((a, b) => available.indexOf(a.stories[0]) - available.indexOf(b.stories[0]))
    .slice(0, max);
}
