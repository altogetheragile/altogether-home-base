import { describe, it, expect } from 'vitest';
import * as E from './engine';
import * as C from './config';
import type { ScrumState, DayMove } from './types';

// The play test (3 December 2026). Before the daily move and the funding, the rules rewarded the
// opposite of the lessons: spreading people out did as well as swarming, dealing with an impediment
// was free, and forecasting 50% over capacity delivered the most. This plays five Sprints with each
// strategy, on both themes, and holds the lessons in place. If a balance change breaks one, it
// fails here before a learner learns the wrong thing.

type Policy = { goalFirst: boolean; pullIn: boolean; load: number; unblock: 'blockers' | 'all' | 'never'; refine: 'when-needed' | 'never' };
const SENSIBLE: Policy = { goalFirst: true, pullIn: true, load: 1, unblock: 'blockers', refine: 'when-needed' };

function plan(s: ScrumState, p: Policy): ScrumState {
  const cap = C.sprintCapacity(s.velocity, s.team.length, s.sprintLength) * p.load;
  const ready = E.availableStories(s).filter(C.storyReady);
  // The team aims its Goal at the outcome the most ready value serves, and says which items serve it.
  const tags = [...new Set(ready.flatMap((x) => x.tags ?? []))];
  const best = tags.map((tag) => ({ tag, v: ready.filter((x) => x.tags?.includes(tag)).reduce((n, x) => n + x.value, 0) })).sort((a, b) => b.v - a.v)[0];
  const ordered = p.goalFirst ? [...ready.filter((x) => x.tags?.includes(best.tag)), ...ready.filter((x) => !x.tags?.includes(best.tag))] : ready;
  const pick: string[] = [];
  let pts = 0;
  for (const x of ordered) if (pts + x.points <= cap || pick.length === 0) { pick.push(x.id); pts += x.points; }
  const forGoal = pick.filter((id) => ready.find((x) => x.id === id)!.tags?.includes(best.tag));
  return E.planSprint(s, best.tag, pick, s.sprintLength, forGoal.length ? forGoal : pick);
}

function move(s: ScrumState, p: Policy): DayMove {
  const imp = s.currentImpediment;
  if (imp && !imp.addressed && (p.unblock === 'all' || (p.unblock === 'blockers' && imp.kind === 'blocker'))) return 'unblock';
  if (p.refine === 'when-needed') {
    const readyPts = E.availableStories(s).filter(C.storyReady).reduce((n, x) => n + x.points, 0);
    const unready = E.availableStories(s).some((x) => !C.storyReady(x));
    if (unready && readyPts < C.sprintCapacity(s.velocity, s.team.length, s.sprintLength) * 1.2) return 'refine';
  }
  return 'swarm';
}

function play(p: Policy, theme: string, sprints = 5) {
  let s: ScrumState = { ...C.initialScrumState(theme), phase: 'refine' };
  for (let i = 0; i < 4; i++) s = E.refineNext(s);
  let missed = 0;
  let lowest = s.funding;
  for (let n = 0; n < sprints && s.phase !== 'final'; n++) {
    if (!E.availableStories(s).some(C.storyReady)) s = E.refineNext(s);
    if (!E.availableStories(s).some(C.storyReady)) break;
    s = plan(s, p);
    while (s.currentSprint && !E.isSprintOver(s.currentSprint)) {
      const num = s.currentSprint.number;
      if (p.pullIn && E.sprintStories(s, num).every((x) => x.status === 'done')) {
        const next = E.availableStories(s).find(C.storyReady);
        if (next) s = E.addToSprint(s, next.id);
      }
      s = E.runDay(s, move(s, p), p.goalFirst); // a team that does not aim at the Goal does not pull for it either
    }
    s = E.reviewSprint(s);
    if (!s.currentSprint!.goalMet) missed++;
    lowest = Math.min(lowest, s.funding);
    s = E.startNextSprint(s, C.RETRO_IMPROVEMENTS[0]);
  }
  return { value: E.productGoalProgress(s), missed, funding: s.funding, lowest, phase: s.phase };
}

describe.each(['booking', 'mission'])('the game rewards what it teaches (%s)', (theme) => {
  const sensible = play(SENSIBLE, theme);

  it('a team that aims at the Goal, unblocks blockers, refines ahead and pulls in when done early gets there', () => {
    expect(sensible.value).toBeGreaterThanOrEqual(0.95);
    expect(sensible.missed).toBe(0);
    expect(sensible.funding).toBeGreaterThan(C.FUNDING_START);
  });

  it('forecasting on hope (1.5 times capacity, in Backlog order) misses Goals and costs money', () => {
    const hope = play({ ...SENSIBLE, goalFirst: false, pullIn: false, load: 1.5 }, theme);
    expect(hope.missed).toBeGreaterThan(0);
    expect(hope.funding).toBeLessThan(sensible.funding);
  });

  it('ignoring blockers costs a Goal and money', () => {
    const ignore = play({ ...SENSIBLE, unblock: 'never' }, theme);
    expect(ignore.missed).toBeGreaterThan(0);
    expect(ignore.funding).toBeLessThan(sensible.funding);
  });

  it('a team that never refines falls behind', () => {
    expect(play({ ...SENSIBLE, refine: 'never' }, theme).value).toBeLessThan(sensible.value);
  });

  it('a team that forecasts low and never pulls more in delivers far less', () => {
    expect(play({ ...SENSIBLE, pullIn: false, load: 0.7 }, theme).value).toBeLessThan(sensible.value * 0.7);
  });

  it('unblocking every distraction is no better than pushing on through them', () => {
    expect(play({ ...SENSIBLE, unblock: 'all' }, theme).value).toBeLessThanOrEqual(sensible.value);
  });
});

describe('the money', () => {
  it('one missed Goal does not end the game, but three in a row do', () => {
    let s: ScrumState = { ...C.initialScrumState(), phase: 'refine' };
    for (let i = 0; i < 4; i++) s = E.refineNext(s);
    const sprintThatMisses = (st: ScrumState): ScrumState => {
      const ready = E.availableStories(st).filter(C.storyReady);
      const tag = ready[0].tags![0];
      const ids = ready.filter((x) => x.tags?.includes(tag)).map((x) => x.id);
      st = E.planSprint(st, tag, ids, st.sprintLength, ids);
      while (st.currentSprint && !E.isSprintOver(st.currentSprint)) st = E.runSprintDay(st); // nobody builds
      return E.startNextSprint(E.reviewSprint(st), C.RETRO_IMPROVEMENTS[0]);
    };
    s = sprintThatMisses(s);
    expect(s.phase).toBe('planning');
    s = sprintThatMisses(sprintThatMisses(s));
    expect(s.phase).toBe('final');
    expect(s.endReason).toBe('funding');
  });

  it('pays for the Goal, not for effort: a Sprint with nothing Done earns no Goal pay', () => {
    let s: ScrumState = { ...C.initialScrumState(), phase: 'refine' };
    for (let i = 0; i < 4; i++) s = E.refineNext(s);
    const first = E.availableStories(s).filter(C.storyReady)[0].id;
    s = E.planSprint(s, 'g', [first], s.sprintLength, [first]);
    expect(s.funding).toBe(C.FUNDING_START - C.SPRINT_COST);
    while (s.currentSprint && !E.isSprintOver(s.currentSprint)) s = E.runSprintDay(s);
    s = E.reviewSprint(s);
    expect(s.currentSprint!.pay!.goal).toBe(0);
  });
});
