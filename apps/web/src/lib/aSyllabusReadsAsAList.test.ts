import { describe, it, expect } from 'vitest';
import { marked } from 'marked';
import { syllabusHeadings } from './syllabus';

// The AgilePM Foundation syllabus is typed as plain lines. Markdown joined them, so unit titles ran
// into their text and Units 3 and 4 became one paragraph (site review, 12 December 2026).

const render = (t: string) => String(marked.parse(syllabusHeadings(t), { async: false }));

describe('a syllabus reads as a list', () => {
  it('makes day and unit lines headings, each unit apart from the next', () => {
    const html = render('Intro.\n\nDay 1\n\nUnit 3 - Scrum Overview\nEmpiricism and values.\nUnit 4 - AgilePM Fundamentals\nThe philosophy.');
    expect(html).toContain('<h3>Day 1</h3>');
    expect(html).toContain('<h4>Unit 3 - Scrum Overview</h4>');
    expect(html).toContain('<h4>Unit 4 - AgilePM Fundamentals</h4>');
    expect(html).toMatch(/<p>Empiricism and values.<\/p>/);
  });

  it('leaves a sentence that starts with a day alone', () => {
    const html = render('Day 1 covers the foundations: what Kanban is and is not.');
    expect(html).not.toMatch(/<h\d/);
  });
});
