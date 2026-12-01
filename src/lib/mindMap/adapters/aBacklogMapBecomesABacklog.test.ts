import { describe, it, expect, beforeEach } from 'vitest';
import { mindNode } from '../tree';
import { EXAMPLE_CONTEXTS, exampleFor } from '../examples';
import {
  mindMapToBacklog,
  leaveBacklogForTheBacklogPage,
  backlogLeftByTheStudio,
  clearBacklogHandoff,
} from './backlog';

const map = () =>
  mindNode('Trainers run the zoo game without us', [
    mindNode('Self-serve setup', [
      mindNode('Pick a route', [
        mindNode('As a trainer, I want to choose the route, so that my course fits', [
          mindNode('Add the route picker', [mindNode('Check it on an iPad')]),
          mindNode('Write the route copy'),
        ], 'Acceptance: both routes listed'),
      ], 'The PO route is new'),
    ]),
    mindNode('Reporting', []),
    mindNode('', []),
  ]);

describe('a backlog map becomes a backlog', () => {
  beforeEach(() => sessionStorage.clear());

  it('depth gives the type, and every child keeps its parent', () => {
    const { items } = mindMapToBacklog(map());
    const [epic, feature, story, epic2] = items;
    expect(items.map((i) => [i.item_type, i.title])).toEqual([
      ['epic', 'Self-serve setup'],
      ['feature', 'Pick a route'],
      ['story', 'As a trainer, I want to choose the route, so that my course fits'],
      ['epic', 'Reporting'],
    ]);
    expect(epic.parent_item_id).toBeNull();
    expect(feature.parent_item_id).toBe(epic.id);
    expect(story.parent_item_id).toBe(feature.id);
    expect(epic2.parent_item_id).toBeNull();
    expect(items.map((i) => i.backlog_position)).toEqual([0, 1, 2, 3]);
  });

  it('tasks go into their story as a list after its note, and the person is told', () => {
    const { items, notes } = mindMapToBacklog(map());
    const story = items.find((i) => i.item_type === 'story')!;
    expect(story.description).toBe(
      'Acceptance: both routes listed\n\nTasks:\n- Add the route picker\n  - Check it on an iPad\n- Write the route copy',
    );
    expect(items.find((i) => i.item_type === 'feature')!.description).toBe('The PO route is new');
    expect(notes[0]).toMatch(/^3 tasks went into their stories' descriptions/);
  });

  it('an empty idea is left out and said so; the goal is where every item came from', () => {
    const { items, notes } = mindMapToBacklog(map());
    expect(items).toHaveLength(4);
    expect(notes).toContain('1 empty idea was left out.');
    expect(new Set(items.map((i) => i.source))).toEqual(new Set(['Mind map: Trainers run the zoo game without us']));
  });

  it.each(EXAMPLE_CONTEXTS.map((c) => c.key))('the %s Backlog example sends Epics, Features and Stories', (ctx) => {
    const { items } = mindMapToBacklog(exampleFor('backlog', ctx));
    const types = new Set(items.map((i) => i.item_type));
    expect(types).toEqual(new Set(['epic', 'feature', 'story']));
    const ids = new Set(items.map((i) => i.id));
    for (const i of items) if (i.parent_item_id) expect(ids.has(i.parent_item_id)).toBe(true);
  });

  it('the hand-off waits in the tab until the backlog page clears it', () => {
    const sent = mindMapToBacklog(map());
    leaveBacklogForTheBacklogPage(sent);
    expect(backlogLeftByTheStudio()).toEqual(sent);
    expect(backlogLeftByTheStudio()).toEqual(sent);
    clearBacklogHandoff();
    expect(backlogLeftByTheStudio()).toBeNull();
  });
});
