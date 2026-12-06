import type { ScrumState } from './types';
import { availableStories } from './engine';
import { storyReady } from './config';
import { Plus, GripVertical } from 'lucide-react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { cn } from '@/lib/utils';
import { Hat } from './SprintTable';

interface BacklogSidebarProps {
  state: ScrumState;
  /** Pull a Ready item onto the Sprint board (renegotiate scope with the PO). */
  onAddToSprint: (storyId: string) => void;
  disabled?: boolean;
  /** The next ready item, when everything in the Sprint is Done with days left: it is highlighted
   *  as the one to pull in. */
  suggestId?: string;
  daysLeft?: number;
}

/** The Product Backlog during a Sprint: pull a ready item in, agreed with the Product Owner.
 *  Refining is a day's move now (DayMovePicker), so it is not done item by item here. */
export function BacklogSidebar({ state, onAddToSprint, disabled, suggestId, daysLeft }: BacklogSidebarProps) {
  const items = availableStories(state);

  return (
    <section className="rounded-lg border border-border bg-muted/20 p-3">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">Product Backlog</h2>
        <span className="font-mono text-[11px] text-muted-foreground">{items.length}</span>
      </div>
      <div className="mb-2"><Hat who="Product Owner" /></div>
      <p className="mb-2 text-[11px] text-muted-foreground">
        Drag an item to change the order. Done early? Add a ready item to the Sprint, agreed with the Developers. Items that are not ready are readied by Refine.
      </p>
      {suggestId && (
        <p className="mb-2 rounded-md border border-primary/40 bg-primary/10 px-2 py-1.5 text-xs" role="status">
          Everything in the Sprint is Done{daysLeft ? ` with ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left` : ''}. The next ready item is highlighted: press + to pull it in.
        </p>
      )}
      <div className="space-y-1.5">
        {items.length === 0 && <p className="text-xs text-muted-foreground/60">The Backlog is empty.</p>}
        {items.map((s) => <BacklogItem key={s.id} id={s.id} title={s.title} points={s.points} ready={storyReady(s)} disabled={disabled} suggested={s.id === suggestId} onAdd={() => onAddToSprint(s.id)} />)}
      </div>
    </section>
  );
}

function BacklogItem({ id, title, points, ready, disabled, suggested, onAdd }: { id: string; title: string; points: number; ready: boolean; disabled?: boolean; suggested?: boolean; onAdd: () => void }) {
  const drag = useDraggable({ id: `pbi:${id}`, disabled });
  const drop = useDroppable({ id: `pbi:${id}` });
  return (
    <div
      ref={(n) => { drag.setNodeRef(n); drop.setNodeRef(n); }}
      data-suggested={suggested || undefined}
      {...drag.attributes}
      {...drag.listeners}
      className={cn('flex w-full touch-none select-none items-center gap-2 rounded-md border bg-card px-2 py-1.5 text-sm',
        ready ? 'border-border' : 'border-dashed border-border text-muted-foreground',
        suggested && 'border-primary ring-2 ring-primary/40',
        drop.isOver && 'ring-2 ring-primary', drag.isDragging && 'opacity-40', !disabled && 'cursor-grab')}
    >
      <GripVertical className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
      <span className="min-w-0 flex-1 line-clamp-2 leading-snug">{title}</span>
      {ready ? (
        <button type="button" disabled={disabled} onClick={onAdd} onPointerDown={(e) => e.stopPropagation()}
          aria-label={`Add ${title} to the Sprint`} title="Add to the Sprint"
          className="flex shrink-0 items-center gap-0.5 rounded border border-border px-1.5 py-0.5 text-[11px] hover:border-primary disabled:opacity-50">
          <Plus className="h-3 w-3" /> {points}
        </button>
      ) : (
        <span className="shrink-0 text-[10px]">needs refining</span>
      )}
    </div>
  );
}
