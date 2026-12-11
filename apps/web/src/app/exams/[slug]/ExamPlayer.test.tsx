import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { ExamPlayer, type ExamForPlayer } from './ExamPlayer';

// The question bank, in the order it was written. Supabase is mocked so nothing hits the network;
// the player always gets these rows back, in this order, and what it does with them is the subject.
/** A matching part: several rows sharing one screen and one set of options. */
const MATCH = Array.from({ length: 3 }, (_, i) => ({
  id: `m${i + 1}`, area: 'A', question_number: 1, part: 'A', item_type: 'match',
  part_instruction: 'For each action in Column 1, select the Principle in Column 2.',
  question_text: `Action ${i + 1}`, option_a: 'Focus on the Business Need', option_b: 'Deliver on Time',
  option_c: 'Collaborate', option_d: 'Never Compromise Quality',
  option_e: '', option_f: '', option_g: '', option_h: '',
  correct_answer: 'ABCD'[i], reference: `Row ${i + 1} reason. Ref 4.3.${i + 1}, A Principle.`,
  part_rationale: 'A Focus on the Business Need: the vision explained.\nD Never Compromise Quality: quality explained.',
  sort_order: i + 1,
}));

const BANK = Array.from({ length: 12 }, (_, i) => ({
  id: `q${i + 1}`, area: i < 8 ? 'Key Concepts' : 'Scrum Overview', question_number: i + 1, part: null, item_type: null, part_instruction: null,
  question_text: `Question ${i + 1}`, option_a: 'One', option_b: 'Two', option_c: 'Three', option_d: 'Four',
  option_e: '', option_f: '', option_g: '', option_h: '',
  correct_answer: 'A', reference: null, sort_order: i + 1,
}));

// How many questions the bank holds, which the player counts on mount - it is the difference
// between a paper that re-orders and one that also draws.
// Which bank comes back is decided by the exam id in the query, not by a flag the tests share.
// A shared flag made this file flaky: a request still in flight from a previous test could observe
// the next test's setting, and the failure looked like a broken feature rather than a broken mock.
const { bankSize, rpc } = vi.hoisted(() => ({ bankSize: { current: 12 }, rpc: { calls: [] as [string, Record<string, unknown>][] } }));
const MATCH_EXAM = 'exam-matching';
vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    from: () => ({
      select: (_cols: string, opts?: { head?: boolean }) => (opts?.head
        // the count query: .eq().eq() then awaited
        ? { eq: () => ({ eq: () => Promise.resolve({ count: bankSize.current }) }) }
        : { eq: (_c: string, id: string) => ({ eq: () => ({ order: () =>
            Promise.resolve({ data: id === MATCH_EXAM ? MATCH : BANK }) }) }) }),
      insert: vi.fn(),
    }),
    auth: { getUser: () => Promise.resolve({ data: { user: null } }) },
    rpc: (name: string, args: Record<string, unknown>) => { rpc.calls.push([name, args]); return Promise.resolve({ data: name === 'exam_sitting_start' ? 'sit-1' : null }); },
  }),
}));

const exam = (over: Record<string, unknown> = {}) => ({
  id: 'e1', slug: 'agilepm-foundation-paper-1', title: 'AgilePM3 Foundation - Paper 1',
  description: null, scenario: null, duration_minutes: 40, pass_mark: 25, total_questions: 12,
  shuffle: true, ...over,
} as unknown as ExamForPlayer);

