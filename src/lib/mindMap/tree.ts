// The mind map engine's one data shape: a plain ordered tree. Every file format reads into it and
// writes out of it, and every app artifact (Story Map, Impact Map, Journey Map) converts to and
// from it. The engine knows nothing about Supabase, so the standalone page can use it as it is.
// See docs/MIND_MAPS.md.

export interface MindNode {
  id: string;
  text: string;
  /** Free text attached to the node: a note in MindManager and FreeMind, _note in OPML. */
  note?: string;
  /** Children hidden on the map. FOLDED in FreeMind. */
  folded?: boolean;
  children: MindNode[];
}

const newId = () => crypto.randomUUID();

export const mindNode = (text = '', children: MindNode[] = [], note?: string, id?: string): MindNode => ({
  id: id ?? newId(),
  text,
  ...(note ? { note } : {}),
  children,
});

/** Depth of the deepest node, root = 0. */
export const depthOf = (n: MindNode): number =>
  n.children.length === 0 ? 0 : 1 + Math.max(...n.children.map(depthOf));

export const countNodes = (n: MindNode): number => 1 + n.children.reduce((sum, c) => sum + countNodes(c), 0);

/** Text tidied the way every reader wants it: one line, no doubled spaces. */
export const cleanText = (s: string | null | undefined): string => (s ?? '').replace(/\s+/g, ' ').trim();

/** A note keeps its line breaks but loses blank padding. */
export const cleanNote = (s: string | null | undefined): string | undefined => {
  const t = (s ?? '')
    .split('\n')
    .map((l) => l.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return t || undefined;
};

/** A file name made from the root's text. */
export const fileStemOf = (root: MindNode, fallback = 'mind-map'): string =>
  root.text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || fallback;
