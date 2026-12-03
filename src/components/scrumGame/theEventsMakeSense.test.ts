import { describe, it, expect } from 'vitest';
import * as E from './engine';
import { initialScrumState } from './config';
import { getTheme } from './theme';
import type { ScrumState } from './types';

// Al, 3 December 2026: the Signal dropouts card offered "Add the telemetry link this Sprint" when the
// telemetry link was already in the Sprint Backlog; and when it was not yet sized, choosing it put
// the item into To Do at 0 points.

const orbit = () => initialScrumState('mission');
const card = getTheme('mission').events.find((e) => e.id === 'comms-gap')!;
const withCard = (s: ScrumState): ScrumState => ({ ...s, currentEvent: { cardId: 'comms-gap', day: 1 } });

describe('an event card is a real decision', () => {
  it('is not offered once its item is already in the Sprint', () => {
    const s = orbit();
    const m6 = s.productBacklog.find((x) => x.id === 'm6')!;
    const sized = { ...s, productBacklog: s.productBacklog.map((x) => (x.id === 'm6' ? { ...m6, estimated: true, points: 13 } : x)) };
    const planned = withCard(E.planSprint(sized, 'g', ['m1', 'm6'], undefined, ['m1']));
    expect(E.eventFits(planned.productBacklog, card)).toBe(false);
    expect(E.eventDue(planned)).toBe(false);
  });

  it('is offered while its item is still in the Product Backlog', () => {
    const planned = withCard(E.planSprint(orbit(), 'g', ['m1'], undefined, ['m1']));
    expect(E.eventDue(planned)).toBe(true);
  });

  it('is never drawn at Planning for an item the team has just selected', () => {
    // Every event in the theme that brings in m6 or m10 is excluded once both are selected.
    let s = orbit();
    s = { ...s, productBacklog: s.productBacklog.map((x) => (['m6', 'm10'].includes(x.id) ? { ...x, estimated: true, points: 13 } : x)) };
    for (let n = 0; n < 6; n++) {
      const planned = E.planSprint({ ...s, sprints: Array.from({ length: n }, () => ({} as never)) }, 'g', ['m6', 'm10'], undefined, ['m6']);
      const drawn = planned.currentEvent && getTheme('mission').events.find((e) => e.id === planned.currentEvent!.cardId)!;
      if (drawn) expect(E.eventFits(planned.productBacklog, drawn)).toBe(true);
    }
  });

  it('sizes an item nobody has sized yet as it comes into the Sprint, so it is never 0 points', () => {
    const planned = withCard(E.planSprint(orbit(), 'g', ['m1'], undefined, ['m1']));
    expect(planned.productBacklog.find((x) => x.id === 'm6')!.estimated).toBe(false);
    const chosen = E.chooseEvent(planned, card.choices.findIndex((c) => c.effects.scopeInjection === 'm6'));
    const m6 = chosen.productBacklog.find((x) => x.id === 'm6')!;
    expect(m6.status).toBe('todo');
    expect(m6.estimated).toBe(true);
    expect(m6.points).toBeGreaterThan(0);
  });
});
