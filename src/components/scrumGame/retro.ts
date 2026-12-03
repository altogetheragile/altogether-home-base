import type { ScrumState, Story } from './types';
import { RETRO_IMPROVEMENTS } from './config';

// ============= The Retrospective's inputs =============
//
// Lifted from the zoo game (3 December 2026): its questions come from what actually happened in the
// Sprint, and "How well did we work together" is always one of them, because the Guide's first
// inspection targets are individuals and interactions. Without it a Retrospective quietly becomes a
// delivery post-mortem. The rules are rewritten for this game's state; the zoo's screen is not used.
//
// What the sizes cost is the zoo's whatItCost.ts, measured in this game's terms. It is kept for
// INSPECTION and nothing else. Feeding it back into the sizes would make velocity a tautology: a
// size derived from what the work took can never be wrong, which is the one thing a forecast is for.
// So the game measures, and the Scrum Team decides.

export interface RetroQuestion {
  id: string;
  text: string;
  /** The improvement this question points at, if one of the offered ones fits. A pointer, never a
   *  pre-selection: choosing is the team's. */
  suggests?: string;
}

const [WIP, FORECAST] = RETRO_IMPROVEMENTS;
const IMPEDIMENTS = RETRO_IMPROVEMENTS.find((x) => /impediment/i.test(x));

/** What each size cost, across everything this team has finished. */
export interface SizeCost {
  points: number;
  items: number;
  /** The middle item, not the average: one item that stalled drags a mean about and says nothing
   *  about the rest. */
  developerDays: number;
  daysInDoing: number;
}

const middle = (ns: number[]): number => {
  const s = [...ns].sort((a, b) => a - b);
  const m = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  return Math.round(m * 10) / 10;
};

export function costBySize(state: ScrumState): SizeCost[] {
  const done = state.productBacklog.filter((s) => s.status === 'done' && (s.developerDays ?? 0) > 0 && s.points > 0);
  const by = new Map<number, Story[]>();
  for (const s of done) by.set(s.points, [...(by.get(s.points) ?? []), s]);
  return [...by.entries()]
    .map(([points, items]) => ({
      points,
      items: items.length,
      developerDays: middle(items.map((s) => s.developerDays ?? 0)),
      daysInDoing: middle(items.map((s) => s.daysInDoing ?? 0)),
    }))
    .sort((a, z) => a.points - z.points);
}

/** Two sizes that cost the same are not two sizes. Only pairs worth raising: a size at least twice
 *  the other, two finished items of each, that did not take even half as much effort again. */
export function sizesThatAgree(state: ScrumState): [SizeCost, SizeCost] | null {
  const rows = costBySize(state).filter((r) => r.items >= 2);
  for (let i = 0; i < rows.length; i += 1) {
    for (let j = i + 1; j < rows.length; j += 1) {
      const small = rows[i], big = rows[j];
      if (big.points >= small.points * 2 && big.developerDays < small.developerDays * 1.5) return [small, big];
    }
  }
  return null;
}

/** Three questions for the Retrospective: up to two from what happened this Sprint (then standing
 *  ones), and always how the team worked together. */
export function retroQuestions(state: ScrumState): RetroQuestion[] {
  const sprint = state.currentSprint;
  const fromThisSprint: RetroQuestion[] = [];
  if (sprint) {
    const forecast = sprint.forecastPoints ?? 0;
    const delivered = state.velocity[state.velocity.length - 1] ?? 0;
    if (sprint.goalMet === false) {
      fromThisSprint.push({ id: 'goal-missed', suggests: WIP,
        text: 'The Sprint Goal was not met. What got in the way of the outcome, rather than of any one item?' });
    }
    if (forecast > 0 && delivered < forecast * 0.8) {
      fromThisSprint.push({ id: 'over-forecast', suggests: FORECAST,
        text: `We forecast ${forecast} points and finished ${delivered}. What was the forecast based on?` });
    }
    if (sprint.impedimentsIgnored >= 2) {
      fromThisSprint.push({ id: 'impediments', suggests: IMPEDIMENTS,
        text: `An impediment cost the team its whole day ${sprint.impedimentsIgnored} times. Who saw it first, and why did it stay?` });
    }
    const agree = sizesThatAgree(state);
    if (agree) {
      fromThisSprint.push({ id: 'sizes',
        text: `Our ${agree[1].points}s took about as much work as our ${agree[0].points}s. Are they really different sizes?` });
    }
    if (forecast > 0 && delivered > forecast) {
      fromThisSprint.push({ id: 'under-forecast',
        text: 'We finished more than we forecast. Was there room for a bolder Sprint Goal?' });
    }
  }
  const general: RetroQuestion[] = [
    { id: 'helped', text: 'What helped us most this Sprint, and how do we keep it?' },
    { id: 'dod', text: 'Did the Definition of Done hold, or did anything feel finished that was not?' },
  ];
  const together: RetroQuestion = { id: 'together',
    text: 'How well did we work together: the Developers, the Product Owner and the Scrum Master?' };
  return [...fromThisSprint, ...general].slice(0, 2).concat(together);
}
