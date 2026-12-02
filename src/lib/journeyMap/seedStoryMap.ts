// A journey map seeds a User Story Map (agreed with Al, 2 December 2026). One way: the journey is
// left as it is, and the story map is the team's to rewrite.
//
//   stage          -> activity (the backbone), in the same order
//   action         -> user task under that activity
//   opportunity    -> detail under the stage's first user task
//   pain           -> detail as a prompt, "Answer the pain: ...", for the team to turn into a detail
//
// Thinking and feeling stay on the journey: they are the evidence for ordering the details, not
// things to build. Every detail starts outside any slice, because slicing is the team's call.
// A journey usually shows today and a story map the future, which is why the team rewrites.

import { newSlice, SLICE_NAMES, type StoryMap, type BackboneStep, type MapStory, type SmallStory } from '@/types/storyMap';
import type { JourneyMap } from '@/types/journeyMap';

const newId = () => crypto.randomUUID();

/** One idea per line, or per sentence when it is written as one paragraph. */
export const ideasIn = (text: string): string[] => {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean);
  if (lines.length !== 1) return lines;
  return lines[0].split(/(?<=[.!?])\s+(?=[A-Z])/).map((s) => s.trim()).filter(Boolean);
};

export const PAIN_PROMPT = 'Answer the pain: ';

export const storyMapFromJourney = (j: JourneyMap): { map: StoryMap; notes: string[] } => {
  let actions = 0;
  let details = 0;
  const backbone: BackboneStep[] = j.stages.map((stage) => {
    const stories: MapStory[] = stage.actions
      .filter((a) => a.text.trim())
      .map((a) => ({ id: newId(), title: a.text.trim(), smaller: [] }));
    if (stories.length === 0) stories.push({ id: newId(), title: '', smaller: [] });
    actions += stories.filter((s) => s.title).length;
    const smaller: SmallStory[] = [
      ...ideasIn(stage.opportunities).map((t) => ({ id: newId(), title: t, sliceId: null })),
      ...ideasIn(stage.pains).map((t) => ({ id: newId(), title: `${PAIN_PROMPT}${t}`, sliceId: null })),
    ];
    details += smaller.length;
    stories[0].smaller = smaller;
    return { id: newId(), name: stage.name.trim(), stories };
  });
  const map: StoryMap = { version: 2, backbone, slices: SLICE_NAMES.map(() => newSlice()) };
  const notes = [
    `${backbone.length} ${backbone.length === 1 ? 'stage became an activity' : 'stages became activities'}, ${actions} ${actions === 1 ? 'action a user task' : 'actions user tasks'} and ${details} ${details === 1 ? 'opportunity or pain a detail' : 'opportunities and pains details'}.`,
    'A journey shows today; a story map shows the future. Rewrite what came across, and slice the details yourselves.',
  ];
  return { map, notes };
};

/** Where an unsaved journey leaves its story map for the Story Map page to pick up. */
export const STORY_MAP_SEED_KEY = 'storyMap.fromJourney.v1';
