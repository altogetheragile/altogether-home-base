import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// A Button's text is the primary's foreground, Deep Teal on Orange (3 December 2026). A Button
// that paints its own background keeps that text colour unless it says otherwise, and Coaching
// Studio's "Start the conversation" went Deep Teal on Deep Teal: a button with no words. So a
// Button that sets its own background must set its own text colour too.

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : p.endsWith('.tsx') && !p.includes('.test.') ? [p] : [];
  });

/** The opening tag, braces and all. */
const openingTags = (src: string): { tag: string; line: number }[] => {
  const out: { tag: string; line: number }[] = [];
  for (const m of src.matchAll(/<Button\b/g)) {
    let i = m.index! + 7, depth = 0;
    for (; i < src.length; i++) {
      const c = src[i];
      if (c === '{') depth++;
      else if (c === '}') depth--;
      else if (c === '>' && depth === 0) break;
    }
    out.push({ tag: src.slice(m.index!, i), line: src.slice(0, m.index!).split('\n').length });
  }
  return out;
};

describe('every button can be read', () => {
  it('sets its own text colour whenever it sets its own background', () => {
    const unreadable = files('src').flatMap((f) =>
      openingTags(readFileSync(f, 'utf8'))
        .filter(({ tag }) => !/variant=["{']*\s*["']?(outline|ghost|secondary|link|destructive)/.test(tag))
        .filter(({ tag }) => /background(Color)?\s*:/.test(tag))
        .filter(({ tag }) => !/\btext-(white|black|foreground|\[)|\bcolor\s*:/.test(tag))
        .map(({ line }) => `${f}:${line}`),
    );
    expect(unreadable, `a Button with its own background and the primary's text colour: ${unreadable.join(', ')}`).toEqual([]);
  });
});