/** The order the paper actually put the questions in. */
async function paperOrder(opts: { shuffled?: boolean; exam?: Record<string, unknown> } = {}) {
  render(<ExamPlayer exam={exam(opts.exam)} />);
  // The bank is counted on mount, so wait for that before reading or touching the default.
  // The bank is counted on mount, and the switch only appears on a paper whose order is free.
  await waitFor(() => expect(screen.getByRole('button', { name: /exam mode/i })).toBeTruthy());
  if (opts.shuffled) fireEvent.click(screen.getByLabelText(/shuffle the question order/i));
  fireEvent.click(screen.getByRole('button', { name: /exam mode/i }));
  await waitFor(() => expect(screen.getByText(/^Question \d+$/)).toBeTruthy());
  // Walk the paper by pressing Next, collecting the question text as it comes.
  const seen: string[] = [screen.getByText(/^Question \d+$/).textContent ?? ''];
  for (let i = 1; i < BANK.length; i += 1) {
    fireEvent.click(screen.getByRole('button', { name: /^next$/i }));
    seen.push(screen.getByText(/^Question \d+$/).textContent ?? '');
  }
  return seen;
}

const WRITTEN = BANK.map((q) => q.question_text);

beforeEach(() => { cleanup(); bankSize.current = 12; localStorage.clear(); rpc.calls = []; });

describe('the question order is a choice', () => {
  it('gives everybody the same paper unless somebody asks otherwise', async () => {
    // The whole point. A trainer sits a room down in front of the same paper, and "the answer to
    // question 7" has to mean the same thing to all of them. This used to shuffle every time with
    // no way to stop it: "if I get a group to sit the same exam they get the questions in a
    // different order".
    expect(await paperOrder()).toEqual(WRITTEN);
  });

  it('offers the shuffle, and honours it when it is turned on', async () => {
    // Re-ordering is still a real thing to want - for a re-sit, or to practise without learning the
    // order - so it is still here. It is asked for now rather than assumed.
    render(<ExamPlayer exam={exam()} />);
    await waitFor(() => expect(screen.getByLabelText(/shuffle the question order/i)).toBeTruthy());
    cleanup();

    // Shuffled, over several sittings, the paper does not always come back in the written order.
    //
    // Three sittings, not six. A shuffle landing exactly on the written order is one in 12
    // factorial - about one in 479 million - so a single sitting already makes a chance failure
    // negligible, and six were six times the cost of a guarantee one had. What the repeats are
    // actually worth is the second assertion: the same twelve questions come back every time,
    // however they are ordered.
    //
    // It matters because this was the slowest test in the suite and ran within a few percent of
    // the default timeout: 1.9s here, 5.19s on a CI runner against a 5s limit. It failed on a
    // branch that touched none of this.
    const runs = [] as string[][];
    for (let i = 0; i < 3; i += 1) { cleanup(); runs.push(await paperOrder({ shuffled: true })); }
    expect(runs.some((r) => r.join() !== WRITTEN.join()), 'shuffling changed nothing').toBe(true);
    // ...and whatever the order, it is the same twelve questions.
    for (const r of runs) expect([...r].sort()).toEqual([...WRITTEN].sort());
  }, 20000);

  it('does not offer it on a paper whose order carries meaning', () => {
    // A scenario paper's items build on one another, so jumbling them is not an option, it is a
    // fault. The scenario itself is what says so.
    render(<ExamPlayer exam={exam({ scenario: 'Harbour Quarter Regeneration...' })} />);
    expect(screen.queryByLabelText(/shuffle the question order/i),
      'a scenario paper is offered a shuffle that would break it').toBeNull();
  });

  it('is not offered on a paper that draws from a POOL, because that is not just an order', async () => {
    // The one a blanket toggle would have broken, silently. The Scrum Master paper asks 40 of 131,
    // so shuffling does not merely re-order it - it decides WHICH forty. Its own description says
    // so: "the questions are selected from a larger pool and change each time the exam is taken."
    // Offering to switch that off would be offering to turn it into a different exam.
    bankSize.current = 40;                       // a bank bigger than the paper
    render(<ExamPlayer exam={exam({ total_questions: 12 })} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /exam mode/i })).toBeTruthy());
    expect(screen.queryByLabelText(/shuffle the question order/i),
      'a pool paper is offered a switch that would turn it into a different exam').toBeNull();

    // ...and it still draws a fresh set, exactly as it did before any of this. Three sittings for
    // the same reason as the shuffle test above: a draw coming back in the written order is rarer
    // than one in 12 factorial, so the repeats buy nothing a single one does not, and this was the
    // second slowest test in the suite.
    const runs: string[][] = [];
    for (let i = 0; i < 3; i += 1) { cleanup(); runs.push(await paperOrder({ exam: { total_questions: 12 } })); }
    expect(runs.some((r) => r.join() !== WRITTEN.join()), 'the pool paper stopped drawing').toBe(true);
  }, 20000);

  it('is offered where the paper IS its bank, which is the Foundation papers', async () => {
    // 50 of 50: shuffling changes nothing but the sequence, so the sequence is a free choice.
    bankSize.current = 12;
    render(<ExamPlayer exam={exam({ total_questions: 12 })} />);
    await waitFor(() => expect(screen.getByLabelText(/shuffle the question order/i)).toBeTruthy());
    expect((screen.getByLabelText(/shuffle the question order/i) as HTMLInputElement).checked).toBe(false);
  });
});

