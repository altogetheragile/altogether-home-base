# Scrum Simulation: Build Notes and Roadmap

**Route:** `/scrum-game` (`src/pages/ScrumGame.tsx`)
**Code:** `src/components/scrumGame/`
**Audience:** Claude Code, working in `altogetheragile/altogether-home-base`.
This is the as-built record plus the agreed next steps, so any session (laptop
or a fresh browser session) can pick up where we left off. It is a separate game
from the Kanban Flow game (`docs/kanban-flow-game-spec.md`), built on the same
proven patterns.

**Status:** Built and live on `altogetheragile.com/scrum-game`.

---

## 0. How to Continue Here

A new session does not have our conversation history. Read this file, skim the
code under `src/components/scrumGame/`, and check `git log` (commit messages are
descriptive). Then continue with the next slice in section 5.

Working agreement for this game (from the product owner, Al):

- Content rules apply: no em dashes, never "certified", say "events" not
  "ceremonies", Title Case for headings.
- Ship in small slices. Each slice: branch, keep `eslint` at or under 134
  warnings, run `tsc -b --force` and the scrum tests, open a PR, wait for CI
  green, squash-merge, confirm a fresh Vercel production deploy.
- Prompt before push and deploy. Al reviews on the Vercel preview or the live
  URL on an iPhone, so lean on tests plus the preview deployment.
- Scrum fidelity matters more than game flash. When in doubt, match the current
  Scrum Guide, and flag any deliberate divergence in-game as a teaching point.

---

## 1. Architecture

One engine, many skins.

- **Pure reducer engine.** `engine.ts` holds all rules as pure functions over
  `ScrumState` (`types.ts`); `useScrumGame.ts` wires them to a `useReducer`.
  No effects in the engine, so every rule is unit-testable.
- **Deterministic RNG.** A seeded mulberry32 (`SPRINT_SEED = 0x5bd1e995`) keyed
  by (sprint, day, developer) makes dice, impediments, change requests and event
  cards reproducible. Tests assert exact outcomes.
- **Theme config.** `theme.ts` defines `ThemeConfig` (Product Goal, Definition
  of Done, backlog items with value/effort/visualKey/tags, stakeholders, event
  cards) and a `THEMES` registry with `getTheme(id)`. Two themes ship today:
  `bookingTheme` (Booking Platform) and `missionTheme` (Mission: Orbit). The
  player picks one at the intro; `initialScrumState(themeId)` seeds everything
  from it, and the engine resolves stakeholders/events from `state.theme.id`
  (`themeOf(state)`), never a hard-coded theme. `ACTIVE_THEME` is just the default
  (booking) used before a choice and by the booking-based constants. Adding a
  theme to `THEMES` re-skins the whole game with no engine change. New visualKeys
  need an icon in `BuildCanvas`'s `ICONS` map.
- **Config and tuning.** `config.ts` holds constants and the initial state.
  Balance is guarded by `scrum.balance.test.ts`; behaviour by `scrum.test.ts`
  (60 tests at time of writing).

Key components: `ScrumIntro`, `RefinementScreen`, `SprintPlanning`,
`SprintBoard` (three-pane flow: Product Backlog left, board plus charts middle,
`BuildCanvas` right), `SprintReview`, `SprintRetro`, `ScrumFinal`, plus panels
(`DailyScrum`, `ScrumMasterPanel`, `ChangeRequestPanel`, `EventCardPanel`,
`StakeholderPanel`, `DaySummary`, `BacklogSidebar`, `FloatingBar`, `LearningTip`).

---

## 2. Phase Flow

`intro -> refine -> planning -> sprint -> review -> retro -> planning -> ...`

- **Refinement is a one-time bootstrap before Sprint 1 only.** You need a rough
  Backlog to start, so `RefinementScreen` readies it just enough (order plus
  split big items until a few are Ready). From Sprint 2 on there is no separate
  refinement step: the Retrospective goes straight to Planning, because the team
  refines during each Sprint (see section 4).
- Planning's Back button returns to Refinement only before the first Sprint.
- Each phase resets scroll to the top (`ScrumGame.tsx` effect on `state.phase`).

---

## 3. Scrum Fidelity Rules (locked in)

These were corrected during the build and must be preserved:

- **The Sprint Review is not an acceptance gate.** Work is Done when it meets the
  Definition of Done during the Sprint. There is no product owner accept/reject
  step. Velocity counts Done points. The Review inspects the Increment and
  progress toward the **Product Goal**.
- **The Retrospective is about the team and quality.** The **Definition of Done**
  is inspected and can be strengthened here, not at the Review.
