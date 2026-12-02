import type { MindNode } from './tree';

// The models a mind map can follow. In each one the level of a node says what it is: on a Product
// Backlog map the first branch out from the centre is an Epic, the next a Feature, and so on. The
// centre is the purpose everything else serves. Adding a model is adding an entry here.
// `tool` names the App artifact a model converts into, where there is one (src/config/pipeline.ts).

export interface MindMapLevel {
  label: string;
  /** The open question that draws out the next node at this level. */
  question: string;
  /** What people also call this level, shown as a hint ("also called a backbone step"). */
  also?: string;
}

/** A first branch, known by its text, whose levels mean something else ("Slices" on a Story Map). */
export interface MindMapBranch {
  text: string;
  /** From the branch itself (depth 1) outwards. */
  levels: MindMapLevel[];
}

export interface MindMapModel {
  key: string;
  name: string;
  summary: string;
  centre: MindMapLevel;
  levels: MindMapLevel[];
  branches?: MindMapBranch[];
  tool?: 'story-map' | 'impact-map' | 'backlog';
}

export const MIND_MAP_MODELS: MindMapModel[] = [
  {
    key: 'backlog',
    name: 'Product Backlog',
    summary: 'Epics broken into Features, Features into User Stories, and Stories into the tasks of a Sprint plan.',
    centre: { label: 'Product Goal', question: 'What is the Product Goal this backlog moves towards?' },
    tool: 'backlog',
    levels: [
      { label: 'Epic', question: 'What large piece of value moves us towards the goal?' },
      { label: 'Feature', question: 'What capability makes up this Epic?' },
      { label: 'User Story', question: 'Who needs what from this Feature, and why?' },
      { label: 'Task', question: 'What would the Developers do to get this story Done?' },
    ],
  },
  {
    key: 'story-map',
    name: 'User Story Map',
    summary: 'Activities in journey order, user tasks under each, details under those (also called the backbone, stories and smaller stories). Tag a detail [Now], [Next] or [Later] to slice it.',
    centre: { label: 'Product', question: 'Whose journey is this, and what are they trying to get done?' },
    levels: [
      { label: 'Activity', question: 'What does the user do next, in their words?', also: 'backbone step' },
      { label: 'User task', question: 'What step do they take inside this activity?', also: 'story' },
      { label: 'Detail', question: 'Could this be smaller and still be useful on its own?', also: 'smaller story' },
    ],
    // The roadmap rides along as a branch of its own (adapters/storyMap.ts)
    branches: [
      {
        text: 'Slices',
        levels: [
          { label: 'Slices', question: 'How will you slice the map: Now, Next, Later?' },
          { label: 'Slice', question: 'What outcome does this slice give? Write it after its place: "Now: Visitors can plan their trip".' },
          { label: 'Product Goal', question: 'What is the Product Goal for this slice? We believe [this slice] for [whom] will [outcome].' },
        ],
      },
    ],
    tool: 'story-map',
  },
  {
    key: 'journey',
    name: 'User Journey',
    summary: 'Stages of the journey, the steps in each, and what the person does, thinks and feels, the pains and the opportunities.',
    centre: { label: 'Persona', question: 'Who is on this journey, and what are they trying to achieve?' },
    levels: [
      { label: 'Stage', question: 'What stage of the journey comes next?' },
      { label: 'Step', question: 'What do they do at this stage?' },
      { label: 'Thought, feeling or pain', question: 'What goes through their mind here, and what gets in the way?' },
      { label: 'Opportunity', question: 'What could we do here that would actually help?' },
    ],
  },
  {
    key: 'impact-map',
    name: 'Impact Map',
    summary: 'Gojko Adzic: the goal, the actors who can help or hinder it, the impacts we want from them, and the deliverables that might cause them.',
    centre: { label: 'Goal', question: 'What is the measurable goal?' },
    levels: [
      { label: 'Actor', question: 'Who can help or hinder the goal?' },
      { label: 'Impact', question: 'How should their behaviour change?' },
      { label: 'Deliverable', question: 'What could we do to support that?' },
      { label: 'User Story', question: 'What is the smallest story that tests this deliverable?' },
    ],
    tool: 'impact-map',
  },
  {
    key: 'ost',
    name: 'Opportunity Solution Tree',
    summary: 'Teresa Torres: the outcome, the opportunities to reach it, solutions to each, and the tests of their assumptions.',
    centre: { label: 'Outcome', question: 'What outcome are we trying to change?' },
    levels: [
      { label: 'Opportunity', question: 'What need, pain or desire, if met, would move the outcome?' },
      { label: 'Sub-opportunity', question: 'What smaller, more specific opportunity sits inside this one?' },
      { label: 'Solution', question: 'What could we try for this opportunity?' },
      { label: 'Assumption test', question: 'What must be true for this to work, and how would we test it quickly?' },
    ],
  },
  {
    key: 'okr',
    name: 'OKRs',
    summary: 'Objectives, the Key Results that show progress, the initiatives that might move them, and their tasks.',
    centre: { label: 'Mission', question: 'What mission or strategic theme do these objectives serve?' },
    levels: [
      { label: 'Objective', question: 'What do we want to achieve, in words that inspire?' },
      { label: 'Key Result', question: 'How will we know, as a number that moves?' },
      { label: 'Initiative', question: 'What might we do to move it?' },
      { label: 'Task', question: 'What is the first piece of work?' },
    ],
  },
];

export const modelByKey = (key: string): MindMapModel | undefined => MIND_MAP_MODELS.find((m) => m.key === key);

/** What a node at this depth is on this model; the centre is depth 0. Beyond the last level, the last level. */
export const levelAt = (model: MindMapModel, depth: number): MindMapLevel =>
  depth === 0 ? model.centre : model.levels[Math.min(depth, model.levels.length) - 1];

/** The levels that apply on a branch: its own, if the model gives it some, else the model's. */
export const levelsOn = (model: MindMapModel, branchText?: string): MindMapLevel[] => {
  const b = branchText ? model.branches?.find((x) => x.text.toLowerCase() === branchText.trim().toLowerCase()) : undefined;
  return b ? b.levels : model.levels;
};

/** What a node is, given its depth and the text of the first branch it sits on. */
export const levelFor = (model: MindMapModel, depth: number, branchText?: string): MindMapLevel => {
  if (depth === 0) return model.centre;
  const levels = levelsOn(model, branchText);
  return levels[Math.min(depth, levels.length) - 1];
};

/** Every idea's level name, keyed by id: what the studio shows above each idea. */
export const levelNames = (model: MindMapModel, root: MindNode): Map<string, string> => {
  const names = new Map<string, string>();
  const walk = (n: MindNode, depth: number, branch?: string) => {
    names.set(n.id, levelFor(model, depth, branch).label);
    n.children.forEach((c) => walk(c, depth + 1, branch ?? c.text));
  };
  walk(root, 0);
  return names;
};
