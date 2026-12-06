// ============= Scrum Simulation - domain model =============
//
// A separate game from the Flow (Kanban) sim, but built on the same proven
// patterns (a pure reducer + deterministic engine, a board, metrics). Where the
// Flow game teaches continuous flow and WIP limits, this teaches the Scrum loop:
// timeboxed Sprints, the Daily Scrum, and the three artifact commitments -
// Product Goal, Sprint Goal, Definition of Done.

/** A quality gate line - reused here as a Definition of Done item. Mirrors the
 *  Flow game's Criterion; kept local for now so the Scrum game stands alone
 *  (a shared "quality kit" extraction comes later). */
export interface Criterion {
  id: string;
  label: string;
}

/** A Developer on the Scrum Team. Cross-functional (any of them can work any
 *  story), so the only decision is who works on WHAT - the swarm-vs-spread call
 *  the player makes each day. */
export interface Developer {
  id: string;
  name: string;
  /** Short badge label (1-2 chars), derived from the name; kept distinct so a
   *  bigger roster still reads clearly. */
  initials: string;
}

/** Something getting in the team's way on a given day. The Scrum Master's job is
 *  to remove it; left in place, it costs the team capacity (a distraction) or
 *  stops progress entirely (a blocker) for that day. */
export interface Impediment {
  /** Unique per (sprint, day) when generated. */
  id: string;
  /** distraction = a one-day interruption; blocker = a stickier stop that takes
   *  more than one day to escalate clear. Either still costs the team even when
   *  the Scrum Master is on it - clearing mitigates the hit, it doesn't erase it. */
  kind: 'distraction' | 'blocker';
  title: string;
  detail: string;
  /** Whether the Scrum Master has acted on it today (reduces the day's hit; for a
   *  blocker, also advances it toward being resolved). */
  addressed: boolean;
  /** Blockers only: escalated-days remaining before the blocker lifts. Ignoring it
   *  a day does not count down; it just keeps costing the full day. */
  daysToResolve?: number;
  /** Who is dealing with it: a Developer ('team', one day) or the Scrum Master escalating it
   *  ('sm', two days, no Developer taken off building). */
  by?: 'team' | 'sm';
}

/** One half of a split item: its own name and, optionally, its own part of the Increment's picture. */
export interface SplitHalf {
  name: string;
  visualKey?: string;
  /** What the Developers add to meet this half (see Story.how). */
  how?: string;
}

/** A Product Backlog Item (user story). Ordered in the Product Backlog toward the
 *  Product Goal; estimated in story points; carries business value. */
export interface Story {
  id: string;
  title: string;
  /** What this item becomes if refinement splits it: two thinner outcomes, each a real result,
   *  never "(1)" and "(2)". A half may name its own picture part. */
  splits?: [SplitHalf, SplitHalf];
  /** How the need will be met: what the Developers add to the product, in a sentence. The item says
   *  what is needed; this says what is built, so the Review can show what was added for each need
   *  (Al, 6 December 2026: "it is hard to see how they were fulfilled at the Sprint Review"). */
  how?: string;
  /** The team's relative size estimate (story points, Fibonacci). 0 until the team
   *  has estimated it - an un-estimated item is not Ready and cannot be planned. */
  points: number;
  /** Whether the team has sized this item yet. Items can start un-estimated so the
   *  Developers (not a manager) estimate them, by relative size, before they flow. */
  estimated: boolean;
  /** The real work the item takes to build, independent of the estimate. Building
   *  consumes this, not `points`, so an inaccurate estimate shows up as a burndown
   *  that lags (or beats) the forecast - estimates are forecasts, and velocity
   *  self-corrects over Sprints. For an accurately-sized item it equals `points`. */
  trueEffort: number;
  /** Business value delivered when this reaches Done (drives Product Goal progress). */
  value: number;
  /** Where the story is: the ordered backlog, or, once pulled into a Sprint, its
   *  board column (todo -> doing -> done). */
  status: 'backlog' | 'todo' | 'doing' | 'done';
  /** The sprint this story was committed to (null while in the Product Backlog). */
  sprintNumber: number | null;
  /** Work left to reach Done (starts equal to points; reduced each day it's in
   *  Doing and the team applies capacity to it). A story is Done - and part of the
   *  Increment - when this reaches zero, which in the sim means it meets the DoD. */
  effortRemaining: number;
  /** Which component this story builds, so the build canvas can draw it as the
   *  product assembles (comes from the theme). */
  visualKey?: string;
  /** Theme tags (which stakeholder agendas this serves) - used by later slices. */
  tags?: string[];
  /** What the item actually took, watched as it happened: Developer-days spent on it, and days it
   *  sat in Doing. For the Retrospective to inspect and nothing else: nothing reads these back into
   *  a size, because a size derived from what it took makes velocity a tautology (see retro.ts). */
  developerDays?: number;
  daysInDoing?: number;
}

