// What Admin > Exam Activity shows, worked out from the anonymous exam_sittings rows.
// Al, December 2026: "can I be told if people are currently doing the practitioner sample papers?"

export type SittingRow = {
  id: string;
  exam_id: string;
  mode: 'exam' | 'practice';
  total: number;
  answered: number;
  /** Correct so far; the score once finished. */
  correct: number;
  started_at: string;
  last_seen_at: string;
  finished_at: string | null;
  score: number | null;
  passed: boolean | null;
  exams: { title: string } | null;
};

/** A sitting counts as in progress if it has not finished and the player was heard from in the
 *  last five minutes. The player checks in every minute while a paper is open. */
export const LIVE_WINDOW_MS = 5 * 60 * 1000;

export const isLive = (r: SittingRow, now: number) => !r.finished_at && now - Date.parse(r.last_seen_at) < LIVE_WINDOW_MS;

export type PaperLine = { title: string; today: number; week: number; all: number; finished: number; passed: number; avgScore: number | null; total: number };

const startOfDay = (now: number) => { const d = new Date(now); d.setHours(0, 0, 0, 0); return d.getTime(); };

/** One line per paper: sittings started today, in the last 7 days and in all, plus how many were
 *  finished, how many passed and the average finished score. Practitioner papers first. */
export function byPaper(rows: SittingRow[], now: number): PaperLine[] {
  const today = startOfDay(now), week = now - 7 * 86_400_000;
  const m = new Map<string, PaperLine & { scores: number[] }>();
  for (const r of rows) {
    const title = r.exams?.title ?? 'Unknown paper';
    const l = m.get(title) ?? { title, today: 0, week: 0, all: 0, finished: 0, passed: 0, avgScore: null, total: r.total, scores: [] };
    const t = Date.parse(r.started_at);
    l.all++; if (t >= week) l.week++; if (t >= today) l.today++;
    if (r.finished_at) { l.finished++; if (r.passed) l.passed++; if (r.score !== null) l.scores.push(r.score); }
    m.set(title, l);
  }
  return [...m.values()]
    .map(({ scores, ...l }) => ({ ...l, avgScore: scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : null }))
    .sort((a, b) => Number(/practitioner/i.test(b.title)) - Number(/practitioner/i.test(a.title)) || b.all - a.all || a.title.localeCompare(b.title));
}

/** "4 min" / "1 h 12 min" since a time. */
export function since(iso: string, now: number): string {
  const mins = Math.max(0, Math.floor((now - Date.parse(iso)) / 60_000));
  if (mins < 60) return `${mins} min`;
  return `${Math.floor(mins / 60)} h ${mins % 60} min`;
}
