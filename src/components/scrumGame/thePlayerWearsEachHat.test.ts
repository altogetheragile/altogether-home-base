import { describe, it, expect } from 'vitest';
import * as E from './engine';
import { initialScrumState, storyReady } from './config';
import type { ScrumState, Impediment } from './types';

// The player plays the Scrum Team (3 December 2026): as the Developers they pull work and place
// people, as the Scrum Master they escalate a blocker, as the Product Owner they order the Backlog.

const sprint = (): ScrumState => E.planSprint(initialScrumState(), 'g', ['s3', 's1']);
const blocker: Impediment = { id: 'b', kind: 'blocker', title: 't', detail: 'd', addressed: false, daysToResolve: 1 };
const distraction: Impediment = { id: 'x', kind: 'distraction', title: 't', detail: 'd', addressed: false };

describe('as the Developers', () => {
  it('people stay where they were placed from one day to the next', () => {
    let s = E.assignDev(sprint(), 'd1', 's1');
    s = E.runSprintDay({ ...s, currentImpediment: null });
    expect(s.assignments.d1).toBe('s1');
  });

  it('placing someone on a To Do card pulls it into Doing', () => {
    const s = E.assignDev(sprint(), 'd1', 's3');
    expect(s.productBacklog.find((x) => x.id === 's3')!.status).toBe('doing');
  });

  it('a Developer on the impediment unblocks it and is back on the bench the next day', () => {
    let s: ScrumState = { ...sprint(), currentImpediment: blocker };
    s = E.placeInSlot(s, 'd1', E.UNBLOCK_SLOT);
    s = E.runSprintDay(s);
    expect(s.assignments.d1).toBeUndefined();
    expect(s.currentImpediment?.id).not.toBe('b'); // cleared after the day
  });

  it('a Developer on refinement readies the next item instead of building', () => {
    let s = E.placeInSlot(sprint(), 'd1', E.REFINE_SLOT);
    const ready = (st: ScrumState) => E.availableStories(st).filter(storyReady).length;
    const before = ready(s);
    s = E.runSprintDay({ ...s, currentImpediment: null });
    expect(ready(s)).toBeGreaterThan(before);
    expect(s.lastDay!.rolls.some((r) => r.devId === 'd1')).toBe(false);
  });

  it('nobody can be placed on an impediment that is not there', () => {
    expect(E.placeInSlot({ ...sprint(), currentImpediment: null }, 'd1', E.UNBLOCK_SLOT).assignments.d1).toBeUndefined();
  });
});

describe('as the Scrum Master', () => {
  it('escalates a blocker: nobody leaves the work, and it takes two days to lift', () => {
    let s: ScrumState = E.escalateImpediment({ ...sprint(), currentImpediment: blocker });
    expect(s.currentImpediment).toMatchObject({ addressed: true, by: 'sm', daysToResolve: 2 });
    s = E.runSprintDay(s);
    expect(s.currentImpediment).toMatchObject({ id: 'b', addressed: true }); // still in hand on day two
    s = E.runSprintDay(s);
    expect(s.currentImpediment?.id).not.toBe('b');
  });

  it('cannot escalate a distraction: that is the team\'s call', () => {
    const s = E.escalateImpediment({ ...sprint(), currentImpediment: distraction });
    expect(s.currentImpediment!.addressed).toBe(false);
  });
});

describe('as the Product Owner', () => {
  it('orders the Product Backlog', () => {
    const s = initialScrumState();
    const open = E.availableStories(s);
    const last = open[open.length - 1].id;
    expect(E.availableStories(E.reorderBacklog(s, last, 0))[0].id).toBe(last);
  });
});
