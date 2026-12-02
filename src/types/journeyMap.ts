import { colors } from '@/theme/colors';
// Journey Map Studio (see VISION_TO_VALUE.md 6.12). The Scope stage, anchored to one persona.
//
// Laid out the way the Nielsen Norman Group describes a journey map (agreed with Al, 2 December
// 2026), so that it can seed a User Story Map in Jeff Patton's structure. NN/g's five elements
// ("Journey Mapping 101", https://www.nngroup.com/articles/journey-mapping-101/, read 2 December
// 2026), and where each sits here:
//
//   Actor                               the persona
//   Scenario and expectations           scenario, expectations
//   Journey phases                      stages, each named as something the user does ("Plan the visit")
//   Actions, mindsets and emotions      actions (one each), thinking, feeling
//   Opportunities                       opportunities
//
// Pains are ours, not one of NN/g's elements: they are what most teams write first, and the
// story map seed turns each into a prompt.
//
// Seeding a story map: stages become activities, actions become user tasks, opportunities become
// details. A journey map usually shows today and a story map the future, so the team rewrites what
// it seeds. Pains and opportunities also promote to the backlog as story candidates, with provenance.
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
/** Where the layout comes from, for the page to cite. */
export const NNG_JOURNEY_MAPPING = { title: 'Journey Mapping 101', url: 'https://www.nngroup.com/articles/journey-mapping-101/' } as const;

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

/** A family's day at the theme park: the same park as the Story Map's example (slide 23), so
 *  "Start a Story Map" turns this journey into that map's backbone and user tasks. */
export const exampleJourneyMap = (): JourneyMap => ({
  personaName: 'Sam, parent of two young children',
  scenario: 'A day out at the theme park the children will remember, without queues or surprises at the gate.',
  expectations: 'Know the price before they set off, get in quickly, and find food the children will eat.',
  stages: [
    stage('Plan the visit', ['Research & discover the park', 'Purchase tickets & passes'], {
      thinking: 'Is it worth the money for a family of four? Which day is quietest?',
      feeling: 'Excited, but wary of the cost.',
      pains: 'Prices are hard to compare between tickets and packages. Tickets can only be bought at the gate.',
      opportunities: 'Let them buy tickets online before they come. Send the ticket to their phone.',
    }),
    stage('Arrive at park', ['Park & Ride', 'Verify ticket & enter'], {
      thinking: 'Where do we park, and how far is the gate with a pushchair?',
      feeling: 'Impatient; the children are restless after the drive.',
      pains: 'A long queue at the gate to pay.',
      opportunities: 'Scan a phone ticket at the gate.',
    }),
    stage('Experience attractions', ['Choose and ride attractions', 'Attend shows & parades'], {
      thinking: 'Which rides can the little one go on? When is the parade?',
      feeling: 'Delighted when the children are; worn out by the waiting.',
      pains: 'Some rides have height limits they only find out about in the queue.',
      opportunities: 'Show the height limit before they queue. Show the parade times on the map.',
    }),
    stage('Dine & Shop', ['Find & reserve restaurants', 'Visit gift shop'], {
      thinking: 'Will there be anything the children will eat?',
      feeling: 'Relieved to sit down.',
      pains: 'Every restaurant is full at one o\'clock.',
      opportunities: 'Let them find somewhere to eat with space now.',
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
