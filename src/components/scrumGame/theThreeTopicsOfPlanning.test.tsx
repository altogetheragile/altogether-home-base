import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SprintPlanning } from './SprintPlanning';
import { initialScrumState } from './config';
import { planSprint, runSprintDay, suggestPlan, availableStories, startStory, assignDev, isBuilt, moveToDone, reviewSprint } from './engine';
import { rewordGoal } from '@/lib/scrum/sprintGoalWording';
import type { ScrumState } from './types';

// Sprint Planning as the Scrum Guide's three topics (3 December 2026): why, what, how, one at a time.
// Al, the same day: the team writes its own Sprint Goal (the wizard only rewords it) and selects the
// items it believes will meet it; topic three plans the order of work and who is on each item, start,
// finish, start the next, rather than starting everything on day one.

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

const show = (onCommit = vi.fn(), onSplitStory = vi.fn()) => {
  const state = { ...initialScrumState(), phase: 'planning' as const };
  render(<MemoryRouter><SprintPlanning state={state} onCommit={onCommit} onSetTeam={vi.fn()} onSetDod={vi.fn()} onMoveStory={vi.fn()} onEstimate={vi.fn()} onSplitStory={onSplitStory} /></MemoryRouter>);
  return { onCommit, onSplitStory };
};
const goalBox = () => screen.getByLabelText(/Sprint Goal, in your words/) as HTMLTextAreaElement;

describe('topic one: the team’s own Sprint Goal', () => {
  it('fills in no Goal by itself, and moves on once the team has written one', () => {
    show();
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
    expect(screen.queryByRole('button', { name: /Word it for me/ })).toBeNull();
    const next = screen.getByRole('button', { name: /Next: what can be Done/ });
    const reword = screen.getByRole('button', { name: /Reword it for me/ });
    expect(next).toBeDisabled();
    expect(reword).toBeDisabled();
    fireEvent.change(goalBox(), { target: { value: 'Customers can book and cancel a slot' } });
    expect(next).toBeEnabled();
    fireEvent.click(reword);
    expect(goalBox().value).toBe('Our goal is that customers can book and cancel a slot');
    expect(screen.getByText(/Reworded\./)).toBeInTheDocument();
  });

  it('keeps a Goal written as what someone can do, and rewords one that only names the work', () => {
    expect(rewordGoal('The crew can live and work aboard', 'x', 'the crew').goal).toBe('Our goal is that the crew can live and work aboard');
    expect(rewordGoal('Build the comms array', 'the ground can stay in contact', 'the crew').goal).toBe('Our goal is that the ground can stay in contact: we will build the comms array');
    // "Load" is a verb, so it is not turned into "deliver the load the flight computer".
    expect(rewordGoal('Load the flight computer so it flies the climb', 'the vehicle can fly itself accurately', 'the crew').goal)
      .toBe('Our goal is that the vehicle can fly itself accurately: we will load the flight computer so it flies the climb');

    const out = rewordGoal('Confirmation email. Cancel a booking', 'customers can book with confidence', 'customers');
    expect(out.goal).toBe('Our goal is that customers can book with confidence: we will deliver the confirmation email');
    expect(out.note).toMatch(/kept the first of yours/);
    expect(out.note).toMatch(/You named the work/);
  });
});

describe('topic two: the items the team believes will meet it', () => {
  // Al, 7 December 2026, of a For the Goal button on each item: "Why do we need it?" Removed:
  // every item the team selects is for the Goal, which is met when most of their value is Done.
  it('counts every selected item toward the Goal, with nothing to mark', () => {
    const { onCommit } = show();
    fireEvent.change(goalBox(), { target: { value: 'Customers can find and book a slot' } });
    fireEvent.click(screen.getByRole('button', { name: /Next: what can be Done/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Browse available slots/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Confirmation email/ }));
    expect(screen.queryByRole('button', { name: /For the Goal/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Next: how will it get done/ }));
    fireEvent.click(screen.getByRole('button', { name: /Start Sprint 1/ }));
    expect(onCommit.mock.calls[0][3]).toEqual(['s1', 's3']);
  });

  it('lets the team refine in topic two', () => {
    const { onSplitStory } = show();
    fireEvent.change(goalBox(), { target: { value: 'g' } });
    fireEvent.click(screen.getByRole('button', { name: /Next: what can be Done/ }));
    fireEvent.click(screen.getAllByRole('button', { name: /too big: split it/ })[0]);
    expect(onSplitStory).toHaveBeenCalled();
  });
});

