// The map you work on: pan by dragging the paper, zoom with a pinch or Ctrl and the wheel, click a
// node to choose it, double-click to type, drag a node onto another to move the branch there.
// Keyboard is the studio's; this handles the pointer and the in-place text editor.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Layout, LaidNode } from '@/lib/mindMap/layout';
import { findNode } from '@/lib/mindMap/edit';
import { MapDrawing } from './MapDrawing';
import { FONT_FAMILY, PAPER, SELECT, cssFont, shade } from './look';
import { View, clampZoom } from './view';


interface MindMapCanvasProps {
  layout: Layout;
  view: View;
  setView: React.Dispatch<React.SetStateAction<View>>;
  selectedId: string | null;
  editingId: string | null;
  labelFor: (depth: number, id?: string) => string;
  showLabels: 'all' | 'selected';
  onSelect: (id: string) => void;
  onStartEdit: (id: string) => void;
  onDraft: (id: string, text: string) => void;
  onFinishEdit: (then: 'child' | 'sibling' | null) => void;
  onCancelEdit: () => void;
  onReparent: (id: string, newParentId: string) => void;
  /** The map's surface, for the studio's keyboard focus and size. */
  surfaceRef: React.RefObject<HTMLDivElement>;
}

interface Drag {
  id: string;
  startX: number;
  startY: number;
  moved: boolean;
  x: number;
  y: number;
}

