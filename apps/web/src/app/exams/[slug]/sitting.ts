// A sitting survives a refresh. Al, December 2026: "If a learner accidentally refreshes the screen
// during an exam can they retain their progress?" They could not: everything lived in React state,
// so a refresh on a two-hour paper meant starting again with a fresh clock. The sitting is now
// kept in this browser as it goes, and offered back when the paper is opened again.
//
// It holds question ids, not questions: the rows are fetched fresh on resume, and if the paper has
// changed underneath (a different version, or an id that is no longer there) the sitting is
// dropped rather than resumed against questions the person never saw.

export type SavedAnswer = { selected: string[]; flagged: boolean };
export type Sitting = {
  v: 1;
  /** The paper's version when the sitting began; a changed paper does not resume. */
  version: string;
  mode: 'exam' | 'practice';
  /** The order the questions were put in, so a shuffled paper comes back in the same order. */
  ids: string[];
  answers: Record<number, SavedAnswer>;
  currentIdx: number;
  /** When the clock runs out (ms since epoch), in exam mode. The end, not the time left, so a
   *  refresh neither pauses nor resets it. */
  endsAt: number | null;
  /** The anonymous exam_sittings row, so a resumed sitting carries on the same row. */
  sittingId?: string | null;
  savedAt: number;
};

/** A sitting older than this is not worth offering back. */
export const SITTING_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export const sittingKey = (examId: string) => `aa-exam-sitting:${examId}`;

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const store = (): Store | null => { try { return typeof window === 'undefined' ? null : window.localStorage; } catch { return null; } };

export function saveSitting(examId: string, s: Omit<Sitting, 'v' | 'savedAt'>, now = Date.now(), st = store()) {
  try { st?.setItem(sittingKey(examId), JSON.stringify({ ...s, v: 1, savedAt: now })); } catch { /* full or blocked: the sitting just is not kept */ }
}

export function clearSitting(examId: string, st = store()) {
  try { st?.removeItem(sittingKey(examId)); } catch { /* nothing to clear */ }
}

/** The saved sitting for this paper, or null if there is none worth resuming. A sitting that does
 *  not fit (old, another version, malformed) is removed so it is not offered again. */
export function loadSitting(examId: string, version: string, now = Date.now(), st = store()): Sitting | null {
  let s: Sitting | null = null;
  try { s = JSON.parse(st?.getItem(sittingKey(examId)) ?? 'null'); } catch { s = null; }
  if (!s) return null;
  const ok = s.v === 1 && Array.isArray(s.ids) && s.ids.length > 0 && (s.mode === 'exam' || s.mode === 'practice')
    && s.version === version && typeof s.savedAt === 'number' && now - s.savedAt < SITTING_MAX_AGE_MS
    && s.answers && typeof s.answers === 'object';
  if (!ok) { clearSitting(examId, st); return null; }
  return s;
}

/** Seconds left on the clock, never below zero. */
export const secondsLeft = (endsAt: number, now = Date.now()) => Math.max(0, Math.ceil((endsAt - now) / 1000));

/** Puts the fetched rows back in the saved order; null if any saved question is missing. */
export function inSavedOrder<T extends { id: string }>(rows: T[], ids: string[]): T[] | null {
  const by = new Map(rows.map((r) => [r.id, r]));
  const out = ids.map((id) => by.get(id));
  return out.every(Boolean) ? (out as T[]) : null;
}
