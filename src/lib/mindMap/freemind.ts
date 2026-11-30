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

const nodeXml = (n: MindNode, depth: number, position?: 'right' | 'left'): string => {
  const pad = '  '.repeat(depth);
  const pos = position ? ` POSITION="${position}"` : '';
  const folded = n.folded && n.children.length > 0 ? ' FOLDED="true"' : '';
  const open = `${pad}<node ID="${toFreeMindId(n.id)}" TEXT="${esc(n.text)}"${pos}${folded}`;
  if (!n.note && n.children.length === 0) return `${open}/>\n`;
  let xml = `${open}>\n`;
  if (n.note) xml += noteXml(n.note, pad);
  // First-level branches alternate sides so the map opens balanced, as MindManager draws it
  n.children.forEach((c, i) => {
    xml += nodeXml(c, depth + 1, depth === 0 ? (i % 2 === 0 ? 'right' : 'left') : undefined);
  });
  return `${xml}${pad}</node>\n`;
};

export const toFreeMind = (root: MindNode): string =>
  `<map version="1.0.1">\n<!-- Made with Altogether Agile. Open in FreeMind or Freeplane, or in MindManager with File > Import > FreeMind. -->\n${nodeXml(root, 0)}</map>\n`;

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
  return readNode(root);
};
