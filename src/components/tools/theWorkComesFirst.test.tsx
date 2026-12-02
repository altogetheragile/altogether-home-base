import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ToolBar, INITIATIVE_EXPLAINED } from './ToolBar';
import { ToolPageHeader } from './ToolPageHeader';
import { PersonaEditor } from '@/components/persona/PersonaEditor';
import { HUB_CARDS } from '@/config/hubCards';

// The tools shell after the 2 December site review: the work comes first, Save waits for work of
// your own, the exports fold into one menu, and an example says it is one.

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('@/hooks/useProjectArtifacts', () => ({ useProjectArtifactMutations: () => ({ updateArtifact: { mutateAsync: vi.fn() } }) }));
vi.mock('@/components/coaching/CoachChat', () => ({ CoachChat: () => null }));
vi.mock('@/components/projects/SaveToProjectDialog', () => ({ SaveToProjectDialog: () => null }));
vi.mock('sonner', () => ({ toast: { info: vi.fn(), success: vi.fn(), error: vi.fn() } }));

const save = () => screen.getByRole('button', { name: /Save to Initiative/ });

describe('the work comes first', () => {
  beforeEach(() => localStorage.clear());

  it('keeps Save quiet until there is work of your own, and says what an Initiative is', () => {
    const { rerender } = render(<ToolBar isArtifact={false} onSave={vi.fn()} hasOwnWork={false} />);
    expect(save().className).toMatch(/border/);
    expect(save()).toHaveAttribute('title', INITIATIVE_EXPLAINED);
    rerender(<ToolBar isArtifact={false} onSave={vi.fn()} hasOwnWork />);
    expect(save().className).toMatch(/bg-primary/);
  });

  it('folds every export into one menu', () => {
    render(<ToolBar isArtifact={false} hasOwnWork exports={[{ label: 'PNG image', onSelect: vi.fn() }, { label: 'JSON', onSelect: vi.fn() }]} />);
    expect(screen.queryByRole('button', { name: 'JSON' })).toBeNull();
    expect(screen.getByRole('button', { name: /Export/ })).toBeInTheDocument();
  });

  it('opens on the example, says so, and lets it go on the first change', () => {
    render(<MemoryRouter><PersonaEditor /></MemoryRouter>);
    const banner = screen.getByTestId('example-banner');
    expect(banner).toHaveTextContent('This is an example. Change anything and it becomes yours.');
    expect(save().className).toMatch(/border/);
    fireEvent.change(screen.getByPlaceholderText(/What is this persona based on/), { target: { value: 'Six parents at the gate' } });
    expect(screen.queryByTestId('example-banner')).toBeNull();
    expect(save().className).toMatch(/bg-primary/);
  });

  it('starts blank from the banner without asking, since nothing of yours is lost', () => {
    const confirm = vi.spyOn(window, 'confirm');
    render(<MemoryRouter><PersonaEditor /></MemoryRouter>);
    fireEvent.click(within(screen.getByTestId('example-banner')).getByRole('button', { name: 'Start Blank' }));
    expect(confirm).not.toHaveBeenCalled();
    expect(screen.queryByTestId('example-banner')).toBeNull();
    expect(screen.getByRole('button', { name: /Example/ })).toBeInTheDocument();
  });

  it('does not call your own saved work an example', () => {
    localStorage.setItem('persona.v1', JSON.stringify({ name: 'Jo', role: 'Grandparent' }));
    render(<MemoryRouter><PersonaEditor /></MemoryRouter>);
    expect(screen.queryByTestId('example-banner')).toBeNull();
  });

  it("names a tool and says what it is for in the hub's words, with the rest folded away", () => {
    render(<MemoryRouter><ToolPageHeader toolKey="story-map"><p>The long version</p></ToolPageHeader></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('User Story Map');
    expect(screen.getByText(HUB_CARDS.find((c) => c.key === 'story-map')!.line)).toBeInTheDocument();
    expect(screen.getByText('How this works').closest('details')).not.toHaveAttribute('open');
  });
});
