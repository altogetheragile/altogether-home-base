import { describe, expect, it } from 'vitest';
import { areaScores, isWeak } from './areaScores';

describe('areaScores', () => {
  it('counts each area and puts syllabus areas in syllabus order', () => {
    const rows = areaScores([
      { area: 'Planning and Control', question_number: 1, ok: true },
      { area: 'Key Concepts', question_number: 2, ok: false },
      { area: 'Planning and Control', question_number: 3, ok: false },
      { area: 'Key Concepts', question_number: 4, ok: true },
      { area: 'Key Concepts', question_number: 5, ok: true },
    ]);
    expect(rows).toEqual([
      { area: 'Key Concepts', correct: 2, total: 3 },
      { area: 'Planning and Control', correct: 1, total: 2 },
    ]);
  });

  it('orders areas outside the syllabus list by question number', () => {
    const rows = areaScores([
      { area: 'Requirements, Estimating and Prioritisation', question_number: 3, ok: true },
      { area: 'AgilePM Fundamentals, Individuals and Interactions, Collaboration and Communication', question_number: 1, ok: true },
      { area: 'Planning and Controlling the Work of the Project, Governance, Compliance and AgilePM Project Artifacts', question_number: 4, ok: true },
      { area: 'Risk Management and the Project Approach', question_number: 2, ok: true },
    ]);
    // Two of these are syllabus titles and two are not: the paper's own order, 1 to 4, must win.
    expect(rows.map((r) => r.area.split(',')[0].split(' ')[0])).toEqual(['AgilePM', 'Risk', 'Requirements', 'Planning']);
  });

  it('shows nothing for one area or none', () => {
    expect(areaScores([{ area: 'Key Concepts', question_number: 1, ok: true }])).toEqual([]);
    expect(areaScores([{ area: null, question_number: 1, ok: true }, { area: ' ', question_number: 2, ok: false }])).toEqual([]);
  });

  it('calls under half marks weak', () => {
    expect(isWeak({ area: 'x', correct: 7, total: 15 })).toBe(true);
    expect(isWeak({ area: 'x', correct: 8, total: 15 })).toBe(false);
  });
});
