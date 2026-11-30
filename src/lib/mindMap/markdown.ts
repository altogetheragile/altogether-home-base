// Markdown outline: the root is the title, every other node a nested bullet. Readable in any
// editor, diffable, and markmap draws it as a mind map. A note follows its bullet, indented.

import { MindNode, mindNode, cleanText } from './tree';

const bullets = (n: MindNode, depth: number, out: string[]) => {
  const pad = '  '.repeat(depth);
  out.push(`${pad}- ${n.text || '(empty)'}`);
  n.note?.split('\n').forEach((l) => out.push(`${pad}  ${l ? `> ${l}` : '>'}`));
  n.children.forEach((c) => bullets(c, depth + 1, out));
};

export const toMarkdownOutline = (root: MindNode): string => {
  const out = [`# ${root.text || 'Mind map'}`, ''];
  if (root.note) out.push(...root.note.split('\n').map((l) => `> ${l}`), '');
  root.children.forEach((c) => bullets(c, 0, out));
  return `${out.join('\n')}\n`;
};

/**
 * Reads what toMarkdownOutline writes, and most hand-written outlines: a # title, then bullets
 * (-, * or +, or numbered) nested by indent, or headings (## ###) for the upper levels.
 */
export const fromMarkdownOutline = (md: string): MindNode => {
  const root = mindNode('');
  // A stack of [indent level, node]; headings sit above every bullet.
  const stack: { level: number; node: MindNode }[] = [{ level: -1, node: root }];
  let headingBase = 0; // bullets under a ### heading nest beneath it
  let last: MindNode | null = null;

  const attach = (level: number, node: MindNode) => {
    while (stack.length > 1 && stack[stack.length - 1].level >= level) stack.pop();
    stack[stack.length - 1].node.children.push(node);
    stack.push({ level, node });
    last = node;
  };

  for (const raw of md.replace(/\r\n?/g, '\n').split('\n')) {
    if (!raw.trim()) continue;
    const heading = /^(#{1,6})\s+(.*)$/.exec(raw);
    if (heading) {
      const hashes = heading[1].length;
      if (hashes === 1 && !root.text) {
        root.text = cleanText(heading[2]);
        last = root;
        continue;
      }
      attach(hashes * 100, mindNode(cleanText(heading[2])));
      headingBase = hashes * 100 + 1;
      continue;
    }
    const quote = /^\s*>\s?(.*)$/.exec(raw);
    if (quote && last) {
      const target: MindNode = last;
      target.note = target.note ? `${target.note}\n${quote[1]}` : quote[1];
      continue;
    }
    const bullet = /^([ \t]*)(?:[-*+]|\d+[.)])\s+(.*)$/.exec(raw);
    if (bullet) {
      const indent = bullet[1].replace(/\t/g, '  ').length;
      attach(headingBase + Math.floor(indent / 2), mindNode(cleanText(bullet[2])));
    }
  }
  if (!root.text) root.text = 'Mind map';
  return root;
};
