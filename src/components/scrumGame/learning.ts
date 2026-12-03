// ============= Learning points =============
//
// Short coaching points surfaced at the moment they matter in the sim. They are
// grounded in the Scrum Guide (and echo the areas of the Altogether Agile
// Professional Scrum Master exam), but they are paraphrased teaching in our own
// words - the exam's own questions and answers are NOT reproduced here, so the
// exam keeps its value. Each tip invites the player to test themselves on it.

export interface LearningPoint {
  id: string;
  /** The Scrum Guide area this relates to (matches the exam's areas), or PRACTICE for a common
   *  practice the Guide does not define. */
  area: string;
  title: string;
  body: string;
  /** The page behind the Scrum one-pager that answers "why?" (zooGame/board/boardPages.ts). One
   *  source for both games: the tip says what happened, the page explains Scrum. */
  page: string;
}

/** Where "test yourself" sends the player - the site's own exam. */
export const EXAM_URL = '/exams/professional-scrum-master';
export const EXAM_NAME = 'Professional Scrum Master';

/** The tag for anything the game teaches that the Scrum Guide does not define: story points,
 *  velocity, planning poker, burndowns. Useful, common, and not Scrum, so a learner heading for
 *  the exam can tell the two apart. */
export const PRACTICE = 'Not Scrum, used by many agile teams';
/** The same, mid-sentence. */
export const PRACTICE_INLINE = 'not Scrum, but used by many agile teams';

/** Keyed by the sim moment (trigger) that surfaces them. */
export const LEARNING: Record<string, LearningPoint> = {
  'over-forecast': {
    id: 'over-forecast',
    page: 'topic-what',
    area: 'Scrum Events',
    title: 'Forecast, don\'t wish',
    body: 'The Developers forecast what they believe they can finish. The more they know about their past performance, their capacity and their Definition of Done, the more confident the forecast. Forecasting well beyond that tends to miss the Sprint Goal and carry work over.',
  },
  renegotiate: {
    id: 'renegotiate',
    page: 'sprint-goal',
    area: 'Scrum Artifacts',
    title: 'Scope can flex, the Goal should not',
    body: 'As more is learned during the Sprint, the Developers renegotiate the Sprint Backlog\'s scope with the Product Owner - without changing the Sprint Goal.',
  },
  impediment: {
    id: 'impediment',
    page: 'scrum-master',
    area: 'Scrum Team',
    title: 'The Scrum Master causes the removal of impediments',
    body: 'The Scrum Master is accountable for causing the removal of impediments to the team\'s progress. Often the Developers can remove one themselves; the Scrum Master makes sure it happens, so they stay focused on the Sprint Goal.',
  },
  'change-request': {
    id: 'change-request',
    page: 'sprint',
    area: 'Scrum Events',
    title: 'Welcome change, protect the Goal',
    body: 'New needs are welcome, but the Sprint Goal stays fixed for the Sprint. The team and Product Owner decide together whether to adapt scope now or order it for a later Sprint.',
  },
  review: {
    id: 'review',
    page: 'sprint-review',
    area: 'Scrum Events',
    title: 'The Review is a working session',
    body: 'At the Sprint Review the Scrum Team and stakeholders inspect the Increment and progress toward the Product Goal, then adapt the Product Backlog together. It is a conversation about the product, not a sign-off - Done work already meets the Definition of Done.',
  },
  dod: {
    id: 'dod',
    page: 'definition-of-done',
    area: 'Scrum Artifacts',
    title: 'The team owns the quality bar',
    body: 'The Definition of Done is the team\'s shared standard for quality - what makes work an Increment. Work is only Done when it meets it, and the team can inspect and strengthen it at the Retrospective so "Done" keeps meaning releasable.',
  },
  'goal-missed': {
    id: 'goal-missed',
    page: 'sprint-goal',
    area: 'Scrum Events',
    title: 'A missed Goal is feedback',
    body: 'The Sprint Goal is the Sprint\'s single objective. Missing it is not failure - it is information to inspect and adapt at the Review and Retrospective.',
  },
  retro: {
    id: 'retro',
    page: 'sprint-retrospective',
    area: 'Scrum Theory',
    title: 'Inspect and adapt',
    body: 'Scrum is empirical: the team inspects how the Sprint went and adapts by choosing improvements to try next. Small changes compound.',
  },
  'product-goal': {
    id: 'product-goal',
    page: 'product-goal',
    area: 'Scrum Artifacts',
    title: 'One long-term objective',
    body: 'The Product Goal is the team\'s long-term objective. The Product Backlog is ordered toward it, and every Sprint should move the product closer.',
  },
  refinement: {
    id: 'refinement',
    page: 'refinement',
    area: 'Scrum Artifacts',
    title: 'Refinement readies the Backlog',
    body: 'Product Backlog Refinement breaks items down and adds detail, until they could be Done within one Sprint: that is what the Scrum Guide means by ready. It is an ongoing activity, not an event, done a little each Sprint.',
  },
  sizing: {
    id: 'sizing',
    page: 'refinement',
    area: PRACTICE,
    title: 'The Developers size the work',
    body: 'Scrum says the Developers who will do the work are responsible for the sizing. How they size is up to them: this game uses relative points and planning poker, practices many agile teams use that are not part of Scrum. A size is a forecast, not a promise.',
  },
};

/** Look up a learning point by its trigger key. */
export const learningFor = (trigger: string): LearningPoint | undefined => LEARNING[trigger];