- **Refining in Sprint Planning is allowed by Scrum; this game does not offer it.**
  The Guide: "The Scrum Team may refine these items during this process." To keep
  the game simple, Planning selects items that are already small enough, and says
  that refining there is a game choice, not a rule of Scrum (3 December 2026).
- **The Sprint Goal is judged by the team at the Review, not counted.** It is not
  "every forecast item Done": the Goal "provides flexibility in terms of the exact
  work needed to achieve it". The Review asks "Did the team meet the Sprint Goal?"
  (`judgeSprintGoal`). `allForecastDone` is the separate fact about the items.
- **"Commitment" is reserved for the Product Goal, the Sprint Goal and the
  Definition of Done.** The items are a forecast; the copy never says
  "committed work".
- **Practices say so.** Velocity, story points, planning poker and the burndown
  are tagged "Common practice, not Scrum" (`PRACTICE` in `learning.ts`). The
  13-point line is labelled as this game's rule; the Guide's test for ready is
  whether an item can be Done within one Sprint.
- **The Definition of Done is agreed before anything is sized** (Refinement
  shows it first), as in the zoo game.
- **The forecast is stored at Planning** (`Sprint.forecastPoints`). Re-sizing
  unfinished work at the end used to shrink it at the Review.
- **Impediments impact progress.** Residual cost even when addressed; blockers
  persist across days unless escalated.
- **Unfinished work is re-estimated.** At the Review, incomplete stories return
  to the Product Backlog sized to the work that is LEFT, not the original whole.
- **The Daily Scrum is a performed event.** Running a day is the Daily Scrum:
  inspect toward the Sprint Goal, decide who swarms what (team-driven, not
  assigned from above), the Scrum Master clears the impediment.
- **Sprint length is the player's choice** (one, two or four weeks), agreed in
  the first Refinement and changed only at a Retrospective (which offers it).
  The intro must not imply a fixed two-week Sprint.

Deliberate divergence to keep flagged: the current Guide allows scope to be
renegotiated with the product owner mid-Sprint while the Sprint Goal stays fixed.
The sim follows this (pull-in, change requests, event scope injection) rather
than the stricter "commitment cannot be changed" wording in Sutherland's 2014
book. The committed baseline (`committedStoryIds`) stays fixed for scoring.

---

## 4. Key Mechanics

**Since 3 December 2026 (play test, agreed with Al):**

- **One move a day.** At the Daily Scrum the player chooses Swarm, Unblock or
  Refine (`runDay`, `planDay`). The Developers plan who does what themselves:
  enough people on the item nearest Done to finish it, then the next.
  Unblocking and refining each take one Developer off building, so neither is
  always right (`IMPEDIMENT_EFFECT`: a distraction costs 15% ignored, a blocker
  70% and stays until unblocked). Refine readies the next item (`refineNext`).
  "Run remaining" uses the usual move: unblock a blocker, otherwise swarm.
