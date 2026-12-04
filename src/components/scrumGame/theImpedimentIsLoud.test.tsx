import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { ImpedimentSpot, PoliceLight } from './SprintTable';
import { DndContext } from '@dnd-kit/core';
import type { Impediment } from './types';

// Al, 4 December 2026: the impediment was "basically invisible - very easy to miss. Can it be
// dramatic? Maybe add a flashing police light?"

const blocker = (addressed: boolean): Impediment => ({ id: 'i', kind: 'blocker', title: "Waiting on another team's work", detail: 'd', addressed, daysToResolve: 2 });
const show = (imp: Impediment) => render(<DndContext><ImpedimentSpot imp={imp} devs={null} chosen={false} onTap={() => {}} renderDev /></DndContext>);

describe('an impediment costing the team is loud', () => {
  it('flashes a police light and pulses while nobody is on it', () => {
    const { container } = show(blocker(false));
    expect(screen.getByRole('img', { name: /Alarm/ })).toBeInTheDocument();
    expect(container.querySelector('.aa-beacon-a')).not.toBeNull();
    expect(container.querySelector('.aa-alarm-glow')).not.toBeNull();
    expect(screen.getByText('Blocker!')).toBeInTheDocument();
  });

  it('goes quiet once it is in hand', () => {
    const { container } = show(blocker(true));
    expect(container.querySelector('.aa-beacon-a, .aa-alarm-glow')).toBeNull();
    expect(screen.getByText('Blocker in hand')).toBeInTheDocument();
  });

  it('flashes no faster than WCAG allows, and holds still for reduced motion', () => {
    const css = readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/\.aa-beacon-a \{ animation: aa-beacon 1s/); // two changes a second, under three
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{\s*\.aa-beacon-a, \.aa-beacon-b, \.aa-alarm-glow \{ animation: none; \}/);
    render(<PoliceLight kind="distraction" on={false} />);
  });
});
