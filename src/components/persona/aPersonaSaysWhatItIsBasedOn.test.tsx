import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PersonaEditor } from './PersonaEditor';
import { parsePersona, examplePersona, personaBasis, PERSONA_STRETCH } from '@/types/persona';
import { toMarkdown } from '@/utils/persona/exportPersona';
import { validateArtifactData } from '@/types/artifacts/schemas';

// A persona is only as good as what it is based on (Alan Cooper built them from research). The card
// says "Assumed" until "Based on" is filled in.

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('@/hooks/useProjectArtifacts', () => ({ useProjectArtifactMutations: () => ({ updateArtifact: { mutateAsync: vi.fn() } }) }));
vi.mock('@/components/coaching/CoachChat', () => ({ CoachChat: () => null }));
vi.mock('@/components/projects/SaveToProjectDialog', () => ({ SaveToProjectDialog: () => null }));
vi.mock('sonner', () => ({ toast: { info: vi.fn(), success: vi.fn(), error: vi.fn() } }));

const OLD = { name: 'Sam', role: 'Parent', context: '', goals: 'A good day out', pains: '', behaviours: '', quote: '', image: '' };

describe('a persona says what it is based on', () => {
  beforeEach(() => localStorage.clear());

  it('reads a persona saved before "Based on" as assumed', () => {
    const p = parsePersona(OLD)!;
    expect(p.evidence).toBe('');
    expect(personaBasis(p).label).toBe('Assumed');
    expect(validateArtifactData('persona', p).valid).toBe(true);
  });

  it('shows Assumed on the card until it says what it is based on', () => {
    render(<MemoryRouter><PersonaEditor initialData={parsePersona(OLD)!} artifactId="a" projectId="p" /></MemoryRouter>);
    expect(screen.getByText(PERSONA_STRETCH)).toBeInTheDocument();
    expect(screen.getByTestId('persona-basis')).toHaveTextContent('ASSUMED');
    fireEvent.change(screen.getByPlaceholderText(/What is this persona based on/), { target: { value: 'Six parents at the gate' } });
    expect(screen.getByTestId('persona-basis')).toHaveTextContent('BASED ON EVIDENCE');
  });

  it('the example says what it is based on, and so does its export', () => {
    const p = examplePersona();
    expect(personaBasis(p).label).toBe('Based on evidence');
    expect(toMarkdown(p)).toContain('*Based on evidence*');
    expect(toMarkdown(p)).toContain('**Based on:** Six parents interviewed');
    expect(toMarkdown(parsePersona(OLD)!)).toContain('*Assumed*');
  });
});
