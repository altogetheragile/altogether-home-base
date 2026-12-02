import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { StoryMapEditor } from './StoryMapEditor';
import type { StoryMap } from '@/types/storyMap';

// The editor draws Patton's three tiers: activities, user tasks, details in priority order (once the
// backbone, stories and smaller stories), with Now / Next / Later slices across the details, each
// with its own Product Goal.

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('@/hooks/useProjectArtifacts', () => ({ useProjectArtifactMutations: () => ({ updateArtifact: { mutateAsync: vi.fn() } }) }));
vi.mock('@/components/coaching/CoachChat', () => ({ CoachChat: () => null }));
vi.mock('@/components/projects/SaveToProjectDialog', () => ({ SaveToProjectDialog: () => null }));
vi.mock('sonner', () => ({ toast: { info: vi.fn(), success: vi.fn(), error: vi.fn() } }));

const MAP: StoryMap = {
  version: 2,
  slices: [
    { id: 'now', name: 'Families can buy tickets online', productGoal: 'We believe online tickets will fill opening weekend.' },
    { id: 'next', name: 'Members skip the queue', productGoal: '' },
  ],
  backbone: [{ id: 'b1', name: 'Plan the visit', stories: [{ id: 's1', title: 'Purchase tickets', smaller: [
    { id: 'x1', title: 'Select ticket', sliceId: 'now' },
    { id: 'x2', title: 'Check out securely', sliceId: 'now' },
  ] }] }],
};

const show = () => render(<MemoryRouter><StoryMapEditor initialData={MAP} artifactId="a" projectId="p" /></MemoryRouter>);
const smaller = () => screen.getAllByLabelText('Detail').map((t) => (t as HTMLTextAreaElement).value);

describe('the map is sliced into goals', () => {
  beforeEach(() => localStorage.clear());

  it('draws the activity, the user task under it and the details', () => {
    show();
    expect((screen.getByLabelText('Activity') as HTMLInputElement).value).toBe('Plan the visit');
    expect((screen.getByLabelText('User task') as HTMLTextAreaElement).value).toBe('Purchase tickets');
    expect(smaller()).toEqual(['Select ticket', 'Check out securely']);
  });

  it('keeps the names people may already know, in the help and on each tier', () => {
    show();
    expect(screen.getByText(/Also called the backbone, stories and smaller stories/)).toBeInTheDocument();
    expect(screen.getByLabelText('Activity')).toHaveAttribute('title', 'Activity (also called a backbone step)');
    expect(screen.getByLabelText('User task')).toHaveAttribute('title', 'User task (also called a story)');
    expect(screen.getAllByLabelText('Detail')[0]).toHaveAttribute('title', 'Detail (also called a smaller story)');
  });

  it('gives each slice its own Product Goal', () => {
    show();
    expect((screen.getByLabelText('Now Product Goal') as HTMLTextAreaElement).value).toMatch(/online tickets/);
    expect((screen.getByLabelText('Next Product Goal') as HTMLTextAreaElement).value).toBe('');
  });

  it('raises a smaller story in priority by moving it up its column', () => {
    show();
    fireEvent.click(screen.getAllByLabelText('Higher priority')[1]);
    expect(smaller()).toEqual(['Check out securely', 'Select ticket']);
  });

  it('names each slice by its outcome; Now, Next and Later are where it sits', () => {
    show();
    expect((screen.getByLabelText('Now outcome') as HTMLTextAreaElement).value).toBe('Families can buy tickets online');
    expect((screen.getByLabelText('Next outcome') as HTMLTextAreaElement).value).toBe('Members skip the queue');
  });

  it('sends the slice at the top, and Next becomes Now when moved up', () => {
    show();
    expect(screen.getByRole('button', { name: /Send Now to Backlog/ })).toBeTruthy();
    const next = screen.getByLabelText('Next Product Goal').closest('div')!.parentElement!;
    fireEvent.click(within(next).getByLabelText('Move slice up'));
    // The outcome moves with the slice; the position is where it now sits
    expect((screen.getByLabelText('Now outcome') as HTMLTextAreaElement).value).toBe('Members skip the queue');
    expect((screen.getByLabelText('Next outcome') as HTMLTextAreaElement).value).toBe('Families can buy tickets online');
  });

  it('adds a smaller story straight into the slice it was added in', () => {
    show();
    fireEvent.click(screen.getAllByRole('button', { name: /Add detail/ })[1]); // the Next row
    const selects = screen.getAllByLabelText('Slice') as HTMLSelectElement[];
    expect(selects.map((s) => s.value)).toEqual(['now', 'now', 'next']);
  });
});
