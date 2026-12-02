// One way into the Product Backlog for every tool (docs/PRODUCT_BACKLOG_STANDARD.md, "Sending To The
// Backlog"). A tool's only job is to turn its own content into PbiToSend rows, each named by the
// tool's own id. This file does the rest, the same way every time:
//
//   1. The tree is kept: parents are created before children and linked by parent_item_id.
//   2. Added at the end, in the order sent.
//   3. Where it came from is recorded: one project_artifact_links row per item, derived_from,
//      from '<artifact id>#<key>'.
//   4. Nothing twice: an item already sent from the same source to the same backlog is skipped.
//      A parent sent before is reused, so sending a second slice hangs its stories under the epic
//      the first slice made rather than making the epic again.
//   5. One message: "Sent 12 items to the backlog (3 already there)".

import { supabase } from '@/integrations/supabase/client';

export type PbiLevel = 'epic' | 'feature' | 'story';

export interface PbiToSend {
  /** The sending tool's own id for this item, unique within the artifact: 'step:abc', 'deliverable:x'. */
  key: string;
  /** The key of the item one level up, if it is sent too (or was sent before). */
  parentKey?: string;
  title: string;
  description?: string;
  level: PbiLevel;
  targetRelease?: string;
  tags?: string[];
  /** More provenance for this item, recorded only when it is created: 'slice:abc'. */
  alsoFrom?: string[];
}

export interface SendRequest {
  projectId: string;
  /** The saved artifact the items come from. */
  artifactId: string;
  /** project_artifact_links.from_type: 'story-map', 'impact-map'. */
  fromType: string;
  /** Written on every item: see sourceLabel. */
  source: string;
  items: PbiToSend[];
  /** The product backlog artifact to add to; null is the Initiative's ungrouped backlog. */
  backlogArtifactId?: string | null;
}

export interface SendResult { created: number; skipped: number }

export const TITLE_MAX = 200;

/** At most 200 characters, cut at a word with "..." (the whole text belongs in the description). */
export const pbiTitle = (text: string, fallback = 'Untitled'): string => {
  const t = text.trim().replace(/\s+/g, ' ') || fallback;
  if (t.length <= TITLE_MAX) return t;
  const room = t.slice(0, TITLE_MAX - 3);
  const space = room.lastIndexOf(' ');
  return `${(space > TITLE_MAX / 2 ? room.slice(0, space) : room).trimEnd()}...`;
};

/** The one source format: "<Tool>: <the thing it came from>". */
export const sourceLabel = (tool: string, thing: string): string => `${tool}: ${thing.trim() || 'Untitled'}`;

export const sentMessage = ({ created, skipped }: SendResult): string => {
  if (created === 0) return skipped > 0 ? 'Those are already in the backlog.' : 'Nothing new to send.';
  return `Sent ${created} item${created === 1 ? '' : 's'} to the backlog${skipped > 0 ? ` (${skipped} already there)` : ''}`;
};

export interface PlannedItem extends PbiToSend {
  /** The backlog item id of a parent that already exists, when its parent was sent before. */
  existingParentId?: string;
}

/**
 * What to create, in an order where every parent comes before its children. `sent` maps a key to
 * the backlog item already made from it, in this backlog. Pure, so it is tested without a database.
 */
export const planSend = (items: PbiToSend[], sent: Map<string, string>): { create: PlannedItem[]; skipped: number } => {
  const byKey = new Map(items.map((i) => [i.key, i]));
  const create: PlannedItem[] = [];
  const placed = new Set<string>();
  let skipped = 0;
  const place = (item: PbiToSend, seen: Set<string>) => {
    if (placed.has(item.key) || seen.has(item.key)) return;
    placed.add(item.key);
    if (sent.has(item.key)) { skipped++; return; }
    const parent = item.parentKey ? byKey.get(item.parentKey) : undefined;
    if (parent && !sent.has(parent.key)) place(parent, new Set([...seen, item.key]));
    const existingParentId = item.parentKey ? sent.get(item.parentKey) : undefined;
    create.push(existingParentId ? { ...item, existingParentId } : item);
  };
  for (const item of items) place(item, new Set());
  return { create, skipped };
};

/** Sends the items. Throws if an item cannot be created; a failed provenance link is only logged,
 *  because the items exist and reporting failure would prompt a duplicate send. */
export async function sendToBacklog(req: SendRequest): Promise<SendResult> {
  const { projectId, artifactId, fromType, source, items } = req;
  const backlog = req.backlogArtifactId ?? null;
  if (items.length === 0) return { created: 0, skipped: 0 };
  const { data: { user } } = await supabase.auth.getUser();
  const prefix = `${artifactId}#`;

  // What this artifact already sent to this backlog, and still there
  const { data: links } = await supabase
    .from('project_artifact_links')
    .select('from_id, to_id')
    .eq('project_id', projectId)
    .eq('from_type', fromType)
    .eq('to_type', 'backlog_item')
    .like('from_id', `${prefix}%`);
  const sent = new Map<string, string>();
  const linkRows = (links || []) as Array<{ from_id: string; to_id: string }>;
  if (linkRows.length > 0) {
    // Cast: generated types lag the backlog_artifact_id column
    const { data: its } = await (supabase.from('backlog_items') as any)
      .select('id, backlog_artifact_id')
      .in('id', linkRows.map((l) => l.to_id));
    const backlogOf = new Map(
      ((its || []) as Array<{ id: string; backlog_artifact_id?: string | null }>).map((i) => [i.id, i.backlog_artifact_id ?? null]),
    );
    for (const l of linkRows) {
      if (backlogOf.has(l.to_id) && backlogOf.get(l.to_id) === backlog) sent.set(l.from_id.slice(prefix.length), l.to_id);
    }
  }

  const { create, skipped } = planSend(items, sent);
  if (create.length === 0) return { created: 0, skipped };

  const { data: maxPos } = await supabase
    .from('backlog_items')
    .select('backlog_position')
    .eq('project_id', projectId)
    .order('backlog_position', { ascending: false })
    .limit(1);
  let position = (maxPos?.[0]?.backlog_position ?? -1) + 1;

  const made = new Map<string, string>();
  const newLinks: Array<{ from_id: string; to_id: string }> = [];
  for (const item of create) {
    const parentId = item.existingParentId ?? (item.parentKey ? made.get(item.parentKey) : undefined);
    const { data, error } = await (supabase.from('backlog_items') as any)
      .insert({
        project_id: projectId,
        title: pbiTitle(item.title),
        description: item.description?.trim() || null,
        item_type: item.level,
        parent_item_id: parentId ?? null,
        target_release: item.targetRelease ?? null,
        tags: item.tags?.length ? item.tags.map((t) => t.toLowerCase()) : null,
        source,
        backlog_artifact_id: backlog,
        backlog_position: position++,
        created_by: user?.id ?? null,
      })
      .select('id')
      .single();
    if (error) throw error;
    const id = (data as { id: string }).id;
    made.set(item.key, id);
    for (const from of [item.key, ...(item.alsoFrom ?? [])]) newLinks.push({ from_id: `${prefix}${from}`, to_id: id });
  }

  const { error: linkErr } = await supabase.from('project_artifact_links').insert(
    newLinks.map((l) => ({
      project_id: projectId,
      from_type: fromType,
      from_id: l.from_id,
      to_type: 'backlog_item',
      to_id: l.to_id,
      link_kind: 'derived_from',
      created_by: user?.id ?? null,
    })),
  );
  if (linkErr) console.error('Sent, but provenance links failed:', linkErr.message);
  return { created: create.length, skipped };
}
