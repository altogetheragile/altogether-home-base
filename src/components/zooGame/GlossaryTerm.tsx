import { useMemo } from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { cn } from '@/lib/utils';
import { FOCUS } from './ui/tokens';
import { glossary, markTerms, type GlossaryEntry, type Piece } from './glossary';

// A word with its definition a press away: dotted underline, and a small card on press.
//
// The card is not portalled. Sam's prompt and the Daily Scrum are dialogs, and a dialog keeps the
// focus and the screen reader inside itself, so a definition drawn outside it could be neither
// reached nor heard (the sm7 playtest found what that costs). Drawn inside, it is part of whatever
// it was opened from.

/** `plain` is the site's own look, for the Scrum game; the default is the zoo's ink-and-paper card. */
type Look = 'zoo' | 'plain';

function Term({ entry, children, look = 'zoo' }: { entry: GlossaryEntry; children: string; look?: Look }) {
  return (
    <PopoverPrimitive.Root>
      <PopoverPrimitive.Trigger asChild>
        <button type="button" data-part="glossary-term" data-term={entry.id}
          aria-label={`${children}: what it means`}
          className={cn(FOCUS, 'cursor-help rounded-sm font-[inherit] text-[length:inherit] underline decoration-dotted decoration-2 underline-offset-[3px] hover:decoration-solid')}>
          {children}
        </button>
      </PopoverPrimitive.Trigger>
      {/* Spans throughout, so a definition can open inside a paragraph: a Teaching Card's lines are
          paragraphs, and a div inside one is not allowed. */}
      <PopoverPrimitive.Content asChild side="top" align="start" sideOffset={6} collisionPadding={12}>
        {look === 'plain' ? (
          <span data-part="glossary-card"
            className="z-[70] block w-72 rounded-lg border border-border bg-popover p-3 text-left text-sm font-normal not-italic normal-case leading-snug tracking-normal text-popover-foreground shadow-md outline-none">
            <span className="block text-[11px] font-bold uppercase tracking-wide text-foreground">{entry.term}</span>
            <span className="mt-1 block">{entry.definition}</span>
            {entry.notScrum && <span className="mt-1.5 block text-xs italic text-muted-foreground">{entry.notScrum}</span>}
            <PopoverPrimitive.Arrow className="fill-border" />
          </span>
        ) : (
          <span data-part="glossary-card"
            className="zoo-theme z-[70] block w-72 rounded-xl border-2 border-[hsl(var(--zoo-ink))] bg-white p-3 text-left text-sm font-normal not-italic leading-snug text-foreground shadow-[3px_3px_0_hsl(var(--zoo-ink))] outline-none">
            <span className="block text-[11px] font-bold uppercase tracking-wide text-primary">{entry.term}</span>
            <span className="mt-1 block">{entry.definition}</span>
            {entry.notScrum && <span className="mt-1.5 block text-xs italic text-zoo-quiet">{entry.notScrum}</span>}
            <span className="mt-2 block text-[11px] text-zoo-quiet">Every term is in Learn, under Glossary.</span>
            <PopoverPrimitive.Arrow className="fill-[hsl(var(--zoo-ink))]" />
          </span>
        )}
      </PopoverPrimitive.Content>
    </PopoverPrimitive.Root>
  );
}

/** Text with each glossary term's first mention pressable. Given `pieces` (from `markAll`), it
 *  draws those instead, for texts that are marked together. */
export function TermText({ text, pieces: given, entries: from, look }: {
  text: string; pieces?: Piece[];
  /** Another game's glossary (see `outsideTheZoo`); the zoo's own by default. */
  entries?: GlossaryEntry[];
  look?: Look;
}) {
  const entries = useMemo(() => from ?? glossary(), [from]);
  const pieces = useMemo(() => given ?? markTerms(text, entries), [given, text, entries]);
  return (
    <>
      {pieces.map((p, i) => {
        if (typeof p === 'string') return <span key={i}>{p}</span>;
        const entry = entries.find((e) => e.id === p.id)!;
        return <Term key={i} entry={entry} look={look}>{p.text}</Term>;
      })}
    </>
  );
}

/** Every term, A to Z, for the Learn drawer. */
export function GlossaryBody() {
  const entries = useMemo(() => glossary(), []);
  return (
    <div>
      <p className="mb-2 text-[11px] text-muted-foreground">
        The words the game uses, A to Z. Words in Sam&rsquo;s prompts can be pressed for the same definitions.
      </p>
      <dl data-part="glossary" className="space-y-1.5">
        {entries.map((e) => (
          <div key={e.id} className="rounded-md border border-border bg-card px-2 py-1.5">
            <dt className="text-xs font-semibold">{e.term}</dt>
            <dd className="text-[11px] leading-snug text-muted-foreground">
              {e.definition}
              {e.notScrum && <span className="mt-0.5 block italic text-zoo-quiet">{e.notScrum}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
