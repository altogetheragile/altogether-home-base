// Editing a mind map: every change is a pure function from one tree to the next, so undo is a
// stack of trees and the map and the outline can never disagree about what changed.

import { MindNode, mindNode } from './tree';

export interface Found {
  node: MindNode;
  parent: MindNode | null;
  index: number;
  depth: number;
}

export const findNode = (root: MindNode, id: string): Found | null => {
  if (root.id === id) return { node: root, parent: null, index: 0, depth: 0 };
  const walk = (n: MindNode, depth: number): Found | null => {
    for (let i = 0; i < n.children.length; i++) {
      const c = n.children[i];
      if (c.id === id) return { node: c, parent: n, index: i, depth: depth + 1 };
      const deeper = walk(c, depth + 1);
      if (deeper) return deeper;
    }
    return null;
  };
  return walk(root, 0);
};

/** Rebuild only the path to the changed node; everything else is shared. */
const mapNode = (root: MindNode, id: string, fn: (n: MindNode) => MindNode): MindNode => {
  if (root.id === id) return fn(root);
  let changed = false;
  const children = root.children.map((c) => {
    const next = mapNode(c, id, fn);
    if (next !== c) changed = true;
    return next;
  });
  return changed ? { ...root, children } : root;
};

export const setText = (root: MindNode, id: string, text: string): MindNode =>
  mapNode(root, id, (n) => (n.text === text ? n : { ...n, text }));

export const setNote = (root: MindNode, id: string, note: string): MindNode =>
  mapNode(root, id, (n) => {
    const { note: _old, ...rest } = n;
    return note.trim() ? { ...rest, note } : rest;
  });

export const toggleFold = (root: MindNode, id: string): MindNode =>
  mapNode(root, id, (n) => (n.children.length === 0 ? n : { ...n, folded: !n.folded }));

export interface Added {
  root: MindNode;
  id: string;
}

/** A new last child; unfolds the parent so the new node can be seen. */
export const addChild = (root: MindNode, parentId: string, text = ''): Added => {
  const child = mindNode(text);
  return {
    root: mapNode(root, parentId, (n) => ({ ...n, folded: false, children: [...n.children, child] })),
    id: child.id,
  };
};

/** A new node straight after this one. The centre has no siblings, so it gets a child instead. */
export const addSibling = (root: MindNode, id: string, text = '', where: 'after' | 'before' = 'after'): Added => {
  const f = findNode(root, id);
  if (!f || !f.parent) return addChild(root, id, text);
  const sib = mindNode(text);
  const parentId = f.parent.id;
  return {
    root: mapNode(root, parentId, (n) => {
      const children = [...n.children];
      children.splice(where === 'after' ? f.index + 1 : f.index, 0, sib);
      return { ...n, children };
    }),
    id: sib.id,
  };
};

/** Where a new idea goes, relative to the chosen one: the handles round it and the keys. */
export type AddKind = 'child' | 'sibling' | 'siblingBefore' | 'parent';

/** A new idea in this one's place, with this one beneath it, as MindManager's "insert parent". The centre has none. */
export const insertParent = (root: MindNode, id: string, text = ''): Added | null => {
  const f = findNode(root, id);
  if (!f || !f.parent) return null;
  const parent = mindNode(text, [f.node]);
  return {
    root: mapNode(root, f.parent.id, (n) => ({ ...n, children: n.children.map((c) => (c.id === id ? parent : c)) })),
    id: parent.id,
  };
};

export interface Removed {
  root: MindNode;
  /** Where the selection goes: the next sibling, else the one before, else the parent. */
  select: string;
}

export const removeNode = (root: MindNode, id: string): Removed | null => {
  const f = findNode(root, id);
  if (!f || !f.parent) return null; // the centre stays
  const sibs = f.parent.children;
  const select = (sibs[f.index + 1] ?? sibs[f.index - 1] ?? f.parent).id;
  return {
    root: mapNode(root, f.parent.id, (n) => ({ ...n, children: n.children.filter((c) => c.id !== id) })),
    select,
  };
};

/** Swap with the sibling above (-1) or below (1). */
export const moveAmongSiblings = (root: MindNode, id: string, dir: -1 | 1): MindNode => {
  const f = findNode(root, id);
  if (!f || !f.parent) return root;
  const j = f.index + dir;
  if (j < 0 || j >= f.parent.children.length) return root;
  return mapNode(root, f.parent.id, (n) => {
    const children = [...n.children];
    [children[f.index], children[j]] = [children[j], children[f.index]];
    return { ...n, children };
  });
};

/** Tab in the outline: become the last child of the sibling above. */
export const indent = (root: MindNode, id: string): MindNode => {
  const f = findNode(root, id);
  if (!f || !f.parent || f.index === 0) return root;
  const newParent = f.parent.children[f.index - 1];
  const without = mapNode(root, f.parent.id, (n) => ({ ...n, children: n.children.filter((c) => c.id !== id) }));
  return mapNode(without, newParent.id, (n) => ({ ...n, folded: false, children: [...n.children, f.node] }));
};

/** Shift+Tab in the outline: become the sibling straight after the parent. */
export const outdent = (root: MindNode, id: string): MindNode => {
  const f = findNode(root, id);
  if (!f || !f.parent) return root;
  const grand = findNode(root, f.parent.id);
  if (!grand || !grand.parent) return root; // already a first branch
  const without = mapNode(root, f.parent.id, (n) => ({ ...n, children: n.children.filter((c) => c.id !== id) }));
  return mapNode(without, grand.parent.id, (n) => {
    const children = [...n.children];
    children.splice(grand.index + 1, 0, f.node);
    return { ...n, children };
  });
};

/** Drop a node onto another: it becomes that node's last child. Not onto itself or its own branch. */
export const reparent = (root: MindNode, id: string, newParentId: string): MindNode => {
  const f = findNode(root, id);
  if (!f || !f.parent || f.parent.id === newParentId) return root;
  if (findNode(f.node, newParentId)) return root;
  const without = mapNode(root, f.parent.id, (n) => ({ ...n, children: n.children.filter((c) => c.id !== id) }));
  return mapNode(without, newParentId, (n) => ({ ...n, folded: false, children: [...n.children, f.node] }));
};

/** Every node in reading order with its depth: the outline's rows. Folded branches are skipped. */
export const visibleRows = (root: MindNode): { node: MindNode; depth: number; parentId: string | null }[] => {
  const rows: { node: MindNode; depth: number; parentId: string | null }[] = [];
  const walk = (n: MindNode, depth: number, parentId: string | null) => {
    rows.push({ node: n, depth, parentId });
    if (!n.folded) n.children.forEach((c) => walk(c, depth + 1, n.id));
  };
  walk(root, 0, null);
  return rows;
};

/** A fresh copy with new ids, so a starter can be used twice without two nodes sharing an id. */
export const cloneFresh = (n: MindNode): MindNode => ({
  ...n,
  id: crypto.randomUUID(),
  children: n.children.map(cloneFresh),
});
