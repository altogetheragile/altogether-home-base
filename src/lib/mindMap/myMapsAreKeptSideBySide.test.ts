import { describe, it, expect, beforeEach } from 'vitest';
import { mindNode as n } from './tree';
import {
  LIBRARY_KEY, createMap, deleteMap, duplicateMap, getMap, listMaps, openMapId, saveMap, setOpenMap, whenEdited,
} from './library';

describe('my maps are kept side by side', () => {
  beforeEach(() => localStorage.clear());

  it('keeps every map, the latest change first', () => {
    const a = createMap('backlog', n('A'));
    const b = createMap('okr', n('B'));
    saveMap(a.id, 'backlog', n('A changed', [], undefined, a.root.id));
    const list = listMaps();
    expect(list.map((m) => m.root.text).sort()).toEqual(['A changed', 'B']);
    expect(list[0].updatedAt >= list[1].updatedAt).toBe(true);
    expect(getMap(b.id)?.modelKey).toBe('okr');
  });

  it('remembers which map was open, and forgets it when that map is deleted', () => {
    const a = createMap('backlog', n('A'));
    expect(openMapId()).toBe(a.id);
    setOpenMap(null);
    expect(openMapId()).toBeNull();
    setOpenMap(a.id);
    deleteMap(a.id);
    expect(openMapId()).toBeNull();
    expect(listMaps()).toEqual([]);
  });

  it('a copy is a separate map with fresh ids', () => {
    const a = createMap('backlog', n('Goal', [n('Epic')]));
    const copy = duplicateMap(a.id)!;
    expect(copy.id).not.toBe(a.id);
    expect(copy.root.text).toBe('Goal (copy)');
    expect(copy.root.children[0].id).not.toBe(a.root.children[0].id);
    expect(listMaps()).toHaveLength(2);
  });

  it('saving one map leaves a map saved by another tab alone', () => {
    const a = createMap('backlog', n('A'));
    // Another tab adds a map behind this one's back
    const raw = JSON.parse(localStorage.getItem(LIBRARY_KEY)!);
    raw.maps.push({ id: 'other', modelKey: 'okr', root: n('From the other tab'), createdAt: 'x', updatedAt: 'x' });
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(raw));
    saveMap(a.id, 'backlog', n('A again'));
    expect(listMaps().map((m) => m.root.text).sort()).toEqual(['A again', 'From the other tab']);
  });

  it('moves the single map from before there was a list into it', () => {
    localStorage.setItem('mindMaps.current.v1', JSON.stringify({ modelKey: 'journey', root: n('My old map') }));
    const list = listMaps();
    expect(list).toHaveLength(1);
    expect(list[0].root.text).toBe('My old map');
    expect(openMapId()).toBe(list[0].id);
    expect(localStorage.getItem('mindMaps.current.v1')).toBeNull();
  });

  it('says when a map was edited in words', () => {
    const now = new Date('2026-11-30T15:00:00');
    expect(whenEdited('2026-11-30T14:59:40', now)).toBe('just now');
    expect(whenEdited('2026-11-30T14:55:00', now)).toBe('5 minutes ago');
    expect(whenEdited('2026-11-30T12:00:00', now)).toBe('3 hours ago');
    expect(whenEdited('2026-11-29T20:00:00', now)).toBe('yesterday');
    expect(whenEdited('2026-11-03T10:00:00', now)).toBe('3 Nov');
  });
});
