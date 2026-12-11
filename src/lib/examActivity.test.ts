import { describe, expect, it } from 'vitest';
import { byPaper, isLive, since, type SittingRow } from './examActivity';

const now = Date.parse('2026-12-11T15:00:00');
const row = (over: Partial<SittingRow>): SittingRow => ({ id: 'x', exam_id: 'e', mode: 'exam', total: 60, answered: 0, correct: 0, started_at: '2026-12-11T14:00:00',
  last_seen_at: '2026-12-11T14:58:00', finished_at: null, score: null, passed: null, exams: { title: 'AgilePM3 Practitioner - Paper 3' }, ...over });

describe('exam activity', () => {
  it('counts a sitting as in progress only while it is unfinished and recently heard from', () => {
    expect(isLive(row({}), now)).toBe(true);
    expect(isLive(row({ last_seen_at: '2026-12-11T14:50:00' }), now), 'a tab left closed for ten minutes').toBe(false);
    expect(isLive(row({ finished_at: '2026-12-11T14:59:00' }), now)).toBe(false);
  });

  it('counts each paper by day, week and all time, with Practitioner papers first', () => {
    const lines = byPaper([
      row({ exams: { title: 'AgilePM3 Foundation - Paper 1' }, total: 50, started_at: '2026-12-11T09:00:00' }),
      row({ finished_at: '2026-12-11T14:30:00', score: 36, passed: true }),
      row({ started_at: '2026-12-08T10:00:00', finished_at: '2026-12-08T12:00:00', score: 25, passed: false }),
      row({ started_at: '2026-11-01T10:00:00' }),
    ], now);
    expect(lines.map((l) => l.title)).toEqual(['AgilePM3 Practitioner - Paper 3', 'AgilePM3 Foundation - Paper 1']);
    expect(lines[0]).toMatchObject({ today: 1, week: 2, all: 3, finished: 2, passed: 1, avgScore: 30.5, total: 60 });
  });

  it('says how long ago in minutes, then hours', () => {
    expect(since('2026-12-11T14:56:00', now)).toBe('4 min');
    expect(since('2026-12-11T13:48:00', now)).toBe('1 h 12 min');
  });
});
