import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { storyMapFromJourney, ideasIn, PAIN_PROMPT, STORY_MAP_SEED_KEY } from './seedStoryMap';
import { parseJourneyMap, exampleJourneyMap } from '@/types/journeyMap';
import { exampleStoryMap } from '@/types/storyMap';
import { validateArtifactData } from '@/types/artifacts/schemas';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('@/hooks/useProjectArtifacts', () => ({ useProjectArtifactMutations: () => ({ updateArtifact: { mutateAsync: vi.fn() } }) }));
vi.mock('@/components/coaching/CoachChat', () => ({ CoachChat: () => null }));
vi.mock('@/components/projects/SaveToProjectDialog', () => ({ SaveToProjectDialog: () => null }));
const info = vi.fn();
vi.mock('sonner', () => ({ toast: { info: (...a: unknown[]) => info(...a), success: vi.fn(), error: vi.fn() } }));

import { StoryMapEditor } from '@/components/storyMap/StoryMapEditor';

const JOURNEY = parseJourneyMap({
  personaName: 'A family',
  scenario: 'A day at the zoo',
  stages: [
    { id: 'a', name: 'Plan the visit', actions: [{ id: '1', text: 'Buy tickets' }, { id: '2', text: 'Check opening times' }],
      thinking: 'Is it worth the money?', feeling: 'Excited', pains: 'The prices are hard to find.', opportunities: 'Show a family price. Let them pay online.' },
    { id: 'b', name: 'Arrive', actions: [{ id: '3', text: '' }], thinking: '', feeling: '', pains: '', opportunities: '' },
  ],
})!;

describe('a journey seeds a story map', () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); info.mockClear(); });

  it('makes stages activities, actions user tasks, and opportunities and pains details', () => {
    const { map } = storyMapFromJourney(JOURNEY);
    expect(map.backbone.map((b) => b.name)).toEqual(['Plan the visit', 'Arrive']);
    expect(map.backbone[0].stories.map((s) => s.title)).toEqual(['Buy tickets', 'Check opening times']);
    expect(map.backbone[0].stories[0].smaller.map((c) => c.title)).toEqual([
      'Show a family price.', 'Let them pay online.', `${PAIN_PROMPT}The prices are hard to find.`,
    ]);
    // A stage with no actions still gets its column, ready for the team to name
    expect(map.backbone[1].stories.map((s) => s.title)).toEqual(['']);
  });

  it('leaves every detail unsliced, with Now, Next and Later ready, and is a valid story map', () => {
    const { map } = storyMapFromJourney(JOURNEY);
    expect(map.slices).toHaveLength(3);
    expect(map.backbone.flatMap((b) => b.stories.flatMap((s) => s.smaller)).every((c) => c.sliceId === null)).toBe(true);
    expect(validateArtifactData('story-map', map).valid).toBe(true);
  });

  it('leaves thinking and feeling on the journey', () => {
    const titles = JSON.stringify(storyMapFromJourney(JOURNEY).map);
    expect(titles).not.toContain('worth the money');
    expect(titles).not.toContain('Excited');
  });

  it('says what came across, and that the team rewrites it', () => {
    const { notes } = storyMapFromJourney(JOURNEY);
    expect(notes[0]).toBe('2 stages became activities, 2 actions user tasks and 3 opportunities and pains details.');
    expect(notes[1]).toMatch(/A journey shows today; a story map shows the future/);
  });

  it('splits ideas by line, or by sentence when written as one paragraph', () => {
    expect(ideasIn('- One\n- Two')).toEqual(['One', 'Two']);
    expect(ideasIn('Lead with the outcome, not the form. Show a worked example.')).toEqual(['Lead with the outcome, not the form.', 'Show a worked example.']);
    expect(ideasIn('')).toEqual([]);
  });

  it('seeds the example journey without losing an action', () => {
    const j = exampleJourneyMap();
    const { map } = storyMapFromJourney(j);
    expect(map.backbone.flatMap((b) => b.stories.map((s) => s.title))).toEqual(j.stages.flatMap((s) => s.actions.map((a) => a.text)));
  });

  it("seeds the Story Map example's own backbone and user tasks from the example journey", () => {
    const shape = (m: ReturnType<typeof exampleStoryMap>) => m.backbone.map((b) => [b.name, b.stories.map((s) => s.title)]);
    expect(shape(storyMapFromJourney(exampleJourneyMap()).map)).toEqual(shape(exampleStoryMap()));
  });

  it('opens on the Story Map page in this browser, once', () => {
    sessionStorage.setItem(STORY_MAP_SEED_KEY, JSON.stringify(storyMapFromJourney(JOURNEY)));
    render(<MemoryRouter><StoryMapEditor /></MemoryRouter>);
    expect((screen.getByDisplayValue('Plan the visit') as HTMLInputElement).value).toBe('Plan the visit');
    expect(screen.getByDisplayValue('Check opening times')).toBeInTheDocument();
    expect(sessionStorage.getItem(STORY_MAP_SEED_KEY)).toBeNull();
    expect(JSON.parse(localStorage.getItem('storyMap.v1')!).backbone[0].name).toBe('Plan the visit');
    expect(info).toHaveBeenCalledTimes(2);
  });
});