describe('an answer can be changed', () => {
  /** Start a sitting and hand back the option buttons for the question on screen. */
  async function sitting(mode: RegExp) {
    cleanup(); bankSize.current = 12;
    render(<ExamPlayer exam={exam()} />);
    await waitFor(() => expect(screen.getByRole('button', { name: mode })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: mode }));
    await waitFor(() => expect(screen.getByText('Question 1')).toBeTruthy());
    // The answer is given in a row of ovals under the question, as on the APMG screen, each named
    // for its letter.
    const opt = (letter: string) => screen.getByRole('button', { name: `Answer ${letter}` });
    return { opt, chosen: () => 'ABCD'.split('').filter((l) => opt(l).getAttribute('aria-pressed') === 'true') };
  }

  it('lets somebody in exam mode think again and pick a different one', async () => {
    // Exam mode took the first answer and froze it: every other option was dead on the click, with
    // nothing on screen to say why. Changing your mind is ordinary exam behaviour, and the real
    // paper allows it right up to the moment you hand it in.
    const { opt, chosen } = await sitting(/exam mode/i);
    fireEvent.click(opt('B'));
    expect(chosen(), 'the first answer did not take').toEqual(['B']);

    fireEvent.click(opt('C'));
    expect(chosen(), 'exam mode would not let the answer be changed').toEqual(['C']);

    // ...and still only one of them is held, rather than both.
    fireEvent.click(opt('A'));
    expect(chosen()).toEqual(['A']);
  });

  it('can still be cleared back to unanswered, and stays changed after moving away and back', async () => {
    // Leaving a question blank is a real answer in a negatively unmarked paper, and the count in
    // the top bar is what somebody navigates by, so it has to follow.
    const { opt, chosen } = await sitting(/exam mode/i);
    fireEvent.click(opt('B'));
    fireEvent.click(opt('B'));
    expect(chosen(), 'an answer could not be taken back').toEqual([]);
    expect(screen.getByText(/^0 answered$/)).toBeTruthy();

    fireEvent.click(opt('D'));
    fireEvent.click(screen.getByRole('button', { name: /^next$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^prev$/i }));
    expect(chosen(), 'the changed answer was lost on the way back').toEqual(['D']);
  });

  it('does not let practice mode change an answer once it has shown you the reason', async () => {
    // The one place the lock belongs. Practice reveals the answer the moment you commit, so
    // changing it afterwards is just marking your own work correct.
    const { opt, chosen } = await sitting(/practice mode/i);
    fireEvent.click(opt('B'));
    fireEvent.click(opt('C'));
    expect(chosen(), 'practice mode let the answer be changed after revealing it').toEqual(['B']);
  });
});

