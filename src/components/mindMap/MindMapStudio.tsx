// Mind Map Studio: the standalone front door (docs/MIND_MAPS.md). A visual map and an outline of
// the same tree, side by side or alone. The model names each level as you go: on a Product
// Backlog map the first branches are Epics, the next Features, and so on. Kept in this browser; no
// account needed. Files go out as .mm (MindManager, XMind, Freeplane), OPML, Markdown, PNG or SVG,
// and come in from any of those or MindManager's own .mmap.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Undo2, Redo2, Maximize, Plus, Minus, Download, FolderOpen, FilePlus2, Tags, Network,
  ListTree, Columns, ChevronDown, ArrowUpRight, StickyNote, CornerDownRight, Copy, Trash2, LayoutGrid,
} from 'lucide-react';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MindNode, countNodes, fileStemOf, mindNode } from '@/lib/mindMap/tree';
import {
  AddKind, addChild, addSibling, cloneFresh, findNode, indent, insertParent, moveAmongSiblings, outdent, removeNode,
  reparent, setNote, setText, toggleFold,
} from '@/lib/mindMap/edit';
import { layoutMindMap, Layout, exportBox } from '@/lib/mindMap/layout';
import { mindMapToBacklog, leaveBacklogForTheBacklogPage } from '@/lib/mindMap/adapters/backlog';
import { MIND_MAP_MODELS, MindMapLevel, MindMapModel, levelAt, levelFor, levelNames, levelsOn, modelByKey } from '@/lib/mindMap/models';
import { EXAMPLE_CONTEXTS, exampleFor } from '@/lib/mindMap/examples';
import { READABLE, WRITERS, MindMapFormat, readMindMapFile } from '@/lib/mindMap/files';
import { mindMapToStoryMap } from '@/lib/mindMap/adapters/storyMap';
import {
  SavedMap, deleteMap, duplicateMap, getMap, isBlank, listMaps, openMapId, saveMap, setOpenMap, whenEdited,
} from '@/lib/mindMap/library';
import { useSiteSettings } from '@/hooks/useSiteSettings';
import { useUserRole } from '@/hooks/useUserRole';
import { MindMapCanvas } from './MindMapCanvas';
import { View, clampZoom } from './view';
import { MindMapOutline } from './MindMapOutline';
import { MapDrawing } from './MapDrawing';
import { BRANCH_COLOURS, CENTRE, PAPER, measureText, shade, tint } from './look';
import { cn } from '@/lib/utils';
import { colors } from '@/theme/colors';

const HISTORY_LIMIT = 200;

interface Doc {
  /** Its entry in My Maps (src/lib/mindMap/library.ts). */
  id: string;
  modelKey: string;
  root: MindNode;
  /** An example nobody has changed yet. It joins My Maps on its first change, so looking leaves no trace. */
  example?: boolean;
}

interface History {
  doc: Doc | null;
  past: MindNode[];
  future: MindNode[];
  /** Typing into one node is one undo step, not one per letter. */
  lastKey: string | null;
}

type ViewMode = 'map' | 'both' | 'outline';

const docOf = (m: SavedMap): Doc => ({ id: m.id, modelKey: modelByKey(m.modelKey) ? m.modelKey : 'backlog', root: m.root });

/** The map that was open last time, if it is still there. */
const loadOpen = (): Doc | null => {
  const id = openMapId();
  const m = id ? getMap(id) : undefined;
  return m ? docOf(m) : null;
};

const layoutOf = (root: MindNode, model: MindMapModel, labelRoom = 0): Layout =>
  layoutMindMap(root, {
    labelRoom,
    measure: measureText,
    placeholder: (d) => (d === 0 ? model.centre.label : `New ${levelAt(model, d).label.toLowerCase()}`),
    palette: BRANCH_COLOURS,
    centreColor: CENTRE.from,
  });

/** "an epic", "a feature", "a user task": a vowel that sounds like "you" takes "a". */
const withArticle = (word: string) => `${/^[aeiou]/.test(word) && !/^(us|uni|eu)/.test(word) ? 'an' : 'a'} ${word}`;

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/** The map as a standalone SVG document, on its paper. */
const svgDocument = (layout: Layout, labelFor: (d: number, id?: string) => string, showLabels: 'all' | 'selected'): { svg: string; w: number; h: number } => {
  const box = exportBox(layout);
  const svg = renderToStaticMarkup(
    <svg xmlns="http://www.w3.org/2000/svg" width={Math.ceil(box.w)} height={Math.ceil(box.h)} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}>
      <rect x={box.x} y={box.y} width={box.w} height={box.h} fill={PAPER} />
      <MapDrawing layout={layout} labelFor={labelFor} showLabels={showLabels === 'all' ? 'all' : 'none'} />
    </svg>,
  );
  return { svg, w: box.w, h: box.h };
};

const svgToPng = (svg: string, w: number, h: number, scale = 2): Promise<Blob> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(w * scale);
      canvas.height = Math.ceil(h * scale);
      const g = canvas.getContext('2d');
      if (!g) return reject(new Error('No canvas'));
      g.scale(scale, scale);
      g.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No image'))), 'image/png');
    };
    img.onerror = () => reject(new Error('The picture could not be drawn'));
    img.src = url;
  });

// ── The start screen ──────────────────────────────────────────────────────────────────────────────

