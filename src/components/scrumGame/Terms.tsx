import { useMemo } from 'react';
import { TermText } from '@/components/zooGame/GlossaryTerm';
import { outsideTheZoo, markTerms, type Piece } from '@/components/zooGame/glossary';

// The zoo game's glossary in the Scrum game (3 December 2026): a Scrum Guide word has its definition
// a press away, from the same Teaching Cards, so both games define a word the same way. Running text
// only: a term is a button, and a button inside a button is not allowed.

// "Sprint" is left plain: it is in nearly every sentence, and the Sprint band above every screen
// already has "what is a Sprint?".
const ENTRIES = outsideTheZoo().filter((e) => e.id !== 'sprint');
/** At most this many terms marked in one paragraph: a tip at the Review named six, and six dotted
 *  underlines in two lines read as noise rather than help. */
const MAX_MARKED = 3;

/** Text with the first mentions of up to three Scrum terms pressable for their definitions. */
export function Terms({ text }: { text: string }) {
  const pieces = useMemo(() => {
    let marked = 0;
    return markTerms(text, ENTRIES).map((p): Piece => (typeof p === 'string' || ++marked <= MAX_MARKED ? p : p.text));
  }, [text]);
  return <TermText text={text} pieces={pieces} entries={ENTRIES} look="plain" />;
}
