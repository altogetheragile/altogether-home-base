// Product Backlog mind map -> the Product Backlog tool. Depth gives the type:
//
//   centre        the Product Goal: carried on every item as where it came from
//   first branch  Epic
//   next          Feature, under its Epic
//   next          User Story, under its Feature
//   below that    Tasks: the Product Backlog has no tasks (they belong to a Sprint plan), so they
//                 go into their story's description as a list, deeper ideas indented beneath
//
// An idea's note becomes its item's description. Order is kept: the map read clockwise is the
// backlog read top to bottom.

import type { LocalBacklogItem } from '@/hooks/useLocalBacklogItems';
import type { ItemType } from '@/types/story';
import { MindNode, countNodes } from '../tree';

const TYPES: ItemType[] = ['epic', 'feature', 'story'];
const UNTITLED: Record<ItemType, string> = { epic: 'Untitled Epic', feature: 'Untitled Feature', story: 'Untitled User Story' };

export interface BacklogFromMap {
  items: LocalBacklogItem[];
  /** Plain sentences on what changed shape on the way, to show the person. */
  notes: string[];
}

const taskLines = (n: MindNode, indent: number): string[] =>
  n.text.trim() || n.children.length
    ? [`${'  '.repeat(indent)}- ${n.text.trim() || 'Untitled task'}`, ...n.children.flatMap((c) => taskLines(c, indent + 1))]
    : [];

export const mindMapToBacklog = (root: MindNode): BacklogFromMap => {
  const goal = root.text.trim();
  const source = goal ? `Mind map: ${goal}` : 'Mind map';
  const items: LocalBacklogItem[] = [];
  let tasks = 0;
  let skipped = 0;

  const walk = (n: MindNode, depth: number, parentId: string | null) => {
    const type = TYPES[depth - 1];
    // A blank idea with nothing under it is a branch never filled in
    if (!n.text.trim() && n.children.length === 0) {
      skipped++;
      return;
    }
    const isStory = type === 'story';
    const taskText = isStory ? n.children.flatMap((c) => taskLines(c, 0)) : [];
    if (isStory) tasks += n.children.reduce((sum, c) => sum + countNodes(c), 0);
    const description = [n.note?.trim(), taskText.length ? `Tasks:\n${taskText.join('\n')}` : '']
      .filter(Boolean)
      .join('\n\n');
    const item: LocalBacklogItem = {
      id: crypto.randomUUID(),
      title: n.text.trim() || UNTITLED[type],
      description: description || null,
      acceptance_criteria: null,
      priority: 'medium',
      status: 'idea',
      source,
      estimated_value: null,
      estimated_effort: null,
      tags: null,
      target_release: null,
      backlog_position: items.length,
      item_type: type,
      parent_item_id: parentId,
    };
    items.push(item);
    if (!isStory) n.children.forEach((c) => walk(c, depth + 1, item.id));
  };
  root.children.forEach((c) => walk(c, 1, null));

  const notes: string[] = [];
  if (tasks > 0) {
    notes.push(
      `${tasks === 1 ? '1 task went into its story\'s description' : `${tasks} tasks went into their stories' descriptions`}: the Product Backlog holds Epics, Features and User Stories, and tasks belong to a Sprint plan.`,
    );
  }
  if (skipped > 0) notes.push(`${skipped} empty idea${skipped === 1 ? ' was' : 's were'} left out.`);
  return { items, notes };
};

/** Where the studio leaves a backlog for the Product Backlog page to pick up. */
export const BACKLOG_HANDOFF_KEY = 'productBacklog.fromMindMap.v1';

/** Leave a backlog for the Product Backlog page. Kept for this tab only, until the page takes it. */
export const leaveBacklogForTheBacklogPage = (b: BacklogFromMap): void => {
  sessionStorage.setItem(BACKLOG_HANDOFF_KEY, JSON.stringify(b));
};

/** The backlog the studio left, if there is one. Reading does not remove it: see clearBacklogHandoff. */
export const backlogLeftByTheStudio = (): BacklogFromMap | null => {
  try {
    const raw = sessionStorage.getItem(BACKLOG_HANDOFF_KEY);
    if (!raw) return null;
    const b = JSON.parse(raw) as BacklogFromMap;
    return Array.isArray(b?.items) ? { items: b.items, notes: Array.isArray(b.notes) ? b.notes : [] } : null;
  } catch {
    return null;
  }
};

export const clearBacklogHandoff = (): void => sessionStorage.removeItem(BACKLOG_HANDOFF_KEY);
