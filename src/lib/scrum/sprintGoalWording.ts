// The Sprint Goal wizard's rewording, shared by both Scrum games (3 December 2026). Lifted whole out
// of the zoo game, where it was asked for while playing it: "to support learning can the wizard
// reword a goal for a learner and not just write it?" Writing it for them does the one piece of
// thinking Sprint Planning's first topic exists to teach. Rewording what they wrote is the opposite
// move: their idea survives, and the game says what a Goal needs that their sentence did not have.
//
// Two things are corrected, because they are the two mistakes people actually make:
//   - A list of work instead of one outcome. Everything after the first goal is dropped.
//   - Naming the work. That is the commonest one; a Goal is what the work is FOR. The outcome comes
//     from the game, so it says something true about this Sprint.
//
// Outcome first (Al, 7 December 2026: "Make outcomes the default goal format in both games"). A Goal
// that names the work comes back as "Our goal is that [outcome]: we will [their work]", so the part
// the Review judges leads and their words survive as how they mean to get there. It used to be
// "Our goal is to [work] so that [outcome]", which still opened with the work.
// Deterministic: no model call, so the same words always come back.

export const GOAL_WHY = /\b(so that|so they|so we|so visitors|so families|so people|so customers|so the crew|so mission control|so the business|so everyone|in order to)\b/i;
export const GOAL_FLUFF = /^(our goal is to|our goal is|the goal is to|the goal is|goal:|we want to|we will|we are going to|i want to|to)\s+/i;
export const GOAL_SPLIT = /\.\s+|;\s*|\s+and also\s+|\s*\n+\s*/i;
/** Openings that already carry their own determiner, so no article is put in front of them. */
export const GOAL_DETERMINED = /^(a|an|the|some|somewhere|something|more|our|my|your|all|every|each|both|two|three|four|five|enough|better|lots|plenty|many|several|loads|no|nothing|everything)\b/i;
/** Verbs that already say "deliver", so the rewording does not say it twice. */
export const GOAL_VERB = /^(build|open|make|create|add|deliver|finish|complete|launch|install|put|get|give|lay|run|set up|stock|fill|show|bring|book|browse|cancel|pay|manage|reschedule|send|remind|let|help|enable|allow|support|test|integrate|connect|dock|land|fly|reach|load|fit|fire|prove|wire|mount|stream|record|schedule|fix|move|join|write|design|ship|release|publish|train|prepare|improve|reduce|increase|speed up|simplify|redesign|automate|upgrade|replace|remove|check|measure|try|prototype|demonstrate|protect|secure|keep|feed|power|link|hook up|clear|plant)\b/i;


/** Reword a Sprint Goal. `value` is the "so that" clause for this Sprint, or empty when the game
 *  cannot tell what the Goal gives anyone (it then asks rather than inventing one); `audience` is
 *  who the product is for, as the note names them ("visitors", "customers"). */
export function rewordGoal(theirs: string, value: string, audience = 'visitors', fallback?: string): { goal: string; note: string } {
  const said = theirs.trim().replace(/\s+/g, ' ');
  if (!said) return { goal: fallback ?? '', note: '' };
  const first = said.split(GOAL_SPLIT)[0].trim().replace(/[,\s]+$/, '');
  const trimmed = first.length < said.replace(/\.$/, '').length;
  const core = first.replace(GOAL_FLUFF, '').trim();
  const already = GOAL_WHY.test(core);
  const lowered = /^[A-Z][a-z]/.test(core) ? core.charAt(0).toLowerCase() + core.slice(1) : core;
  // "Be able to browse slots" is a capability, not the name of a piece of work: it came back as
  // "deliver the be able to browse slots". It says who can do what, so it gets its "who".
  const lower = lowered.replace(/^(be|being) able to\s+/i, `enable ${audience} to `);
  const bare = !GOAL_VERB.test(lower) && !GOAL_DETERMINED.test(lower);
  const stem = GOAL_VERB.test(lower) ? lower : `deliver ${bare ? 'the ' : ''}${lower}`;
  // Already an outcome ("that the crew can live and work aboard"): keep it as it is, with no work named.
  // Written as what someone can do ("customers can book a slot"): already an outcome, so it is kept
  // and only given its opening.
  const saysWhoCan = !GOAL_VERB.test(lower) && /^(\w+\s){1,3}(can|could|will|are able to|is able to|get to)\b/i.test(lower);
  const outcome = /^that\s/i.test(lower) || saysWhoCan;
  const why = value.trim();
  // Their own "so that" is turned round, so the outcome they wrote leads too.
  const theirWhy = /^(.+?),?\s+so that\s+(.+)$/i.exec(lower);
  const stemOf = (work: string) => (GOAL_VERB.test(work) ? work : `deliver ${!GOAL_DETERMINED.test(work) ? 'the ' : ''}${work}`);
  const goal = outcome ? `Our goal is ${saysWhoCan ? 'that ' : ''}${lower}`
    : theirWhy ? `Our goal is that ${theirWhy[2]}: we will ${stemOf(theirWhy[1])}`
    : already || !why ? `Our goal is to ${stem}` : `Our goal is that ${why}: we will ${stem}`;
  const notes: string[] = [];
  if (trimmed) notes.push('A Sprint Goal is one thing the whole team can commit to, so I kept the first of yours and left the rest for the Sprint Backlog.');
  if (!already && !outcome && why) notes.push('You named the work. A Goal names what the work is FOR, so I put that first and kept your words as how you will get there. The outcome is the part the Review can judge.');
  if (theirWhy) notes.push('That was already a Goal, with its outcome after "so that". I moved the outcome to the front, because it is what the team commits to; the work is how.');
  if (!already && !outcome && !why) notes.push(`A Goal says what the Sprint gives ${audience}. Say what changes for them, as "${audience} can...": that is the part the Review can judge.`);
  if (!notes.length) notes.push(`That was already a Goal: one outcome, and what it gives ${audience}. I have only tidied the opening so it reads as one sentence to agree to.`);
  return { goal, note: notes.join(' ') };
}
