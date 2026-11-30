// The same map as an outline, for when a list is quicker: long backlogs, typing fast, reordering.
// Enter adds the next idea, Tab moves it in a level, Shift+Tab out, Alt+arrows reorder, Backspace
// on an empty line removes it. Every change goes through the same edits as the map.

import { useEffect, useRef } from 'react';
import { ChevronRight } from 'lucide-react';
import { MindNode, countNodes } from '@/lib/mindMap/tree';
import { visibleRows } from '@/lib/mindMap/edit';
import { CENTRE, shade, tint } from './look';
import { cn } from '@/lib/utils';

interface MindMapOutlineProps {
  root: MindNode;
  colourOf: (id: string) => string;
  labelFor: (depth: number, id?: string) => string;
  selectedId: string | null;
  /** A row to put the cursor in after a change, then forgotten. */
  focusId: string | null;
  onFocused: () => void;
  onSelect: (id: string) => void;
  onText: (id: string, text: string) => void;
  onEnter: (id: string) => void;
  onIndent: (id: string) => void;
  onOutdent: (id: string) => void;
  onMove: (id: string, dir: -1 | 1) => void;
  onRemoveEmpty: (id: string) => void;
  onToggleFold: (id: string) => void;
}

export const MindMapOutline = ({
  root,
  colourOf,
  labelFor,
  selectedId,
  focusId,
  onFocused,
  onSelect,
  onText,
  onEnter,
  onIndent,
  onOutdent,
  onMove,
  onRemoveEmpty,
  onToggleFold,
}: MindMapOutlineProps) => {
  const rows = visibleRows(root);
  const inputs = useRef(new Map<string, HTMLInputElement>());

  useEffect(() => {
    if (!focusId) return;
    const el = inputs.current.get(focusId);
    if (el) {
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
      onFocused();
    }
  }, [focusId, rows, onFocused]);

  const focusRow = (i: number) => {
    const row = rows[Math.max(0, Math.min(rows.length - 1, i))];
    const el = row && inputs.current.get(row.node.id);
    if (el) {
      el.focus();
      onSelect(row.node.id);
    }
  };

  return (
    <div className="h-full overflow-y-auto px-3 py-4" role="tree" aria-label="Outline">
      {rows.map(({ node, depth }, i) => {
        const colour = depth === 0 ? CENTRE.from : colourOf(node.id);
        const selected = node.id === selectedId;
        return (
          <div
            key={node.id}
            role="treeitem"
            aria-level={depth + 1}
            aria-selected={selected}
            aria-expanded={node.children.length ? !node.folded : undefined}
            className={cn(
              'group relative flex items-start gap-1.5 rounded-lg py-0.5 pr-2 transition-colors',
              selected ? 'bg-white shadow-sm ring-1' : 'hover:bg-white/70',
            )}
            style={{ paddingLeft: depth * 18 + 4, ...(selected ? { ['--tw-ring-color' as string]: tint(colour, 0.5) } : {}) }}
          >
            {/* Guides: one coloured rule per level, so the branches read down the page */}
            {Array.from({ length: depth }).map((_, d) => (
              <span
                key={d}
                aria-hidden
                className="absolute bottom-0 top-0 w-px"
                style={{ left: d * 18 + 12, background: tint(colour, d === depth - 1 ? 0.45 : 0.75) }}
              />
            ))}
            <button
              type="button"
              aria-label={node.folded ? 'Unfold' : 'Fold'}
              className={cn(
                'relative z-10 mt-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted',
                node.children.length === 0 && 'invisible',
              )}
              onClick={() => onToggleFold(node.id)}
            >
              <ChevronRight className={cn('h-3.5 w-3.5 transition-transform', !node.folded && 'rotate-90')} />
            </button>
            <div className="min-w-0 flex-1">
              <span
                className="block text-[10px] font-bold uppercase tracking-wider"
                style={{ color: shade(colour, 0.15) }}
              >
                {labelFor(depth, node.id)}
                {node.folded && node.children.length > 0 ? ` · ${countNodes(node) - 1} folded away` : ''}
              </span>
              <input
                ref={(el) => {
                  if (el) inputs.current.set(node.id, el);
                  else inputs.current.delete(node.id);
                }}
                value={node.text}
                placeholder={`New ${labelFor(depth, node.id).toLowerCase()}`}
                aria-label={labelFor(depth, node.id)}
                className={cn(
                  'w-full bg-transparent pb-1 outline-none placeholder:italic placeholder:text-muted-foreground/60',
                  depth === 0 ? 'text-lg font-bold' : depth === 1 ? 'text-[15px] font-semibold' : 'text-sm',
                )}
                style={{ color: depth === 0 ? CENTRE.from : depth === 1 ? shade(colour, 0.45) : undefined }}
                onFocus={() => onSelect(node.id)}
                onChange={(e) => onText(node.id, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    onEnter(node.id);
                  } else if (e.key === 'Tab') {
                    e.preventDefault();
                    if (e.shiftKey) onOutdent(node.id);
                    else onIndent(node.id);
                  } else if (e.key === 'ArrowUp' && e.altKey) {
                    e.preventDefault();
                    onMove(node.id, -1);
                  } else if (e.key === 'ArrowDown' && e.altKey) {
                    e.preventDefault();
                    onMove(node.id, 1);
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    focusRow(i - 1);
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    focusRow(i + 1);
                  } else if (e.key === 'Backspace' && node.text === '' && depth > 0) {
                    e.preventDefault();
                    onRemoveEmpty(node.id);
                  }
                }}
              />
            </div>
          </div>
        );
      })}
      <p className="mt-6 px-2 text-xs leading-relaxed text-muted-foreground">
        Enter adds the next idea. Tab moves it in a level, Shift+Tab out. Alt and the arrows reorder.
      </p>
    </div>
  );
};
