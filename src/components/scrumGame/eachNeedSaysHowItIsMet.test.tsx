import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SprintPlanning } from './SprintPlanning';
import { SprintReview } from './SprintReview';
import { initialScrumState } from './config';
import { missionTheme, bookingTheme } from './theme';
import { planSprint, splitStory, howOf } from './engine';
import type { ScrumState } from './types';

// Al, 6 December 2026: "The PBIs are user needs and it is hard to see how they were fulfilled at the
// Sprint Review. What is added to meet each need?" Each rocket item now says what the Developers add,
// in Topic Three of Sprint Planning, and the Review shows what was added for each item in the Increment.

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

describe('every rocket need says how it is met', () => {
  // The booking theme too (Al, 7 December 2026: "Add hows for the booking theme too").
  for (const theme of [missionTheme, bookingTheme]) {
    it(`${theme.name}: has a how for every item and for each half it splits into`, () => {
      for (const i of theme.items) {
        expect(i.how, i.id).toBeTruthy();
        for (const h of i.splits ?? []) expect(h.how, h.name).toBeTruthy();
      }
    });
  }

  it('shows a booking item its how at the Review, with no part chips', () => {
    const planned = planSprint(initialScrumState('booking'), 'Customers know their booking is safe', ['s3']);
    const state: ScrumState = {
      ...planned, phase: 'review',
      productBacklog: planned.productBacklog.map((x) => (x.id === 's3' ? { ...x, status: 'done', effortRemaining: 0 } : x)),
      doneOrder: ['s3'],
    };
    render(<MemoryRouter><SprintReview state={state} onContinue={vi.fn()} onEnd={vi.fn()} /></MemoryRouter>);
    const added = document.querySelector('[data-added="s3"]') as HTMLElement;
    expect(added).toHaveTextContent('Send an email when a booking is made, with the details and a calendar invite.');
    expect(added).not.toHaveTextContent('Added:');
  });

  it('gives a split half its own how, not the whole item’s', () => {
    const s = splitStory(initialScrumState('mission'), 'm2');
    expect(s.productBacklog.find((x) => x.id === 'm2a')!.how).toBe('Build the main engine with its igniter and shut-off valves.');
  });

  it('finds the how for a game saved before items carried one', () => {
    const s = splitStory(initialScrumState('mission'), 'm2');
    const old = { ...s, productBacklog: s.productBacklog.map(({ how: _how, ...x }) => x) };
    expect(howOf(old, old.productBacklog.find((x) => x.id === 'm2b')!)).toMatch(/full-length burn/);
    expect(howOf(old, old.productBacklog.find((x) => x.id === 'm3')!)).toMatch(/radios, headsets and aerials/);
  });
});

describe('Topic Three shows what will be added', () => {
  it('names the parts each chosen item adds, and how', () => {
    const state = { ...initialScrumState('mission'), phase: 'planning' as const };
    render(<MemoryRouter><SprintPlanning state={state} onCommit={vi.fn()} onSetTeam={vi.fn()} onSetDod={vi.fn()} onMoveStory={vi.fn()} onEstimate={vi.fn()} onSplitStory={vi.fn()} /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText(/Sprint Goal, in your words/), { target: { value: 'The crew can talk to the ground' } });
    fireEvent.click(screen.getByRole('button', { name: /Next: what can be Done/ }));
    fireEvent.click(screen.getByRole('button', { name: /^The crew and the ground can talk/ }));
    fireEvent.click(screen.getByRole('button', { name: /Next: how will it get done/ }));
    const how = document.querySelector('[data-how="m3"]') as HTMLElement;
    expect(how).toHaveTextContent(/Fit radios, headsets and aerials/);
    expect(within(how).getByText('Adds: Comms array')).toBeInTheDocument();
  });
});

describe('the Review shows what was added for each need', () => {
  it('lists the parts added beside each Done item', () => {
    const planned = planSprint(initialScrumState('mission'), 'The crew comes home safely', ['m8']);
    const state: ScrumState = {
      ...planned, phase: 'review',
      productBacklog: planned.productBacklog.map((x) => (x.id === 'm8' ? { ...x, status: 'done', effortRemaining: 0 } : x)),
      doneOrder: ['m8'],
    };
    render(<MemoryRouter><SprintReview state={state} onContinue={vi.fn()} onEnd={vi.fn()} /></MemoryRouter>);
    const added = document.querySelector('[data-added="m8"]') as HTMLElement;
    expect(added).toHaveTextContent('Added: Heat shield and Parachutes.');
    expect(added).toHaveTextContent(/parachute pack near the top/);
  });
});
