import { describe, it, expect } from 'vitest';
import { MindNode, mindNode as n } from './tree';
import {
  addChild, addSibling, findNode, indent, insertParent, moveAmongSiblings, outdent, removeNode, reparent, setNote,
  setText, toggleFold, visibleRows,
} from './edit';
import { layoutMindMap, ribbonPath } from './layout';
import { MIND_MAP_MODELS } from './models';
import { EXAMPLE_CONTEXTS, exampleFor } from './examples';

const texts = (r: MindNode): unknown => [r.text, r.children.map(texts)];
const map = () => n('Goal', [n('A', [n('A1'), n('A2')]), n('B'), n('C')]);
const id = (r: MindNode, text: string) => {
  const walk = (x: MindNode): string | null => (x.text === text ? x.id : x.children.map(walk).find(Boolean) ?? null);
  return walk(r)!;
};

describe('editing a map never loses an idea', () => {
  it('adds a child at the end and a sibling straight after', () => {
    const r = map();
    const c = addChild(r, id(r, 'A'), 'A3');
    expect(texts(c.root)).toEqual(['Goal', [['A', [['A1', []], ['A2', []], ['A3', []]]], ['B', []], ['C', []]]]);
    const s = addSibling(r, id(r, 'A1'), 'A1b');
    expect(texts(findNode(s.root, id(r, 'A'))!.node)).toEqual(['A', [['A1', []], ['A1b', []], ['A2', []]]]);
  });

  it('adds a sibling straight before, for the handle above an idea', () => {
    const r = map();
    const s = addSibling(r, id(r, 'A2'), 'A1c', 'before');
    expect(texts(findNode(s.root, id(r, 'A'))!.node)).toEqual(['A', [['A1', []], ['A1c', []], ['A2', []]]]);
  });

  it('inserts a parent where the idea was, keeping the branch beneath it whole', () => {
    const r = map();
    const p = insertParent(r, id(r, 'A'), 'Group')!;
    expect(texts(p.root)).toEqual(['Goal', [['Group', [['A', [['A1', []], ['A2', []]]]]], ['B', []], ['C', []]]]);
    expect(findNode(p.root, p.id)!.node.text).toBe('Group');
    expect(insertParent(r, r.id)).toBeNull();
  });

  it('the centre has no siblings, so Enter on it adds a first branch', () => {
    const r = map();
    const s = addSibling(r, r.id, 'D');
    expect(s.root.children.map((c) => c.text)).toEqual(['A', 'B', 'C', 'D']);
  });

  it('leaves the old tree alone: undo is the tree before', () => {
    const r = map();
    setText(r, id(r, 'B'), 'Changed');
    expect(texts(r)).toEqual(texts(map()));
  });

  it('removes a node and chooses the next, the one before, or the parent', () => {
    const r = map();
    expect(findNode(r, removeNode(r, id(r, 'A1'))!.select)!.node.text).toBe('A2');
    expect(findNode(r, removeNode(r, id(r, 'C'))!.select)!.node.text).toBe('B');
    const lone = n('Goal', [n('Only')]);
    expect(removeNode(lone, lone.children[0].id)!.select).toBe(lone.id);
    expect(removeNode(r, r.id)).toBeNull();
  });

  it('indents under the sibling above and outdents to after the parent', () => {
    const r = map();
    const indented = indent(r, id(r, 'B'));
    expect(texts(indented)).toEqual(['Goal', [['A', [['A1', []], ['A2', []], ['B', []]]], ['C', []]]]);
    const back = outdent(indented, id(r, 'B'));
    expect(texts(back)).toEqual(texts(r));
    expect(indent(r, id(r, 'A'))).toBe(r); // nothing above to go under
    expect(outdent(r, id(r, 'A'))).toBe(r); // a first branch stays one
  });

  it('moves among siblings and stops at the ends', () => {
    const r = map();
    expect(moveAmongSiblings(r, id(r, 'B'), -1).children.map((c) => c.text)).toEqual(['B', 'A', 'C']);
    expect(moveAmongSiblings(r, id(r, 'A'), -1)).toBe(r);
  });

  it('a dragged branch lands under its target, but never inside itself', () => {
    const r = map();
    const moved = reparent(r, id(r, 'A'), id(r, 'C'));
    expect(texts(moved)).toEqual(['Goal', [['B', []], ['C', [['A', [['A1', []], ['A2', []]]]]]]]);
    expect(reparent(r, id(r, 'A'), id(r, 'A1'))).toBe(r);
    expect(reparent(r, id(r, 'A'), id(r, 'A'))).toBe(r);
  });

  it('folding hides a branch from the outline and adding to it unfolds it', () => {
    const r = map();
    const folded = toggleFold(r, id(r, 'A'));
    expect(visibleRows(folded).map((x) => x.node.text)).toEqual(['Goal', 'A', 'B', 'C']);
    const added = addChild(folded, id(r, 'A'), 'A3');
    expect(findNode(added.root, id(r, 'A'))!.node.folded).toBe(false);
  });

  it('a note set to nothing is removed, not kept empty', () => {
    const r = map();
    const withNote = setNote(r, id(r, 'B'), 'Ask the PO');
    expect(findNode(withNote, id(r, 'B'))!.node.note).toBe('Ask the PO');
    expect('note' in findNode(setNote(withNote, id(r, 'B'), '  '), id(r, 'B'))!.node).toBe(false);
  });
});

