// My Maps: every map someone has made in this browser, kept side by side in localStorage.
//
// Each write reads the stored library afresh and changes only the one map, so two tabs working on
// two different maps do not overwrite each other. The single map the studio first kept
// (mindMaps.current.v1) moves in as the first entry.

import { MindNode, mindNode, countNodes } from './tree';
import { cloneFresh } from './edit';

export interface SavedMap {
  id: string;
  modelKey: string;
  root: MindNode;
  createdAt: string;
  updatedAt: string;
}

interface Library {
  version: 2;
  maps: SavedMap[];
  /** The map that was open last, to reopen on the next visit. */
  openId: string | null;
}

export const LIBRARY_KEY = 'mindMaps.library.v2';
const OLD_KEY = 'mindMaps.current.v1';

const empty = (): Library => ({ version: 2, maps: [], openId: null });

const isNode = (n: unknown): n is MindNode =>
  !!n && typeof n === 'object' && typeof (n as MindNode).id === 'string' && Array.isArray((n as MindNode).children);

const read = (): Library => {
  try {
    const raw = localStorage.getItem(LIBRARY_KEY);
    if (raw) {
      const lib = JSON.parse(raw) as Library;
      if (Array.isArray(lib?.maps)) return { ...empty(), ...lib, maps: lib.maps.filter((m) => isNode(m?.root)) };
    }
    // The one map from before there was a list
    const old = localStorage.getItem(OLD_KEY);
    if (old) {
      const d = JSON.parse(old) as { modelKey?: string; root?: unknown };
      if (isNode(d?.root)) {
        const now = new Date().toISOString();
        const moved: SavedMap = { id: crypto.randomUUID(), modelKey: d.modelKey ?? 'backlog', root: d.root, createdAt: now, updatedAt: now };
        const lib: Library = { version: 2, maps: [moved], openId: moved.id };
        write(lib);
        localStorage.removeItem(OLD_KEY);
        return lib;
      }
    }
  } catch {
    /* unreadable: start an empty library rather than fail */
  }
  return empty();
};

/** False when the browser would not store it (full, or storage blocked). */
const write = (lib: Library): boolean => {
  try {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(lib));
    return true;
  } catch {
    return false;
  }
};

/** Most recently changed first. */
export const listMaps = (): SavedMap[] => [...read().maps].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

export const getMap = (id: string): SavedMap | undefined => read().maps.find((m) => m.id === id);

export const openMapId = (): string | null => {
  const lib = read();
  return lib.openId && lib.maps.some((m) => m.id === lib.openId) ? lib.openId : null;
};

export const setOpenMap = (id: string | null): void => {
  const lib = read();
  write({ ...lib, openId: id });
};

/** A new map in the library, opened. */
export const createMap = (modelKey: string, root: MindNode = mindNode('')): SavedMap => {
  const now = new Date().toISOString();
  const map: SavedMap = { id: crypto.randomUUID(), modelKey, root, createdAt: now, updatedAt: now };
  const lib = read();
  write({ ...lib, maps: [...lib.maps, map], openId: map.id });
  return map;
};

/** Save one map's latest state. Returns false if the browser refused to store it. */
export const saveMap = (id: string, modelKey: string, root: MindNode): boolean => {
  const lib = read();
  const now = new Date().toISOString();
  const existing = lib.maps.find((m) => m.id === id);
  const maps = existing
    ? lib.maps.map((m) => (m.id === id ? { ...m, modelKey, root, updatedAt: now } : m))
    : [...lib.maps, { id, modelKey, root, createdAt: now, updatedAt: now }];
  return write({ ...lib, maps, openId: id });
};

export const deleteMap = (id: string): void => {
  const lib = read();
  write({ ...lib, maps: lib.maps.filter((m) => m.id !== id), openId: lib.openId === id ? null : lib.openId });
};

/** A copy with fresh ids, its centre marked as a copy. */
export const duplicateMap = (id: string): SavedMap | undefined => {
  const src = getMap(id);
  if (!src) return undefined;
  const root = cloneFresh(src.root);
  root.text = `${src.root.text.trim() || 'Untitled'} (copy)`;
  return createMap(src.modelKey, root);
};

/** A map with nothing in it: an empty centre and no branches. */
export const isBlank = (m: Pick<SavedMap, 'root'>): boolean => countNodes(m.root) === 1 && !m.root.text.trim();

/** "just now", "5 minutes ago", "yesterday", "3 Nov". */
export const whenEdited = (iso: string, now = new Date()): string => {
  const t = new Date(iso);
  const mins = Math.round((now.getTime() - t.getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24 && t.getDate() === now.getDate()) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (t.toDateString() === yesterday.toDateString()) return 'yesterday';
  return t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(t.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) });
};
