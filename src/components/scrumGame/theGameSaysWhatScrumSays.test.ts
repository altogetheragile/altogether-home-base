import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { LEARNING, PRACTICE } from './learning';
import { RETRO_IMPROVEMENTS } from './config';
import { pageById } from '@/components/zooGame/board/boardPages';

// Two reviews on 3 December 2026 found the game teaching a few things the Scrum Guide does not say.
// These hold the corrections. Al asked for the game to stay simple: these are wording rules, not
// new mechanics.

const dir = 'src/components/scrumGame';
const screens = readdirSync(dir).filter((f) => f.endsWith('.tsx'));
const text = (f: string) => readFileSync(join(dir, f), 'utf8');

describe('the game says what Scrum says', () => {
  it('never calls the forecast a commitment: that word is for the Product Goal, the Sprint Goal and the DoD', () => {
    const offenders = screens.filter((f) => /committed work|over-commit|commit to less/i.test(text(f)));
    expect(offenders).toEqual([]);
    expect(RETRO_IMPROVEMENTS.join(' ')).not.toMatch(/commit/i);
  });

  it('tags a tip about points, velocity or planning poker as a common practice', () => {
    const untagged = Object.values(LEARNING)
      .filter((p) => /\b(points|velocity|planning poker)\b/i.test(p.title + p.body) && p.id !== 'over-forecast')
      .filter((p) => p.area !== PRACTICE)
      .map((p) => p.id);
    expect(untagged).toEqual([]);
  });

  it('does not say the Scrum Master clears impediments: the Guide says "causing the removal"', () => {
    const all = screens.map(text).join('\n') + JSON.stringify(LEARNING);
    expect(all).not.toMatch(/Scrum Master clears/);
  });

  it('labels the burndown and velocity charts as practices', () => {
    expect(text('SprintBoard.tsx')).toMatch(/Burndown[^\n]*PRACTICE_INLINE/);
    expect(text('SprintBoard.tsx')).toMatch(/Velocity[^\n]*PRACTICE_INLINE/);
  });

  it('explains every tip from a page of the Scrum one-pager the zoo game uses, so both games say the same', () => {
    const missing = Object.values(LEARNING).filter((p) => !pageById(p.page)).map((p) => `${p.id} -> ${p.page}`);
    expect(missing).toEqual([]);
  });

  it('says "size", as the Scrum Guide does, never "estimate"; and never "accepted" for Done work', () => {
    // Comments may explain the history; what a player can read may not.
    const visible = (src: string) => src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)).join('\n');
    const words = screens.map((f) => [f, visible(text(f))] as const).concat([['learning.ts', JSON.stringify(LEARNING)]]);
    const estimate = words.filter(([, t]) => /\b[Ee]stimat(e|es|ing|ion)\b/.test(t)).map(([f]) => f);
    const accepted = words.filter(([, t]) => /stories accepted|accepted at the\s+Review/.test(t)).map(([f]) => f);
    expect(estimate).toEqual([]);
    expect(accepted).toEqual([]);
  });
});