describe('the layout', () => {
  const measure = (t: string, f: { size: number }) => t.length * f.size * 0.55;
  const opts = { measure, palette: ['#111111', '#222222', '#333333'], centreColor: '#000000' };

  it('places every visible node once, the centre first and at the middle', () => {
    const r = map();
    const l = layoutMindMap(r, opts);
    expect(l.nodes.map((x) => x.node.text).sort()).toEqual(['A', 'A1', 'A2', 'B', 'C', 'Goal']);
    expect(l.nodes[0].id).toBe(r.id);
    expect(l.nodes[0].x + l.nodes[0].w / 2).toBeCloseTo(0);
    expect(l.edges).toHaveLength(5);
  });

  it('splits the first branches between the two sides, reading clockwise', () => {
    const l = layoutMindMap(n('Goal', [n('1'), n('2'), n('3'), n('4')]), opts);
    const side = (t: string) => l.nodes.find((x) => x.node.text === t)!.side;
    expect(['1', '2', '3', '4'].map(side)).toEqual([1, 1, -1, -1]);
    // Down the right, then up the left
    const y = (t: string) => l.nodes.find((x) => x.node.text === t)!.y;
    expect(y('1')).toBeLessThan(y('2'));
    expect(y('4')).toBeLessThan(y('3'));
  });

  it('every node under a first branch carries that branch colour', () => {
    const l = layoutMindMap(map(), opts);
    const colour = (t: string) => l.nodes.find((x) => x.node.text === t)!.color;
    expect(colour('A1')).toBe(colour('A'));
    expect(colour('B')).not.toBe(colour('A'));
  });

  it('no two nodes on the same side overlap', () => {
    MIND_MAP_MODELS.flatMap((m) => EXAMPLE_CONTEXTS.map((c) => ({ m, c }))).forEach(({ m, c }) => {
      const l = layoutMindMap(exampleFor(m.key, c.key), { ...opts, labelRoom: 12 });
      for (const a of l.nodes) {
        for (const b of l.nodes) {
          if (a === b) continue;
          const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
          expect(overlap, `${c.key} ${m.key}: "${a.node.text}" overlaps "${b.node.text}"`).toBe(false);
        }
      }
    });
  });

  it('a folded branch is drawn without its children and says how many it hides', () => {
    const r = map();
    const l = layoutMindMap(toggleFold(r, id(r, 'A')), opts);
    expect(l.nodes.find((x) => x.node.text === 'A')!.hidden).toBe(2);
    expect(l.nodes.some((x) => x.node.text === 'A1')).toBe(false);
  });

  it('an empty node shows its level as a placeholder', () => {
    const l = layoutMindMap(n('Goal', [n('')]), { ...opts, placeholder: () => 'New epic' });
    const empty = l.nodes[1];
    expect(empty.placeholder).toBe(true);
    expect(empty.lines).toEqual(['New epic']);
  });

  it('draws branches as closed ribbons', () => {
    const l = layoutMindMap(map(), opts);
    expect(ribbonPath(l.edges[0])).toMatch(/^M.*C.*L.*C.*Z$/);
  });
});
