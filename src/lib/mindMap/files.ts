// Which formats the engine reads and writes, and the one entry point for a file someone drops in.

import { MindNode } from './tree';
import { toFreeMind, fromFreeMind, FreeMindLook } from './freemind';
import { toOpml, fromOpml } from './opml';
import { toMarkdownOutline, fromMarkdownOutline } from './markdown';
import { fromMindManager } from './mindmanager';

export type MindMapFormat = 'freemind' | 'opml' | 'markdown';

export const WRITERS: Record<MindMapFormat, { label: string; ext: string; mime: string; write: (root: MindNode, look?: FreeMindLook) => string }> = {
  freemind: { label: 'Mind map (.mm)', ext: 'mm', mime: 'application/x-freemind', write: toFreeMind },
  opml: { label: 'OPML', ext: 'opml', mime: 'text/x-opml', write: (root) => toOpml(root) },
  markdown: { label: 'Markdown outline', ext: 'md', mime: 'text/markdown', write: (root) => toMarkdownOutline(root) },
};

/** For the file picker. */
export const READABLE = '.mm,.mmap,.opml,.xml,.md,.markdown,.txt';

export const readMindMapBytes = (name: string, bytes: Uint8Array): MindNode => {
  const ext = name.toLowerCase().split('.').pop() ?? '';
  if (ext === 'mmap') return fromMindManager(bytes);
  const text = new TextDecoder().decode(bytes);
  if (ext === 'mm') return fromFreeMind(text);
  if (ext === 'opml') return fromOpml(text);
  if (ext === 'md' || ext === 'markdown' || ext === 'txt') return fromMarkdownOutline(text);
  // No telling extension: look at the content
  const head = text.slice(0, 500).trimStart();
  if (head.startsWith('PK')) return fromMindManager(bytes);
  if (/<map[\s>]/.test(head)) return fromFreeMind(text);
  if (/<opml[\s>]/.test(head)) return fromOpml(text);
  return fromMarkdownOutline(text);
};

export const readMindMapFile = async (file: File): Promise<MindNode> =>
  readMindMapBytes(file.name, new Uint8Array(await file.arrayBuffer()));
