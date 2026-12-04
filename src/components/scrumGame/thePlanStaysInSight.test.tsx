import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SprintBoard } from './SprintBoard';
import { initialScrumState } from './config';
import { planSprint, startStory, assignDev } from './engine';
import type { ScrumState } from './types';

// Al, 4 December 2026: "We plan in topic 3 of sprint planning and then the plan is lost when we
// start the build. I have to re-add the Devs to the PBIs. We retain visibility of the plan even if
// we decide to change it during the build." And, earlier the same day: Developers are not assigned
// automatically. So the plan stays on every card, and following it is one press, never none.

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

const noop = () => {};
function show(state: ScrumState, onAssignDev = vi.fn()) {
  render(
    <MemoryRouter>
      <SprintBoard state={state} onAddToSprint={noop} onAcceptChange={noop} onDeclineChange={noop} onChooseEvent={noop}
        onRunDay={noop} onAssignDev={onAssignDev} onUnassignDev={noop} onPlaceInSlot={noop} onStartStory={noop}
        onMoveToDone={noop} onEscalate={noop} onReorder={noop} onRunToEnd={noop} onReview={noop} />
    </MemoryRouter>,
  );
  return onAssignDev;
}

const planned = (): ScrumState => {
  const s = initialScrumState();
  const [a, b, c, d, e] = s.team.map((x) => x.id);
  return planSprint(s, 'g', ['s1', 's3'], undefined, ['s1', 's3'], { s1: [a, b, c], s3: [d, e] });
};

describe('the plan from topic three stays in sight during the build', () => {
  it('shows each card’s planned people on To Do cards, and places nobody by itself', () => {
    const s = planned();
    show(s);
    expect(Object.keys(s.assignments)).toHaveLength(0);
    const plan = screen.getByLabelText('The plan for Browse available slots');
    for (const name of ['Robin', 'Riley', 'Jamie']) expect(within(plan).getByRole('button', { name: new RegExp(`Put ${name}`) })).toBeInTheDocument();
  });

  it('keeps the plan on a card once it is in Doing, and "Use the plan" places the planned people who are free', () => {
    let s = startStory(planned(), 's1');
    const [a, , , d] = s.team.map((x) => x.id);
    s = assignDev(s, a, 's1'); // one planned person already on it
    s = assignDev(s, d, 's1'); // someone from another plan helping: a change the team made
    const onAssign = show(s);
    const plan = screen.getByLabelText('The plan for Browse available slots');
    expect(within(plan).queryByRole('button', { name: /Put Robin/ })).toBeNull(); // already there
    fireEvent.click(within(plan).getByRole('button', { name: 'Use the plan' }));
    expect(onAssign.mock.calls.map((c) => c[1])).toEqual(['s1', 's1']);
    expect(onAssign.mock.calls.map((c) => c[0])).toEqual(s.team.slice(1, 3).map((x) => x.id));
  });

  it('says where a planned person is when they are working elsewhere, and moves them only when tapped', () => {
    let s = startStory(planned(), 's1');
    const [a] = s.team.map((x) => x.id);
    s = assignDev(s, a, 's3'); // Robin was planned on Browse but went to Confirmation email
    const onAssign = show(s);
    const plan = screen.getByLabelText('The plan for Browse available slots');
    const robin = within(plan).getByRole('button', { name: /Put Robin on Browse available slots \(now on Confirmation email\)/ });
    fireEvent.click(within(plan).getByRole('button', { name: 'Use the plan' }));
    expect(onAssign.mock.calls.map((c) => c[0])).not.toContain(a); // the plan does not pull him back
    fireEvent.click(robin);
    expect(onAssign).toHaveBeenLastCalledWith(a, 's1');
  });
});
