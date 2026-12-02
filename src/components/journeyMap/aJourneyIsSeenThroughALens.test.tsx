import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { JourneyMapEditor } from './JourneyMapEditor';
import { parseJourneyMap, actionsFromText, exampleJourneyMap, NNG_JOURNEY_MAPPING, type JourneyMap } from '@/types/journeyMap';
import { examplePersona } from '@/types/persona';
import JourneyMapPage from '@/pages/JourneyMap';
import { toMarkdown } from '@/utils/journeyMap/exportJourneyMap';
import { validateArtifactData } from '@/types/artifacts/schemas';

// The journey map in the Nielsen Norman Group's layout: a lens (persona, scenario, expectations),
// stages named as things the user does, separate actions under each (they become a story map's
// user tasks), then thinking, feeling, pains and opportunities.

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('@/hooks/useProjectArtifacts', () => ({ useProjectArtifactMutations: () => ({ updateArtifact: { mutateAsync: vi.fn() } }) }));
vi.mock('@/components/coaching/CoachChat', () => ({ CoachChat: () => null }));
vi.mock('@/components/projects/SaveToProjectDialog', () => ({ SaveToProjectDialog: () => null }));
vi.mock('@/components/Navigation', () => ({ default: () => null }));
vi.mock('@/components/Footer', () => ({ default: () => null }));
vi.mock('@/components/seo/SEOHead', () => ({ SEOHead: () => null }));
vi.mock('sonner', () => ({ toast: { info: vi.fn(), success: vi.fn(), error: vi.fn() } }));

const OLD = {
  personaName: 'Sam',
  stages: [{ id: 's1', name: 'Arrive', doing: 'Parks the car\nFinds the gate', thinking: '', feeling: '', pains: 'Queues', opportunities: '' }],
};

const show = (data: JourneyMap) =>
  render(<MemoryRouter><JourneyMapEditor initialData={data} artifactId="a" projectId="p" /></MemoryRouter>);
const actions = () => screen.getAllByLabelText('Action').map((i) => (i as HTMLInputElement).value);

describe('a journey is seen through a lens', () => {
  beforeEach(() => localStorage.clear());

  it('reads a map saved before actions: each line of "doing" becomes an action', () => {
    const j = parseJourneyMap(OLD)!;
    expect(j.stages[0].actions.map((a) => a.text)).toEqual(['Parks the car', 'Finds the gate']);
    expect(j.stages[0].pains).toBe('Queues');
    expect([j.scenario, j.expectations]).toEqual(['', '']);
    expect(validateArtifactData('journey-map', OLD).valid).toBe(true);
    expect(validateArtifactData('journey-map', j).valid).toBe(true);
  });

  it('turns a pasted or coached list into actions, without its bullets', () => {
    expect(actionsFromText('- Buy tickets\n2. Print them\n\n• Pack lunch').map((a) => a.text)).toEqual(['Buy tickets', 'Print them', 'Pack lunch']);
  });

  it('asks for the scenario and expectations, and names stages as things the user does', () => {
    show(parseJourneyMap(OLD)!);
    expect(screen.getByLabelText('Scenario')).toHaveAttribute('placeholder', 'What is this persona trying to do, start to finish?');
    expect(screen.getByLabelText('Expectations')).toBeInTheDocument();
    expect(screen.getByLabelText('Stage').getAttribute('title')).toMatch(/"Plan the visit", not "Planning"/);
  });

  it('types a list of actions: Enter adds the next, Backspace on an empty one removes it', () => {
    show(parseJourneyMap(OLD)!);
    expect(actions()).toEqual(['Parks the car', 'Finds the gate']);
    fireEvent.keyDown(screen.getAllByLabelText('Action')[0], { key: 'Enter' });
    expect(actions()).toEqual(['Parks the car', '', 'Finds the gate']);
    fireEvent.change(screen.getAllByLabelText('Action')[1], { target: { value: 'Pays for parking' } });
    expect(actions()).toEqual(['Parks the car', 'Pays for parking', 'Finds the gate']);
    fireEvent.keyDown(screen.getAllByLabelText('Action')[2], { key: 'Enter' });
    fireEvent.keyDown(screen.getAllByLabelText('Action')[3], { key: 'Backspace' });
    expect(actions()).toEqual(['Parks the car', 'Pays for parking', 'Finds the gate']);
  });

  it('only pains and opportunities go to the backlog, not actions', () => {
    show(parseJourneyMap(OLD)!);
    expect(screen.getAllByRole('button', { name: /Promote/ })).toHaveLength(2);
  });

  it('exports the lens and the actions as a list', () => {
    const j = { ...parseJourneyMap(OLD)!, scenario: 'A day at the zoo' };
    const md = toMarkdown(j);
    expect(md).toContain('**Scenario:** A day at the zoo');
    expect(md).toContain('**Actions:**\n\n- Parks the car\n- Finds the gate');
  });

  it('says where its layout comes from, with a link to NN/g', () => {
    render(<MemoryRouter><JourneyMapPage /></MemoryRouter>);
    const link = screen.getByRole('link', { name: 'Journey Mapping 101' });
    expect(link).toHaveAttribute('href', NNG_JOURNEY_MAPPING.url);
    expect(screen.getByText(/This map adds pains/)).toBeInTheDocument();
  });

  it("follows one family: the persona example is the journey example's actor", () => {
    expect(exampleJourneyMap().personaName).toBe(examplePersona().name);
  });
});