/** The example cut to its first two levels: bold enough to read as a picture at card size. */
const trim = (n: MindNode, depth: number): MindNode => ({ ...n, folded: false, children: depth >= 2 ? [] : n.children.map((c) => trim(c, depth + 1)) });

const MapPreview = ({ root, model }: { root: MindNode; model: MindMapModel }) => {
  const layout = useMemo(() => layoutOf(trim(root, 0), model), [root, model]);
  const box = exportBox(layout, 24);
  return (
    <svg viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} className="h-full w-full" aria-hidden>
      <MapDrawing layout={layout} showLabels="none" />
    </svg>
  );
};

/** Levels shade from the centre's deep teal outwards: depth, not branch. */
const CENTRE_RING = colors.orange;
const LEVEL_SHADES = [colors.deepTeal, colors.heroTeal, '#0E7F80', '#2F9898', '#5AAEAE', '#7FC0C0'];

const LevelChain = ({ model, levels, active }: { model: MindMapModel; levels?: MindMapLevel[]; active?: number }) => (
  <div className="flex flex-wrap items-center gap-1">
    {[model.centre, ...(levels ?? model.levels)].map((l, i) => {
      const c = LEVEL_SHADES[Math.min(i, LEVEL_SHADES.length - 1)];
      const on = active === undefined || active === i;
      return (
        <span key={l.label} className="flex items-center gap-1">
          {i > 0 && <span className="text-[10px] text-muted-foreground/60">›</span>}
          <span
            className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide transition-all', active === i && 'ring-2 ring-offset-1')}
            style={{
              background: on ? tint(c, 0.82) : '#F3F4F6',
              color: on ? shade(c, 0.25) : '#9CA3AF',
              ['--tw-ring-color' as string]: CENTRE_RING,
            }}
          >
            {l.label}
          </span>
        </span>
      );
    })}
  </div>
);

/** One saved map on the start screen: its picture, its name, its model and when it changed. */
const SavedMapCard = ({
  map, isOpen, onOpen, onDuplicate, onDelete,
}: { map: SavedMap; isOpen: boolean; onOpen: () => void; onDuplicate: () => void; onDelete: () => void }) => {
  const model = modelByKey(map.modelKey) ?? MIND_MAP_MODELS[0];
  const title = map.root.text.trim() || 'Untitled map';
  const firstColour = BRANCH_COLOURS[0];
  return (
    <article
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg',
        isOpen ? 'border-transparent ring-2' : 'border-border/70',
      )}
      style={isOpen ? { ['--tw-ring-color' as string]: CENTRE_RING } : undefined}
    >
      <button type="button" onClick={onOpen} className="relative h-36 overflow-hidden" style={{ background: `linear-gradient(160deg, ${tint(firstColour, 0.94)}, ${PAPER})` }} aria-label={`Open ${title}`}>
        <div className="absolute inset-3 transition-transform duration-500 group-hover:scale-[1.04]">
          <MapPreview root={map.root} model={model} />
        </div>
        {isOpen && (
          <span className="absolute left-3 top-3 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white" style={{ background: CENTRE_RING }}>
            Open now
          </span>
        )}
      </button>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-2 font-bold leading-snug" style={{ color: CENTRE.from }}>{title}</h3>
        <p className="text-xs text-muted-foreground">
          {model.name} · {countNodes(map.root)} ideas · edited {whenEdited(map.updatedAt)}
        </p>
        <div className="mt-auto flex items-center gap-1 pt-1">
          <button type="button" onClick={onOpen} className="mr-auto rounded-full px-4 py-1.5 text-sm font-semibold text-white" style={{ background: CENTRE.from }}>
            Open
          </button>
          <button type="button" onClick={onDuplicate} title="Make a copy" aria-label={`Copy ${title}`} className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground">
            <Copy className="h-4 w-4" />
          </button>
          <button type="button" onClick={onDelete} title="Delete" aria-label={`Delete ${title}`} className="rounded-full p-2 text-muted-foreground hover:bg-red-50 hover:text-red-600">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
};

interface StartScreenProps {
  canClose: boolean;
  onClose: () => void;
  onStart: (modelKey: string, example: boolean) => void;
  /** Which product the examples are about. */
  context: string;
  onContext: (key: string) => void;
  onImport: () => void;
  maps: SavedMap[];
  openId: string | null;
  onOpenMap: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  /** Came from New: scroll to the models rather than the list. */
  toNew: boolean;
}

