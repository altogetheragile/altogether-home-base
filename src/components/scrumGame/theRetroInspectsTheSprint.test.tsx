import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import * as E from './engine';
import { initialScrumState, RETRO_IMPROVEMENTS } from './config';
import { retroQuestions, costBySize, sizesThatAgree } from './retro';
import { Terms } from './Terms';
import { outsideTheZoo } from '@/components/zooGame/glossary';
import type { ScrumState, Story } from './types';

// Three things lifted from the zoo game (3 December 2026): the glossary on the game's words, a
// Retrospective that asks about the Sprint the team just had, and what each size actually cost.

const sprinting = (): ScrumState => {
  const s = initialScrumState();
  const ready = E.availableStories(s).filter((x) => x.estimated).slice(0, 2).map((x) => x.id);
  const first = s.team[0].id, second = s.team[1].id;
  const planned = E.planSprint(s, 'Our goal is that customers can book with confidence', ready, s.sprintLength, ready);
  return E.assignDev(E.assignDev(planned, first, ready[0]), second, ready[0]);
};

const done = (id: string, points: number, developerDays: number, daysInDoing = 2): Story => ({
  id, title: id, points, estimated: true, trueEffort: points, value: 1, status: 'done', sprintNumber: 1,
  effortRemaining: 0, developerDays, daysInDoing,
});

describe('the Retrospective inspects the Sprint the team just had', () => {
  it('asks three questions, and the last is always how the team worked together', () => {
    const qs = retroQuestions(initialScrumState());
    expect(qs).toHaveLength(3);
    expect(qs[2].id).toBe('together');
  });

  it('asks about a missed Goal and an over-forecast, and points at improvements the team can choose', () => {
    const s = sprinting();
    const missed: ScrumState = { ...s, velocity: [5], currentSprint: { ...s.currentSprint!, forecastPoints: 20, goalMet: false } };
    const qs = retroQuestions(missed);
    expect(qs.map((q) => q.id)).toEqual(['goal-missed', 'over-forecast', 'together']);
    expect(qs[1].text).toMatch(/forecast 20 points and finished 5/);
    for (const q of qs) if (q.suggests) expect(RETRO_IMPROVEMENTS).toContain(q.suggests);
  });

  it('asks about impediments left to cost the whole day, and offers dealing with them', () => {
    const s = sprinting();
    const qs = retroQuestions({ ...s, currentSprint: { ...s.currentSprint!, impedimentsIgnored: 3 } });
    const q = qs.find((x) => x.id === 'impediments')!;
    expect(q.suggests).toMatch(/impediment/i);
    expect(RETRO_IMPROVEMENTS).toContain(q.suggests);
  });
});

describe('what each size actually cost', () => {
  it('records Developer-days and days in Doing as the work happens', () => {
    const s = E.runSprintDay(sprinting());
    const id = s.currentSprint!.committedStoryIds[0];
    const item = s.productBacklog.find((x) => x.id === id)!;
    expect(item.daysInDoing).toBe(1);
    expect(item.developerDays).toBe(2);
  });

  it('groups finished work by size, and takes the middle item rather than the average', () => {
    const s = { ...initialScrumState(), productBacklog: [done('a', 3, 2), done('b', 3, 3), done('c', 3, 9), done('d', 8, 6)] };
    expect(costBySize(s)).toEqual([
      { points: 3, items: 3, developerDays: 3, daysInDoing: 2 },
      { points: 8, items: 1, developerDays: 6, daysInDoing: 2 },
    ]);
  });

  it('says when two sizes cost the same, and never changes a size', () => {
    const items = [done('a', 3, 4), done('b', 3, 4), done('c', 8, 5), done('d', 8, 5)];
    const s = { ...initialScrumState(), productBacklog: items };
    expect(sizesThatAgree(s)?.map((r) => r.points)).toEqual([3, 8]);
    expect(s.productBacklog.map((x) => x.points)).toEqual([3, 3, 8, 8]);
  });
});

describe('the zoo game’s glossary on the Scrum game’s words', () => {
  it('defines a Scrum term a press away', () => {
    render(<p><Terms text="Agree the Sprint Goal with the Product Owner." /></p>);
    fireEvent.click(screen.getByRole('button', { name: /Sprint Goal: what it means/ }));
    expect(screen.getByText(/the single objective for the Sprint/)).toBeInTheDocument();
  });

  it('leaves out what is only true in the zoo', () => {
    const text = JSON.stringify(outsideTheZoo());
    expect(text).not.toMatch(/\bzoo\b|Priya|\bpark\b|visitors/i);
    expect(outsideTheZoo().find((e) => e.id === 'stakeholder')!.definition).toMatch(/^Someone outside the Scrum Team/);
  });
});

describe('a paragraph stays readable', () => {
  it('marks at most three terms in one paragraph', () => {
    render(<p><Terms text="The Scrum Team shows the Increment to stakeholders, against the Product Goal, the Product Backlog and the Definition of Done." /></p>);
    expect(screen.getAllByRole('button', { name: /what it means/ })).toHaveLength(3);
  });
});
