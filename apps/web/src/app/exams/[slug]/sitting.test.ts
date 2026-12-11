import { describe, expect, it } from 'vitest';
import { clearSitting, inSavedOrder, loadSitting, saveSitting, secondsLeft, sittingKey, SITTING_MAX_AGE_MS } from './sitting';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m }; };
const base = { version: '1.0', mode: 'exam' as const, ids: ['q2', 'q1'], answers: { 0: { selected: ['B'], flagged: true } }, currentIdx: 1, endsAt: 5_000_000 };

describe('a sitting kept in the browser', () => {
  it('comes back as it was saved', () => {
    const st = mem();
    saveSitting('e1', base, 1000, st);
    expect(loadSitting('e1', '1.0', 2000, st)).toMatchObject({ ...base, v: 1, savedAt: 1000 });
  });

  it('is not offered back for another version of the paper, and is removed', () => {
    const st = mem();
    saveSitting('e1', base, 1000, st);
    expect(loadSitting('e1', '1.1', 2000, st)).toBeNull();
    expect(st.m.has(sittingKey('e1'))).toBe(false);
  });

  it('is dropped once it is a week old, or if it is not a sitting at all', () => {
    const st = mem();
    saveSitting('e1', base, 1000, st);
    expect(loadSitting('e1', '1.0', 1000 + SITTING_MAX_AGE_MS, st)).toBeNull();
    st.setItem(sittingKey('e2'), '{not json');
    expect(loadSitting('e2', '1.0', 0, st)).toBeNull();
  });

  it('is cleared on demand', () => {
    const st = mem();
    saveSitting('e1', base, 1000, st);
    clearSitting('e1', st);
    expect(loadSitting('e1', '1.0', 2000, st)).toBeNull();
  });

  it('keeps the clock running while the page is away', () => {
    expect(secondsLeft(61_000, 0)).toBe(61);
    expect(secondsLeft(61_000, 60_500)).toBe(1);
    expect(secondsLeft(61_000, 99_000)).toBe(0);
  });

  it('restores the saved order, or refuses if a question has gone', () => {
    const rows = [{ id: 'q1' }, { id: 'q2' }];
    expect(inSavedOrder(rows, ['q2', 'q1'])?.map((r) => r.id)).toEqual(['q2', 'q1']);
    expect(inSavedOrder(rows, ['q2', 'q3'])).toBeNull();
  });
});