const StartScreen = ({ canClose, onClose, onStart, onImport, maps, openId, onOpenMap, onDuplicate, onDelete, toNew, context, onContext }: StartScreenProps) => {
  const examples = useMemo(() => new Map(MIND_MAP_MODELS.map((m) => [m.key, exampleFor(m.key, context)])), [context]);
  const ctx = EXAMPLE_CONTEXTS.find((c) => c.key === context) ?? EXAMPLE_CONTEXTS[0];
  const newRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Scroll this panel only: scrollIntoView would move the page too and push the map off screen
    const panel = panelRef.current;
    const target = newRef.current;
    if (toNew && maps.length && panel && target) panel.scrollTop = target.offsetTop - 24;
  }, [toNew]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
  <div ref={panelRef} className="absolute inset-0 z-30 overflow-y-auto" style={{ background: `radial-gradient(circle, #E4E1D8 1px, transparent 1.2px) 0 0 / 24px 24px, ${PAPER}` }}>
    <div className="mx-auto max-w-6xl px-5 py-10">
      {maps.length > 0 && (
        <section className="mb-12" aria-labelledby="my-maps">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em]" style={{ color: BRANCH_COLOURS[1] }}>Mind Map Studio</p>
              <h2 id="my-maps" className="mt-1 text-3xl font-bold md:text-4xl" style={{ color: CENTRE.from }}>My Maps</h2>
              <p className="mt-2 text-sm text-muted-foreground">Kept in this browser. Save a map as .mm to keep a copy anywhere else.</p>
            </div>
            {canClose && (
              <button type="button" onClick={onClose} className="rounded-full px-4 py-2 text-sm font-medium text-white shadow-sm" style={{ background: CENTRE.from }}>
                Back to my map
              </button>
            )}
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {maps.map((m) => (
              <SavedMapCard
                key={m.id}
                map={m}
                isOpen={m.id === openId}
                onOpen={() => onOpenMap(m.id)}
                onDuplicate={() => onDuplicate(m.id)}
                onDelete={() => onDelete(m.id)}
              />
            ))}
          </div>
        </section>
      )}

      <div ref={newRef} className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          {maps.length === 0 && <p className="text-xs font-bold uppercase tracking-[0.18em]" style={{ color: BRANCH_COLOURS[1] }}>Mind Map Studio</p>}
          <h2 className={cn('mt-1 font-bold', maps.length ? 'text-2xl' : 'text-3xl md:text-4xl')} style={{ color: CENTRE.from }}>
            {maps.length ? 'Start A New Map' : 'What Are You Mapping?'}
          </h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Pick a model and the map names each level for you as you branch out. Start from the centre, the
            purpose everything else serves, and work outwards.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onImport} className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-4 py-2 text-sm font-medium shadow-sm hover:shadow">
            <FolderOpen className="h-4 w-4" /> Open a file
          </button>
          {canClose && maps.length === 0 && (
            <button type="button" onClick={onClose} className="rounded-full px-4 py-2 text-sm font-medium text-white shadow-sm" style={{ background: CENTRE.from }}>
              Back to my map
            </button>
          )}
        </div>
      </div>

      {/* The examples' context: one product across every model */}
      <div className="mb-6 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Examples from">
        <span className="mr-1 text-sm font-semibold text-muted-foreground">Examples from</span>
        {EXAMPLE_CONTEXTS.map((c, i) => {
          const on = c.key === context;
          const colour = BRANCH_COLOURS[i % BRANCH_COLOURS.length];
          return (
            <button
              key={c.key}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onContext(c.key)}
              className={cn('rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-all', on ? 'shadow-sm' : 'bg-white hover:shadow-sm')}
              style={on ? { background: colour, borderColor: colour, color: '#FFFFFF' } : { borderColor: tint(colour, 0.6), color: shade(colour, 0.3) }}
            >
              {c.name}
            </button>
          );
        })}
        <span className="text-sm text-muted-foreground">· {ctx.product}</span>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {MIND_MAP_MODELS.map((m, i) => (
          <article key={m.key} className="group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg">
            <button
              type="button"
              onClick={() => onStart(m.key, true)}
              className="relative h-44 overflow-hidden"
              style={{ background: `linear-gradient(160deg, ${tint(BRANCH_COLOURS[i % BRANCH_COLOURS.length], 0.93)}, ${PAPER})` }}
              aria-label={`See an example ${m.name}`}
            >
              <div className="absolute inset-3 transition-transform duration-500 group-hover:scale-[1.04]">
                <MapPreview root={examples.get(m.key)!} model={m} />
              </div>
            </button>
            <div className="flex flex-1 flex-col gap-3 p-5">
              <div>
                <h3 className="text-lg font-bold" style={{ color: CENTRE.from }}>{m.name}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{m.summary}</p>
              </div>
              <LevelChain model={m} />
              <div className="mt-auto flex gap-2 pt-2">
                <button type="button" onClick={() => onStart(m.key, false)} className="flex-1 rounded-full px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors" style={{ background: CENTRE.from }}>
                  Start blank
                </button>
                <button type="button" onClick={() => onStart(m.key, true)} className="flex-1 rounded-full border border-border bg-white px-4 py-2 text-sm font-semibold hover:bg-muted/50">
                  See an example
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  </div>
  );
};

// ── Small parts of the studio ──────────────────────────────────────────────────────────────────────

const Bar = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn('flex items-center gap-1 rounded-2xl border border-white/60 bg-white/85 p-1 shadow-lg shadow-black/5 backdrop-blur-md', className)}>
    {children}
  </div>
);

const Tool = ({
  label, onClick, children, disabled, active,
}: { label: string; onClick?: () => void; children: React.ReactNode; disabled?: boolean; active?: boolean }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    aria-pressed={active}
    disabled={disabled}
    onClick={onClick}
    className={cn(
      'inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-xl px-2.5 text-sm font-medium text-foreground/80 transition-colors hover:bg-black/5 disabled:opacity-35',
      active && 'bg-black/[0.07] text-foreground',
    )}
  >
    {children}
  </button>
);

// ── The studio ────────────────────────────────────────────────────────────────────────────────────

