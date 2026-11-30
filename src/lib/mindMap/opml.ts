// OPML 2.0: the outline format nearly every outliner and many mind map tools read and write.
// Notes travel in the _note attribute, the OmniOutliner convention most tools follow.

import { MindNode, mindNode, cleanText, cleanNote } from './tree';

const esc = (s: string): string =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '&#10;');

const outlineXml = (n: MindNode, depth: number): string => {
  const pad = '  '.repeat(depth + 1);
  const note = n.note ? ` _note="${esc(n.note)}"` : '';
  const open = `${pad}<outline text="${esc(n.text)}"${note}`;
  if (n.children.length === 0) return `${open}/>\n`;
  return `${open}>\n${n.children.map((c) => outlineXml(c, depth + 1)).join('')}${pad}</outline>\n`;
};

/** The root becomes the title and the body's single top outline, so the tree survives as it is. */
export const toOpml = (root: MindNode): string =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<opml version="2.0">\n<head><title>${esc(root.text)}</title></head>\n<body>\n${outlineXml(root, 0)}</body>\n</opml>\n`;

const readOutline = (el: Element): MindNode =>
  mindNode(
    cleanText(el.getAttribute('text') ?? el.getAttribute('title')),
    Array.from(el.children).filter((c) => c.tagName === 'outline').map(readOutline),
    cleanNote(el.getAttribute('_note')),
  );

export const fromOpml = (xml: string): MindNode => {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('This OPML file is not valid XML.');
  const body = doc.getElementsByTagName('body')[0];
  if (!body) throw new Error('This OPML file has no <body>.');
  const tops = Array.from(body.children).filter((c) => c.tagName === 'outline').map(readOutline);
  if (tops.length === 0) throw new Error('This OPML file is empty.');
  if (tops.length === 1) return tops[0];
  // Several top outlines: the title is the root and they are its branches
  const title = cleanText(doc.getElementsByTagName('title')[0]?.textContent) || 'Mind map';
  return mindNode(title, tops);
};
