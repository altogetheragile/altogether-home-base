import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SprintPlanning } from './SprintPlanning';
import { initialScrumState, sprintCapacity } from './config';
import { bookingTheme, missionTheme } from './theme';
import { poProposals, planSprint } from './engine';
import type { ScrumState } from './types';

// Al, 7 December 2026: "can the PO propose scrum goals related to the PBL items?" The Scrum Guide:
// "The Product Owner proposes how the product could increase its value and utility in the current
// Sprint. The whole Scrum Team then collaborates to define a Sprint Goal." So the Product Owner
// offers Goals, each resting on named items, and the team takes one as a draft or writes its own.

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

const show = (state: ScrumState) => render(
  <MemoryRouter><SprintPlanning state={{ ...state, phase: 'planning' }} onCommit={vi.fn()} onSetTeam={vi.fn()} onSetDod={vi.fn()} onMoveStory={vi.fn()} onEstimate={vi.fn()} onSplitStory={vi.fn()} /></MemoryRouter>,
);

describe('the proposals themselves', () => {
  for (const theme of [bookingTheme, missionTheme]) {
    it(`${theme.name}: every proposal rests on real items and is near one Sprint`, () => {
      const s = initialScrumState(theme.id);
      const capacity = sprintCapacity([], s.team.length, s.sprintLength);
      expect(theme.goalProposals!.length).toBeGreaterThanOrEqual(4);
      for (const p of theme.goalProposals!) {
        const items = p.itemIds.map((id) => theme.items.find((i) => i.id === id));
        expect(items.every(Boolean), p.goal).toBe(true);
        const effort = items.reduce((n, i) => n + i!.effort, 0);
        expect(effort, p.goal).toBeGreaterThanOrEqual(capacity * 0.6);
        expect(effort, p.goal).toBeLessThanOrEqual(capacity * 1.4);
      }
    });
  }
});

describe('which proposals the Product Owner makes', () => {
  it('offers three, nearest the top of the Product Backlog first', () => {
    const ps = poProposals(initialScrumState('mission'));
    expect(ps).toHaveLength(3);
    expect(ps[0].goal).toBe('Kestrel can climb under its own control');
  });

  it('drops a proposal once an item it rests on is in a Sprint', () => {
    const s = planSprint(initialScrumState('mission'), 'g', ['m3']);
    expect(poProposals(s, 10).map((p) => p.goal)).not.toContain('The crew is safe on the way up: in touch with the ground, watched live and able to escape');
  });
});

describe('taking a proposal in Topic One', () => {
  it('puts its words in the box as a draft and marks its items in Topic Two', () => {
    show(initialScrumState('mission'));
    fireEvent.click(screen.getByRole('button', { name: /^Kestrel can climb under its own control/ }));
    const box = screen.getByLabelText(/Sprint Goal, in your words/) as HTMLTextAreaElement;
    expect(box.value).toBe('Kestrel can climb under its own control');
    fireEvent.change(box, { target: { value: 'Kestrel can climb to orbit under its own control' } });
    fireEvent.click(screen.getByRole('button', { name: /Next: what can be Done/ }));
    const marked = [...document.querySelectorAll('[data-proposed]')].map((m) => m.textContent);
    expect(marked).toHaveLength(2);
    expect(marked.some((t) => /flight computer flies the climb/.test(t!))).toBe(true);
    expect(marked.some((t) => /engine fires a full burn/.test(t!))).toBe(true);
    expect(screen.getByText(/Ringed: the items the Product Owner proposed/)).toBeInTheDocument();
  });
});

// Al, 7 December 2026, of Topic One: "Duplication???"
describe('Topic One says it once', () => {
  it('names the Product Owner proposing once, and lists each item only on its card', () => {
    show(initialScrumState('mission'));
    const why = document.querySelector('section[aria-labelledby="topic-why"]') as HTMLElement;
    expect(why.textContent!.match(/The Product Owner proposes/g)).toHaveLength(1);
    expect(why.textContent).not.toMatch(/the top of it now/);
  });

  it('says how many items are still to size, never "0 pts"', () => {
    const s = initialScrumState('mission');
    const unsizedOnly = { ...s, productBacklog: s.productBacklog.map((x) => (['m8', 'm6'].includes(x.id) ? x : { ...x, status: 'done' as const })) };
    show(unsizedOnly);
    expect(screen.getByText('2 items to size')).toBeInTheDocument();
    expect(screen.queryByText(/^0 pts/)).toBeNull();
  });
});