export function MindMapStudio() {
  const [hist, setHist] = useState<History>(() => ({ doc: loadOpen(), past: [], future: [], lastKey: null }));
  /** Bumped when the list changes (copy, delete), so the start screen reads it again. */
  const [libraryVersion, setLibraryVersion] = useState(0);
  const storageWarned = useRef(false);
  const doc = hist.doc;
  const [showStart, setShowStart] = useState(() => hist.doc === null);
  const [startAtNew, setStartAtNew] = useState(false);
  const [exampleContext, setExampleContext] = useState(() => {
    try {
      return localStorage.getItem('mindMaps.exampleContext') ?? 'zoo';
    } catch {
      return 'zoo';
    }
  });
  const chooseContext = (key: string) => {
    setExampleContext(key);
    try {
      localStorage.setItem('mindMaps.exampleContext', key);
    } catch {
      /* the choice just is not remembered */
    }
  };
  const [selectedId, setSelectedId] = useState<string | null>(() => hist.doc?.root.id ?? null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const editingRef = useRef<{ id: string; original: string } | null>(null);
  const [mode, setMode] = useState<ViewMode>('map');
  const [showLabels, setShowLabels] = useState<'all' | 'selected'>('all');
  const [view, setView] = useState<View>({ tx: 0, ty: 0, k: 1 });
  const [fitNonce, setFitNonce] = useState(1);
  const [outlineFocus, setOutlineFocus] = useState<string | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { settings } = useSiteSettings();
  const { data: role } = useUserRole();
  const storyMapReachable = Boolean(settings?.show_ai_tools) || role === 'admin';
  const backlogReachable = Boolean(settings?.show_protected_projects) || role === 'admin';

  const model = modelByKey(doc?.modelKey ?? 'backlog') ?? MIND_MAP_MODELS[0];
  /** Each node's first branch, for models whose branches can mean different things. */
  const branchOf = useMemo(() => {
    const m = new Map<string, string>();
    const walk = (n: MindNode, branch: string) => {
      m.set(n.id, branch);
      n.children.forEach((c) => walk(c, branch));
    };
    doc?.root.children.forEach((b) => walk(b, b.text));
    return m;
  }, [doc]);
  const labelFor = useCallback(
    (d: number, id?: string) => levelFor(model, d, id ? branchOf.get(id) : undefined).label,
    [model, branchOf],
  );
  const layout = useMemo(() => (doc ? layoutOf(doc.root, model, showLabels === 'all' ? 12 : 0) : null), [doc, model, showLabels]);
  const colourById = useMemo(() => new Map(layout?.nodes.map((n) => [n.id, n.color]) ?? []), [layout]);

  useEffect(() => {
    if (!doc) return;
    // A map with nothing in it yet, or an example only looked at, is not worth a place in My Maps
    if (doc.example) return;
    if (isBlank(doc) && !getMap(doc.id)) return;
    if (!saveMap(doc.id, doc.modelKey, doc.root) && !storageWarned.current) {
      storageWarned.current = true;
      toast.error('This browser would not save the map. Choose Save as > Mind map (.mm) to keep a copy.');
    }
  }, [doc]);

  // ── Changing the tree ──
  const commit = useCallback((root: MindNode, key: string | null = null) => {
    setHist((h) => {
      if (!h.doc || h.doc.root === root) return h;
      const coalesce = key !== null && key === h.lastKey;
      return {
        doc: { ...h.doc, root, example: false },
        past: coalesce ? h.past : [...h.past, h.doc.root].slice(-HISTORY_LIMIT),
        future: [],
        lastKey: key,
      };
    });
  }, []);

  const undo = () =>
    setHist((h) => {
      if (!h.doc || h.past.length === 0) return h;
      const prev = h.past[h.past.length - 1];
      return { doc: { ...h.doc, root: prev }, past: h.past.slice(0, -1), future: [h.doc.root, ...h.future], lastKey: null };
    });
  const redo = () =>
    setHist((h) => {
      if (!h.doc || h.future.length === 0) return h;
      return { doc: { ...h.doc, root: h.future[0] }, past: [...h.past, h.doc.root], future: h.future.slice(1), lastKey: null };
    });

  /** Open a map. The one that was open is already saved in My Maps, so nothing is lost. */
  const replaceDoc = (next: Doc) => {
    setOpenMap(next.id);
    setHist({ doc: next, past: [], future: [], lastKey: null });
    setSelectedId(next.root.id);
    setEditingId(null);
    editingRef.current = null;
    setShowStart(false);
    setFitNonce((n) => n + 1);
  };

  // ── Fitting and following ──
  const fit = useCallback(() => {
    const el = surfaceRef.current;
    if (!el || !layout) return;
    const { minX, minY, maxX, maxY } = layout.bounds;
    const W = el.clientWidth;
    const H = el.clientHeight;
    const k = clampZoom(Math.min((W - 120) / (maxX - minX), (H - 160) / (maxY - minY), 1.1));
    setView({ k, tx: W / 2 - ((minX + maxX) / 2) * k, ty: H / 2 - ((minY + maxY) / 2) * k + 10 });
  }, [layout]);

  useEffect(() => {
    if (fitNonce) requestAnimationFrame(() => fit());
    // Fit when asked (new map, a file opened, the view changed), not on every edit
  }, [fitNonce, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Bring the chosen node into sight if it has gone off the edge. */
  useEffect(() => {
    const el = surfaceRef.current;
    const n = layout?.nodes.find((x) => x.id === selectedId);
    if (!el || !n) return;
    const m = 60;
    const sx = n.x * view.k + view.tx;
    const sy = n.y * view.k + view.ty;
    const sw = n.w * view.k;
    const sh = n.h * view.k;
    let dx = 0;
    let dy = 0;
    if (sx < m) dx = m - sx;
    else if (sx + sw > el.clientWidth - m) dx = el.clientWidth - m - (sx + sw);
    if (sy < m + 50) dy = m + 50 - sy;
    else if (sy + sh > el.clientHeight - m - 90) dy = el.clientHeight - m - 90 - (sy + sh);
    if (dx || dy) setView((v) => ({ ...v, tx: v.tx + dx, ty: v.ty + dy }));
  }, [selectedId, layout]); // eslint-disable-line react-hooks/exhaustive-deps

  const zoomBy = (f: number) => {
    const el = surfaceRef.current;
    const px = (el?.clientWidth ?? 0) / 2;
    const py = (el?.clientHeight ?? 0) / 2;
    setView((v) => {
      const k = clampZoom(v.k * f);
      return { k, tx: px - ((px - v.tx) / v.k) * k, ty: py - ((py - v.ty) / v.k) * k };
    });
  };

  // ── Editing ──
  const startEdit = (id: string, replaceWith?: string) => {
    if (!doc) return;
    const f = findNode(doc.root, id);
    if (!f) return;
    editingRef.current = { id, original: f.node.text };
    setSelectedId(id);
    if (replaceWith !== undefined) commit(setText(doc.root, id, replaceWith), `text:${id}`);
    setEditingId(id);
  };

  const add = (kind: AddKind, fromId?: string) => {
    if (!doc) return;
    const id = fromId ?? selectedId ?? doc.root.id;
    const r =
      kind === 'child' ? addChild(doc.root, id)
      : kind === 'parent' ? insertParent(doc.root, id)
      : addSibling(doc.root, id, '', kind === 'siblingBefore' ? 'before' : 'after');
    if (!r) return;
    commit(r.root);
    setSelectedId(r.id);
    if (mode === 'outline') setOutlineFocus(r.id);
    else {
      editingRef.current = { id: r.id, original: '' };
      setEditingId(r.id);
    }
  };

  const finishEdit = (then: 'child' | 'sibling' | null) => {
    const e = editingRef.current;
    if (!e) return;
    editingRef.current = null;
    setEditingId(null);
    // An idea left empty that was new a moment ago goes away again, as in MindManager
    setHist((h) => {
      if (!h.doc) return h;
      const f = findNode(h.doc.root, e.id);
      if (f && f.parent && !f.node.text.trim() && e.original === '' && f.node.children.length === 0 && !then) {
        const r = removeNode(h.doc.root, e.id);
        if (r) {
          setSelectedId(f.parent.id);
          return { ...h, doc: { ...h.doc, root: r.root }, lastKey: null };
        }
      }
      return { ...h, lastKey: null };
    });
    surfaceRef.current?.focus({ preventScroll: true });
    if (then) setTimeout(() => add(then, e.id), 0);
  };

  const cancelEdit = () => {
    const e = editingRef.current;
    if (!e || !doc) return;
    commit(setText(doc.root, e.id, e.original), `text:${e.id}`);
    finishEdit(null);
  };

  const remove = (id: string) => {
    if (!doc) return;
    const r = removeNode(doc.root, id);
    if (!r) return;
    commit(r.root);
    setSelectedId(r.select);
    return r.select;
  };

  // ── Moving round the map with the arrows: by where things are, as your eye reads it ──
  const go = (dir: 'left' | 'right' | 'up' | 'down') => {
    if (!layout || !selectedId) return;
    const cur = layout.nodes.find((n) => n.id === selectedId);
    if (!cur) return;
    const cy = (n: { y: number; h: number }) => n.y + n.h / 2;
    const nearest = (list: typeof layout.nodes) =>
      list.sort((a, b) => Math.abs(cy(a) - cy(cur)) - Math.abs(cy(b) - cy(cur)))[0];
    let next: (typeof layout.nodes)[number] | undefined;
    const sideWanted = dir === 'right' ? 1 : -1;
    if (dir === 'left' || dir === 'right') {
      if (cur.side === 0) next = nearest(layout.nodes.filter((n) => n.depth === 1 && n.side === sideWanted));
      else if (cur.side === sideWanted) {
        const kids = cur.node.folded ? [] : cur.node.children.map((c) => c.id);
        next = nearest(layout.nodes.filter((n) => kids.includes(n.id)));
      } else {
        const f = doc && findNode(doc.root, cur.id);
        next = f?.parent ? layout.nodes.find((n) => n.id === f.parent!.id) : undefined;
      }
    } else {
      const same = layout.nodes.filter((n) => n.depth === cur.depth && n.side === cur.side && n.id !== cur.id);
      const ahead = same.filter((n) => (dir === 'up' ? cy(n) < cy(cur) : cy(n) > cy(cur)));
      next = nearest(ahead);
    }
    if (next) setSelectedId(next.id);
  };

  const onMapKey = (e: React.KeyboardEvent) => {
    if (!doc || editingId) return;
    const meta = e.metaKey || e.ctrlKey;
    const id = selectedId ?? doc.root.id;
    if (meta && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    } else if (meta && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      redo();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      add('child', id);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      add(e.shiftKey ? 'siblingBefore' : 'sibling', id);
    } else if (e.key === 'F2') {
      e.preventDefault();
      startEdit(id);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      remove(id);
    } else if (e.key === ' ') {
      e.preventDefault();
      commit(toggleFold(doc.root, id));
    } else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      commit(moveAmongSiblings(doc.root, id, e.key === 'ArrowUp' ? -1 : 1));
    } else if (e.key.startsWith('Arrow')) {
      e.preventDefault();
      go(e.key.slice(5).toLowerCase() as 'left' | 'right' | 'up' | 'down');
    } else if (e.key.length === 1 && !meta && !e.altKey) {
      // Just start typing: the idea's text is replaced, as in MindManager
      e.preventDefault();
      startEdit(id, e.key);
    }
  };

  // ── Files ──
  const exportAs = async (format: MindMapFormat | 'png' | 'svg') => {
    if (!doc || !layout) return;
    const stem = fileStemOf(doc.root);
    try {
      if (format === 'png' || format === 'svg') {
        const { svg, w, h } = svgDocument(layout, labelFor, showLabels);
        if (format === 'svg') downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `${stem}.svg`);
        else downloadBlob(await svgToPng(svg, w, h), `${stem}.png`);
      } else {
        const wr = WRITERS[format];
        // What the screen shows goes with the file: each idea's level, and each branch's side and colour
        const firsts = layout.nodes.filter((n) => n.depth === 1);
        const look = {
          levels: levelNames(model, doc.root),
          sides: new Map(firsts.map((n) => [n.id, n.side === -1 ? ('left' as const) : ('right' as const)])),
          colours: new Map(firsts.map((n) => [n.id, n.color])),
        };
        downloadBlob(new Blob([wr.write(doc.root, look)], { type: wr.mime }), `${stem}.${wr.ext}`);
      }
      toast.success(format === 'freemind' ? 'Saved. In MindManager, open it with File > Import > FreeMind.' : 'Saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'That did not save');
    }
  };

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const root = await readMindMapFile(file);
      replaceDoc({ id: crypto.randomUUID(), modelKey: doc?.modelKey ?? 'backlog', root });
      toast.success(`Opened ${file.name}: ${countNodes(root)} ideas`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'That file could not be read as a mind map.');
    }
  };

  const openInStoryMap = () => {
    if (!doc) return;
    const { map, notes } = mindMapToStoryMap(doc.root);
    if (!window.confirm('Open this map in the User Story Map? It replaces the story map kept in this browser.')) return;
    localStorage.setItem('storyMap.v1', JSON.stringify(map));
    if (notes.length) toast.info(notes.join(' '));
    navigate('/story-map');
  };

  const openInBacklog = () => {
    if (!doc) return;
    const backlog = mindMapToBacklog(doc.root);
    if (backlog.items.length === 0) {
      toast.info('Add an Epic first: there is nothing to send yet.');
      return;
    }
    leaveBacklogForTheBacklogPage(backlog);
    navigate('/backlog');
  };

  // Read when the start screen shows, and again after a copy or delete
  const savedMaps = useMemo(
    () => (showStart ? listMaps().filter((m) => !isBlank(m)) : []),
    // doc: the open map's latest edits are saved before the list is read
    [showStart, libraryVersion, doc], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const openSaved = (id: string) => {
    if (id === doc?.id) {
      setShowStart(false);
      return;
    }
    const m = getMap(id);
    if (m) replaceDoc(docOf(m));
  };

  const start = (modelKey: string, example: boolean) => {
    const m = modelByKey(modelKey) ?? MIND_MAP_MODELS[0];
    const root = example ? cloneFresh(exampleFor(m.key, exampleContext)) : mindNode('');
    replaceDoc({ id: crypto.randomUUID(), modelKey: m.key, root, example });
    if (!example) {
      // A blank map starts by asking for the centre
      editingRef.current = { id: root.id, original: '' };
      setEditingId(root.id);
    }
  };

  // ── What the chosen idea is, and the question that draws out the next ones ──
  const selected = doc && selectedId ? findNode(doc.root, selectedId) : null;
  const depth = selected?.depth ?? 0;
  const branch = selectedId ? branchOf.get(selectedId) : undefined;
  const chain = levelsOn(model, branch);
  const here = levelFor(model, depth, branch);
  const nextLevel = levelFor(model, depth + 1, branch);
  const atLast = depth >= chain.length;
  const selColour = depth === 0 ? CENTRE.from : colourById.get(selectedId ?? '') ?? CENTRE.from;

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: PAPER }}>
      <input ref={fileRef} type="file" accept={READABLE} className="hidden" aria-label="Open a mind map file" onChange={(e) => { void importFile(e.target.files?.[0]); e.target.value = ''; }} />

      {showStart && (
        <StartScreen
          canClose={Boolean(doc)}
          onClose={() => setShowStart(false)}
          onStart={start}
          context={exampleContext}
          onContext={chooseContext}
          onImport={() => fileRef.current?.click()}
          maps={savedMaps}
          openId={doc?.id ?? null}
          onOpenMap={openSaved}
          onDuplicate={(id) => {
            const copy = duplicateMap(id);
            if (copy) {
              setLibraryVersion((v) => v + 1);
              toast.success(`Copied as "${copy.root.text}"`);
            }
          }}
          toNew={startAtNew}
          onDelete={(id) => {
            const m = getMap(id);
            if (!m || !window.confirm(`Delete "${m.root.text.trim() || 'Untitled map'}"? It cannot be undone. Choose Open and Save as > Mind map (.mm) first to keep a copy.`)) return;
            deleteMap(id);
            if (doc?.id === id) {
              setHist({ doc: null, past: [], future: [], lastKey: null });
              setSelectedId(null);
            }
            setLibraryVersion((v) => v + 1);
          }}
        />
      )}

      {doc && layout && (
        <div className="flex h-full">
          {mode !== 'map' && (
            <aside
              className={cn('h-full shrink-0 border-r border-black/5 bg-[#F6F4EE]', mode === 'outline' ? 'mx-auto w-full max-w-3xl border-x pt-16' : 'hidden w-[340px] pt-16 md:block')}
            >
              <MindMapOutline
                root={doc.root}
                colourOf={(id) => colourById.get(id) ?? CENTRE.from}
                labelFor={labelFor}
                selectedId={selectedId}
                focusId={outlineFocus}
                onFocused={() => setOutlineFocus(null)}
                onSelect={setSelectedId}
                onText={(id, text) => commit(setText(doc.root, id, text), `text:${id}`)}
                onEnter={(id) => {
                  const r = addSibling(doc.root, id);
                  commit(r.root);
                  setSelectedId(r.id);
                  setOutlineFocus(r.id);
                }}
                onIndent={(id) => { commit(indent(doc.root, id)); setOutlineFocus(id); }}
                onOutdent={(id) => { commit(outdent(doc.root, id)); setOutlineFocus(id); }}
                onMove={(id, dir) => { commit(moveAmongSiblings(doc.root, id, dir)); setOutlineFocus(id); }}
                onRemoveEmpty={(id) => {
                  const rows = doc.root;
                  const f = findNode(rows, id);
                  const prevSibling = f?.parent && f.index > 0 ? f.parent.children[f.index - 1].id : f?.parent?.id;
                  remove(id);
                  if (prevSibling) setOutlineFocus(prevSibling);
                }}
                onToggleFold={(id) => commit(toggleFold(doc.root, id))}
              />
            </aside>
          )}

          {mode !== 'outline' && (
            <div className="relative h-full min-w-0 flex-1" onKeyDown={onMapKey}>
              <MindMapCanvas
                layout={layout}
                view={view}
                setView={setView}
                selectedId={selectedId}
                editingId={editingId}
                labelFor={labelFor}
                showLabels={showLabels}
                onSelect={(id) => { setSelectedId(id); setNoteOpen(false); }}
                onStartEdit={(id) => startEdit(id)}
                onDraft={(id, text) => commit(setText(doc.root, id, text), `text:${id}`)}
                onFinishEdit={finishEdit}
                onCancelEdit={cancelEdit}
                onReparent={(id, to) => commit(reparent(doc.root, id, to))}
                onAdd={(kind, id) => add(kind, id)}
                surfaceRef={surfaceRef}
              />

              {/* Zoom */}
              <Bar className="absolute bottom-4 right-4 z-10">
                <Tool label="Zoom out" onClick={() => zoomBy(1 / 1.2)}><Minus className="h-4 w-4" /></Tool>
                <span className="w-12 text-center text-xs tabular-nums text-muted-foreground">{Math.round(view.k * 100)}%</span>
                <Tool label="Zoom in" onClick={() => zoomBy(1.2)}><Plus className="h-4 w-4" /></Tool>
                <Tool label="Fit the map" onClick={fit}><Maximize className="h-4 w-4" /></Tool>
              </Bar>

              {/* The coaching card: what this idea is, and the question that draws out the next */}
              {selected && !showStart && (
                <div className="absolute bottom-4 left-4 z-10 w-[min(380px,calc(100%-2rem))] overflow-hidden rounded-2xl border border-white/60 bg-white/90 shadow-xl shadow-black/5 backdrop-blur-md">
                  <div className="h-1" style={{ background: `linear-gradient(90deg, ${selColour}, ${tint(selColour, 0.6)})` }} />
                  <div className="space-y-2.5 p-4">
                    <LevelChain model={model} levels={chain} active={Math.min(depth, chain.length)} />
                    {here.also && <p className="text-xs text-muted-foreground">{here.label}, also called {withArticle(here.also)}</p>}
                    <p className="text-[15px] font-semibold leading-snug" style={{ color: shade(selColour, 0.35) }}>
                      {atLast ? here.question : nextLevel.question}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <button type="button" className="inline-flex items-center gap-1 font-medium hover:text-foreground" onClick={() => add('child')}>
                        <CornerDownRight className="h-3.5 w-3.5" />
                        <kbd className="rounded border bg-muted px-1 font-sans text-[10px]">Tab</kbd> add {atLast ? 'one more level' : withArticle(nextLevel.label.toLowerCase())}
                      </button>
                      {depth > 0 && (
                        <button type="button" className="inline-flex items-center gap-1 font-medium hover:text-foreground" onClick={() => add('sibling')}>
                          <kbd className="rounded border bg-muted px-1 font-sans text-[10px]">Enter</kbd> another {here.label.toLowerCase()}
                        </button>
                      )}
                      <button type="button" className="inline-flex items-center gap-1 font-medium hover:text-foreground" onClick={() => setNoteOpen((o) => !o)}>
                        <StickyNote className="h-3.5 w-3.5" /> {selected.node.note ? 'Note' : 'Add a note'}
                      </button>
                    </div>
                    {noteOpen && (
                      <textarea
                        value={selected.node.note ?? ''}
                        onChange={(e) => commit(setNote(doc.root, selected.node.id, e.target.value), `note:${selected.node.id}`)}
                        onKeyDown={(e) => e.stopPropagation()}
                        placeholder="Acceptance criteria, a source, a thought to come back to"
                        rows={3}
                        className="w-full resize-y rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2"
                        style={{ ['--tw-ring-color' as string]: tint(selColour, 0.5) }}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {doc?.example && !showStart && (
        <div className="pointer-events-none absolute inset-x-0 top-[4.25rem] z-10 flex justify-center px-3">
          <p role="status" className="rounded-full border border-white/60 bg-white/90 px-4 py-1.5 text-center text-xs text-muted-foreground shadow-md shadow-black/5 backdrop-blur-md">
            This is an example. Change anything and it becomes your own map in My Maps.
          </p>
        </div>
      )}

      {/* The toolbar floats over everything */}
      {doc && !showStart && (
        <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex flex-wrap items-start justify-between gap-2 px-3">
          <Bar className="pointer-events-auto">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" className="inline-flex h-9 items-center gap-2 rounded-xl px-3 text-sm font-semibold hover:bg-black/5" style={{ color: CENTRE.from }}>
                  <Network className="h-4 w-4" /> {model.name} <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-80">
                <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">The model names each level. Your ideas stay as they are.</DropdownMenuLabel>
                {MIND_MAP_MODELS.map((m) => (
                  <DropdownMenuItem key={m.key} className="flex flex-col items-start gap-1.5 py-2" onSelect={() => setHist((h) => (h.doc ? { ...h, doc: { ...h.doc, modelKey: m.key } } : h))}>
                    <span className={cn('text-sm font-semibold', m.key === model.key && 'underline decoration-2 underline-offset-4')}>{m.name}</span>
                    <LevelChain model={m} />
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <span className="mx-1 h-5 w-px bg-black/10" />
            <Tool label="Map" active={mode === 'map'} onClick={() => setMode('map')}><Network className="h-4 w-4" /></Tool>
            <Tool label="Map and outline" active={mode === 'both'} onClick={() => setMode('both')}><Columns className="h-4 w-4" /></Tool>
            <Tool label="Outline" active={mode === 'outline'} onClick={() => setMode('outline')}><ListTree className="h-4 w-4" /></Tool>
          </Bar>

          <Bar className="pointer-events-auto">
            <Tool label="Undo" onClick={undo} disabled={hist.past.length === 0}><Undo2 className="h-4 w-4" /></Tool>
            <Tool label="Redo" onClick={redo} disabled={hist.future.length === 0}><Redo2 className="h-4 w-4" /></Tool>
            <span className="mx-1 h-5 w-px bg-black/10" />
            <Tool label={showLabels === 'all' ? 'Hide the level names' : 'Show the level names'} active={showLabels === 'all'} onClick={() => setShowLabels((s) => (s === 'all' ? 'selected' : 'all'))}>
              <Tags className="h-4 w-4" /> <span className="hidden lg:inline">Levels</span>
            </Tool>
            <span className="mx-1 h-5 w-px bg-black/10" />
            <Tool label="My maps" onClick={() => { setStartAtNew(false); setShowStart(true); }}><LayoutGrid className="h-4 w-4" /> <span className="hidden lg:inline">My maps</span></Tool>
            <Tool label="New map" onClick={() => { setStartAtNew(true); setShowStart(true); }}><FilePlus2 className="h-4 w-4" /> <span className="hidden lg:inline">New</span></Tool>
            <Tool label="Open a file" onClick={() => fileRef.current?.click()}><FolderOpen className="h-4 w-4" /> <span className="hidden lg:inline">Open</span></Tool>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-white shadow-sm" style={{ background: CENTRE.from }}>
                  <Download className="h-4 w-4" /> Save as <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Kept in this browser as you work. Save a copy as:</DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => exportAs('freemind')}>
                  <div><p className="font-medium">Mind map (.mm)</p><p className="text-xs text-muted-foreground">MindManager, XMind, Freeplane</p></div>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => exportAs('png')}>
                  <div><p className="font-medium">Picture (.png)</p><p className="text-xs text-muted-foreground">For slides and documents</p></div>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => exportAs('svg')}>
                  <div><p className="font-medium">Drawing (.svg)</p><p className="text-xs text-muted-foreground">Sharp at any size</p></div>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => exportAs('opml')}>
                  <div><p className="font-medium">Outline (.opml)</p><p className="text-xs text-muted-foreground">Outliners and most mind map tools</p></div>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => exportAs('markdown')}>
                  <div><p className="font-medium">Markdown (.md)</p><p className="text-xs text-muted-foreground">Notes, wikis and docs</p></div>
                </DropdownMenuItem>
                {model.tool === 'story-map' && storyMapReachable && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={openInStoryMap}>
                      <ArrowUpRight className="mr-2 h-4 w-4" /> Open in the User Story Map
                    </DropdownMenuItem>
                  </>
                )}
                {model.tool === 'backlog' && backlogReachable && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={openInBacklog}>
                      <ArrowUpRight className="mr-2 h-4 w-4" />
                      <div><p className="font-medium">Open in the Product Backlog</p><p className="text-xs text-muted-foreground">Epics, Features and User Stories, ready to order and save</p></div>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </Bar>
        </div>
      )}
    </div>
  );
}
