import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MindMapStudio } from './MindMapStudio';

vi.mock('@/hooks/useSiteSettings', () => ({ useSiteSettings: () => ({ settings: { show_ai_tools: false }, isLoading: false }) }));
vi.mock('@/hooks/useUserRole', () => ({ useUserRole: () => ({ data: null, isLoading: false }) }));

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
    first.unmount();
    studio();
    expect(screen.queryByText('What Are You Mapping?')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /User Story Map/ })).toBeInTheDocument();
  });

  it('asks before New throws away the map you have, and keeps it if you say no', () => {
    const { container } = studio();
    fireEvent.click(screen.getByRole('button', { name: 'See an example Product Backlog' }));
    const centre = () => container.querySelector('[data-node]')?.textContent ?? '';
    expect(centre()).toContain('Families plan');

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    fireEvent.click(screen.getByRole('button', { name: 'New map' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Start blank' })[0]);
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(confirm.mock.calls[0][0]).toContain('cannot be undone');
    fireEvent.click(screen.getByRole('button', { name: 'Back to my map' }));
    expect(centre()).toContain('Families plan');

    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: 'New map' }));
    fireEvent.click(screen.getByRole('button', { name: 'See an example OKRs' }));
    expect(centre()).toContain('Meadowbrook Zoo is the');
    confirm.mockRestore();
  });

  it('does not ask when there is nothing to lose', () => {
    studio();
    const confirm = vi.spyOn(window, 'confirm');
    fireEvent.click(screen.getByRole('button', { name: 'See an example Impact Map' }));
    expect(confirm).not.toHaveBeenCalled();
    confirm.mockRestore();
  });
});
