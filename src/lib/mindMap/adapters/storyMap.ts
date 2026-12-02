// User Story Map <-> mind map. The map's three tiers are the tree's three levels:
//
//   centre            the map's name
//   backbone step     first branches, left to right becomes clockwise
//   story             under each step
//   smaller story     under each story, highest priority first, with its slice as a tag: "Buy tickets [Now]"
//
// A mind map has no rows, so the slices travel two ways: as the tag on each smaller story, and as a
// last branch called "Slices" holding each slice with its Product Goal beneath it. Both are plain
// text, so they survive every format and can be edited by hand in MindManager.

import {
  StoryMap,
  BackboneStep,
  MapStory,
  SmallStory,
  Slice,
  SLICE_NAMES,
  newSlice,
  outcomeOf,
  slicePosition,
  sliceLabel,
  parseStoryMap,
} from '@/types/storyMap';
import { MindNode, mindNode } from '../tree';

export const SLICES_BRANCH = 'Slices';
const GOAL_PREFIX = 'Product Goal: ';
const TAG = /\s*\[([^\]]+)\]\s*$/;
const POSITIONED = /^(?:now|next|later(?: \d+)?|near|far)\s*:\s*(.+)$/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const storyMapToMindMap = (map: StoryMap, title = 'User Story Map'): MindNode => {
  // A detail's tag is its slice's position, short enough to type: "Pay online [Now]"
  const sliceName = (id: string | null) => {
    const i = id ? map.slices.findIndex((s) => s.id === id) : -1;
    return i < 0 ? undefined : slicePosition(i);
  };
  const steps = map.backbone.map((step) =>
    mindNode(step.name, step.stories.map((story) =>
      mindNode(story.title, story.smaller.map((c) => {
        const name = sliceName(c.sliceId);
        return mindNode(name ? `${c.title} [${name}]` : c.title, [], undefined, c.id);
      }), undefined, story.id),
    ), undefined, step.id),
  );
  const slices = mindNode(SLICES_BRANCH, map.slices.map((s, i) =>
    mindNode(sliceLabel(s, i), s.productGoal ? [mindNode(`${GOAL_PREFIX}${s.productGoal}`)] : [], undefined, s.id),
  ));
  return mindNode(title, [...steps, slices]);
};

export interface StoryMapImport {
  map: StoryMap;
  title: string;
  /** What did not fit, said plainly, so nothing is lost without the person knowing. */
  notes: string[];
}

const keepId = (n: MindNode) => (UUID.test(n.id) ? n.id : crypto.randomUUID());

/** Everything below a node, as one flat list in reading order. */
const flatten = (n: MindNode): MindNode[] => n.children.flatMap((c) => [c, ...flatten(c)]);

export const mindMapToStoryMap = (root: MindNode): StoryMapImport => {
  const notes: string[] = [];
  const isSlices = (n: MindNode) => n.text.trim().toLowerCase() === SLICES_BRANCH.toLowerCase();

  // Slices first, so the tags have something to match
  const slices: Slice[] = [];
  const slicesBranch = root.children.find(isSlices);
  slicesBranch?.children.forEach((s) => {
    const goalNode = s.children[0];
    const goal = (goalNode?.text ?? s.note ?? '').replace(/^product goal\s*:\s*/i, '');
    // "Now: Visitors can plan their trip": the position is where it sits, the rest is its outcome
    const text = s.text.trim();
    const named = POSITIONED.exec(text);
    slices.push({ id: keepId(s), name: named ? named[1].trim() : outcomeOf(text), productGoal: goal });
  });
  if (slices.length === 0) SLICE_NAMES.forEach(() => slices.push(newSlice()));

  // A tag names a slice by its position ("Now") or its outcome
  const sliceFor = (tag: string): string => {
    const t = tag.toLowerCase();
    const found = slices.find((s, i) => slicePosition(i).toLowerCase() === t || (s.name && s.name.toLowerCase() === t));
    if (found) return found.id;
    const added = newSlice(outcomeOf(tag));
    slices.push(added);
    notes.push(`Added a slice for "${tag}" because a detail was tagged with it.`);
    return added.id;
  };

  const small = (n: MindNode): SmallStory => {
    const tag = TAG.exec(n.text);
    return {
      id: keepId(n),
      title: tag ? n.text.slice(0, tag.index) : n.text,
      sliceId: tag ? sliceFor(tag[1].trim()) : null,
    };
  };

  let flattened = 0;
  const backbone: BackboneStep[] = root.children.filter((c) => !isSlices(c)).map((step) => ({
    id: keepId(step),
    name: step.text,
    stories: step.children.map((story): MapStory => ({
      id: keepId(story),
      title: story.text,
      smaller: story.children.flatMap((c) => {
        const deeper = flatten(c);
        flattened += deeper.length;
        return [c, ...deeper].map(small);
      }),
    })),
  }));
  if (flattened > 0) {
    notes.push(`${flattened} ${flattened === 1 ? 'idea was' : 'ideas were'} deeper than a detail, so ${flattened === 1 ? 'it now sits' : 'they now sit'} with the details under ${flattened === 1 ? 'its' : 'their'} user task.`);
  }

  const map = parseStoryMap({ version: 2, backbone, slices }) as StoryMap;
  return { map, title: root.text, notes };
};
