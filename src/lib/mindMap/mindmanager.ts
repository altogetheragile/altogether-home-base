// Reading MindManager's own .mmap, so a map can come straight back from MindManager without an
// export step. We only READ .mmap: it is a zip whose Document.xml holds the topic tree, and the
// text and notes are easy to find. Writing one is another matter (see freemind.ts).
//
//   ap:Map > ap:OneTopic > ap:Topic          the central topic
//   ap:Topic > ap:Text @PlainText             its text
//   ap:Topic > ap:NotesGroup                  its notes (XHTML inside)
//   ap:Topic > ap:SubTopics > ap:Topic        its children, in order
//
// Floating topics, callouts and relationships are left behind: they are not part of the tree.
// Files from before MindManager 6 are not zips at all and are refused with a way forward.

import { unzipSync, strFromU8 } from 'fflate';
import { MindNode, mindNode, cleanText, cleanNote } from './tree';

const kids = (el: Element, local: string): Element[] =>
  Array.from(el.children).filter((c) => c.localName === local);
const kid = (el: Element, local: string): Element | undefined => kids(el, local)[0];

/** Notes are XHTML: one line per block element. */
const notesText = (group: Element): string => {
  const blocks = Array.from(group.getElementsByTagName('*')).filter((e) =>
    ['p', 'li', 'div', 'h1', 'h2', 'h3', 'h4'].includes(e.localName) &&
    !Array.from(e.children).some((c) => ['p', 'li', 'div'].includes(c.localName)),
  );
  if (blocks.length === 0) return group.textContent ?? '';
  return blocks.map((b) => b.textContent ?? '').join('\n');
};

const readTopic = (topic: Element): MindNode => {
  const text = kid(topic, 'Text')?.getAttribute('PlainText') ?? '';
  const notes = kid(topic, 'NotesGroup');
  const sub = kid(topic, 'SubTopics');
  return mindNode(
    cleanText(text),
    sub ? kids(sub, 'Topic').map(readTopic) : [],
    notes ? cleanNote(notesText(notes)) : undefined,
  );
};

export const fromMindManagerXml = (xml: string): MindNode => {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('The map inside this .mmap is not valid XML.');
  const one = kid(doc.documentElement, 'OneTopic');
  const central = one && kid(one, 'Topic');
  if (!central) throw new Error('This MindManager map has no central topic.');
  return readTopic(central);
};

export const fromMindManager = (bytes: Uint8Array): MindNode => {
  // A zip starts PK\x03\x04
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
    throw new Error(
      'This is an older MindManager file we cannot read. Open it in MindManager and save it again, or export it as FreeMind (.mm) or OPML.',
    );
  }
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes, { filter: (f) => f.name === 'Document.xml' });
  } catch {
    throw new Error('This .mmap file could not be opened. It may be damaged.');
  }
  const doc = files['Document.xml'];
  if (!doc) throw new Error('This .mmap file has no map inside it.');
  return fromMindManagerXml(strFromU8(doc));
};
