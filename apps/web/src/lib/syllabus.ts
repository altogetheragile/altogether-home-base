/** A syllabus typed as plain lines ("Day 1", "Unit 3 - Scrum Overview") read as one run-on block:
 *  markdown joins single lines, so unit titles merged into the text after them and Units 3 and 4
 *  became one paragraph (site review, 12 December 2026). Those lines become headings. Only short
 *  lines that are nothing but the label and a title count, so "Day 1 covers the foundations..."
 *  stays a sentence. */
export function syllabusHeadings(text: string): string {
  return text
    .split('\n')
    .map((line) => {
      const t = line.trim();
      if (/^(Day|Week) \d+$/i.test(t)) return `\n### ${t}\n`;
      if (t.length <= 90 && /^(Unit|Module|Session|Part) \d+\s*[-:–]\s*\S.*[^.]$/i.test(t)) return `\n#### ${t}\n`;
      return line;
    })
    .join('\n');
}
