// Score by syllabus area. Al, December 2026: our papers stored each question's area but never showed
// it. The revision guide says sit a paper to find your weak areas, so the results now name them.

/** The AgilePM3 syllabus's own order (syllabus section 4, area codes KC to GV). */
export const AGILEPM_SYLLABUS_ORDER = [
  'Key Concepts',
  'Scrum Overview',
  'AgilePM Fundamentals',
  'Individuals and Interactions',
  'Collaboration and Communication',
  'Project Lifecycle Framework',
  'Requirements, Estimating and Prioritisation',
  'Planning and Control',
  'Risk Management and the Project Approach',
  'Governance, Compliance and the AgilePM Project Artifacts',
];

export type AreaScore = { area: string; correct: number; total: number };
type Scored = { area: string | null; question_number: number | null; ok: boolean };

/** One row per area. Syllabus order when every area is a syllabus area (Foundation); otherwise
 *  question order (a Practitioner paper's four combined areas), then by name. Empty when fewer than two areas,
 *  because a one-row breakdown only repeats the score. */
export function areaScores(items: Scored[]): AreaScore[] {
  const by = new Map<string, AreaScore & { firstQ: number }>();
  for (const it of items) {
    const area = it.area?.trim();
    if (!area) continue;
    const row = by.get(area) ?? { area, correct: 0, total: 0, firstQ: Infinity };
    row.total += 1;
    if (it.ok) row.correct += 1;
    if (it.question_number != null) row.firstQ = Math.min(row.firstQ, it.question_number);
    by.set(area, row);
  }
  const all = Array.from(by.keys()).every((a) => AGILEPM_SYLLABUS_ORDER.includes(a));
  const rank = (a: string) => (all ? AGILEPM_SYLLABUS_ORDER.indexOf(a) : 0);
  const rows = Array.from(by.values()).sort((a, b) =>
    rank(a.area) - rank(b.area) || a.firstQ - b.firstQ || a.area.localeCompare(b.area));
  return rows.length < 2 ? [] : rows.map(({ area, correct, total }) => ({ area, correct, total }));
}

/** Under half marks in an area: the ones to revise first. */
export const isWeak = (s: AreaScore) => s.correct * 2 < s.total;
