import { describe, it, expect } from 'vitest';
import { buildResultsPdf, pdfSafe, resultsFileName, type PdfItem } from './resultsPdf';

const words = { passed: 'Passed', notPassed: 'Not passed', score: 'Score {correct} / {total} ({percent}%)', sat: 'Sat on {date}',
  yourAnswer: 'your answer', correctAnswer: 'correct answer', notAnswered: 'Not answered', page: 'Page {page} of {pages}' };
const colours = { heading: [0, 0, 0], accent: [0, 0, 0], body: [0, 0, 0], muted: [0, 0, 0] } as const;
const item = (n: number, selected: string[]): PdfItem => ({ label: String(n), question: `Which phase comes first in question ${n}?`,
  options: [{ letter: 'A', text: 'Pre-Project' }, { letter: 'B', text: 'Feasibility' }, { letter: 'C', text: 'Foundations' }, { letter: 'D', text: 'Delivery' }],
  selected, correct: ['A'], reference: 'Ref 7.3, Pre-Project Phase.' });

describe('the marked paper as a PDF', () => {
  it('holds the score, every question, the answers given and the right ones, over as many pages as it needs', async () => {
    // Al: "Can we add the ability to export the results as a PDF?"
    const items = Array.from({ length: 50 }, (_, i) => item(i + 1, i % 3 === 0 ? ['A'] : i % 3 === 1 ? ['C'] : []));
    const doc = await buildResultsPdf({ siteName: 'Altogether Agile', title: 'AgilePM Foundation Paper 1', date: '9 December 2026', correct: 17, total: 50, percent: 34,
      passMark: 25, unanswered: 16, passed: false, items }, words, { ...colours } as never);
    expect(doc.getNumberOfPages(), 'fifty questions did not run past one page').toBeGreaterThan(1);
    const out = doc.output().replace(/\\([()])/g, '$1'); // PDF strings escape their brackets
    for (const s of ['Altogether Agile', 'AgilePM Foundation Paper 1', 'Not passed', 'Score 17 / 50 (34%)', 'question 50', '(your answer, correct answer)', '(your answer)', 'Not answered', 'Ref 7.3', `Page 1 of ${doc.getNumberOfPages()}`])
      expect(out, `the PDF did not contain "${s}"`).toContain(s);
  });

  it('puts the paper\'s version in the footer when it has one', async () => {
    const doc = await buildResultsPdf({ siteName: 'Altogether Agile', title: 'Paper 3', version: 'Version 1.2 · 10 December 2026', date: '10 December 2026',
      correct: 1, total: 1, percent: 100, passMark: 1, unanswered: 0, passed: true, items: [item(1, ['A'])] }, words, { ...colours } as never);
    expect(doc.output()).toContain('Altogether Agile · Paper 3 · Version 1.2 · 10 December 2026'.replace(/·/g, '\xb7'));
  });

  it('lists the score for each syllabus area under the score, flagging the weak ones', async () => {
    const doc = await buildResultsPdf({ siteName: 'Altogether Agile', title: 'Paper 3', date: '11 December 2026',
      correct: 1, total: 2, percent: 50, passMark: 1, unanswered: 0, passed: true, items: [item(1, ['A']), item(2, ['B'])],
      areas: [{ area: 'Key Concepts', correct: 1, total: 1 }, { area: 'Scrum Overview', correct: 0, total: 1 }] },
      { ...words, byArea: 'Score By Syllabus Area', weakArea: 'Revise first' }, { ...colours } as never);
    const out = doc.output().replace(/\\([()])/g, '$1');
    for (const s of ['Score By Syllabus Area', 'Key Concepts: 1 / 1', 'Scrum Overview: 0 / 1 (Revise first)'])
      expect(out, `the PDF did not contain "${s}"`).toContain(s);
    expect(out).not.toContain('Key Concepts: 1 / 1 (Revise first)');
  });

  it('keeps typographic punctuation readable in the built-in font', () => {
    expect(pdfSafe('It’s “done” – nearly… ✓')).toBe('It\'s "done" - nearly... ');
  });

  it('names the file after the paper and the date', () => {
    expect(resultsFileName('AgilePM Foundation Paper 1', '2026-12-09', 'results')).toBe('agilepm-foundation-paper-1-results-2026-12-09.pdf');
  });
});
