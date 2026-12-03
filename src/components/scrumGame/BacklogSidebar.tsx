import type { ScrumState } from './types';
import { availableStories } from './engine';
import { storyReady } from './config';
import { Plus } from 'lucide-react';

interface BacklogSidebarProps {
  state: ScrumState;
  /** Pull a Ready item onto the Sprint board (renegotiate scope with the PO). */
  onAddToSprint: (storyId: string) => void;
  disabled?: boolean;
}

/** The Product Backlog during a Sprint: pull a ready item in, agreed with the Product Owner.
 *  Refining is a day's move now (DayMovePicker), so it is not done item by item here. */
export function BacklogSidebar({ state, onAddToSprint, disabled }: BacklogSidebarProps) {
  const items = availableStories(state);

  return (
    <section className="rounded-lg border border-border bg-muted/20 p-3">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">Product Backlog</h2>
        <span className="font-mono text-[11px] text-muted-foreground">{items.length}</span>
      </div>
      <p className="mb-2 text-[11px] text-muted-foreground">
        Done early? Pull a ready item in, agreed with {state.productOwner}. Items that are not ready yet are readied by a Refine day.
      </p>
      <div className="space-y-1.5">
        {items.length === 0 && <p className="text-xs text-muted-foreground/60">The Backlog is empty.</p>}
        {items.map((s) =>
          storyReady(s) ? (
            <button
              key={s.id}
              type="button"
              disabled={disabled}
              onClick={() => onAddToSprint(s.id)}
              className="flex w-full items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5 text-left text-sm hover:border-primary hover:bg-primary/5 disabled:opacity-50"
              aria-label={`Pull ${s.title} into the Sprint`}
            >
              <Plus className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <span className="flex-1 truncate">{s.title}</span>
              <span className="shrink-0 font-mono text-xs text-muted-foreground">{s.points}</span>
            </button>
          ) : (
            <div key={s.id} className="flex w-full items-center gap-2 rounded-md border border-dashed border-border px-2.5 py-1.5 text-sm text-muted-foreground">
              <span className="flex-1 truncate">{s.title}</span>
              <span className="shrink-0 text-[10px]">needs refining</span>
            </div>
          ),
        )}
      </div>
    </section>
  );
}