- **Paying for the Sprint Goal.** At Planning the Product Owner offers outcomes
  (`goalOptions`, from the theme's `tagOutcomes`); the team picks one. At the
  Review she judges it met when 75% of the value forecast toward it is Done
  (`goalMetByValue`). Funding starts at 300; a Sprint costs 100; a met Goal pays
  100; the stakeholders' mood adds or takes up to 30. When the money cannot fund
  another Sprint the game ends (`endReason: 'funding'`).
- **The play test holds it.** `theGameRewardsWhatItTeaches.test.ts` plays five
  Sprints per strategy on both themes. Aiming at the Goal, unblocking blockers,
  refining ahead and pulling in when done early must beat forecasting on hope,
  ignoring blockers, never refining and forecasting low. Tune numbers there.

- **Dev-days.** `devDays = workingDays x 0.9` (events take about a tenth of the
  timebox): 5 -> 4.5, 10 -> 9, 20 -> 18. `Sprint.length = ceil(devDays)`; the
  final day is weighted when `devDays` is fractional.
- **Effort and dice.** Each assigned Developer rolls 1..2 per day onto their
  story (`devRoll`). Swarming finishes work fast; the bench contributes nothing.
  A story is Done when `effortRemaining` reaches 0. Kaizen adds a small capped
  daily bonus to the most-swarmed story.
- **Burndown** tracks remaining WORK (effort), not points of unfinished stories,
  so partial daily progress shows on the chart.
- **Impediments.** `IMPEDIMENT_EFFECT` residual costs: distraction
  {addressed 0.85, ignored 0.5}, blocker {addressed 0.6, ignored 0.25}. Blockers
  take `BLOCKER_RESOLVE_DAYS = 2` escalated days to clear. Tracks
  `impedimentsHit` and `impedimentsIgnored`.
- **Change requests** (product owner adapting) and **event-card dilemmas** (theme
  narrative, no right answer, effects on satisfaction and/or a scope injection):
  at most one per Sprint (an event only if there is no change request).
- **Stakeholders.** Satisfaction meters 0..100 (start 50). At the Review each
  stakeholder moves by the value of the Increment weighted by their `tagWeights`,
  or decays by `neglectDecay` if nothing on their agenda shipped. Conflicting
  weights are the prioritisation tension.
- **Sprint Goal suggestion.** Planning's "Suggest from selection" drafts an
  outcome-shaped Goal: "Our goal is to deliver [capability] so that [value]". The
  capability is the selected item titles; the value clause is pre-filled from the
  selection's dominant (highest-value) tag via the theme's `tagOutcomes` map. It is
  a scaffold the player refines, not the finished Goal.
- **Estimation.** Some theme items start un-sized (`unsized: true`); the team
  sizes them before they are Ready. `FIBONACCI = [1,2,3,5,8,13,21]`. Planning
  poker (`pokerHand`) reveals a deterministic card per Developer, clustered around
  the item's hidden real size (`trueEffort`); `estimateSuggestion` is the mode
  (ties to the larger). The committed estimate becomes `points`; building always
  consumes `trueEffort`, so an inaccurate estimate makes the burndown lag or beat
  the forecast, and velocity self-corrects. `storyReady(s) = s.estimated &&
  isReady(s.points)`. Estimation is free (a refinement activity); it lives in the
  Refinement screen (full reveal) and the board's Backlog sidebar (compact).
- **Refinement.** `REFINE_MAX = 13` (Ready threshold); `SPLIT_MAP`
  21 -> [13,8], 13 -> [8,5], 8 -> [5,3] (Fibonacci; value splits
  proportionally). Splitting in the bootstrap Refinement step is free. Splitting
  DURING a running Sprint charges `REFINE_COST = 2` against the next Run Day
  (spread across work in progress, then cleared), surfaced in the day recap and
  the Backlog sidebar. Refinement is real work that takes team time.
- **Learning layer.** `learning.ts` holds short coaching points surfaced at the
  moment they matter, grounded in the Professional Scrum Master exam areas but
  paraphrased in our own words. Do NOT reproduce the exam's own questions or
  answers verbatim, so the exam keeps its value.

---

## 5. Roadmap

Shipped so far: bigger configurable team, Scrum Master plus impediments, active
product owner plus change requests, Product Goal thread plus ending, editable
Definition of Done, juice plus Sprint scorecard, exam learning layer, theme-config
refactor, build canvas, stakeholders plus satisfaction meters, event-card
dilemmas, refinement bootstrap plus in-Sprint refinement cost, **estimation
with planning poker** (relative sizing; the doers estimate; estimates are
forecasts that build against a hidden real size so velocity self-corrects), and a
**second theme** (Mission: Orbit) selectable at the intro, proving one engine,
many skins end to end.

**Next up: meters plus quality and debt plus scoring.** Then the rest of the deck:

- **Meters plus quality and debt plus scoring.** Morale and tech-debt meters;
  cutting corners creates debt (framed for fidelity, not just points); a
  cumulative or finale scoring win condition.
- **A third theme** if wanted (for example Wonder Park). Adding a `ThemeConfig`
  to `THEMES` plus its visualKey icons is now all it takes.

Optional later: iPad or PWA packaging (tablet-first responsive pass; Capacitor
only if a store listing is wanted).

---

## 6. Known Gaps (from the Sutherland "How to Begin" review)

1. **Team estimation** - DONE. The Developers size un-estimated items with planning
   poker before they are Ready (relative Fibonacci points, not hours).
2. **Kaizen as a tracked item.** Sutherland wants the improvement carried into the
   next Sprint as a backlog item with acceptance tests, to verify it was done and
   its effect on velocity. The sim currently auto-applies it as a velocity nudge.
3. **The Daily Scrum's three questions: do not add.** They were removed from the
   Guide in 2020; the Developers choose their own structure.
4. Minor: team size caps at 7 (book says 3 to 9; current Guide says typically 10
   or fewer).

---

## 7. Build, Test and Deploy

- Tests: `npx vitest run src/components/scrumGame/` (behaviour plus balance).
- Type check: `npx tsc -b --force`. Lint budget: `eslint` at or under 134
  warnings.
- Deploy: push branch, open a PR via the GitHub REST API (no `gh` CLI here; use
  the git credential token with `curl`), wait for the `ci` check plus the Vercel
  checks to go green, squash-merge, then confirm BOTH production projects
  (`altogether-home-base` and `altogether-home-base-web-next`) report a
  successful deploy for the merged SHA via the GitHub deployments API.
- Commit trailer: `Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>`.
  PR body ends with the Claude Code generated-with line.
