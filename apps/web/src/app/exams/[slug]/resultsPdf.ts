// The marked paper as a PDF the person can keep. Al: "Can we add the ability to export the
// results as a PDF?"
//
// Drawn as text with jsPDF rather than photographed from the screen with html2canvas: the text
// stays selectable and searchable, a 50-question paper breaks across pages at line boundaries
// rather than through the middle of a question, and the file is small. jsPDF is loaded only when
// the button is pressed, so nobody sitting a paper downloads it.

export type PdfOption = { letter: string; text: string };
export type PdfItem = {
  label: string;
  question: string;
  options: PdfOption[];
  selected: string[];
  correct: string[];
  reference: string | null;
};
export type PdfResults = {
  /** What this site calls itself, from its settings, so a second site's PDF carries its own name. */
  siteName: string;
  title: string;
  /** "Version 1.2 · 10 December 2026", or empty for a paper without a version. */
  version?: string;
  date: string;
  correct: number;
  total: number;
  percent: number;
  passMark: number;
  unanswered: number;
  passed: boolean;
  /** Score by syllabus area; empty or missing prints nothing. */
  areas?: { area: string; correct: number; total: number }[];
  items: PdfItem[];
};
export type PdfWords = {
  passed: string; notPassed: string; score: string; sat: string; yourAnswer: string;
  correctAnswer: string; notAnswered: string; page: string;
  byArea?: string; weakArea?: string;
};
/** Colours as [r, g, b], resolved from the page's brand by the caller. */
export type PdfColours = { heading: [number, number, number]; accent: [number, number, number]; body: [number, number, number]; muted: [number, number, number] };

const fill = (template: string, vars: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (hole, name: string) => (name in vars ? String(vars[name]) : hole));

/** The built-in PDF fonts only cover Latin-1. Typographic quotes, dashes and bullets are mapped to
 *  their plain forms; anything else outside it is dropped rather than printed as nonsense. */
// Built from character codes so the source shows which characters these are (a literal
// non-breaking space reads as an ordinary one).
const anyOf = (...codes: number[]) => new RegExp(`[${String.fromCharCode(...codes)}]`, 'g');
const SINGLE_QUOTES = anyOf(0x2018, 0x2019, 0x2032);
const DOUBLE_QUOTES = anyOf(0x201c, 0x201d, 0x2033);
const DASHES = anyOf(0x2013, 0x2014, 0x2212);
const BULLETS = anyOf(0x2022, 0x25cf);
const ELLIPSIS = anyOf(0x2026);
const NO_BREAK_SPACE = anyOf(0xa0);
const OUTSIDE_LATIN_1 = new RegExp(`[^\\n -~${String.fromCharCode(0xa1)}-${String.fromCharCode(0xff)}]`, 'g');

export function pdfSafe(s: string): string {
  return s
    .replace(SINGLE_QUOTES, "'").replace(DOUBLE_QUOTES, '"').replace(DASHES, '-').replace(BULLETS, '-')
    .replace(ELLIPSIS, '...').replace(NO_BREAK_SPACE, ' ').replace(OUTSIDE_LATIN_1, '');
}

const GREEN: [number, number, number] = [4, 120, 87];
const RED: [number, number, number] = [185, 28, 28];

export async function buildResultsPdf(r: PdfResults, w: PdfWords, colours: PdfColours) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  const M = 18, width = W - M * 2, bottom = H - 18;
  let y = M;

  const lines = (text: string, size: number, maxW: number) => { doc.setFontSize(size); return doc.splitTextToSize(pdfSafe(text), maxW) as string[]; };
  const lh = (size: number) => size * 0.42;
  const room = (need: number) => { if (y + need > bottom) { doc.addPage(); y = M; } };
  const write = (text: string, size: number, opts: { x?: number; bold?: boolean; colour?: [number, number, number] } = {}) => {
    // The font first: bold is wider, and the lines are measured in whatever font is set.
    doc.setFont('helvetica', opts.bold ? 'bold' : 'normal'); doc.setTextColor(...(opts.colour ?? colours.body));
    const x = opts.x ?? M; const ls = lines(text, size, width - (x - M));
    for (const l of ls) { room(lh(size)); doc.text(l, x, y + lh(size) * 0.8); y += lh(size); }
  };

  // The heading block: whose paper it is, the paper, date, score and the verdict.
  if (r.siteName) { write(r.siteName, 11, { bold: true, colour: colours.accent }); y += 1.5; }
  write(r.title, 18, { bold: true, colour: colours.heading });
  y += 1;
  write(fill(w.sat, { date: r.date }), 10, { colour: colours.muted });
  y += 4;
  write(r.passed ? w.passed : w.notPassed, 12, { bold: true, colour: r.passed ? GREEN : RED });
  write(fill(w.score, { correct: r.correct, total: r.total, percent: r.percent, passMark: r.passMark, unanswered: r.unanswered }), 11);
  if (r.areas?.length) {
    y += 3;
    write(w.byArea ?? '', 10.5, { bold: true, colour: colours.heading });
    y += 0.5;
    for (const a of r.areas) {
      const weak = a.correct * 2 < a.total;
      write(`${a.area}: ${a.correct} / ${a.total}${weak && w.weakArea ? ` (${w.weakArea})` : ''}`, 10, { colour: weak ? colours.accent : colours.body });
    }
  }
  y += 3;
  doc.setDrawColor(...colours.accent); doc.setLineWidth(0.8); doc.line(M, y, W - M, y);
  y += 6;

  for (const it of r.items) {
    // Keep a question's first lines with its options rather than stranding them at a page foot.
    room(lh(10.5) * 2 + lh(10) * Math.min(it.options.length, 4));
    write(`${it.label}. ${it.question}`, 10.5, { bold: true, colour: colours.heading });
    y += 1;
    for (const o of it.options) {
      const isC = it.correct.includes(o.letter), sel = it.selected.includes(o.letter);
      const tags = [sel ? w.yourAnswer : '', isC ? w.correctAnswer : ''].filter(Boolean).join(', ');
      write(`${o.letter}. ${o.text}${tags ? `  (${tags})` : ''}`, 10, { x: M + 5, bold: isC, colour: isC ? GREEN : sel ? RED : colours.body });
    }
    if (it.selected.length === 0) write(w.notAnswered, 9.5, { x: M + 5, colour: RED });
    if (it.reference) { y += 1; write(it.reference, 9, { x: M + 5, colour: colours.muted }); }
    y += 5;
  }

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...colours.muted);
    doc.text(pdfSafe([r.siteName, r.title, r.version].filter(Boolean).join(' · ')), M, H - 10);
    doc.text(fill(w.page, { page: p, pages }), W - M, H - 10, { align: 'right' });
  }
  return doc;
}

/** A file name from the paper's title and the date: agilepm-foundation-paper-1-results-2026-12-09.pdf */
export function resultsFileName(title: string, isoDate: string, suffix: string) {
  const base = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${base}-${suffix}-${isoDate}.pdf`;
}
