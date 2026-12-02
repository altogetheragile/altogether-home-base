import { describe, it, expect } from 'vitest';
import { exampleStoryMap, parseStoryMap, sliceLabel } from '@/types/storyMap';
import { storyMapToMindMap, mindMapToStoryMap } from './storyMap';
import { toFreeMind, fromFreeMind } from '../freemind';
import { fromMarkdownOutline } from '../markdown';

describe('a Story Map round-trips through a mind map', () => {
  it('comes back the same through a .mm file: steps, stories, smaller stories, slices and goals', () => {
    const map = exampleStoryMap();
    map.slices[0] = { ...map.slices[0], productGoal: 'Families can plan a day out' };
    const { map: back, notes } = mindMapToStoryMap(fromFreeMind(toFreeMind(storyMapToMindMap(map))));
    expect(back).toEqual(map);
    expect(notes).toEqual([]);
  });

  it('writes the slice as a tag a person can read and change in MindManager', () => {
    const map = exampleStoryMap();
    const tree = storyMapToMindMap(map);
    const tagged = tree.children[0].children[0].children.map((c) => c.text);
    expect(tagged.some((t) => / \[Now\]$/.test(t))).toBe(true);
    expect(tree.children[tree.children.length - 1].text).toBe('Slices');
  });

  it('reads a map typed by hand: tags match slices whatever the case, new tags become slices', () => {
    const tree = fromMarkdownOutline([
      '# Zoo day out',
      '- Plan the visit',
      '  - Buy tickets',
      '    - Pay online [now]',
      '    - Family discount [Someday]',
      '    - Gift vouchers',
      '- Slices',
      '  - Now',
      '    - Product Goal: A family can get in',
    ].join('\n'));
    const { map, title, notes } = mindMapToStoryMap(tree);
    expect(title).toBe('Zoo day out');
    const smaller = map.backbone[0].stories[0].smaller;
    const labelOf = (id: string | null) => {
      const i = map.slices.findIndex((s) => s.id === id);
      return i < 0 ? null : sliceLabel(map.slices[i], i);
    };
    expect(smaller.map((c) => [c.title, labelOf(c.sliceId)])).toEqual([
      ['Pay online', 'Now'],
      ['Family discount', 'Next: Someday'],
      ['Gift vouchers', null],
    ]);
    expect(map.slices[0].productGoal).toBe('A family can get in');
    expect(notes).toEqual(['Added a slice for "Someday" because a detail was tagged with it.']);
  });

  it('carries each slice\'s outcome on the Slices branch, and tags details by position', () => {
    const sm = parseStoryMap({ version: 2,
      slices: [{ id: 'n', name: 'Visitors can plan their trip', productGoal: 'g' }, { id: 'x', name: '', productGoal: '' }],
      backbone: [{ id: 'b', name: 'Plan', stories: [{ id: 's', title: 'Tickets', smaller: [{ id: 'c', title: 'Pay online', sliceId: 'n' }] }] }] })!;
    const tree = storyMapToMindMap(sm);
    expect(tree.children[1].children.map((c) => c.text)).toEqual(['Now: Visitors can plan their trip', 'Next']);
    expect(tree.children[0].children[0].children[0].text).toBe('Pay online [Now]');
    const back = mindMapToStoryMap(tree).map;
    expect(back.slices.map((s) => s.name)).toEqual(['Visitors can plan their trip', '']);
  });

  it('with no Slices branch, starts from Now, Next and Later', () => {
    const { map } = mindMapToStoryMap(fromMarkdownOutline('# Map\n- Arrive\n  - Park\n    - Find a space [Next]'));
    expect(map.slices.map((s, i) => sliceLabel(s, i))).toEqual(['Now', 'Next', 'Later']);
  });

  it('keeps nodes deeper than a smaller story, and says where they went', () => {
    const { map, notes } = mindMapToStoryMap(fromMarkdownOutline('# Map\n- Arrive\n  - Park\n    - Find a space\n      - Disabled bays'));
    expect(map.backbone[0].stories[0].smaller.map((c) => c.title)).toEqual(['Find a space', 'Disabled bays']);
    expect(notes[0]).toMatch(/1 idea was deeper than a detail/);
  });
});