/** One Sprint: a fixed timebox with a single Sprint Goal and a committed set of
 *  stories, played day by day (the Daily Scrum is each day's re-plan). */
export interface Sprint {
  number: number;
  /** The Sprint Goal - the commitment that gives the Sprint focus. */
  goal: string;
  /** Playable development-day slots (ceil of devDays) - the Run Day count. */
  length: number;
  /** Development days available once the Sprint's events take their share; may be
   *  fractional (e.g. 4.5 for a one-week Sprint), so the last day can be a half day. */
  devDays: number;
  /** Current day within the Sprint (1..length). */
  day: number;
  /** Ids of the stories forecast into this Sprint at planning. */
  committedStoryIds: string[];
  /** Points forecast at Sprint Planning, kept as they were. Unfinished items are re-sized to
   *  what is left when the Sprint ends, so adding them up again at the Review gave a smaller
   *  number than the one the team forecast (34 became 21). */
  forecastPoints?: number;
  /** The items the team selected as serving the Sprint Goal (topic two). The Goal is the team's
   *  own words, so the game judges it by these: met when most of their value is Done. */
  goalItemIds?: string[];
  /** Topic three's plan: who works on each item. `committedStoryIds` is the order the team will
   *  work in; a Developer moves to their next planned item when one reaches Done. */
  plannedPeople?: Record<string, string[]>;
  /** Whether the Sprint Goal was met, settled at the Review. Not "every item Done": the Goal
   *  "provides flexibility in terms of the exact work needed to achieve it" (Scrum Guide). The
   *  Product Owner judges it met when most of the value aimed at it is Done (goalMetByValue). */
  goalMet?: boolean;
  /** What the Review paid: the Sprint Goal, and the stakeholders' mood (either way). */
  pay?: { goal: number; mood: number };
  status: 'planning' | 'active' | 'review' | 'done';
  /** Points remaining at the end of each day played (for the burndown chart).
   *  burndown[0] is the start of the Sprint (full commitment). */
  burndown: number[];
  /** Days on which an impediment cost the team any capacity (whether or not the
   *  Scrum Master addressed it - clearing only reduces the hit). */
  impedimentsHit: number;
  /** Days on which an impediment went unaddressed and so cost the full amount - the
   *  avoidable share, and a measure of how well the Scrum Master kept the way clear. */
  impedimentsIgnored: number;
  /** Effort the team owes to refinement done DURING this Sprint (splitting a big
   *  Backlog item mid-Sprint). It is charged against - and reduces - the next Run
   *  Day's output, then cleared: refinement is real work that takes team time. */
  refinementLoad: number;
}

/** An emergent need the Product Owner raises mid-Sprint - the classic "something
 *  important just came up". The team decides with the PO whether to pull it in
 *  (adapt) or hold it for the next Sprint (protect the Sprint Goal). */
export interface ChangeRequest {
  id: string;
  title: string;
  detail: string;
  points: number;
  value: number;
  /** Which component it builds on the canvas. */
  visualKey: string;
  /** The Sprint day it surfaces on. */
  day: number;
}

/** A record of the last Sprint day that was run, so the board can reveal the dice
 *  and celebrate what got finished. */
export interface DaySummary {
  day: number;
  /** The day's effort weight (1, or 0.5 for a Sprint's fractional final day). */
  dayWeight: number;
  /** Whether an impediment cost the team on this day (addressed or not). */
  impedimentBit: boolean;
  /** The impediment in play this day (for showing what it cost), or null. */
  impediment: { kind: Impediment['kind']; addressed: boolean } | null;
  /** Each assigned Developer's raw die roll and the story they worked. */
  rolls: { devId: string; storyId: string; roll: number }[];
  /** Story ids that reached Done on this day. */
  completed: string[];
  /** Effort this day lost to refinement carried in from mid-Sprint splitting (0 if
   *  none) - so the board can show that refinement took some of the team's time. */
  refinementCost: number;
}

export type ScrumPhase =
  | 'intro'
  | 'refine'     // Product Backlog Refinement: ready the Backlog before planning
  | 'planning'   // Sprint Planning: forecast stories against velocity
  | 'sprint'     // daily execution (Daily Scrum + Run Day)
  | 'review'     // Sprint Review: forecast vs actual, Increment
  | 'retro'      // Retrospective: pick an improvement
  | 'final';     // wrap-up across Sprints

/** What the team does with a day (the Daily Scrum's decision). */
export type DayMove = 'swarm' | 'unblock' | 'refine';

