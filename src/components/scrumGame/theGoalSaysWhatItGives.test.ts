import { describe, it, expect } from 'vitest';
import { rewordGoal } from '@/lib/scrum/sprintGoalWording';
import { goalValue } from './engine';
import { initialScrumState } from './config';

// Al, 3 December 2026: the wizard turned "Be able to browse slots and make a booking" into "Our goal
// is to deliver the be able to browse slots and make a booking so that we move closer to the Product
// Goal". The end was too generic: it should say what the Sprint gives the stakeholders.

const booking = initialScrumState('booking');
const orbit = initialScrumState('mission');
const reword = (s: typeof booking, goal: string) => rewordGoal(goal, goalValue(s, goal), 'customers');

describe('the Sprint Goal says what it gives the stakeholders', () => {
  it('rewords Al’s Goal into a capability and the value it gives', () => {
    expect(reword(booking, 'Be able to browse slots and make a booking').goal)
      .toBe('Our goal is that customers can book with confidence: we will enable customers to browse slots and make a booking');
  });

  it('takes the value from the items the Goal talks about', () => {
    expect(goalValue(booking, 'Let people cancel or reschedule')).toBe('customers can manage their own bookings');
    expect(goalValue(orbit, 'The crew can talk to the ground all the way up')).toBe('the ground can stay in contact');
    expect(goalValue(orbit, 'Prove the engine on the test stand')).toBe('the vehicle can reach orbit');
    expect(goalValue(orbit, 'Finish the flight computer (1)')).toBe('the vehicle can fly itself accurately');
  });

  it('never writes "we move closer to the Product Goal": with nothing to go on it asks the team', () => {
    expect(goalValue(booking, 'Make the team happier')).toBe('');
    const out = reword(booking, 'Make the team happier');
    expect(out.goal).toBe('Our goal is to make the team happier');
    expect(out.goal).not.toMatch(/Product Goal/);
    expect(out.note).toMatch(/Say what changes for them/);
  });
});
