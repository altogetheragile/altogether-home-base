// MindManager reads our .mm through File > Import > FreeMind. Al checked on 1 Dec 2026 what it
// shows: a Level attribute comes through as a tag on the topic, and each side is drawn top to
// bottom in file order. These keep the export matching what the studio drew.
import { describe, it, expect } from 'vitest';
import { MindNode, mindNode } from './tree';
import { toFreeMind, fromFreeMind } from './freemind';
import { levelNames, modelByKey } from './models';
import { exampleFor } from './examples';

const shape = (n: MindNode): unknown => ({ text: n.text, note: n.note, children: n.children.map(shape) });

const fourBranches = () =>
  mindNode('Day out', [
    mindNode('Plan the visit', [mindNode('Buy tickets', [mindNode('Pay online [Now]')])]),
    mindNode('Arrive', [mindNode('Park the car')]),
    mindNode('Explore', [mindNode('Find the animals')]),
    mindNode('Slices', [mindNode('Now', [mindNode('Product Goal: A good day')])]),
  ]);

/** First-level topic texts in the order the file lists them. */
const fileOrder = (xml: string): string[] => {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const centre = doc.documentElement.querySelector(':scope > node')!;
  return Array.from(centre.children)
    .filter((c) => c.tagName === 'node')
    .map((c) => `${c.getAttribute('TEXT')} ${c.getAttribute('POSITION')}`);
};

describe('a MindManager import looks like the studio', () => {
  it('every idea carries its level name, and the level never leaks into the text on the way back', () => {
    const model = modelByKey('story-map')!;
    const root = exampleFor('story-map');
    const levels = levelNames(model, root);
    const xml = toFreeMind(root, { levels });
    expect(xml).toContain('<attribute NAME="Level" VALUE="Backbone step"/>');
    expect(xml).toContain('<attribute NAME="Level" VALUE="Slice"/>');
    expect(xml).toContain('<attribute NAME="Level" VALUE="Product Goal"/>');
    expect((xml.match(/NAME="Level"/g) ?? []).length).toBe(levels.size);
    expect(shape(fromFreeMind(xml))).toEqual(shape(root));
  });

  it('branches sit on the sides the studio drew, the left written bottom branch first', () => {
    const root = fourBranches();
    const [plan, arrive, explore, slices] = root.children;
    const sides = new Map([
      [plan.id, 'right' as const],
      [arrive.id, 'right' as const],
      [explore.id, 'left' as const],
      [slices.id, 'left' as const],
    ]);
    const xml = toFreeMind(root, { sides });
    // The studio reads clockwise: Slices sits top left, Explore below it
    expect(fileOrder(xml)).toEqual(['Plan the visit right', 'Arrive right', 'Slices left', 'Explore left']);
    expect(shape(fromFreeMind(xml))).toEqual(shape(root));
  });

  it('without the studio, the first half go right and the order still comes back', () => {
    const root = mindNode('Centre', ['A', 'B', 'C', 'D', 'E'].map((t) => mindNode(t)));
    const xml = toFreeMind(root);
    expect(fileOrder(xml)).toEqual(['A right', 'B right', 'C right', 'E left', 'D left']);
    expect(shape(fromFreeMind(xml))).toEqual(shape(root));
  });

  it('each branch keeps its colour: the lines, and a tint behind the first topic', () => {
    const root = fourBranches();
    const colours = new Map(root.children.map((c, i) => [c.id, ['#0E8A8C', '#EE8A1E', '#8458C4', '#DE5268'][i]]));
    const xml = toFreeMind(root, { colours });
    expect((xml.match(/<edge COLOR="#0E8A8C"\/>/g) ?? []).length).toBe(3); // Plan the visit, Buy tickets, Pay online
    expect(xml).toMatch(/TEXT="Plan the visit" POSITION="right" BACKGROUND_COLOR="#[0-9a-f]{6}"/);
    expect(xml).not.toMatch(/TEXT="Day out"[^>]*BACKGROUND_COLOR/);
  });

  it('a file with sides mixed up, like our exports before this, keeps its order', () => {
    const xml = `<map version="1.0.1"><node TEXT="C">
      <node TEXT="One" POSITION="right"/><node TEXT="Two" POSITION="left"/>
      <node TEXT="Three" POSITION="right"/><node TEXT="Four" POSITION="left"/>
    </node></map>`;
    expect(fromFreeMind(xml).children.map((c) => c.text)).toEqual(['One', 'Two', 'Three', 'Four']);
  });
});