export const MindMapCanvas = ({
  layout,
  view,
  setView,
  selectedId,
  editingId,
  labelFor,
  showLabels,
  onSelect,
  onStartEdit,
  onDraft,
  onFinishEdit,
  onCancelEdit,
  onReparent,
  surfaceRef,
}: MindMapCanvasProps) => {
  const pan = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [panning, setPanning] = useState(false);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  const byId = useMemo(() => new Map(layout.nodes.map((n) => [n.id, n])), [layout]);
  const root = layout.nodes[0]?.node;

  const toMap = (clientX: number, clientY: number) => {
    const r = surfaceRef.current?.getBoundingClientRect();
    return { x: (clientX - (r?.left ?? 0) - view.tx) / view.k, y: (clientY - (r?.top ?? 0) - view.ty) / view.k };
  };

  // Wheel: a pinch (ctrlKey) or Ctrl+wheel zooms about the pointer; otherwise the wheel pans.
  // Registered by hand because React's wheel listener is passive and cannot stop the page scrolling.
  useEffect(() => {
    const el = surfaceRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      if (e.ctrlKey || e.metaKey) {
        setView((v) => {
          const k = clampZoom(v.k * Math.exp(-e.deltaY * 0.01));
          return { k, tx: px - ((px - v.tx) / v.k) * k, ty: py - ((py - v.ty) / v.k) * k };
        });
      } else {
        setView((v) => ({ ...v, tx: v.tx - e.deltaX, ty: v.ty - e.deltaY }));
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [surfaceRef, setView]);

  useEffect(() => {
    if (editingId) {
      const t = editorRef.current;
      t?.focus();
      t?.setSelectionRange(t.value.length, t.value.length);
    }
  }, [editingId]);

  const nodeAt = (target: EventTarget | null): string | null =>
    (target instanceof Element ? target.closest('[data-node]')?.getAttribute('data-node') : null) ?? null;

  /** The node under the pointer that the dragged branch may land on: not itself, not inside itself. */
  const dropAt = (x: number, y: number, draggedId: string): string | null => {
    const dragged = root ? findNode(root, draggedId)?.node : null;
    const hit = [...layout.nodes]
      .reverse()
      .find((n) => x >= n.x - 8 && x <= n.x + n.w + 8 && y >= n.y - 8 && y <= n.y + n.h + 8);
    if (!hit || hit.id === draggedId || (dragged && findNode(dragged, hit.id))) return null;
    return hit.id;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || editingId) return;
    const id = nodeAt(e.target);
    surfaceRef.current?.focus({ preventScroll: true });
    // Capture only once a pan or a drag starts: a captured pointer's click and double-click land on
    // the surface, not the node, and double-click to type would stop working.
    if (id) {
      onSelect(id);
      const p = toMap(e.clientX, e.clientY);
      setDrag({ id, startX: e.clientX, startY: e.clientY, moved: false, x: p.x, y: p.y });
    } else {
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
      pan.current = { x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty };
      setPanning(true);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (pan.current) {
      const p = pan.current;
      setView((v) => ({ ...v, tx: p.tx + e.clientX - p.x, ty: p.ty + e.clientY - p.y }));
      return;
    }
    if (!drag) return;
    const moved = drag.moved || Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 6;
    // The centre stays where it is
    if (!moved || drag.id === root?.id) return;
    if (!drag.moved) (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const p = toMap(e.clientX, e.clientY);
    setDrag({ ...drag, moved, x: p.x, y: p.y });
    setDropTarget(dropAt(p.x, p.y, drag.id));
  };

  const onPointerUp = () => {
    if (drag?.moved && dropTarget) onReparent(drag.id, dropTarget);
    pan.current = null;
    setPanning(false);
    setDrag(null);
    setDropTarget(null);
  };

  const editing: LaidNode | undefined = editingId ? byId.get(editingId) : undefined;
  const dragged = drag?.moved ? byId.get(drag.id) : undefined;
  const transform = `translate(${view.tx}px, ${view.ty}px) scale(${view.k})`;

  return (
    <div
      ref={surfaceRef}
      tabIndex={0}
      role="application"
      aria-label="Mind map. Tab adds a child, Enter a sibling, arrows move between ideas, Space folds a branch."
      className="relative h-full w-full touch-none select-none overflow-hidden outline-none"
      style={{
        background: `radial-gradient(circle, #E4E1D8 1px, transparent 1.2px) 0 0 / 24px 24px, ${PAPER}`,
        backgroundPosition: `${view.tx}px ${view.ty}px`,
        cursor: panning ? 'grabbing' : 'grab',
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={(e) => {
        const id = nodeAt(e.target);
        if (id) onStartEdit(id);
      }}
    >
      <svg className="absolute inset-0 h-full w-full" style={{ overflow: 'visible' }}>
        <g style={{ transform, transformOrigin: '0 0' }}>
          <MapDrawing
            layout={layout}
            selectedId={selectedId}
            editingId={editingId}
            dropTargetId={dropTarget}
            draggingId={dragged?.id}
            labelFor={labelFor}
            showLabels={showLabels}
          />
          {dragged && drag && (
            <g pointerEvents="none" opacity={0.9}>
              <rect
                x={drag.x + 10}
                y={drag.y - 16}
                width={Math.min(dragged.w, 240) + 8}
                height={32}
                rx={16}
                fill="#FFFFFF"
                stroke={dropTarget ? dragged.color : SELECT}
                strokeWidth={2}
              />
              <text x={drag.x + 22} y={drag.y + 5} fontFamily={FONT_FAMILY} fontSize={13} fontWeight={600} fill={shade(dragged.color, 0.4)}>
                {(dragged.node.text || 'Untitled').slice(0, 32)}
              </text>
            </g>
          )}
        </g>
      </svg>

      {editing && (
        <div className="pointer-events-none absolute left-0 top-0" style={{ transform, transformOrigin: '0 0' }}>
          <textarea
            ref={editorRef}
            aria-label="Text of this idea"
            className="pointer-events-auto absolute resize-none overflow-hidden rounded-xl border-2 bg-white px-2 py-1 shadow-lg outline-none"
            style={{
              left: editing.x - 6,
              top: editing.y - 4,
              width: Math.max(editing.w + 12, 180),
              height: editing.h + 8,
              font: cssFont(editing.font),
              lineHeight: `${editing.font.lineHeight}px`,
              borderColor: SELECT,
              color: '#1F2937',
              textAlign: editing.style === 'line' ? (editing.side === -1 ? 'right' : 'left') : 'center',
              paddingTop: Math.max(2, (editing.h + 8 - editing.lines.length * editing.font.lineHeight) / 2 - 2),
            }}
            value={editing.node.text}
            placeholder={labelFor(editing.depth, editing.id)}
            onChange={(e) => onDraft(editing.id, e.target.value.replace(/\n/g, ' '))}
            onPointerDown={(e) => e.stopPropagation()}
            onBlur={() => onFinishEdit(null)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Escape') {
                e.preventDefault();
                onCancelEdit();
              } else if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onFinishEdit(null);
              } else if (e.key === 'Tab') {
                e.preventDefault();
                onFinishEdit(e.shiftKey ? 'sibling' : 'child');
              }
            }}
          />
        </div>
      )}
    </div>
  );
};
