import { describe, it, expect } from 'vitest';
import { renderArticle } from './blog';

// Six posts were pasted in as whole HTML documents with their own <h1> title, so the title showed
// twice and each page had two main headings (site review, 12 December 2026).

describe('a blog post has one main heading', () => {
  it('drops a heading in the content that repeats the title', () => {
    const html = renderArticle('<p class="byline">By Alun</p>\n<h1>Humans in the Loop is Not a Checkbox</h1>\n<p>Body</p>', 'Humans in the Loop is Not a Checkbox');
    expect(html).not.toMatch(/<h1/);
    expect(html).not.toContain('Humans in the Loop is Not a Checkbox');
    expect(html).toContain('<p>Body</p>');
  });

  it('matches through entities and case', () => {
    const html = renderArticle("<h1>Why Coaching Works (and When It Doesn&#39;t)</h1><p>x</p>", "Why Coaching Works (And When It Doesn't)");
    expect(html).not.toContain('Why Coaching Works');
  });

  it('keeps a different heading, as an h2', () => {
    const html = renderArticle('<h1>Something Else</h1><p>x</p>', 'The Title');
    expect(html).toContain('<h2>Something Else</h2>');
    expect(html).not.toMatch(/<h1/);
  });

  it('demotes a markdown top-level heading too', () => {
    expect(renderArticle('# A Section\n\nText', 'The Title')).toMatch(/<h2[^>]*>A Section<\/h2>/);
  });
});