describe('practice mode explains a matching answer', () => {
  it('shows the reason for each row once it is answered, as it does for every other question type', async () => {
    // The dot turned green and that was the whole of the teaching. Every other kind of question
    // shows its reference in practice mode; a matching part showed nothing, so the parts of the
    // paper that teach by comparison taught the least.
    // Start from a clean DOM. The tests above render several times inside one test, and a root
    // left behind makes getBy throw on a duplicate, which surfaces here as a timeout and reads
    // like the feature is broken when it is not.
    cleanup();
    bankSize.current = 3;
    render(<ExamPlayer exam={exam({ id: MATCH_EXAM, total_questions: 3, scenario: 'A scenario.' })} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /practice mode/i })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /practice mode/i }));
    await waitFor(() => expect(screen.getByText('Action 1')).toBeTruthy());

    expect(document.body.textContent || '', 'the answer was explained before it was given').not.toContain('Row 1 reason');
    fireEvent.click(screen.getByLabelText('Row 1, option A'));
    // findBy, the canonical async query: it retries inside act until the row the click adds has
    // been flushed. An assertion on document.textContent inside waitFor passed locally and failed
    // in CI, which is the signature of a race rather than of a missing feature.
    expect(await screen.findByText(/Row 1 reason/), 'answering a row explained nothing').toBeTruthy();
    // ...and only for the row that was answered
    expect(document.body.textContent || '', 'an unanswered row gave its answer away').not.toContain('Row 2 reason');
  });
});

describe('a scenario paper keeps its order', () => {
  it('never re-orders a paper that has a scenario, whatever the per-exam flag says', async () => {
    // Its parts build on one another and on a shared scenario: part B assumes you have just read
    // part A. Shuffling those does not make a harder paper, it makes an incoherent one. The flag
    // was allowed to win, and a scenario paper with shuffle=true came back jumbled - found because
    // a matching test kept failing on a row that turned out to hold somebody else's question.
    for (let run = 0; run < 5; run += 1) {
      cleanup(); bankSize.current = 3;
      render(<ExamPlayer exam={exam({ id: MATCH_EXAM, total_questions: 3, scenario: 'A scenario.', shuffle: true })} />);
      await waitFor(() => expect(screen.getByRole('button', { name: /practice mode/i })).toBeTruthy());
      fireEvent.click(screen.getByRole('button', { name: /practice mode/i }));
      const rows = await screen.findAllByText(/^Action \d$/);
      expect(rows[0].textContent, 'a scenario paper came back jumbled').toBe('Action 1');
    }
  });
});

describe('a scenario paper says which question you are on', () => {
  it('numbers the part and names both columns of a matching question', async () => {
    // Vic, reviewing both Practitioner papers (December 2026): "where are the question numbers.
    // They are only shown in progress", and "where is Column 1". The instruction told people to
    // match Column 1 to Column 2, and the screen labelled neither.
    cleanup(); bankSize.current = 3;
    render(<ExamPlayer exam={exam({ id: MATCH_EXAM, total_questions: 3, scenario: 'A scenario.' })} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /exam mode/i })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /exam mode/i }));
    await screen.findByText('Action 1');
    expect(document.querySelector('[data-item-label]')?.textContent?.replace(/\s+/g, ' '), 'the question carried no number').toBe('Q1 Part A- 1 of 3');
    expect(screen.getByText('Column 1'), 'Column 1 was not labelled').toBeTruthy();
    expect(screen.getByText('Column 2'), 'Column 2 was not labelled').toBeTruthy();
  });
});

