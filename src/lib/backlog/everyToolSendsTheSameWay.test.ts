import { describe, it, expect, vi, beforeEach } from 'vitest';

// An in-memory backlog_items and project_artifact_links, enough of supabase-js for the send path
type Row = Record<string, any>;
const db: { backlog_items: Row[]; project_artifact_links: Row[] } = { backlog_items: [], project_artifact_links: [] };
let nextId = 1;

const query = (table: keyof typeof db) => {
  let rows = () => db[table];
  const filters: Array<(r: Row) => boolean> = [];
  let order: { col: string; asc: boolean } | null = null;
  let limit = Infinity;
  let inserted: Row[] | null = null;
  const result = () => {
    if (inserted) return { data: inserted, error: null };
    let out = rows().filter((r) => filters.every((f) => f(r)));
    if (order) out = [...out].sort((a, b) => (a[order!.col] - b[order!.col]) * (order!.asc ? 1 : -1));
    return { data: out.slice(0, limit), error: null };
  };
  const q: any = {
    select: () => q,
    eq: (c: string, v: unknown) => { filters.push((r) => r[c] === v); return q; },
    like: (c: string, p: string) => { const pre = p.replace(/%$/, ''); filters.push((r) => String(r[c]).startsWith(pre)); return q; },
    in: (c: string, vs: unknown[]) => { filters.push((r) => vs.includes(r[c])); return q; },
    order: (col: string, o: { ascending: boolean }) => { order = { col, asc: o.ascending }; return q; },
    limit: (n: number) => { limit = n; return q; },
    insert: (r: Row | Row[]) => {
      inserted = (Array.isArray(r) ? r : [r]).map((x) => ({ id: `i${nextId++}`, ...x }));
      db[table].push(...inserted);
      rows = () => inserted!;
      return q;
    },
    single: () => Promise.resolve({ data: inserted?.[0] ?? null, error: null }),
    then: (res: (v: unknown) => unknown) => Promise.resolve(result()).then(res),
  };
  return q;
};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { getUser: () => Promise.resolve({ data: { user: { id: 'u1' } } }) },
    from: (t: 'backlog_items' | 'project_artifact_links') => query(t),
  },
}));

import { planSend, pbiTitle, sentMessage, sourceLabel, sendToBacklog, type PbiToSend } from './send';

const tree: PbiToSend[] = [
  { key: 'small:a', parentKey: 'story:t', title: 'Pay online', level: 'story' },
  { key: 'step:p', title: 'Plan the visit', level: 'epic' },
  { key: 'story:t', parentKey: 'step:p', title: 'Buy tickets', level: 'feature' },
  { key: 'small:b', parentKey: 'story:t', title: 'Get a receipt', level: 'story' },
];

describe('every tool sends to the backlog the same way', () => {
  beforeEach(() => { db.backlog_items = []; db.project_artifact_links = []; nextId = 1; });

  it('puts every parent before its children, whatever order the tool listed them in', () => {
    const { create, skipped } = planSend(tree, new Map());
    expect(create.map((i) => i.key)).toEqual(['step:p', 'story:t', 'small:a', 'small:b']);
    expect(skipped).toBe(0);
  });

  it('skips what was sent before and hangs new items under the parent already there', () => {
    const { create, skipped } = planSend(tree, new Map([['step:p', 'E1'], ['story:t', 'F1'], ['small:a', 'S1']]));
    expect(create.map((i) => [i.key, i.existingParentId])).toEqual([['small:b', 'F1']]);
    expect(skipped).toBe(3);
  });

  it('keeps a title to 200 characters, cut at a word', () => {
    const long = `${'word '.repeat(60)}end`;
    const t = pbiTitle(long);
    expect(t.length).toBeLessThanOrEqual(200);
    expect(t).toMatch(/word\.\.\.$/);
    expect(pbiTitle('  ')).toBe('Untitled');
  });

  it('writes the source one way and says what happened in one message', () => {
    expect(sourceLabel('Story Map', 'Now: Families can buy tickets')).toBe('Story Map: Now: Families can buy tickets');
    expect(sentMessage({ created: 12, skipped: 3 })).toBe('Sent 12 items to the backlog (3 already there)');
    expect(sentMessage({ created: 1, skipped: 0 })).toBe('Sent 1 item to the backlog');
    expect(sentMessage({ created: 0, skipped: 4 })).toBe('Those are already in the backlog.');
  });

  it('creates the tree, links where each item came from, and sends nothing twice', async () => {
    db.backlog_items.push({ id: 'old', project_id: 'p', backlog_position: 4 });
    const req = { projectId: 'p', artifactId: 'A', fromType: 'story-map', source: 'Story Map: Now', items: tree };
    expect(await sendToBacklog(req)).toEqual({ created: 4, skipped: 0 });

    const byTitle = (t: string) => db.backlog_items.find((r) => r.title === t)!;
    expect(byTitle('Plan the visit')).toMatchObject({ item_type: 'epic', parent_item_id: null, backlog_position: 5 });
    expect(byTitle('Buy tickets')).toMatchObject({ item_type: 'feature', parent_item_id: byTitle('Plan the visit').id });
    expect(byTitle('Pay online')).toMatchObject({ item_type: 'story', parent_item_id: byTitle('Buy tickets').id, source: 'Story Map: Now' });
    expect(db.project_artifact_links.map((l) => l.from_id)).toContain('A#small:a');

    // Again, with one new detail: only that is added, under the feature already there
    const more = [...tree, { key: 'small:c', parentKey: 'story:t', title: 'Gift voucher', level: 'story' as const }];
    expect(await sendToBacklog({ ...req, items: more })).toEqual({ created: 1, skipped: 4 });
    expect(byTitle('Gift voucher').parent_item_id).toBe(byTitle('Buy tickets').id);
    expect(db.backlog_items.filter((r) => r.title === 'Plan the visit')).toHaveLength(1);
  });

  it('sends again to a different backlog, and again once an item was deleted', async () => {
    const req = { projectId: 'p', artifactId: 'A', fromType: 'impact-map', source: 'Impact Map: g', items: [{ key: 'deliverable:d', title: 'Map', level: 'story' as const }] };
    await sendToBacklog(req);
    expect(await sendToBacklog({ ...req, backlogArtifactId: 'B2' })).toEqual({ created: 1, skipped: 0 });
    db.backlog_items = db.backlog_items.filter((r) => r.backlog_artifact_id !== null);
    expect(await sendToBacklog(req)).toEqual({ created: 1, skipped: 0 });
  });
});
