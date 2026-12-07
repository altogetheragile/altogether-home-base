import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { BuildCanvas } from './BuildCanvas';
import { initialScrumState } from './config';
import type { ScrumState } from './types';
import { THEMES } from './theme';
import { splitStory } from './engine';

// Al, 4 December 2026: "Where are the images of the increment being built? I thought I asked for
// screen images or a rocket image showing the evolving increment?" It had been a list of icon tiles.

const withDone = (themeId: string, ids: string[]): ScrumState => {
  const s = initialScrumState(themeId);
  return { ...s, doneOrder: ids, productBacklog: s.productBacklog.map((x) => (ids.includes(x.id) ? { ...x, status: 'done' } : x)) };
};

describe('the Increment is drawn, piece by Done piece', () => {
  it('draws only the outline before anything is Done', () => {
    const { container } = render(<BuildCanvas state={withDone('mission', [])} />);
    expect(container.querySelector('[data-part]')).toBeNull();
    expect(container.querySelectorAll('[data-outline-part]')).toHaveLength(13);
    expect(screen.getByRole('img', { name: /nothing built yet/ })).toBeInTheDocument();
    expect(screen.getByText(/The outline is the whole Kestrel/)).toBeInTheDocument();
  });

  // Al, 4 December 2026: "Where can I see the full rocket for comparison?" Then, 7 December 2026:
  // "when the rocket build it does not match the overall rocket picture. Can we add new increments
  // to an outline of the whole rocket?"
  it('draws each Done part on the outline of the whole rocket, in the place it has on it', () => {
    const { container } = render(<BuildCanvas state={withDone('mission', ['m2'])} />);
    const outline = [...container.querySelectorAll('[data-outline-part]')].map((g) => g.getAttribute('data-outline-part'));
    expect(outline[0]).toBe('fuel'); // the engine is built, so the outline starts above it
    expect(outline[outline.length - 1]).toBe('abort');
    expect(outline).not.toContain('engine');
    expect(outline).toEqual(expect.arrayContaining(['heatShield', 'parachutes', 'docking']));
    expect(container.querySelectorAll('[data-part]')).toHaveLength(1); // only what is Done is in colour
    expect(screen.queryByRole('complementary', { name: "What we're aiming for" })).toBeNull(); // one picture, not two
  });

  it('puts a part where it sits on the finished rocket, not stacked on the last one', () => {
    const y = (container: HTMLElement, key: string) =>
      Number(/translate\(0 ([\d.]+)\)/.exec(container.querySelector(`[data-part="${key}"],[data-outline-part="${key}"]`)!.getAttribute('transform')!)![1]);
    const outlineOnly = render(<BuildCanvas state={withDone('mission', [])} />).container;
    const computerOnly = render(<BuildCanvas state={withDone('mission', ['m1'])} />).container;
    expect(y(computerOnly, 'flightComputer')).toBe(y(outlineOnly, 'flightComputer'));
  });

  it('does not show a rocket outline for the booking app', () => {
    const { container } = render(<BuildCanvas state={withDone('booking', [])} />);
    expect(container.querySelector('[data-whole-rocket]')).toBeNull();
  });

  it('orders rocket parts where they belong on a rocket, whatever order they were finished in', () => {
    const { container } = render(<BuildCanvas state={withDone('mission', ['m1', 'm2', 'm12'])} />); // computer, engine, fuel
    expect(screen.getByRole('img', { name: /built/ })).toBeInTheDocument();
    expect([...container.querySelectorAll('[data-part]')].map((g) => g.getAttribute('data-part'))).toEqual(['engine', 'fuel', 'flightComputer']);
  });

  it('labels each rocket part, so the player can see what has been built', () => {
    const { container } = render(<BuildCanvas state={withDone('mission', ['m1', 'm2'])} />);
    const labels = [...container.querySelectorAll('[data-label] text')].map((t) => t.textContent?.replace('●', '').trim());
    expect(labels).toEqual(['Main engine', 'Computer']);
  });

  it('draws a split item as one part: faded and "1 of 2" until every piece is Done', () => {
    const split = splitStory(initialScrumState('mission'), 'm2'); // The engine ignites and shuts down safely / runs a full-length burn
    const done = (ids: string[]): ScrumState => ({ ...split, doneOrder: ids, productBacklog: split.productBacklog.map((x) => (ids.includes(x.id) ? { ...x, status: 'done' } : x)) });
    const half = render(<BuildCanvas state={done(['m2a'])} />);
    expect(half.container.querySelectorAll('[data-part="engine"]')).toHaveLength(1);
    expect(half.container.querySelector('[data-partial]')).not.toBeNull();
    expect(half.container.querySelector('[data-label] text')?.textContent).toMatch(/Main engine/); expect(half.container.textContent).toMatch(/1 of 2 Done/);
    half.unmount();
    const both = render(<BuildCanvas state={done(['m2a', 'm2b'])} />);
    expect(both.container.querySelectorAll('[data-part="engine"]')).toHaveLength(1);
    expect(both.container.querySelector('[data-partial]')).toBeNull();
    expect(both.container.querySelector('[data-label] text')?.textContent).not.toMatch(/of 2/);
  });

  it('splits into two named outcomes, never "(1)" and "(2)"', () => {
    const split = splitStory(initialScrumState('mission'), 'm2');
    expect(split.productBacklog.filter((x) => /^m2[ab]$/.test(x.id)).map((x) => x.title))
      .toEqual(['The engine ignites and shuts down safely', 'The engine runs a full-length burn']);
    const booking = splitStory(initialScrumState('booking'), 's1');
    expect(booking.productBacklog.filter((x) => /^s1[ab]$/.test(x.id)).map((x) => x.title)).toEqual(["See this week's free slots", 'Filter slots by day and time']);
  });

  it('"The crew comes home safely" adds a heat shield and parachutes; split, each half adds its own', () => {
    const whole = render(<BuildCanvas state={withDone('mission', ['m8'])} />);
    expect([...whole.container.querySelectorAll('[data-part]')].map((g) => g.getAttribute('data-part'))).toEqual(['heatShield', 'parachutes']);
    whole.unmount();
    const fresh = initialScrumState('mission');
    const sized = { ...fresh, productBacklog: fresh.productBacklog.map((x) => (x.id === 'm8' ? { ...x, estimated: true, points: 21 } : x)) };
    const split = splitStory(sized, 'm8');
    expect(split.productBacklog.filter((x) => /^m8[ab]$/.test(x.id)).map((x) => x.title)).toEqual(['The capsule survives re-entry', 'The parachutes bring the capsule down softly']);
    const half: ScrumState = { ...split, doneOrder: ['m8a'], productBacklog: split.productBacklog.map((x) => (x.id === 'm8a' ? { ...x, status: 'done' } : x)) };
    const drawn = render(<BuildCanvas state={half} />);
    expect([...drawn.container.querySelectorAll('[data-part]')].map((g) => g.getAttribute('data-part'))).toEqual(['heatShield']);
    expect(drawn.container.querySelector('[data-partial]')).toBeNull();
  });

  it('every theme item has two named halves', () => {
    for (const t of THEMES) for (const i of t.items) expect(i.splits?.map((h) => h.name.length > 5)).toEqual([true, true]);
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

// Al, 7 December 2026: "Can this pop up if I click it to a larger image?"
describe('the picture opens larger', () => {
  it('opens the rocket, on its outline, when the picture is clicked', () => {
    render(<BuildCanvas state={withDone('mission', ['m1', 'm2'])} />);
    expect(document.querySelector('[data-enlarged]')).toBeNull();
    fireEvent.click(screen.getByTitle('Click to see it larger'));
    const big = screen.getByRole('dialog');
    expect(within(big).getByText('The rocket so far')).toBeInTheDocument();
    expect(big.querySelector('[data-whole-rocket]')).not.toBeNull();
    expect(big.querySelectorAll('[data-part]')).toHaveLength(2);
  });

  it('has a button for it too, and works for the booking journey', () => {
    render(<BuildCanvas state={withDone('booking', ['s1', 's2'])} />);
    fireEvent.click(screen.getByRole('button', { name: 'Show the picture larger' }));
    const big = screen.getByRole('dialog');
    expect(big.querySelectorAll('[data-screen]')).toHaveLength(2);
    expect(big.querySelector('[data-whole-rocket]')).toBeNull();
  });
});
