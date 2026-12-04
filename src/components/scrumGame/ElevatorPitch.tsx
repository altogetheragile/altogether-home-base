import type { ElevatorPitch as Pitch } from './theme';
import { cn } from '@/lib/utils';

/** The product's context, as Geoffrey Moore's elevator pitch from Crossing the Chasm. The pattern
 *  words are bold, so the template can be seen and reused for a real product. Al, 4 December 2026:
 *  "Can we add a small brief for context for each scenario - app and rocket? Maybe the Elevator
 *  Pitch (Moore)?" */
export function ElevatorPitch({ pitch, className }: { pitch: Pitch; className?: string }) {
  const k = (w: string) => <strong className="font-semibold text-[hsl(var(--aa-deep-teal-hsl))]">{w}</strong>;
  return (
    <p className={cn('text-sm leading-relaxed', className)} aria-label="Elevator pitch">
      {k('For')} {pitch.forWho} {k('who')} {pitch.who}, {k('the')} {pitch.name} {k('is a')} {pitch.category} {k('that')} {pitch.that}.{' '}
      {k('Unlike')} {pitch.unlike}, {k('our product')} {pitch.ourProduct}.
    </p>
  );
}
