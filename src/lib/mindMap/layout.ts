// Where every node sits on the map. A pure function of the tree and a text measurer, so it can be
// tested without a browser and the drawing code only has to draw.
//
// The look is the balanced map MindManager draws: the centre in the middle, first branches split
// between the right and the left, read clockwise (down the right, then up the left). Each first
// branch has its own colour, carried by everything beneath it.
//
//   centre   a pebble, the largest text
//   level 1  a filled pill in the branch colour
//   deeper   text sitting on a line in the branch colour, the branch running into the line

import { MindNode } from './tree';

export type NodeStyle = 'centre' | 'pill' | 'line';

export interface Point {
  x: number;
  y: number;
}

export interface LaidNode {
  id: string;
  node: MindNode;
  depth: number;
  /** 1 right of the centre, -1 left of it, 0 the centre. */
  side: 1 | -1 | 0;
  /** Top-left corner and size. */
  x: number;
  y: number;
  w: number;
  h: number;
  lines: string[];
  /** The text shown is a placeholder: the node has no text of its own yet. */
  placeholder: boolean;
  style: NodeStyle;
  color: string;
  font: FontSpec;
  /** How many nodes a folded branch is hiding. */
  hidden: number;
  /** Where the branch from the parent arrives, and where branches to children leave. */
  inAt: Point;
  outAt: Point;
}

export interface LaidEdge {
  id: string;
  from: Point;
  to: Point;
  color: string;
  /** Thickness where it leaves the parent and where it reaches the child: branches taper. */
  wFrom: number;
  wTo: number;
}

export interface Layout {
  nodes: LaidNode[];
  edges: LaidEdge[];
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
}

export interface FontSpec {
  size: number;
  weight: number;
  lineHeight: number;
}

export type Measure = (text: string, font: FontSpec) => number;

export interface LayoutOptions {
  measure: Measure;
  /** Text to show on a node that has none, by depth ("New Epic"). */
  placeholder?: (depth: number) => string;
  palette: string[];
  centreColor: string;
  /** Extra space between siblings, for the level names drawn above each node. */
  labelRoom?: number;
}

const FONTS: Record<NodeStyle, FontSpec> = {
  centre: { size: 22, weight: 700, lineHeight: 28 },
  pill: { size: 16, weight: 600, lineHeight: 21 },
  line: { size: 14.5, weight: 500, lineHeight: 19 },
};
const DEEP_FONT: FontSpec = { size: 13.5, weight: 400, lineHeight: 18 };

const MAX_W: Record<NodeStyle, number> = { centre: 260, pill: 220, line: 230 };
export const PAD: Record<NodeStyle, { x: number; y: number }> = {
  centre: { x: 30, y: 20 },
  pill: { x: 18, y: 10 },
  line: { x: 6, y: 7 },
};
/** Gap from a parent to its children, by the children's depth. */
const H_GAP = (depth: number) => (depth === 1 ? 72 : 40);
/** Gap between siblings, by their depth. */
const V_GAP = (depth: number) => (depth === 1 ? 26 : depth === 2 ? 12 : 6);
/** Branch thickness by the depth of the node it reaches. */
const THICK = (depth: number) => Math.max(2, 11 - depth * 3);

export const styleFor = (depth: number): NodeStyle => (depth === 0 ? 'centre' : depth === 1 ? 'pill' : 'line');
export const fontFor = (depth: number): FontSpec => (depth >= 3 ? DEEP_FONT : FONTS[styleFor(depth)]);

/** Greedy word wrap to a width; a single word longer than the width keeps its own line. */
export const wrap = (text: string, maxW: number, font: FontSpec, measure: Measure): string[] => {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let line = words[0];
  for (const w of words.slice(1)) {
    const next = `${line} ${w}`;
    if (measure(next, font) <= maxW) line = next;
    else {
      lines.push(line);
      line = w;
    }
  }
  lines.push(line);
  return lines;
};

const countAll = (n: MindNode): number => n.children.reduce((s, c) => s + 1 + countAll(c), 0);

interface Sized {
  node: MindNode;
  depth: number;
  w: number;
  h: number;
  lines: string[];
  placeholder: boolean;
  style: NodeStyle;
  font: FontSpec;
  kids: Sized[];
  /** Height of the whole visible branch. */
  span: number;
}

