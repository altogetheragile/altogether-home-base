import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BuildCanvas } from './BuildCanvas';
import { initialScrumState } from './config';
import type { ScrumState } from './types';
import { THEMES } from './theme';

// Al, 4 December 2026: "Where are the images of the increment being built? I thought I asked for
// screen images or a rocket image showing the evolving increment?" It had been a list of icon tiles.

const withDone = (themeId: string, ids: string[]): ScrumState => {
  const s = initialScrumState(themeId);
  return { ...s, doneOrder: ids, productBacklog: s.productBacklog.map((x) => (ids.includes(x.id) ? { ...x, status: 'done' } : x)) };
};

describe('the Increment is drawn, piece by Done piece', () => {
  it('draws nothing before anything is Done', () => {
    const { container } = render(<BuildCanvas state={withDone('mission', [])} />);
    expect(container.querySelector('svg')).toBeNull();
    expect(screen.getByText(/The rocket starts the moment/)).toBeInTheDocument();
  });

  it('stacks rocket parts where they belong on a rocket, whatever order they were finished in', () => {
    const { container } = render(<BuildCanvas state={withDone('mission', ['m1', 'm2', 'm12'])} />); // computer, engine, fuel
    expect(screen.getByRole('img', { name: /A rocket with/ })).toBeInTheDocument();
    expect([...container.querySelectorAll('[data-part]')].map((g) => g.getAttribute('data-part'))).toEqual(['engine', 'fuel', 'flightComputer']);
  });

  it('labels each rocket part, so the player can see what has been built', () => {
    const { container } = render(<BuildCanvas state={withDone('mission', ['m1', 'm2'])} />);
    const labels = [...container.querySelectorAll('[data-label] text')].map((t) => t.textContent?.replace('●', '').trim());
    expect(labels).toEqual(['Main engine', 'Computer']);
  });

  it('shows one phone screen per Done booking item, in the order a customer meets them', () => {
    const { container } = render(<BuildCanvas state={withDone('booking', ['s3', 's1', 's2'])} />);
    expect([...container.querySelectorAll('[data-screen]')].map((f) => f.getAttribute('data-screen'))).toEqual(['browse', 'book', 'email']);
    expect(screen.getByText('Confirmation email')).toBeInTheDocument();
  });
});

describe('each product comes with a brief: Moore’s elevator pitch', () => {
  it('every theme fills every part of the pitch', () => {
    for (const t of THEMES) for (const part of Object.values(t.pitch)) expect(part.trim().length).toBeGreaterThan(2);
  });

  it('the board can open the pitch beside the picture', () => {
    render(<BuildCanvas state={withDone('mission', [])} />);
    expect(screen.getByText(/What is Kestrel\?/)).toBeInTheDocument();
    expect(screen.getByLabelText('Elevator pitch')).toHaveTextContent(/For a crew of three .* Unlike older capsules/);
  });
});
