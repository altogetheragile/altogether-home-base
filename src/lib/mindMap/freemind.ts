// FreeMind .mm: the mind map format the most tools import (MindManager, XMind, Freeplane).
// MindManager reads it through File > Import > FreeMind. We write it rather than MindManager's own
// .mmap, because a hand-written .mmap without its full schema has crashed MindManager 13.

import { MindNode, mindNode, cleanText, cleanNote } from './tree';

const esc = (s: string): string =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '&#xa;');

/** FreeMind IDs are XML names; ours are UUIDs, so they carry a prefix and lose the dashes. */
const toFreeMindId = (id: string): string => `ID_${id.replace(/[^A-Za-z0-9]/g, '')}`;
const UUID_HEX = /^ID_([0-9a-f]{8})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{12})$/i;
/** Our own IDs come back as the UUIDs they were; anyone else's are left to the caller to replace. */
const fromFreeMindId = (id: string | null): string | undefined => {
  const m = id ? UUID_HEX.exec(id) : null;
  return m ? `${m[1]}-${m[2]}-${m[3]}-${m[4]}-${m[5]}`.toLowerCase() : undefined;
};

const noteXml = (note: string, pad: string): string => {
  const paras = note
    .split('\n')
    .map((l) => `<p>${esc(l).replace(/&#xa;/g, '')}</p>`)
    .join('');
  return `${pad}  <richcontent TYPE="NOTE"><html><head/><body>${paras}</body></html></richcontent>\n`;
};

/**
 * What a map looks like, for the tools that can show it. Each part is optional: without it the
 * file still holds every idea, note and fold.
 */
export interface FreeMindLook {
  /** Each idea's level name ("Epic", "Story"), written as a Level attribute. MindManager shows it as a tag on the topic. */
  levels?: Map<string, string>;
  /** The side each first branch sits on. Without it the first half go right and the rest left. */
  sides?: Map<string, 'right' | 'left'>;
  /** Each first branch's colour as #rrggbb. Its whole branch takes it: the lines, and a tint behind the first topic. */
  colours?: Map<string, string>;
}

const HEX = /^#[0-9a-f]{6}$/i;
/** Mixed toward white: 0 is the colour, 1 is white. */
const toWhite = (hex: string, amount: number): string =>
  '#' +
  [1, 3, 5]
    .map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) + (255 - parseInt(hex.slice(i, i + 2), 16)) * amount))
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('');

const nodeXml = (n: MindNode, depth: number, look: FreeMindLook, position?: 'right' | 'left', colour?: string): string => {
  const pad = '  '.repeat(depth);
  const pos = position ? ` POSITION="${position}"` : '';
  const folded = n.folded && n.children.length > 0 ? ' FOLDED="true"' : '';
  const fill = depth === 1 && colour ? ` BACKGROUND_COLOR="${toWhite(colour, 0.85)}"` : '';
  const open = `${pad}<node ID="${toFreeMindId(n.id)}" TEXT="${esc(n.text)}"${pos}${folded}${fill}`;
  const level = look.levels?.get(n.id);
  const inner: string[] = [];
  if (colour) inner.push(`${pad}  <edge COLOR="${colour}"/>\n`);
  if (level) inner.push(`${pad}  <attribute NAME="Level" VALUE="${esc(level)}"/>\n`);
  if (n.note) inner.push(noteXml(n.note, pad));
  if (depth === 0) {
    // FreeMind draws each side top to bottom in file order; our maps read clockwise, down the
    // right and back up the left. So the left side is written bottom branch first.
    const half = Math.ceil(n.children.length / 2);
    const sideOf = (c: MindNode, i: number) => look.sides?.get(c.id) ?? (i < half ? 'right' : 'left');
    const placed = n.children.map((c, i) => ({ c, side: sideOf(c, i), colour: look.colours?.get(c.id) }));
    const right = placed.filter((p) => p.side === 'right');
    const left = placed.filter((p) => p.side === 'left').reverse();
    for (const p of [...right, ...left]) {
      inner.push(nodeXml(p.c, 1, look, p.side, p.colour && HEX.test(p.colour) ? p.colour : undefined));
    }
  } else {
    n.children.forEach((c) => inner.push(nodeXml(c, depth + 1, look, undefined, colour)));
  }
  if (inner.length === 0) return `${open}/>\n`;
  return `${open}>\n${inner.join('')}${pad}</node>\n`;
};

export const toFreeMind = (root: MindNode, look: FreeMindLook = {}): string =>
  `<map version="1.0.1">\n<!-- Made with Altogether Agile. Open in FreeMind or Freeplane, or in MindManager with File > Import > FreeMind. -->\n${nodeXml(root, 0, look)}</map>\n`;

const childElements = (el: Element, name: string): Element[] =>
  Array.from(el.children).filter((c) => c.tagName.toLowerCase() === name);

/** Text of an HTML richcontent block, one line per paragraph. */
const richText = (el: Element): string => {
  const blocks = el.querySelectorAll('p, li, div, h1, h2, h3, h4, br');
  if (blocks.length === 0) return el.textContent ?? '';
  const lines: string[] = [];
  el.querySelectorAll('p, li, h1, h2, h3, h4').forEach((b) => lines.push(b.textContent ?? ''));
  return lines.length ? lines.join('\n') : (el.textContent ?? '');
};

const readNode = (el: Element): MindNode => {
  let text = el.getAttribute('TEXT') ?? '';
  let note: string | undefined;
  for (const rc of childElements(el, 'richcontent')) {
    const type = (rc.getAttribute('TYPE') ?? '').toUpperCase();
    if (type === 'NODE' && !text) text = richText(rc);
    if (type === 'NOTE') note = richText(rc);
  }
  const children = childElements(el, 'node').map(readNode);
  const node = mindNode(cleanText(text), children, cleanNote(note), fromFreeMindId(el.getAttribute('ID')));
  if (el.getAttribute('FOLDED') === 'true' && children.length > 0) node.folded = true;
  return node;
};

export const fromFreeMind = (xml: string): MindNode => {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('This .mm file is not valid XML.');
  const map = doc.documentElement;
  if (map.tagName !== 'map') throw new Error('This is not a FreeMind map: it has no <map> element.');
  const root = childElements(map, 'node')[0];
  if (!root) throw new Error('This FreeMind map is empty.');
  const centre = readNode(root);
  // Read clockwise, as the map was drawn: when every right branch comes before every left one,
  // the left side, listed top to bottom, is read bottom to top. Anything else keeps file order.
  const sides = childElements(root, 'node').map((el) => (el.getAttribute('POSITION') ?? '').toLowerCase());
  const firstLeft = sides.indexOf('left');
  if (firstLeft >= 0 && sides.slice(0, firstLeft).every((s) => s === 'right') && sides.slice(firstLeft).every((s) => s === 'left')) {
    centre.children = [...centre.children.slice(0, firstLeft), ...centre.children.slice(firstLeft).reverse()];
  }
  return centre;
};