export interface ScrumState {
  phase: ScrumPhase;
  /** Money to keep going. A Sprint costs SPRINT_COST; a met Sprint Goal pays; the stakeholders'
   *  mood at the Review adjusts it. When it cannot fund the next Sprint, the game ends. */
  funding: number;
  /** Why the game ended, once it has. */
  endReason?: 'product-goal' | 'funding';
  /** The Product Backlog's commitment: the longer-term objective every Sprint
   *  advances toward. */
  productGoal: string;
  /** The Increment's commitment: the quality bar a story must meet to be Done. */
  definitionOfDone: Criterion[];
  /** The ordered Product Backlog (highest value / priority first). */
  productBacklog: Story[];
  /** The Developers on the Scrum Team (configurable roster). */
  team: Developer[];
  /** The Scrum Master - not a Developer (does no story work), but clears the
   *  team's impediments so the Developers can focus. */
  scrumMaster: string;
  /** The Product Owner - orders the Product Backlog, accepts work at the Review,
   *  and raises change requests during the Sprint. */
  productOwner: string;
  /** A live change request from the Product Owner, awaiting the team's decision. */
  changeRequest: ChangeRequest | null;
  /** A mid-Sprint event-card dilemma awaiting the team's choice (theme card id +
   *  the day it surfaces). Mutually exclusive with a change request per Sprint. */
  currentEvent: { cardId: string; day: number } | null;
  /** The one-line lesson from the last event choice, shown until the next day. */
  eventLesson: string | null;
  /** The last day run, for the dice reveal and Done celebration (null until a day
   *  has been run this Sprint). */
  lastDay: DaySummary | null;
  /** Who is working on what right now: Developer id -> story id. A Developer not
   *  present here is on the bench (idle, doing no work today). Reset each Sprint. */
  assignments: Record<string, string>;
  /** Today's impediment, if any - shown at the Daily Scrum for the Scrum Master
   *  to clear before the day is run. */
  currentImpediment: Impediment | null;
  /** Completed and in-flight Sprints. */
  sprints: Sprint[];
  /** The Sprint currently being planned or played. */
  currentSprint: Sprint | null;
  /** Story points completed per finished Sprint - the velocity trend. */
  velocity: number[];
  /** Improvement actions chosen at each Retrospective (kaizen). They accumulate,
   *  making the team a little more effective over time. */
  improvements: string[];
  /** Working days per Sprint (the timebox length). */
  sprintLength: number;
  /** The active theme's id and display bits - the build metaphor the sim is skinned
   *  as. The engine resolves the full theme (stakeholders, events) from this id, so
   *  one engine can render Booking, Mission: Orbit, and so on. */
  theme: { id: string; name: string; buildMetaphor: string; valueLabel: string };
  /** Each stakeholder's satisfaction (0-100), moved at the Review by what shipped
   *  against their agenda. The prioritisation tension made visible. */
  satisfaction: Record<string, number>;
  /** Item ids in the order they reached Done: the order the Increment grew in, for the picture. */
  doneOrder?: string[];
}

export type ScrumAction =
  | { type: 'START'; themeId?: string }
  | { type: 'SET_PHASE'; phase: ScrumPhase }
  | { type: 'SET_SPRINT_LENGTH'; devDays: number }
  | { type: 'SET_TEAM'; team: Developer[] }
  | { type: 'SET_DOD'; dod: Criterion[] }
  | { type: 'MOVE_STORY'; storyId: string; dir: 'up' | 'down' }
  | { type: 'MOVE_TO_DONE'; storyId: string }
  | { type: 'SPLIT_STORY'; storyId: string }
  | { type: 'ESTIMATE_STORY'; storyId: string; points: number }
  | { type: 'PLAN_SPRINT'; goal: string; storyIds: string[]; length: number; goalItemIds?: string[]; people?: Record<string, string[]> }
  | { type: 'START_STORY'; storyId: string }
  | { type: 'ADD_TO_SPRINT'; storyId: string }
  | { type: 'ASSIGN_DEV'; devId: string; storyId: string }
  | { type: 'UNASSIGN_DEV'; devId: string }
  | { type: 'CLEAR_IMPEDIMENT' }
  | { type: 'ACCEPT_CHANGE' }
  | { type: 'DECLINE_CHANGE' }
  | { type: 'CHOOSE_EVENT'; index: number }
  | { type: 'RUN_SPRINT_DAY'; move?: DayMove }
  | { type: 'PLACE_IN_SLOT'; devId: string; slot: string }
  | { type: 'ESCALATE' }
  | { type: 'REORDER_BACKLOG'; storyId: string; toIndex: number }
  | { type: 'RUN_TO_END' }
  | { type: 'REVIEW_SPRINT' }
  | { type: 'JUDGE_GOAL'; met: boolean }
  | { type: 'NEXT_SPRINT'; improvement: string }
  | { type: 'END_GAME' }
  | { type: 'RESET' };
