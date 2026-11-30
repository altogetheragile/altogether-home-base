import { describe, it, expect } from 'vitest';
import { MindNode, countNodes, depthOf } from './tree';
import { EXAMPLE_CONTEXTS, exampleFor } from './examples';
import { MIND_MAP_MODELS, levelFor, modelByKey } from './models';
import { mindMapToStoryMap } from './adapters/storyMap';

const allText = (n: MindNode): string[] => [n.text, ...n.children.flatMap(allText)];
const every = MIND_MAP_MODELS.flatMap((m) => EXAMPLE_CONTEXTS.map((c) => ({ m, c, root: exampleFor(m.key, c.key) })));

describe('every context has an example for every model', () => {
  it('a real one: its own centre, and deep enough to show the levels', () => {
    every.forEach(({ m, c, root }) => {
      expect(root.text, `${c.key} ${m.key}`).not.toBe('');
      expect(depthOf(root), `${c.key} ${m.key}`).toBeGreaterThanOrEqual(3);
      expect(countNodes(root), `${c.key} ${m.key}`).toBeGreaterThanOrEqual(10);
    });
    // Each context's backlog is about its own product, not the zoo's
    const goals = EXAMPLE_CONTEXTS.map((c) => exampleFor('backlog', c.key).text);
    expect(new Set(goals).size).toBe(EXAMPLE_CONTEXTS.length);
  });

  it('each copy is fresh: two calls never share a node', () => {
    const a = exampleFor('backlog', 'mobile');
    const b = exampleFor('backlog', 'mobile');
    expect(a.id).not.toBe(b.id);
  });

  it('the Story Map examples open in the User Story Map as they are: every smaller story sliced', () => {
    EXAMPLE_CONTEXTS.forEach((c) => {
      const { map, notes } = mindMapToStoryMap(exampleFor('story-map', c.key));
      expect(notes, c.key).toEqual([]);
      const smaller = map.backbone.flatMap((s) => s.stories.flatMap((st) => st.smaller));
      expect(smaller.length, c.key).toBeGreaterThan(5);
      expect(smaller.every((s) => s.sliceId), c.key).toBe(true);
      expect(map.slices[0].productGoal, c.key).not.toBe('');
    });
  });

  it('keeps to the house style: no em dashes, never "certified", events not ceremonies', () => {
    every.forEach(({ m, c, root }) => {
      allText(root).forEach((t) => {
        expect(t, `${c.key} ${m.key}`).not.toMatch(/—|certified|ceremon/i);
      });
    });
  });

  it('user stories follow one format', () => {
    every.forEach(({ c, root }) => {
      allText(root)
        .filter((t) => /^As an? /.test(t))
        .forEach((t) => expect(t, c.key).toMatch(/^As an? [^,]+, I want .+, so that .+/));
    });
  });

  it('on a Story Map the Slices branch is named as slices and goals, not as the journey', () => {
    const m = modelByKey('story-map')!;
    expect([1, 2, 3].map((d) => levelFor(m, d, 'Slices').label)).toEqual(['Slices', 'Slice', 'Product Goal']);
    expect([1, 2, 3].map((d) => levelFor(m, d, 'Plan the visit').label)).toEqual(['Backbone step', 'Story', 'Smaller story']);
    expect(levelFor(m, 2, 'slices ').label).toBe('Slice');
    expect(levelFor(modelByKey('backlog')!, 1, 'Slices').label).toBe('Epic');
  });
});
