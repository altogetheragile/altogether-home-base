import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MindMapStudio } from './MindMapStudio';

vi.mock('@/hooks/useSiteSettings', () => ({ useSiteSettings: () => ({ settings: { show_ai_tools: false }, isLoading: false }) }));
vi.mock('@/hooks/useUserRole', () => ({ useUserRole: () => ({ data: null, isLoading: false }) }));

/** Any change at all: Tab adds an idea under the one chosen. */
const change = () => fireEvent.keyDown(screen.getByRole('application'), { key: 'Tab' });

const studio = () =>
  render(
    <MemoryRouter>
      <MindMapStudio />
    </MemoryRouter>,
  );

describe('the studio draws a map', () => {
  beforeEach(() => localStorage.clear());

  it('opens on the models, and an example opens as a map named by its levels', () => {
    const { container } = studio();
    expect(screen.getByText('What Are You Mapping?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'See an example Product Backlog' }));
    expect(screen.queryByText('What Are You Mapping?')).not.toBeInTheDocument();
    // The centre is the Product Goal; the coaching card asks for the next level, Epics
    const centre = container.querySelector('[data-node]');
    expect(centre?.textContent).toContain('Families plan');
    expect(screen.getByText('What large piece of value moves us towards the goal?')).toBeInTheDocument();
  });

  it('keeps the map for the next visit', () => {
    const first = studio();
    fireEvent.click(screen.getByRole('button', { name: 'See an example User Story Map' }));
    change();
    first.unmount();
    studio();
    expect(screen.queryByText('What Are You Mapping?')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /User Story Map/ })).toBeInTheDocument();
  });

  it('New keeps the map you had: it waits in My Maps, and opens again as you left it', () => {
    const { container } = studio();
    fireEvent.click(screen.getByRole('button', { name: 'See an example Product Backlog' }));
    change();
    const centre = () => container.querySelector('[data-node]')?.textContent ?? '';
    const confirm = vi.spyOn(window, 'confirm');

    fireEvent.click(screen.getByRole('button', { name: 'New map' }));
    fireEvent.click(screen.getByRole('button', { name: 'See an example OKRs' }));
    expect(confirm).not.toHaveBeenCalled();
    expect(centre()).toContain('Meadowbrook Zoo is the');

    fireEvent.click(screen.getByRole('button', { name: 'My maps' }));
    expect(screen.getByRole('heading', { name: 'My Maps' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Open Families plan/ }));
    expect(centre()).toContain('Families plan');
    confirm.mockRestore();
  });

  it('deletes a map only when you say so', () => {
    studio();
    fireEvent.click(screen.getByRole('button', { name: 'See an example Impact Map' }));
    change();
    fireEvent.click(screen.getByRole('button', { name: 'My maps' }));
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    fireEvent.click(screen.getByRole('button', { name: /^Delete Grow family visits/ }));
    expect(screen.getByRole('button', { name: /^Open Grow family visits/ })).toBeInTheDocument();
    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: /^Delete Grow family visits/ }));
    expect(screen.queryByRole('button', { name: /^Open Grow family visits/ })).not.toBeInTheDocument();
    confirm.mockRestore();
  });

  it('an example only looked at stays out of My Maps; the first change makes it yours', () => {
    const first = studio();
    fireEvent.click(screen.getByRole('button', { name: 'See an example Impact Map' }));
    expect(screen.getByRole('status')).toHaveTextContent('This is an example.');
    fireEvent.click(screen.getByRole('button', { name: 'My maps' }));
    expect(screen.queryByRole('heading', { name: 'My Maps' })).not.toBeInTheDocument();
    first.unmount();

    // Nothing was kept, so the next visit starts on the models
    const second = studio();
    expect(screen.getByText('What Are You Mapping?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'See an example Impact Map' }));
    change();
    expect(screen.queryByText(/This is an example\./)).not.toBeInTheDocument();
    second.unmount();
    studio();
    expect(screen.queryByText('What Are You Mapping?')).not.toBeInTheDocument();
  });

  it('puts "+" handles round the chosen idea: a child out, beside it above and below, a parent in', () => {
    const { container } = studio();
    fireEvent.click(screen.getByRole('button', { name: 'See an example Product Backlog' }));
    const ideas = () => container.querySelectorAll('[data-node]').length;
    // The centre takes children only, on either side
    expect([...container.querySelectorAll('[data-handle]')].map((b) => b.getAttribute('data-handle'))).toEqual(['child', 'child']);
    expect(screen.getAllByRole('button', { name: 'Add an epic' })).toHaveLength(2);

    // An Epic gets all four
    fireEvent.keyDown(screen.getByRole('application'), { key: 'ArrowRight' });
    const kinds = [...container.querySelectorAll('[data-handle]')].map((b) => b.getAttribute('data-handle')).sort();
    expect(kinds).toEqual(['child', 'parent', 'sibling', 'siblingBefore']);
    expect(screen.getByRole('button', { name: 'Add a feature (Tab)' })).toBeInTheDocument();

    const before = ideas();
    fireEvent.click(screen.getByRole('button', { name: 'Add a feature (Tab)' }));
    // The new idea opens for typing, so the handles step aside
    expect(screen.getByLabelText('Text of this idea')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-handle]')).toHaveLength(0);
    expect(ideas()).toBe(before + 1);
  });
});
