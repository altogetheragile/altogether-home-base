import { useState } from 'react';
import type { ScrumState, Criterion } from './types';
import { RETRO_IMPROVEMENTS, SPRINT_LENGTH_OPTIONS } from './config';
import { availableStories } from './engine';
import { ScrumDodEditor } from './ScrumDodEditor';
import { LearningTip } from './LearningTip';
import { learningFor } from './learning';
import { FloatingBar } from './FloatingBar';
import { Terms } from './Terms';
import { retroQuestions, costBySize, sizesThatAgree } from './retro';
import { PRACTICE_INLINE } from './learning';
import { MessageCircleQuestion, Ruler } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { colors, fonts } from '@/theme/colors';

interface SprintRetroProps {
  state: ScrumState;
  onChoose: (improvement: string) => void;
  onSetDod: (dod: Criterion[]) => void;
  onEnd: () => void;
  /** The one place the cadence changes, applying from the next Sprint. */
  onSetSprintLength: (devDays: number) => void;
}

/** Retrospective: the team inspects HOW it worked and its quality bar - the
 *  Definition of Done - and commits to ONE improvement to carry forward.
 *  Improvements accumulate and make the team a little more effective over time.
 *  (The product and the Product Goal are inspected at the Review, not here.) */
export function SprintRetro({ state, onChoose, onSetDod, onEnd, onSetSprintLength }: SprintRetroProps) {
  const sprint = state.currentSprint;
  const number = sprint?.number ?? state.sprints.length;
  const [selected, setSelected] = useState<string | null>(null);
  const questions = retroQuestions(state);
  const pointed = new Set(questions.map((q) => q.suggests).filter(Boolean) as string[]);
  const sizes = costBySize(state);
  const agree = sizesThatAgree(state);
  const backlogEmpty = availableStories(state).length === 0 && state.productBacklog.every((s) => s.status === 'done');

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 pb-28 space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl" style={{ color: colors.deepTeal, fontFamily: fonts.serif, fontWeight: 400 }}>Sprint {number} Retrospective</h1>
        <p className="text-sm text-muted-foreground">
          How did the team work, and how's the quality bar? Inspect, then pick the one change to carry forward.
        </p>
      </div>

      {/* Inspect first: three questions from the Sprint the team just had, the last always how
          they worked together (the zoo game's rule, in retro.ts). */}
      <section className="space-y-2 rounded-lg border border-border bg-card px-4 py-3" aria-labelledby="retro-talk">
        <h2 id="retro-talk" className="flex items-center gap-1.5 text-sm font-semibold">
          <MessageCircleQuestion className="h-4 w-4" style={{ color: colors.midTeal }} aria-hidden /> Talk it through first
        </h2>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          {questions.map((q) => <li key={q.id}><Terms text={q.text} /></li>)}
        </ol>
        <p className="text-[11px] text-muted-foreground">No score and no right answers. Then choose what to change.</p>
      </section>

      {/* What the sizes actually cost: a size is a claim about relative effort, and this is the only
          place the claim meets what happened. Inspection only: nothing reads it back into a size. */}
      {sizes.length > 1 && (
        <section className="space-y-2 rounded-lg border border-border bg-card px-4 py-3" aria-labelledby="retro-sizes">
          <h2 id="retro-sizes" className="flex items-center gap-1.5 text-sm font-semibold">
            <Ruler className="h-4 w-4" style={{ color: colors.midTeal }} aria-hidden /> What our sizes actually cost
            <span className="font-normal text-[11px] text-muted-foreground">· {PRACTICE_INLINE}</span>
          </h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                <th className="font-medium">Size</th>
                <th className="font-medium">Done</th>
                <th className="font-medium">Developer-days each</th>
                <th className="font-medium">Days in Doing</th>
              </tr>
            </thead>
            <tbody>
              {sizes.map((r) => (
                <tr key={r.points} className="border-t border-border">
                  <td className="py-1 font-semibold tabular-nums">{r.points} pts</td>
                  <td className="py-1 tabular-nums text-muted-foreground">{r.items}</td>
                  <td className="py-1 tabular-nums">{r.developerDays}</td>
                  <td className="py-1 tabular-nums text-muted-foreground">{r.daysInDoing}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-[11px] text-muted-foreground">
            Everything this team has finished, the middle item of each size. Days in Doing is elapsed time: two items on the go means both are ageing.
            The game never changes a size from this; whether to is the Developers&apos; call.
          </p>
          {agree && (
            <p className="rounded-md border border-amber-400/60 bg-amber-500/[0.06] px-2.5 py-2 text-xs">
              Our {agree[1].points}s took about as much work as our {agree[0].points}s. Two sizes that cost the same are not two sizes.
            </p>
          )}
        </section>
      )}

      {/* The team's quality bar - inspect and, if needed, strengthen it here. */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">Definition of Done</span>
          <div className="flex flex-wrap gap-1.5">
            {state.definitionOfDone.map((c) => (
              <span key={c.id} className="rounded-full border border-border bg-background px-2 py-0.5 text-[11px] text-muted-foreground">{c.label}</span>
            ))}
          </div>
        </div>
        <ScrumDodEditor dod={state.definitionOfDone} onSave={onSetDod} />
      </div>

      <LearningTip point={learningFor('dod')} />

      {/* Planning says "change it at a Retrospective"; this is where. Kept to one row. */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/30 px-4 py-2.5">
        <span className="text-sm font-semibold">Sprint length</span>
        <div className="flex gap-1.5">
          {SPRINT_LENGTH_OPTIONS.map((opt) => (
            <button key={opt.devDays} type="button" onClick={() => onSetSprintLength(opt.devDays)}
              aria-pressed={state.sprintLength === opt.devDays}
              className={cn('rounded-md border px-3 py-1.5 text-sm transition-colors',
                state.sprintLength === opt.devDays ? 'border-primary bg-primary/10 font-medium text-primary' : 'border-border hover:bg-muted')}>
              {opt.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-muted-foreground">Only change it if the cadence itself is wrong. It applies from the next Sprint.</span>
      </div>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold">Pick one improvement to carry forward</h2>
        {RETRO_IMPROVEMENTS.map((imp) => (
          <button
            key={imp}
            type="button"
            onClick={() => setSelected(imp)}
            className={cn(
              'w-full rounded-lg border px-4 py-3 text-left text-sm transition-colors',
              selected === imp ? 'border-primary bg-primary/10 font-medium' : 'border-border bg-card hover:border-primary hover:bg-primary/5',
            )}
          >
            {imp}
            {pointed.has(imp) && <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-foreground">This Sprint pointed here</span>}
          </button>
        ))}
      </div>

      {state.improvements.length > 0 && (
        <div className="rounded-lg border border-border bg-muted/40 p-3">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Improvements so far</div>
          <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
            {state.improvements.map((imp, i) => <li key={i}>· {imp}</li>)}
          </ul>
          <p className="mt-1.5 text-[11px] text-muted-foreground">Each one has nudged the team's pace up - kaizen compounds.</p>
        </div>
      )}

      <LearningTip point={learningFor('retro')} />

      {!selected && !backlogEmpty && (
        <p className="text-[11px] text-muted-foreground">Pick an improvement to carry into the next Sprint.</p>
      )}
      {backlogEmpty && (
        <p className="text-xs text-muted-foreground">The Product Backlog is delivered - there's nothing left to plan.</p>
      )}

      <FloatingBar>
        {backlogEmpty ? (
          <Button size="sm" onClick={onEnd}>Wrap up</Button>
        ) : (
          <Button size="sm" disabled={!selected} onClick={() => selected && onChoose(selected)}>
            Start Sprint {number + 1}
          </Button>
        )}
      </FloatingBar>
    </div>
  );
}
