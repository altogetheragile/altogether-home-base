import { marked } from 'marked';
import { createClient } from '@/lib/supabase/server';

export type BlogCategory = { name: string; slug: string; color: string | null };
export type BlogPostRow = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string | null;
  featured_image_url: string | null;
  published_at: string | null;
  updated_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  estimated_reading_time: number | null;
  blog_categories: BlogCategory | null;
};

const FIELDS =
  'id, slug, title, excerpt, content, featured_image_url, published_at, updated_at, seo_title, seo_description, estimated_reading_time, blog_categories(name, slug, color)';

export async function getPosts(): Promise<BlogPostRow[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from('blog_posts')
      .select(FIELDS)
      .eq('is_published', true)
      .order('published_at', { ascending: false, nullsFirst: false });
    return (data as unknown as BlogPostRow[]) ?? [];
  } catch {
    return [];
  }
}

export async function getPost(slug: string): Promise<BlogPostRow | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from('blog_posts')
      .select(FIELDS)
      .eq('slug', slug)
      .eq('is_published', true)
      .maybeSingle();
    return (data as unknown as BlogPostRow) ?? null;
  } catch {
    return null;
  }
}

const isHtml = (text: string) => /<[a-z][\s\S]*>/i.test(text);

const plain = (html: string) =>
  html.replace(/<[^>]+>/g, '').replace(/&#39;|&rsquo;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().toLowerCase();

/** The page already gives the post its one <h1>, its title. Six posts were pasted in as whole HTML
 *  documents with their own <h1> title, so the title showed twice and the page had two main
 *  headings (site review, 12 December 2026). A heading in the content that repeats the title is
 *  dropped; any other <h1> becomes an <h2>. */
function oneMainHeading(html: string, title?: string): string {
  let out = html;
  if (title) {
    const want = plain(title);
    out = out.replace(/<h1\b[^>]*>([\s\S]*?)<\/h1>\s*/i, (whole, inner: string) => (plain(inner) === want ? '' : whole));
  }
  return out.replace(/<h1\b([^>]*)>/gi, '<h2$1>').replace(/<\/h1>/gi, '</h2>');
}

/** Render stored post content (HTML or markdown) to HTML, scripts and inline
 *  event handlers stripped (content is authored by us, not user input). */
export function renderArticle(content: string | null, title?: string): string {
  if (!content) return '';
  const html = oneMainHeading(isHtml(content) ? content : String(marked.parse(content, { async: false })), title);
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi, '$1=$2#$2');
}

export { formatDate } from '@/lib/format';