describe('practice mode explains every option in Column 2', () => {
  it('once the whole matching part is answered, and not before', async () => {
    // Vic asked for "a full set of rationale": each row explained its answer and one wrong option,
    // so somebody who chose another option never learned why not. Column 2 is explained once,
    // after the last row, so it cannot be read as a key while the part is still being answered.
    cleanup(); bankSize.current = 3;
    render(<ExamPlayer exam={exam({ id: MATCH_EXAM, total_questions: 3, scenario: 'A scenario.' })} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /practice mode/i })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /practice mode/i }));
    await screen.findByText('Action 1');
    fireEvent.click(screen.getByLabelText('Row 1, option A'));
    fireEvent.click(screen.getByText('Action 2'));
    fireEvent.click(screen.getByLabelText('Row 2, option B'));
    await screen.findByText(/Row 2 reason/);
    expect(document.querySelector('[data-column-2-explained]'), 'Column 2 was explained before the part was answered').toBeNull();
    fireEvent.click(screen.getByText('Action 3'));
    fireEvent.click(screen.getByLabelText('Row 3, option D'));
    expect((await screen.findByText(/quality explained/)).closest('[data-column-2-explained]'), 'Column 2 was never explained').toBeTruthy();
  });
});

describe('a matching question is laid out like the APMG screen', () => {
  it('shows Column 1 and Column 2 as two tables, and answers one row at a time', async () => {
    // Al, with a screenshot of the live APMG exam: "Can we make the matching question layout like
    // the APMG screen?" Two tables side by side, the current row marked, answered below them.
    cleanup(); bankSize.current = 3;
    render(<ExamPlayer exam={exam({ id: MATCH_EXAM, total_questions: 3, scenario: 'A scenario.' })} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /exam mode/i })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /exam mode/i }));
    await screen.findByText('Action 1');
    expect(document.querySelector('[data-column-1-table]')).toBeTruthy();
    expect(document.querySelector('[data-column-2-table]')?.textContent).toContain('Deliver on Time');
    expect(document.querySelector('[data-current]')?.getAttribute('data-row')).toBe('1');
    fireEvent.click(screen.getByLabelText('Row 1, option C'));
    expect(document.querySelector('[data-row="1"] [data-row-answer]')?.textContent, 'the row did not show its answer').toBe('C');
    fireEvent.click(screen.getByText('Action 2'));
    expect(document.querySelector('[data-current]')?.getAttribute('data-row'), 'clicking a row did not make it current').toBe('2');
    expect(screen.queryByLabelText('Row 1, option C'), 'the answer buttons did not follow the current row').toBeNull();
  });
});

describe('a scenario paper is sat on a screen like the APMG one', () => {
  it('has the parts across the top, Current Question and Scenario tabs, and the buttons in a bottom bar', async () => {
    // Al: "make it as close as possible but in my branding", with the APMG exam screen.
    cleanup(); bankSize.current = 3;
    render(<ExamPlayer exam={exam({ id: MATCH_EXAM, total_questions: 3, scenario: 'The Harbour Scenario.' })} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /exam mode/i })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /exam mode/i }));
    await screen.findByText('Action 1');
    expect(document.querySelector('[data-part-nav="1A"]')?.getAttribute('aria-current'), 'the current part was not marked').toBe('true');
    expect(document.querySelector('[data-timer]')?.textContent).toMatch(/^\d\d:\d\d:\d\d$/);
    expect(screen.getByRole('button', { name: /finish the exam/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^project scenario$/i }));
    expect(await screen.findByText('The Harbour Scenario.')).toBeTruthy();
    expect(screen.queryByText('Action 1'), 'the scenario tab still showed the question').toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /current question/i }));
    expect(await screen.findByText('Action 1')).toBeTruthy();
  });
});

