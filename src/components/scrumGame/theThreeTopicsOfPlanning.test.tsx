import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SprintPlanning } from './SprintPlanning';
import { initialScrumState } from './config';
import { planSprint, goalOptions } from './engine';
import { rewordGoal } from '@/lib/scrum/sprintGoalWording';

// Sprint Planning as the Scrum Guide's three topics (3 December 2026): why, what, how, one at a time.
// Topic one uses the zoo game's wizard; topic two allows refining; topic three is who starts on what.

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

const show = (onCommit = vi.fn(), onSplitStory = vi.fn()) => {
  const state = { ...initialScrumState(), phase: 'planning' as const };
  render(<MemoryRouter><SprintPlanning state={state} onCommit={onCommit} onSetTeam={vi.fn()} onSetDod={vi.fn()} onMoveStory={vi.fn()} onEstimate={vi.fn()} onSplitStory={onSplitStory} /></MemoryRouter>);
  return { onCommit, onSplitStory };
};

describe('the three topics of Sprint Planning', () => {
  it('starts with why, and moves on only once there is a Sprint Goal', () => {
    show();
    expect(screen.getByRole('heading', { name: /Topic One: Why is this Sprint valuable\?/ })).toBeInTheDocument();
    const next = screen.getByRole('button', { name: /Next: what can be Done/ });
    expect(next).toBeDisabled();
    fireEvent.click(screen.getAllByRole('radio')[0]);
    fireEvent.click(screen.getByRole('button', { name: /Word it for me/ }));
    const drafted = (screen.getByLabelText(/Sprint Goal, in your words/) as HTMLTextAreaElement).value;
    expect(drafted).toMatch(/^Our goal is that .+/);
    expect(next).toBeEnabled();
  });

  it('drafts a Goal that names the outcome, never one Product Backlog item', () => {
    // Al, 3 December 2026: "Our goal is to deliver the life support (1)..." capped the Sprint at one
    // 13-point item when the team could do 36.
    show();
    const state = initialScrumState();
    fireEvent.click(screen.getAllByRole('radio')[0]);
    fireEvent.click(screen.getByRole('button', { name: /Word it for me/ }));
    const drafted = (screen.getByLabelText(/Sprint Goal, in your words/) as HTMLTextAreaElement).value.toLowerCase();
    for (const item of state.productBacklog) expect(drafted, item.title).not.toContain(item.title.toLowerCase());
    // Rewording the draft leaves it alone: it is already an outcome.
    fireEvent.click(screen.getByRole('button', { name: /Reword it for me/ }));
    expect((screen.getByLabelText(/Sprint Goal, in your words/) as HTMLTextAreaElement).value.toLowerCase()).toBe(drafted);
  });

  it('says how much of the Product Backlog serves each outcome', () => {
    for (const o of goalOptions(initialScrumState())) expect(o.items).toBeGreaterThan(0);
  });

  it('rewords a Goal that names the work, keeps the words, and says what it changed', () => {
    const out = rewordGoal('Confirmation email. Cancel a booking', 'customers can book with confidence', 'customers');
    expect(out.goal).toBe('Our goal is to deliver the confirmation email so that customers can book with confidence');
    expect(out.note).toMatch(/kept the first of yours/);
    expect(out.note).toMatch(/You named the work/);
  });

  it('lets the team refine in topic two, and plan day one in topic three', () => {
    const { onCommit, onSplitStory } = show();
    fireEvent.click(screen.getAllByRole('radio')[0]);
    fireEvent.click(screen.getByRole('button', { name: /Word it for me/ }));
    fireEvent.click(screen.getByRole('button', { name: /Next: what can be Done/ }));
    expect(screen.getByRole('heading', { name: /Topic Two: What can be Done this Sprint\?/ })).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /too big: split it/ })[0]);
    expect(onSplitStory).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /^Browse available slots/ }));
    fireEvent.click(screen.getByRole('button', { name: /Next: how will it get done/ }));
    expect(screen.getByRole('heading', { name: /Topic Three: How will the chosen work get done\?/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Plan day one for us/ }));
    fireEvent.click(screen.getByRole('button', { name: /Start Sprint 1/ }));
    const startWith = onCommit.mock.calls[0][4] as Record<string, string>;
    expect(Object.values(startWith)).toContain('s1');
  });

  it('puts the Developers where topic three planned them on day one', () => {
    const s = planSprint(initialScrumState(), 'g', ['s1'], undefined, 'discovery', { d1: 's1' });
    expect(s.assignments.d1).toBe('s1');
    expect(s.productBacklog.find((x) => x.id === 's1')!.status).toBe('doing');
  });

  it('offers Goal outcomes even when nothing is ready, since refining can wait for Planning', () => {
    let s = initialScrumState();
    s = { ...s, productBacklog: s.productBacklog.map((x) => ({ ...x, estimated: false })) };
    expect(goalOptions(s).length).toBeGreaterThan(0);
  });
});
