// Persona Studio model (see docs/VISION_TO_VALUE.md 6.8). Coached through the
// "named character" (Alan Cooper) and Jobs to Be Done questions. The stretch "Who would be
// inconvenienced by this succeeding?" lives on the goals field.
//
// A persona is only as good as what it is based on (Al, 2 December 2026). "Based on" records who
// was met, watched or heard from; until it is filled in the card says the persona is assumed, and
// the standing question asks "Who have you met who is like this?", as the Journey Map asks which
// stage has no evidence.

import type { CellCoach } from './coaching';
import { colors } from '@/theme/colors';

export interface Persona {
  name: string;
  role: string;
  context: string;
  goals: string;
  pains: string;
  behaviours: string;
  quote: string;
  /** What the persona is based on: interviews, observation, support calls, data. Empty = assumed. */
  evidence: string;
  /** Public URL of an optional persona image/avatar. */
  image: string;
}

export type PersonaField = keyof Persona;

export const PERSONA_FIELDS: { key: PersonaField; coach: CellCoach }[] = [
  { key: 'name', coach: { tag: 'NAME', question: 'Who is this person? Give them a name.', help: 'A memorable, realistic name makes the persona a concrete "named character".', stretch: 'Is this a real type of person you have met, or one you wish existed?', color: colors.deepTeal } },
  { key: 'role', coach: { tag: 'ROLE', question: 'What is their role or situation?', help: 'Their job, role, or the situation that brings them to your product.', stretch: 'What part of their role do they find hardest to admit?', color: '#1A9090' } },
  { key: 'context', coach: { tag: 'CONTEXT', question: 'What is their context?', help: 'Where, when and how they meet the need; their environment and constraints.', stretch: 'What in their day quietly works against using this?', color: '#3F8080' } },
  { key: 'goals', coach: { tag: 'GOALS', question: 'What are they trying to get done?', help: 'The jobs they are trying to do, in their own terms (Jobs to Be Done).', stretch: 'Who would be inconvenienced by this person succeeding?', color: '#E08A4E' } },
  { key: 'pains', coach: { tag: 'PAINS', question: 'What frustrates or blocks them?', help: 'The pains, obstacles and frustrations in getting the job done.', stretch: 'Which pain do they complain about but secretly tolerate?', color: '#C2603A' } },
  { key: 'behaviours', coach: { tag: 'BEHAVIOURS', question: 'How do they behave?', help: 'Habits, tools and behaviours relevant to the job.', stretch: 'What do they say they do that differs from what they actually do?', color: '#9C8A6A' } },
  { key: 'evidence', coach: { tag: 'BASED ON', question: 'What is this persona based on? Who have you met, watched or heard from?', help: 'Interviews, watching people use what exists, support calls, data. Without it, the persona is an assumption to test.', stretch: 'Who have you met who is like this?', color: '#2F6F9F' } },
  { key: 'quote', coach: { tag: 'QUOTE', question: 'What might they say?', help: 'A short line in their own voice that captures their attitude.', stretch: 'Would they say this out loud, or only think it?', color: '#6B5FCC' } },
];

export const FIELD_LABELS: Record<PersonaField, string> = {
  name: 'Name',
  role: 'Role',
  context: 'Context',
  goals: 'Goals',
  pains: 'Pains',
  behaviours: 'Behaviours',
  quote: 'Quote',
  evidence: 'Based on',
  image: 'Image',
};

export const PERSONA_STRETCH = 'Who have you met who is like this?';

/** Whether the persona rests on evidence or is still an assumption to test. */
export const personaBasis = (p: Pick<Persona, 'evidence'>): { label: string; hint: string } =>
  p.evidence.trim()
    ? { label: 'Based on evidence', hint: 'Check it again as you learn more.' }
    : { label: 'Assumed', hint: 'Say what it is based on, or treat it as a guess to test.' };

export const emptyPersona = (): Persona => ({ name: '', role: '', context: '', goals: '', pains: '', behaviours: '', quote: '', evidence: '', image: '' });

/** The parent in the theme park example: the actor of the Journey Map's example, whose journey
 *  seeds the Story Map's example. One family, followed from persona to backlog. */
export const examplePersona = (): Persona => ({
  name: 'Sam, parent of two young children',
  role: 'Parent of two children, aged 4 and 7, planning a family day out',
  context: 'Plans in the evenings on a phone, around work and bedtimes, with one budget for the month',
  goals: 'Give the children a day they remember, at a price known before they set off',
  pains: 'Hidden costs, queues at the gate, rides the youngest is too small for, nowhere to eat at lunchtime',
  behaviours: 'Reads reviews from other parents; books ahead when it saves money; packs snacks just in case',
  quote: 'I just want to know what it costs, and that we will not spend half the day queuing.',
  evidence: 'Six parents interviewed at the gate one Saturday in August; the questions families ask the ticket desk most; reviews from other parents.',
  image: '',
});

export const parsePersona = (raw: unknown): Persona | null => {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  return {
    name: String(o.name ?? ''),
    role: String(o.role ?? ''),
    context: String(o.context ?? ''),
    goals: String(o.goals ?? ''),
    pains: String(o.pains ?? ''),
    behaviours: String(o.behaviours ?? ''),
    quote: String(o.quote ?? ''),
    evidence: String(o.evidence ?? ''),
    image: String(o.image ?? ''),
  };
};