describe('a Foundation paper is sat on the APMG screen too', () => {
  it('numbers every question across the top and answers in a row of ovals', async () => {
    // Al, with screenshots of the APMG Foundation sample: "update the AgilePM foundation exams to
    // look like the APMG screens".
    cleanup(); bankSize.current = 12;
    render(<ExamPlayer exam={exam()} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /exam mode/i })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /exam mode/i }));
    await screen.findByText('Question 1');
    expect(document.querySelectorAll('[data-q-nav]').length, 'every question was not numbered').toBe(12);
    expect(document.querySelector('[data-item-label]')?.textContent).toBe('Q1 of 12');
    expect(screen.queryByRole('button', { name: /project scenario/i }), 'a paper with no scenario offered one').toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Answer C' }));
    expect(document.querySelector('[data-q-nav="1"]')?.getAttribute('aria-current')).toBe('true');
    fireEvent.click(document.querySelector('[data-q-nav="5"]') as HTMLElement);
    expect(document.querySelector('[data-item-label]')?.textContent, 'the number buttons did not move').toBe('Q5 of 12');
  });

  it('shows a flag in place of the number once a question is flagged, and Next Flag jumps between them', async () => {
    // Al, with the APMG screen: "when a user flags a question the number in the top series of
    // question numbers shows a flag. The user can then use the next flag button to jump between
    // flagged questions."
    cleanup(); bankSize.current = 12;
    render(<ExamPlayer exam={exam()} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /exam mode/i })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /exam mode/i }));
    await screen.findByText('Question 1');
    const nav = (n: number) => document.querySelector(`[data-q-nav="${n}"]`) as HTMLElement;
    fireEvent.click(nav(2));
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(nav(7));
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(nav(1));
    expect(nav(2).getAttribute('data-flagged'), 'a flagged question kept its plain number').toBe('true');
    expect(nav(2).textContent, 'the number still showed instead of a flag').toBe('');
    expect(nav(2).querySelector('svg'), 'no flag was drawn').toBeTruthy();
    expect(nav(3).textContent).toBe('3');
    const nextFlag = screen.getByRole('button', { name: /next flag/i });
    fireEvent.click(nextFlag);
    expect(document.querySelector('[data-item-label]')?.textContent).toBe('Q2 of 12');
    fireEvent.click(nextFlag);
    expect(document.querySelector('[data-item-label]')?.textContent).toBe('Q7 of 12');
    fireEvent.click(nextFlag);
    expect(document.querySelector('[data-item-label]')?.textContent, 'Next Flag did not wrap round').toBe('Q2 of 12');
  });
});

describe('a paper says which syllabus area each question is from', () => {
  // Al, December 2026: "Do we indicate the syllabus area on our papers?" We stored it and never
  // showed it. The real Practitioner paper opens each part with the area, question, part and marks.
  it('opens each part of a scenario paper with its area, question, part and marks', async () => {
    cleanup(); bankSize.current = 3;
    render(<ExamPlayer exam={exam({ id: MATCH_EXAM, total_questions: 3, scenario: 'A scenario.' })} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /exam mode/i })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /exam mode/i }));
    await screen.findByText('Action 1');
    const cells = Array.from(document.querySelectorAll('[data-part-area] td')).map((td) => td.textContent);
    expect(cells, 'the part did not name its syllabus area').toEqual(['A', '1', 'A', '3']);
  });

  it('scores each area on the results, and marks the ones under half to revise first', async () => {
    cleanup(); bankSize.current = 12;
    render(<ExamPlayer exam={exam({ shuffle: false })} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /exam mode/i })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /exam mode/i }));
    await screen.findByText('Question 1');
    fireEvent.click(screen.getByRole('button', { name: /finish the exam/i }));
    await waitFor(() => expect(document.querySelector('[data-area-scores]')).toBeTruthy());
    const rows = Array.from(document.querySelectorAll('[data-area-scores] li'));
    expect(rows.map((li) => li.getAttribute('data-area'))).toEqual(['Key Concepts', 'Scrum Overview']);
    expect(rows[0].textContent).toContain('0 / 8');
    expect(rows[1].textContent).toContain('0 / 4');
    expect(rows.every((li) => li.hasAttribute('data-weak')), 'an unanswered area was not flagged to revise').toBe(true);
  });
});