describe('topic three: the order of work, and who is on each item', () => {
  it('plans start, finish, start: never more than two items in progress, people on several items', () => {
    const s = initialScrumState();
    const items = availableStories(s).filter((x) => x.estimated).slice(0, 4);
    const plan = suggestPlan(s.team, items);
    const firsts = new Set(s.team.map((d) => items.find((x) => plan[x.id].includes(d.id))!.id));
    expect(firsts.size).toBeLessThanOrEqual(2);
    expect(s.team.some((d) => items.filter((x) => plan[x.id].includes(d.id)).length > 1)).toBe(true);
  });

  it('starts with every card in To Do and nobody on anything: the player pulls the work and places the people', () => {
    // Al, 4 December 2026: "Cards should show in To Do and not be in Doing straight away... Devs are
    // not automatically assigned."
    const s0 = initialScrumState();
    const everyone = s0.team.map((d) => d.id);
    let s: ScrumState = planSprint(s0, 'g', ['s1', 's3'], undefined, ['s1', 's3'], { s1: everyone, s3: everyone });
    expect(s.productBacklog.filter((x) => ['s1', 's3'].includes(x.id)).map((x) => x.status)).toEqual(['todo', 'todo']);
    expect(Object.keys(s.assignments)).toHaveLength(0);
    s = startStory(s, 's1');
    expect(s.productBacklog.find((x) => x.id === 's1')!.status).toBe('doing');
    expect(Object.keys(s.assignments)).toHaveLength(0);
  });

  it('leaves a finished card in Doing for the player to move to Done, and frees its people', () => {
    const s0 = initialScrumState();
    let s: ScrumState = startStory(planSprint(s0, 'g', ['s1', 's3'], undefined, ['s1']), 's1');
    for (const d of s0.team) s = assignDev(s, d.id, 's1');
    for (let i = 0; i < 9 && s.productBacklog.find((x) => x.id === 's1')!.effortRemaining > 0; i++) s = runSprintDay(s, false);
    const s1 = s.productBacklog.find((x) => x.id === 's1')!;
    expect(s1.status).toBe('doing');
    expect(isBuilt(s1)).toBe(true);
    expect(Object.keys(s.assignments)).toHaveLength(0); // back on the bench, nobody moved on by themselves
    expect(s.productBacklog.find((x) => x.id === 's3')!.status).toBe('todo');
    expect(assignDev(s, s0.team[0].id, 's1').assignments[s0.team[0].id]).toBeUndefined(); // nothing left to build
    const moved = moveToDone(s, 's1');
    expect(moved.productBacklog.find((x) => x.id === 's1')!.status).toBe('done');
    expect(moved.doneOrder).toContain('s1');
    // Forgetting to move it does not lose it: the Review counts finished work as Done.
    expect(reviewSprint(s).productBacklog.find((x) => x.id === 's1')!.status).toBe('done');
  });

  it('the plan from "Plan it for us" goes with the Sprint, in the team’s order', () => {
    const { onCommit } = show();
    fireEvent.change(goalBox(), { target: { value: 'g' } });
    fireEvent.click(screen.getByRole('button', { name: /Next: what can be Done/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Browse available slots/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Confirmation email/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Cancel a booking/ }));
    fireEvent.click(screen.getByRole('button', { name: /Next: how will it get done/ }));
    fireEvent.click(screen.getByRole('button', { name: /Work on Cancel a booking sooner/ }));
    fireEvent.click(screen.getByRole('button', { name: /Plan it for us/ }));
    expect(screen.getByText(/Who does what, in order/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Start Sprint 1/ }));
    const [, order, , , people] = onCommit.mock.calls[0];
    expect(order.indexOf('s5')).toBeLessThan(order.indexOf('s3'));
    expect(Object.keys(people)).toEqual(expect.arrayContaining(order));
  });
});

describe('on fast-forward, nobody sits idle with work left', () => {
  it('a Developer with nothing more planned helps with the work still open', () => {
    const s0 = initialScrumState();
    const [a, b, c, d, e] = s0.team.map((x) => x.id);
    // Three on Browse (13), two on Confirmation (8) then Cancel (8): the three have nothing after Browse.
    let s: ScrumState = planSprint(s0, 'g', ['s1', 's3', 's5'], undefined, ['s1', 's3', 's5'], { s1: [a, b, c], s3: [d, e], s5: [d, e] });
    for (const id of [a, b, c]) s = assignDev(s, id, 's1');
    for (const id of [d, e]) s = assignDev(s, id, 's3');
    for (let i = 0; i < 9 && s.productBacklog.find((x) => x.id === 's1')!.status !== 'done'; i++) s = runSprintDay(s);
    expect(s.currentSprint!.day).toBeLessThanOrEqual(s.currentSprint!.length);
    expect([a, b, c].every((id) => !!s.assignments[id]), 'the three went to the bench with work left').toBe(true);
  });
});
