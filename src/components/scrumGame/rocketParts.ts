import type { Story } from './types';

/** An outcome that adds more than one part. "The crew comes home safely" needs a heat shield low
 *  down and a parachute pack near the top; split, each half adds its own. */
export const PART_SETS: Record<string, string[]> = { reentry: ['heatShield', 'parachutes'] };

/** Short names for the labels beside the rocket; the full title is in each part's tooltip. */
export const LABEL: Record<string, string> = {
  engine: 'Main engine', fuel: 'Fuel system', heatShield: 'Heat shield', parachutes: 'Parachutes', power: 'Solar power',
  lifeSupport: 'Life support', comms: 'Comms array', telemetry: 'Telemetry', guidance: 'Guidance',
  flightComputer: 'Computer', payload: 'Payload', docking: 'Docking', abort: 'Abort tower',
};

/** The parts an item adds to the rocket, by name ("Heat shield", "Parachutes"); empty for a theme
 *  drawn as a journey. */
export const partNames = (s: Story): string[] =>
  (PART_SETS[s.visualKey ?? ''] ?? [s.visualKey ?? '']).map((k) => LABEL[k]).filter((x): x is string => !!x);
