import { colors } from '@/theme/colors';
// Journey Map Studio (see VISION_TO_VALUE.md 6.12). The Scope stage, anchored to one persona.
//
// Laid out the way the Nielsen Norman Group describes a journey map (agreed with Al, 2 December
// 2026), so that it can seed a User Story Map in Jeff Patton's structure:
//
//   LENS        persona, scenario (what they are trying to do) and expectations
//   EXPERIENCE  stages across the top, each named as something the user does ("Plan the visit");
//               under each: actions (one per line), thinking, feeling
//   INSIGHTS    pains and opportunities
//
// Seeding a story map: stages become activities, actions become user tasks, opportunities become
// details. A journey map usually shows today and a story map the future, so the team rewrites what
// it seeds. Pains and opportunities also promote to the backlog as story candidates, with provenance.
// The points about the NN/g layout come from knowledge of their articles, not a fresh reading.
// KB slug: journey-mapping. Standing stretch: "Which stage do we not actually have evidence for?"

/** A thing the persona does at a stage. One action is one card on a story map. */
export interface JourneyAction {
  id: string;
  text: string;
}

export type JourneyTextKey = 'thinking' | 'feeling' | 'pains' | 'opportunities';
export type JourneyRowKey = 'actions' | JourneyTextKey;

export interface JourneyRowMeta {
  key: JourneyRowKey;
  label: string;
  question: string; // the open coaching question for this row
  color: string;    // brand-aligned accent
  promotable?: boolean; // pains and opportunities can be sent to the backlog
}

export const JOURNEY_ROWS: JourneyRowMeta[] = [
  { key: 'actions', label: 'Actions', question: 'What does this persona do at this stage? One action each.', color: colors.deepTeal },
  { key: 'thinking', label: 'Thinking', question: 'What is going through their mind here?', color: '#1A9090' },
  { key: 'feeling', label: 'Feeling', question: 'How do they feel at this point, and why?', color: '#3F8080' },
  { key: 'pains', label: 'Pains', question: 'What gets in their way or frustrates them here?', color: '#C2603A', promotable: true },
  { key: 'opportunities', label: 'Opportunities', question: 'What could we do here that would actually help?', color: '#E08A4E', promotable: true },
];

export const JOURNEY_STRETCH = 'Which stage do we not actually have evidence for?';

/** What a stage is called: something the user does, because it becomes a story map activity. */
export const STAGE_QUESTION = 'What is the persona doing at this stage, in their words? "Plan the visit", not "Planning".';

export const LENS = {
  scenario: { label: 'Scenario', question: 'What is this persona trying to do, start to finish?' },
  expectations: { label: 'Expectations', question: 'What do they expect it to be like?' },
} as const;

export interface JourneyStage {
  id: string;
  /** Something the user does: "Plan the visit". */
  name: string;
  actions: JourneyAction[];
  thinking: string;
  feeling: string;
  pains: string;
  opportunities: string;
}

export interface JourneyMap {
  /** The persona this journey belongs to (name shown; ref links to a persona artifact when known). */
  personaName: string;
  personaRef?: string;
  /** What the persona is trying to do: the journey's lens. */
  scenario: string;
  expectations: string;
  stages: JourneyStage[];
}

const newId = () => crypto.randomUUID();

export const newJourneyAction = (text = ''): JourneyAction => ({ id: newId(), text });

export const newJourneyStage = (name = ''): JourneyStage => ({
  id: newId(),
  name,
  actions: [newJourneyAction()],
  thinking: '',
  feeling: '',
  pains: '',
  opportunities: '',
});

export const emptyJourneyMap = (): JourneyMap => ({ personaName: '', scenario: '', expectations: '', stages: [newJourneyStage()] });

/** One action per line: what a pasted or coached block of text becomes. */
export const actionsFromText = (text: string): JourneyAction[] =>
  text.split(/\r?\n/).map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean).map((t) => newJourneyAction(t));

const stage = (name: string, actions: string[], rest: Omit<JourneyStage, 'id' | 'name' | 'actions'>): JourneyStage => ({
  id: newId(), name, actions: actions.map((a) => newJourneyAction(a)), ...rest,
});

export const exampleJourneyMap = (): JourneyMap => ({
  personaName: 'Priya, the time-poor product lead',
  scenario: 'Show her stakeholders whether the work is paying off, without building another spreadsheet.',
  expectations: 'Quick to start, keeps her own words, and one view from intent to evidence.',
  stages: [
    stage('Find a tool', [
      'Skims a recommendation between meetings, on her phone',
      'Looks for a worked example',
      'Decides whether it is worth trying',
    ], {
      thinking: 'Is this another thing to learn, or will it actually show me whether the work is paying off?',
      feeling: 'Sceptical but hopeful; short on patience.',
      pains: 'Most tools start with setup, not with her question. She cannot tell at a glance what it is for.',
      opportunities: 'Lead with the outcome, not the form. Show a worked example in her language.',
    }),
    stage('Try it on a real goal', [
      'Captures one real goal',
      'Connects it to the work in delivery',
      'Shares the draft with her team',
    ], {
      thinking: 'If this drifts from reality like my spreadsheets, I am out.',
      feeling: 'Cautiously invested once something of hers appears on screen.',
      pains: 'Re-typing the same thing across tools. Losing her own words to a generated draft.',
      opportunities: 'Reflect her words back as the draft. Carry one artifact into the next without retyping.',
    }),
    stage('Check progress', [
      'Comes back to see whether any number moved',
      'Shows her stakeholders in two minutes',
    ], {
      thinking: 'Can I show my stakeholders this in two minutes?',
      feeling: 'Reassured when the thread from intent to evidence is visible on one screen.',
      pains: 'No single place that shows outcome, not just output.',
      opportunities: 'A one-page view: intent at the top, indicator readings at the bottom, connected.',
    }),
  ],
});

/** Reads a saved journey, including the shape before actions: the old "doing" text becomes one
 *  action per line, so nothing a team wrote is dropped. */
export const parseJourneyMap = (raw: unknown): JourneyMap | null => {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const stages: JourneyStage[] = Array.isArray(o.stages)
    ? o.stages.map((s) => {
        const x = (s ?? {}) as Record<string, unknown>;
        const actions = Array.isArray(x.actions)
          ? (x.actions as unknown[]).map((a) => {
              const r = (a ?? {}) as Record<string, unknown>;
              return { id: typeof r.id === 'string' && r.id ? r.id : newId(), text: String(r.text ?? '') };
            })
          : actionsFromText(String(x.doing ?? ''));
        return {
          id: typeof x.id === 'string' ? x.id : newId(),
          name: String(x.name ?? ''),
          actions: actions.length > 0 ? actions : [newJourneyAction()],
          thinking: String(x.thinking ?? ''),
          feeling: String(x.feeling ?? ''),
          pains: String(x.pains ?? ''),
          opportunities: String(x.opportunities ?? ''),
        };
      })
    : [];
  return {
    personaName: String(o.personaName ?? ''),
    personaRef: typeof o.personaRef === 'string' ? o.personaRef : undefined,
    scenario: String(o.scenario ?? ''),
    expectations: String(o.expectations ?? ''),
    stages: stages.length > 0 ? stages : [newJourneyStage()],
  };
};

export const journeyHasContent = (j: JourneyMap): boolean =>
  j.personaName.trim() !== '' || j.scenario.trim() !== '' || j.expectations.trim() !== '' ||
  j.stages.some((s) => s.name.trim() !== '' || s.actions.some((a) => a.text.trim()) || s.thinking || s.feeling || s.pains || s.opportunities);
