import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SprintBoard } from './SprintBoard';
import { initialScrumState } from './config';
import { planSprint, startStory, assignDev } from './engine';
import type { ScrumState } from './types';

// Al, 4 December 2026, after Day 9 of 9: "Telemetry is done but I cannot move it". Running the last
// day closes the timebox, and the closed board refused every move, including Move to Done, while the
// dice told him to move it. Work finished inside the Sprint can always go to Done.

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

const noop = () => {};
function show(state: ScrumState) {
  const onMoveToDone = vi.fn();
  const onAssignDev = vi.fn();
  render(
    <MemoryRouter>
      <SprintBoard state={state} onAddToSprint={noop} onAcceptChange={noop} onDeclineChange={noop} onChooseEvent={noop}
        onRunDay={noop} onAssignDev={onAssignDev} onUnassignDev={noop} onPlaceInSlot={noop} onStartStory={noop}
        onMoveToDone={onMoveToDone} onEscalate={noop} onReorder={noop} onRunToEnd={noop} onReview={noop} />
    </MemoryRouter>,
  );
  return { onMoveToDone, onAssignDev };
}

/** The last day has been run: s1 finished on it, s3 is still being built. */
const afterTheLastDay = (): ScrumState => {
  let s = initialScrumState();
  const [a, b] = s.team.map((x) => x.id);
  s = planSprint(s, 'g', ['s1', 's3'], undefined, ['s1', 's3']);
  s = assignDev(assignDev(startStory(startStory(s, 's1'), 's3'), a, 's1'), b, 's3');
  const sprint = s.currentSprint!;
  return {
    ...s,
    currentSprint: { ...sprint, day: sprint.length + 1 },
    productBacklog: s.productBacklog.map((x) => (x.id === 's1' ? { ...x, effortRemaining: 0 } : x)),
  };
};

describe('finished work goes to Done, even once the timebox is up', () => {
  it('offers Move to Done on a card finished on the last day, and moves it', () => {
    const s = afterTheLastDay();
    const { onMoveToDone } = show(s);
    const title = s.productBacklog.find((x) => x.id === 's1')!.title;
    const card = screen.getByText(title).closest('div[class*="rounded"]')!.parentElement!;
    fireEvent.click(within(card).getByRole('button', { name: 'Move to Done' }));
    expect(onMoveToDone).toHaveBeenCalledWith('s1');
  });

  it('still takes no new assignments once the timebox is up, and offers nothing for unfinished work', () => {
    const { onAssignDev } = show(afterTheLastDay());
    expect(screen.getAllByRole('button', { name: 'Move to Done' })).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Use the plan' })).toBeNull();
    expect(onAssignDev).not.toHaveBeenCalled();
  });
});
