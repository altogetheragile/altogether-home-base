import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SprintBoard } from './SprintBoard';
import { initialScrumState, storyReady } from './config';
import { planSprint, availableStories } from './engine';
import type { ScrumState } from './types';

// Al, 6 December 2026: "If devs get the PBIs done and want to pull more from the product backlog -
// how do we do that?" It could be done, from a Product Backlog drawer that started closed. Now, when
// everything in the Sprint is Done with days left, the drawer opens and the next ready item is marked.

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

const noop = () => {};
const show = (state: ScrumState) => render(
  <MemoryRouter>
    <SprintBoard state={state} onAddToSprint={noop} onAcceptChange={noop} onDeclineChange={noop} onChooseEvent={noop}
      onRunDay={noop} onAssignDev={noop} onUnassignDev={noop} onPlaceInSlot={noop} onStartStory={noop}
      onMoveToDone={noop} onEscalate={noop} onReorder={noop} onRunToEnd={noop} onReview={noop} />
  </MemoryRouter>,
);

/** Sprint 1 on day `day`, with s1 Done and s3 Done or still in To Do. */
const sprintOn = (day: number, s3Done: boolean): ScrumState => {
  const s = planSprint(initialScrumState(), 'g', ['s1', 's3'], undefined, ['s1', 's3']);
  return {
    ...s,
    currentSprint: { ...s.currentSprint!, day },
    productBacklog: s.productBacklog.map((x) =>
      x.id === 's1' || (s3Done && x.id === 's3') ? { ...x, status: 'done', effortRemaining: 0 } : x),
  };
};

describe('Done early: the Product Backlog opens on the next ready item', () => {
  it('opens the drawer and marks the next ready item when everything is Done with days left', () => {
    const state = sprintOn(3, true);
    show(state);
    const next = availableStories(state).find(storyReady)!;
    expect(screen.getByRole('heading', { name: 'Product Backlog' })).toBeInTheDocument();
    expect(screen.getByText(/Everything in the Sprint is Done/)).toHaveTextContent('Everything in the Sprint is Done with 7 days left.');
    const marked = document.querySelectorAll('[data-suggested]');
    expect(marked).toHaveLength(1);
    expect(marked[0]).toHaveTextContent(next.title);
    expect(screen.getByText(/The Product Backlog is open/)).toBeInTheDocument();
  });

  it('stays closed while work is left', () => {
    show(sprintOn(3, false));
    expect(screen.queryByRole('heading', { name: 'Product Backlog' })).toBeNull();
  });

  it('stays closed once the timebox is over', () => {
    const state = sprintOn(1, true);
    show({ ...state, currentSprint: { ...state.currentSprint!, day: state.currentSprint!.length + 1 } });
    expect(screen.queryByRole('heading', { name: 'Product Backlog' })).toBeNull();
  });
});