describe('a sitting survives a refresh', () => {
  // Al, December 2026: "If a learner accidentally refreshes the screen during an exam can they
  // retain their progress?" They could not. A remount is what a refresh looks like to the player.
  it('offers the sitting back with its answers, flags, place and clock', async () => {
    render(<ExamPlayer exam={exam({ shuffle: false })} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /exam mode/i })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /exam mode/i }));
    await screen.findByText('Question 1');
    fireEvent.click(screen.getByRole('button', { name: 'Answer C' }));
    fireEvent.click(screen.getByRole('button', { name: /^next$/i }));
    await screen.findByText('Question 2');

    cleanup();
    render(<ExamPlayer exam={exam({ shuffle: false })} />);
    const card = await waitFor(() => { const el = document.querySelector('[data-resume]'); expect(el, 'no resume offered after a refresh').toBeTruthy(); return el!; });
    expect(card.textContent).toContain('1 of 12 answered');
    fireEvent.click(screen.getByRole('button', { name: /^resume$/i }));
    await screen.findByText('Question 2');
    fireEvent.click(screen.getByRole('button', { name: /^prev$/i }));
    await screen.findByText('Question 1');
    expect(screen.getByRole('button', { name: 'Answer C' }).getAttribute('aria-pressed'), 'the answer was lost').toBe('true');
  });

  it('takes a sitting whose time ran out while away straight to the marks', async () => {
    localStorage.setItem('aa-exam-sitting:e1', JSON.stringify({ v: 1, version: '', mode: 'exam', ids: BANK.map((q) => q.id),
      answers: { 0: { selected: ['A'], flagged: false } }, currentIdx: 0, endsAt: Date.now() - 1000, savedAt: Date.now() - 5000 }));
    render(<ExamPlayer exam={exam({ shuffle: false })} />);
    await waitFor(() => expect(document.querySelector('[data-resume]')?.textContent).toMatch(/time ran out/i));
    fireEvent.click(screen.getByRole('button', { name: /^resume$/i }));
    await waitFor(() => expect(document.querySelector('[data-area-scores]'), 'it did not go to the marks').toBeTruthy());
    expect(localStorage.getItem('aa-exam-sitting:e1'), 'a marked sitting was still kept').toBeNull();
  });

  it('can be thrown away instead', async () => {
    localStorage.setItem('aa-exam-sitting:e1', JSON.stringify({ v: 1, version: '', mode: 'practice', ids: ['q1'], answers: {}, currentIdx: 0, endsAt: null, savedAt: Date.now() }));
    render(<ExamPlayer exam={exam()} />);
    await waitFor(() => expect(document.querySelector('[data-resume]')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /start again/i }));
    expect(document.querySelector('[data-resume]')).toBeNull();
    expect(localStorage.getItem('aa-exam-sitting:e1')).toBeNull();
  });
});

describe('Admin can see who is sitting a paper', () => {
  // Al, December 2026: "can I be told if people are currently doing the practitioner sample papers?"
  it('records an anonymous sitting when it starts, how far through it is, and the score at the end', async () => {
    render(<ExamPlayer exam={exam({ shuffle: false })} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /exam mode/i })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /exam mode/i }));
    await screen.findByText('Question 1');
    await waitFor(() => expect(rpc.calls.find(([n]) => n === 'exam_sitting_start')?.[1]).toEqual({ p_exam_id: 'e1', p_mode: 'exam', p_total: 12 }));
    fireEvent.click(screen.getByRole('button', { name: 'Answer A' }));
    await waitFor(() => expect(rpc.calls.some(([n, a]) => n === 'exam_sitting_touch' && a.p_id === 'sit-1' && a.p_answered === 1 && a.p_correct === 1)).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: /finish the exam/i }));
    await waitFor(() => expect(rpc.calls.find(([n]) => n === 'exam_sitting_finish')?.[1]).toEqual({ p_id: 'sit-1', p_answered: 1, p_score: 1, p_passed: false }));
    expect(rpc.calls.filter(([n]) => n === 'exam_sitting_finish'), 'the finish was recorded twice').toHaveLength(1);
  });
});