export const layoutMindMap = (root: MindNode, opts: LayoutOptions): Layout => {
  const room = opts.labelRoom ?? 0;
  const vGap = (depth: number) => V_GAP(depth) + (depth >= 2 ? room : room / 2);
  const size = (n: MindNode, depth: number): Sized => {
    const style = styleFor(depth);
    const font = fontFor(depth);
    const placeholder = !n.text.trim();
    const shown = placeholder ? (opts.placeholder?.(depth) ?? 'New idea') : n.text;
    const lines = wrap(shown, MAX_W[style], font, opts.measure);
    const textW = Math.max(...lines.map((l) => opts.measure(l, font)), style === 'line' ? 24 : 40);
    const w = Math.ceil(textW + PAD[style].x * 2);
    const h = Math.ceil(lines.length * font.lineHeight + PAD[style].y * 2);
    const kids = n.folded ? [] : n.children.map((c) => size(c, depth + 1));
    const kidsSpan = kids.reduce((s, k) => s + k.span, 0) + Math.max(0, kids.length - 1) * vGap(depth + 1);
    return { node: n, depth, w, h, lines, placeholder, style, font, kids, span: Math.max(h, kidsSpan) };
  };

  const sized = size(root, 0);
  const nodes: LaidNode[] = [];
  const edges: LaidEdge[] = [];

  const anchor = (s: Sized, x: number, y: number, side: 1 | -1 | 0, which: 'in' | 'out'): Point => {
    if (s.style === 'centre') return { x: x + s.w / 2, y: y + s.h / 2 };
    // A line node's branch runs along its underline; a pill's meets its side
    const ay = s.style === 'line' ? y + s.h : y + s.h / 2;
    const leftEdge = x;
    const rightEdge = x + s.w;
    const inner = side === 1 ? leftEdge : rightEdge;
    const outer = side === 1 ? rightEdge : leftEdge;
    return { x: which === 'in' ? inner : outer, y: ay };
  };

  const place = (s: Sized, side: 1 | -1, innerX: number, centreY: number, color: string, from: Point) => {
    const x = side === 1 ? innerX : innerX - s.w;
    // Line nodes sit with their underline a little below the branch's centre line, so a parent's
    // children fan evenly around it.
    const y = centreY - s.h / 2;
    const inAt = anchor(s, x, y, side, 'in');
    const outAt = anchor(s, x, y, side, 'out');
    nodes.push({
      id: s.node.id, node: s.node, depth: s.depth, side, x, y, w: s.w, h: s.h, lines: s.lines,
      placeholder: s.placeholder, style: s.style, color, font: s.font,
      hidden: s.node.folded ? countAll(s.node) : 0, inAt, outAt,
    });
    edges.push({ id: s.node.id, from, to: inAt, color, wFrom: THICK(s.depth - 1), wTo: THICK(s.depth) });
    placeKids(s, side, outAt, centreY, color);
  };

  const placeKids = (s: Sized, side: 1 | -1, outAt: Point, centreY: number, color: string) => {
    if (s.kids.length === 0) return;
    const gap = vGap(s.depth + 1);
    const total = s.kids.reduce((sum, k) => sum + k.span, 0) + (s.kids.length - 1) * gap;
    let top = centreY - total / 2;
    const innerX = outAt.x + side * H_GAP(s.depth + 1);
    for (const k of s.kids) {
      place(k, side, innerX, top + k.span / 2, color, outAt);
      top += k.span + gap;
    }
  };

  // The centre
  const cx = -sized.w / 2;
  const cy = -sized.h / 2;
  const centreAt = { x: 0, y: 0 };
  nodes.push({
    id: root.id, node: root, depth: 0, side: 0, x: cx, y: cy, w: sized.w, h: sized.h, lines: sized.lines,
    placeholder: sized.placeholder, style: 'centre', color: opts.centreColor, font: sized.font,
    hidden: root.folded ? countAll(root) : 0, inAt: centreAt, outAt: centreAt,
  });

  // Split the first branches: the right takes them in order until it holds about half the height
  const firsts = sized.kids;
  const totalSpan = firsts.reduce((s, k) => s + k.span, 0);
  let rightCount = 0;
  let acc = 0;
  while (rightCount < firsts.length && (rightCount === 0 || acc + firsts[rightCount].span / 2 <= totalSpan / 2)) {
    acc += firsts[rightCount].span;
    rightCount++;
  }
  if (firsts.length >= 2 && rightCount === firsts.length) rightCount = firsts.length - 1;
  const right = firsts.slice(0, rightCount);
  // Clockwise: the left side reads bottom to top, so it is laid out reversed
  const left = firsts.slice(rightCount).reverse();

  const colorOf = (s: Sized) => opts.palette[firsts.indexOf(s) % opts.palette.length];
  const column = (list: Sized[], side: 1 | -1) => {
    const gap = vGap(1);
    const total = list.reduce((sum, k) => sum + k.span, 0) + Math.max(0, list.length - 1) * gap;
    let top = -total / 2;
    const innerX = side * (sized.w / 2 + H_GAP(1));
    for (const k of list) {
      place(k, side, innerX, top + k.span / 2, colorOf(k), centreAt);
      top += k.span + gap;
    }
  };
  column(right, 1);
  column(left, -1);

  const bounds = nodes.reduce(
    (b, n) => ({
      minX: Math.min(b.minX, n.x),
      minY: Math.min(b.minY, n.y),
      maxX: Math.max(b.maxX, n.x + n.w),
      maxY: Math.max(b.maxY, n.y + n.h),
    }),
    { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity },
  );
  return { nodes, edges, bounds };
};

/**
 * A branch as a filled, tapering ribbon rather than a stroked line: thick where it leaves the
 * parent, thin where it reaches the child. Both edges are the same S-curve, offset.
 */
export const ribbonPath = (e: LaidEdge): string => {
  const { from: a, to: b, wFrom, wTo } = e;
  const dx = (b.x - a.x) * 0.5;
  const c1x = a.x + dx;
  const c2x = b.x - dx;
  const t1 = wFrom / 2;
  const t2 = wTo / 2;
  const f = (n: number) => n.toFixed(1);
  return [
    `M${f(a.x)},${f(a.y - t1)}`,
    `C${f(c1x)},${f(a.y - t1)} ${f(c2x)},${f(b.y - t2)} ${f(b.x)},${f(b.y - t2)}`,
    `L${f(b.x)},${f(b.y + t2)}`,
    `C${f(c2x)},${f(b.y + t2)} ${f(c1x)},${f(a.y + t1)} ${f(a.x)},${f(a.y + t1)}`,
    'Z',
  ].join(' ');
};

/** The area a picture of the whole map needs, with a margin and room for the level names. */
export const exportBox = (layout: Layout, margin = 48) => {
  const { minX, minY, maxX, maxY } = layout.bounds;
  return { x: minX - margin, y: minY - margin - 16, w: maxX - minX + margin * 2, h: maxY - minY + margin * 2 + 16 };
};
