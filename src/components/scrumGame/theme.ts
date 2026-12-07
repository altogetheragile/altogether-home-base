import type { Criterion, SplitHalf } from './types';

// ============= Themes: one engine, many skins =============
//
// A theme is pure data. The engine knows nothing about booking apps or theme
// parks - it only knows a Product Goal, a Definition of Done, and a backlog of
// items with value and effort. Skinning the sim (Booking, Theme Park, Rocket...)
// is a matter of swapping the ThemeConfig. This slice extracts the current
// booking app into the first theme; later slices add stakeholders, event cards,
// meters and scoring per the sim-engine model.

export interface BacklogItem {
  id: string;
  name: string;
  description?: string;
  /** Business value delivered when Done (drives the Product Goal). */
  value: number;
  /** The real effort the item takes to build (its true size). When `unsized` is
   *  set this is hidden from the player until the team estimates it. */
  effort: number;
  /** Start this item un-estimated, so the team must size it (relative estimation)
   *  before it is Ready. Omit for items that arrive already sized. */
  unsized?: boolean;
  /** Key the build canvas uses to draw this component as it is completed. */
  visualKey: string;
  /** What the Developers add to meet it, in a sentence (see Story.how). */
  how?: string;
  /** The two thinner items refinement splits this into, each named for what it achieves. */
  splits?: [SplitHalf, SplitHalf];
  /** Which stakeholder agendas this item serves (used by later slices). */
  tags?: string[];
  // Reserved for later slices (risk rolls, dependencies, tech debt, finale scoring):
  critical?: boolean;
  risk?: number;
  dependencies?: string[];
  debtSensitivity?: number;
}

export interface Stakeholder {
  id: string;
  name: string;
  agenda: string;
  /** Weight per item tag (0-1). At the Review, satisfaction moves by the value of
   *  newly Done items multiplied by these weights. Conflicting weights across
   *  stakeholders create the prioritisation tension the Product Owner navigates. */
  tagWeights: Record<string, number>;
  /** Satisfaction lost per Sprint if nothing on their agenda shipped. */
  neglectDecay: number;
}

/** Effects a choice can have with the current mechanics. Meters (morale, tech
 *  debt, capacity) arrive in a later slice; today a choice can shift stakeholder
 *  satisfaction and/or force a Product Backlog item into the Sprint. */
export interface EventEffects {
  satisfaction?: Record<string, number>;
  /** Force this backlog item into the running Sprint (scope injection). */
  scopeInjection?: string;
}

export interface EventChoice {
  label: string;
  effects: EventEffects;
  /** One-line debrief shown after choosing. There is no right answer. */
  lesson: string;
}

export interface EventCard {
  id: string;
  name: string;
  narrative: string;
  choices: EventChoice[];
}

/** Moore's elevator pitch: For (target customer) who (need), the (product name) is a (category)
 *  that (key benefit). Unlike (the alternative), our product (what sets it apart). */
export interface ElevatorPitch {
  forWho: string;
  who: string;
  name: string;
  category: string;
  that: string;
  unlike: string;
  ourProduct: string;
}

export interface ThemeConfig {
  id: string;
  name: string;
  /** What the team is building, in the theme's language. */
  buildMetaphor: string;
  /** What "value" is called in this theme. */
  valueLabel: string;
  /** Who the product is for, as the Sprint Goal wizard names them ("customers"). */
  audience?: string;
  /** How the Increment's picture grows: a journey of screens, or parts stacked upward. */
  picture?: 'journey' | 'stack';
  /** The Product Goal the backlog is ordered toward. */
  productGoal: string;
  /** Context for the product, as Geoffrey Moore's elevator pitch (Crossing the Chasm). */
  pitch: ElevatorPitch;
  /** The starting Definition of Done (editable in play). */
  definitionOfDone: Criterion[];
  /** The starting Product Backlog, ordered by value. */
  items: BacklogItem[];
  /** Stakeholders whose (conflicting) agendas the Product Owner balances. */
  stakeholders: Stakeholder[];
  /** Mid-Sprint dilemmas - drawn occasionally, never with a right answer. */
  events: EventCard[];
  /** A short "so that ..." outcome per item tag, used to pre-fill the value clause
   *  of a suggested Sprint Goal ("...so that customers can book with confidence").
   *  The player refines it - it is a scaffold, not the finished Goal. */
  tagOutcomes: Record<string, string>;
  /** Sprint Goals the Product Owner can propose in Topic One, each with the items it rests on.
   *  The Scrum Guide: "The Product Owner proposes how the product could increase its value and
   *  utility in the current Sprint. The whole Scrum Team then collaborates to define a Sprint
   *  Goal." So a proposal is a draft the team can take, change or ignore, never the Goal itself.
   *  Each one is sized near one Sprint's capacity, so no proposal is a trap. */
  goalProposals?: GoalProposal[];
}

export interface GoalProposal {
  goal: string;
  /** Theme item ids. A split item is matched by its halves. */
  itemIds: string[];
}

/** THEME 1 - the booking platform the sim shipped with, now expressed as data. */
export const bookingTheme: ThemeConfig = {
  id: 'booking',
  name: 'Booking Platform',
  buildMetaphor: 'Build a booking experience customers love and trust',
  valueLabel: 'Customer value',
  audience: 'customers',
  picture: 'journey',
  // An outcome someone can be seen to have (Al, 7 December 2026: "Make outcomes the default goal
  // format in both games"). It was "Launch a booking experience customers love and trust": a feeling.
  productGoal: 'Customers book a class or appointment in under a minute, with no phone call.',
  pitch: {
    forWho: 'people booking a class or appointment with a small studio or clinic',
    who: 'give up when booking means a phone call or a chain of emails',
    name: 'Slotfinder',
    category: 'booking app',
    that: 'finds them a free slot and books it in under a minute',
    unlike: 'booking by phone or email',
    ourProduct: 'shows real availability and confirms straight away, so customers know the slot is theirs',
  },
  definitionOfDone: [
    { id: 'dod-reviewed', label: 'Reviewed by someone else' },
    { id: 'dod-accepted', label: 'Meets its acceptance criteria' },
    { id: 'dod-releasable', label: 'Releasable - nothing left to finish' },
  ],
  items: [
    { id: 's1', name: 'Browse available slots', value: 8, effort: 13, how: 'Build a slot calendar that reads live availability, with a filter for day and time.', visualKey: 'browse', splits: [{ name: 'See this week\'s free slots', how: 'Build a week view that shows each free slot from live availability.' }, { name: 'Filter slots by day and time', how: 'Add filters that narrow the slots by day and time of day.' }], tags: ['discovery'] },
    { id: 's2', name: 'Book a slot', value: 10, effort: 21, how: 'Build a booking form that holds the slot, takes a name and email, and confirms it on screen.', visualKey: 'book', splits: [{ name: 'Book a slot with a name and email', how: 'Build a form that takes a name and email and holds the slot for that person.' }, { name: 'Book a slot and see it confirmed on screen', how: 'Add a confirmation screen that shows the booking and its reference.' }], tags: ['core'] },
    { id: 's3', name: 'Confirmation email', value: 6, effort: 8, how: 'Send an email when a booking is made, with the details and a calendar invite.', visualKey: 'email', splits: [{ name: 'A plain confirmation email', how: 'Send a plain email with the slot, the place and the booking reference.' }, { name: 'A confirmation email with a calendar invite', how: 'Attach a calendar invite to the email, so the slot lands in their diary.' }], tags: ['core'] },
    { id: 's4', name: 'Reschedule a booking', value: 7, effort: 21, unsized: true, how: 'Add a Change button to each booking that offers the free slots and moves it.', visualKey: 'reschedule', splits: [{ name: 'Move a booking to another time the same day', how: 'Offer the other free slots that day, and move the booking to the one chosen.' }, { name: 'Move a booking to any free slot', how: 'Offer every free slot, release the old one and confirm the new one.' }], tags: ['manage'] },
    { id: 's5', name: 'Cancel a booking', value: 5, effort: 8, how: 'Add a Cancel button that frees the slot, confirms by email and shows the refund policy.', visualKey: 'cancel', splits: [{ name: 'Cancel a booking', how: 'Add a Cancel button that frees the slot and confirms by email.' }, { name: 'See the refund policy when cancelling', how: 'Show the refund policy on the cancel screen before they confirm.' }], tags: ['manage'] },
    { id: 's6', name: 'Reminders before the slot', value: 6, effort: 13, unsized: true, how: 'Schedule reminders: an email the day before and a text an hour before.', visualKey: 'reminders', splits: [{ name: 'An email reminder the day before', how: 'Schedule an email that goes out the day before each slot.' }, { name: 'A text reminder an hour before', how: 'Add a text message that goes out an hour before, for anyone who gave a mobile number.' }], tags: ['retention'] },
    { id: 's7', name: 'Pay for a booking', value: 9, effort: 21, how: 'Add card payment at the booking step, through a payment provider, with saved cards.', visualKey: 'pay', splits: [{ name: 'Pay by card', how: 'Take a card payment through a payment provider before the booking is confirmed.' }, { name: 'Pay with a saved card', how: 'Let customers save a card and pay with it next time.' }], tags: ['revenue'] },
    { id: 's8', name: 'Manage my bookings', value: 6, effort: 21, unsized: true, how: 'Build a My Bookings page that lists upcoming and past bookings, with Book Again.', visualKey: 'manage', splits: [{ name: 'See my upcoming bookings', how: 'Build a My Bookings page that lists the upcoming bookings.' }, { name: 'See past bookings and book again', how: 'Add past bookings to the page, each with a Book Again button.' }], tags: ['manage'] },
    { id: 's9', name: 'Waitlist for a full slot', value: 4, effort: 13, how: 'Add a Join Waitlist button on full slots, and offer a freed slot to the first in line.', visualKey: 'waitlist', splits: [{ name: 'Join the waitlist for a full slot', how: 'Add a Join Waitlist button to each full slot.' }, { name: 'Be offered a slot when one frees up', how: 'When a slot frees up, email the first person waiting and hold it for them.' }], tags: ['retention'] },
    { id: 's10', name: 'Accessibility pass', value: 7, effort: 13, unsized: true, how: 'Make every booking screen work by keyboard and screen reader, and fix colour contrast.', visualKey: 'accessibility', splits: [{ name: 'Booking works by keyboard and screen reader', how: 'Make every booking screen work by keyboard, with labels a screen reader can read.' }, { name: 'Text and colours pass contrast checks', how: 'Fix any text or colour that fails the contrast checks.' }], tags: ['quality'] },
    { id: 's11', name: 'Admin: view all bookings', value: 5, effort: 21, how: 'Build an admin page that lists bookings, with search and an export.', visualKey: 'admin', splits: [{ name: 'Admin sees today\'s bookings', how: "Build an admin page that lists today's bookings." }, { name: 'Admin searches and exports all bookings', how: 'Add search across all bookings and an export to a spreadsheet.' }], tags: ['ops'] },
    { id: 's12', name: 'Analytics dashboard', value: 3, effort: 21, how: 'Build a dashboard that charts bookings per day, the busiest times and no-shows.', visualKey: 'analytics', splits: [{ name: 'A chart of bookings per day', how: 'Chart the number of bookings each day.' }, { name: 'Busiest times and the no-show rate', how: 'Add the busiest times of the week and the no-show rate.' }], tags: ['ops'] },
  ],
  stakeholders: [
    {
      id: 'customers', name: 'Customers', agenda: 'A smooth booking experience they can trust',
      tagWeights: { core: 1.0, discovery: 0.8, manage: 0.7, retention: 0.6, quality: 0.5, revenue: 0.1, ops: 0.0 },
      neglectDecay: 5,
    },
    {
      id: 'business', name: 'The Business', agenda: 'Revenue and growth, sooner rather than later',
      tagWeights: { revenue: 1.0, retention: 0.6, ops: 0.5, core: 0.3, discovery: 0.2, manage: 0.1, quality: 0.0 },
      neglectDecay: 6,
    },
    {
      id: 'trust', name: 'Trust & Compliance', agenda: 'Nothing ships that is not safe and accessible',
      tagWeights: { quality: 1.0, manage: 0.4, ops: 0.4, core: 0.3, revenue: 0.0, discovery: 0.0, retention: 0.0 },
      neglectDecay: 8,
    },
  ],
  events: [
    {
      id: 'a11y-flag', name: 'Accessibility flag',
      narrative: 'Trust & Compliance raise an accessibility gap - a regulator is starting to ask questions.',
      choices: [
        { label: 'Prioritise the accessibility pass now', effects: { satisfaction: { trust: 12, business: -4 }, scopeInjection: 's10' },
          lesson: 'Sometimes a real need reorders the plan - but pulling work in mid-Sprint still costs the team focus.' },
        { label: 'Log it for a future Sprint', effects: { satisfaction: { trust: -8 } },
          lesson: 'Deferring is a valid call - just a bet: cheap now, expensive if it is called in.' },
      ],
    },
    {
      id: 'no-shows', name: 'A wave of no-shows',
      narrative: 'Empty slots are piling up. Customers say a reminder before their booking would help.',
      choices: [
        { label: 'Add reminders this Sprint', effects: { satisfaction: { customers: 10, business: 3 }, scopeInjection: 's6' },
          lesson: 'Responding to real user pain builds trust - within reason, and without abandoning the Sprint Goal.' },
        { label: 'Hold the Sprint Goal, note it in the Backlog', effects: { satisfaction: { customers: -4 } },
          lesson: 'Protecting the Sprint Goal is legitimate; capture the need and order it for later.' },
      ],
    },
    {
      id: 'business-impatient', name: 'The Business wants to see results',
      narrative: 'The Business is frustrated that revenue is not moving and wants the roadmap reshuffled.',
      choices: [
        { label: 'Reassure them and hold the plan', effects: { satisfaction: { business: -6 } },
          lesson: 'Saying no protects focus, but it has a cost - keep stakeholders informed, not just deflected.' },
        { label: 'Promise revenue work next Sprint', effects: { satisfaction: { business: 6, customers: -3 } },
          lesson: 'Committing the next Sprint to one stakeholder eases them now - and boxes the team in later.' },
      ],
    },
    {
      id: 'steady', name: 'A steady day',
      narrative: 'No fires today. The team is heads-down and the board is flowing.',
      choices: [
        { label: 'Keep the focus', effects: {},
          lesson: 'Not every day has drama - steady, boring delivery is exactly what good Sprints look like.' },
      ],
    },
  ],
  goalProposals: [
    { goal: 'Customers can find a free slot and book it', itemIds: ['s1', 's2'] },
    { goal: 'Customers know where they stand: a confirmation, a reminder and a way to cancel', itemIds: ['s3', 's6', 's5'] },
    { goal: 'Customers can change their plans without phoning us', itemIds: ['s4', 's5'] },
    { goal: 'Customers pay when they book and get it confirmed by email', itemIds: ['s7', 's3'] },
    { goal: 'Anyone can book, whatever their needs', itemIds: ['s10', 's1'] },
    { goal: 'The studio sees every booking and who is waiting for a slot', itemIds: ['s11', 's9'] },
    // Every item is in at least one proposal (Al, 7 December 2026: "There are not enough suggested
    // Sprint goals for all the PBL items"). Manage my bookings and the dashboard had none.
    { goal: 'Customers see and manage all their bookings in one place', itemIds: ['s8', 's5'] },
    { goal: 'The studio knows how busy it is and can plan for it', itemIds: ['s12', 's11'] },
  ],
  tagOutcomes: {
    discovery: 'customers can find the right slot quickly',
    core: 'customers can book with confidence',
    manage: 'customers can manage their own bookings',
    retention: 'customers keep coming back',
    revenue: 'the business grows revenue',
    quality: 'everything we ship is safe and accessible',
    ops: 'the team can run the service smoothly',
  },
};

/** THEME 2 - a crewed spaceflight, proving the engine is skin-agnostic. Its items are outcomes,
 *  each something Kestrel can be shown to do, so a Sprint Goal can aim at one (Al, 4 December
 *  2026: "Say outcomes rather than capabilities. We can relate those to sprint goals"). They used
 *  to be components (Main engine, Fuel system), and an Increment of "an engine" is nothing anyone
 *  can use. Each outcome still adds its parts to the picture of the rocket. Same
 *  shape as the booking theme (12 items, the same effort mix and un-sized slots so
 *  it plays with the same balance), but a wholly different domain. The stakeholders
 *  pull against each other just as hard: Mission Control wants capability, Crew
 *  Safety wants safety, the Funders want visible science. */
export const missionTheme: ThemeConfig = {
  id: 'mission',
  name: 'Mission: Orbit',
  buildMetaphor: 'Build a spacecraft that reaches orbit',
  valueLabel: 'Mission value',
  audience: 'the crew',
  picture: 'stack',
  // An outcome, not the thing built: it was "Launch a crewed spacecraft that safely reaches orbit".
  productGoal: 'A crew of three reaches orbit and comes home safely.',
  pitch: {
    forWho: 'a crew of three flying to a research station in orbit',
    who: 'need a safe ride up, a way to dock, and a way home',
    name: 'Kestrel',
    category: 'crewed spacecraft',
    that: 'carries them to orbit, docks with the station and brings their science home',
    unlike: 'older capsules',
    ourProduct: 'can abort safely at any moment of the climb and sends every reading to the ground as it happens',
  },
  definitionOfDone: [
    { id: 'dod-reviewed', label: 'Reviewed by another engineer' },
    { id: 'dod-tested', label: 'Passes its test on the stand' },
    { id: 'dod-flightready', label: 'Flight-ready - nothing left to finish' },
  ],
  items: [
    { id: 'm1', name: 'The flight computer flies the climb without a pilot', value: 9, effort: 13, visualKey: 'flightComputer', tags: ['avionics'],
      how: 'Fit the flight computer and load its climb program, then wire it to the engine and steering.',
      splits: [{ name: 'The flight computer flies a simulated climb', how: 'Fit the flight computer and fly its climb program in the simulator.' }, { name: 'The flight computer flies the real climb', how: 'Wire the flight computer to the engine and steering, so it flies the real climb.' }] },
    { id: 'm2', name: 'The engine fires a full burn on the test stand', value: 10, effort: 21, visualKey: 'engine', tags: ['propulsion'],
      how: 'Build the main engine, mount it at the base and fire it for a full-length burn on the test stand.',
      splits: [{ name: 'The engine ignites and shuts down safely', how: 'Build the main engine with its igniter and shut-off valves.' }, { name: 'The engine runs a full-length burn', how: 'Cool and strengthen the main engine so it runs for a full-length burn.' }] },
    { id: 'm3', name: 'The crew and the ground can talk all the way up', value: 6, effort: 8, visualKey: 'comms', tags: ['comms'],
      how: 'Fit radios, headsets and aerials that keep the crew in touch with the ground from the pad to orbit.',
      splits: [{ name: 'The crew can talk to the ground on the pad', how: 'Fit a radio and headsets that reach the ground from the pad.' }, { name: 'The crew can talk to the ground throughout the climb', how: 'Add aerials that hold the link with the ground through the climb.' }] },
    { id: 'm4', name: 'A crew of three can live aboard for a week', value: 8, effort: 21, unsized: true, visualKey: 'lifeSupport', tags: ['crew'],
      how: 'Fit air, heating, water, food stores and bunks for three people for a week.',
      splits: [{ name: 'A crew of three can breathe and stay warm aboard', how: 'Fit air scrubbers, oxygen tanks and heating.' }, { name: 'A crew of three can eat, drink and sleep aboard for a week', how: 'Add water, food stores and three bunks.' }] },
    { id: 'm5', name: 'Kestrel docks with the station', value: 5, effort: 8, visualKey: 'docking', tags: ['crew'],
      how: 'Fit a docking port and hatch, with sensors and small thrusters to find the station.',
      splits: [{ name: 'Kestrel finds and approaches the station', how: 'Fit sensors and small thrusters that find and approach the station.' }, { name: 'Kestrel docks and the crew opens the hatch', how: 'Fit the docking port and a hatch the crew can open.' }] },
    { id: 'm6', name: 'Mission Control sees every reading live', value: 6, effort: 13, unsized: true, visualKey: 'telemetry', tags: ['ops'],
      how: 'Fit sensors across Kestrel and a transmitter that streams every reading to Mission Control.',
      splits: [{ name: 'Mission Control sees the vital readings live', how: 'Fit sensors for pressure, temperature and fuel, and stream them to the ground.' }, { name: 'Mission Control sees every reading, recorded for replay', how: 'Stream every sensor to the ground, and record it there for replay.' }] },
    { id: 'm7', name: 'A test hop: Kestrel lifts off, hovers and lands', value: 9, effort: 21, visualKey: 'guidance', tags: ['avionics'],
      how: 'Fit gyroscopes, steering thrusters and a landing radar, so Kestrel can hover and land.',
      splits: [{ name: 'Kestrel lifts off and holds a steady hover', how: 'Fit gyroscopes and steering thrusters that hold a steady hover.' }, { name: 'Kestrel lands back on the pad', how: 'Add a landing radar so Kestrel can come down on the pad.' }] },
    { id: 'm8', name: 'The crew comes home safely', value: 7, effort: 21, unsized: true, visualKey: 'reentry', tags: ['safety'],
      how: 'Fit a heat shield under the capsule and a parachute pack near the top.',
      splits: [{ name: 'The capsule survives re-entry', visualKey: 'heatShield', how: 'Fit a heat shield under the capsule.' }, { name: 'The parachutes bring the capsule down softly', visualKey: 'parachutes', how: 'Fit a parachute pack that opens on the way down.' }] },
    { id: 'm9', name: 'Kestrel has power for a week in orbit', value: 6, effort: 13, visualKey: 'power', tags: ['ops'],
      how: 'Fit solar wings that unfold in orbit, and batteries they charge.',
      splits: [{ name: 'The solar wings unfold in orbit', how: 'Fit solar wings that unfold once Kestrel is in orbit.' }, { name: 'Batteries carry Kestrel through the night side', how: 'Add batteries that the wings charge, for the night side.' }] },
    { id: 'm10', name: 'The crew can escape at any moment of the climb', value: 7, effort: 13, unsized: true, visualKey: 'abort', tags: ['safety'],
      how: 'Fit an escape tower with its own rocket motor above the capsule, linked to the flight computer.',
      splits: [{ name: 'The crew can escape from the pad', how: 'Fit the escape tower and its rocket motor above the capsule.' }, { name: 'The crew can escape during the climb', how: 'Link the escape tower to the flight computer, so it can fire during the climb.' }] },
    { id: 'm11', name: 'Experiments run in orbit and their results come home', value: 5, effort: 21, visualKey: 'payload', tags: ['science'],
      how: 'Fit a payload bay with experiment racks and a sealed box that brings samples home.',
      splits: [{ name: 'Experiments run in orbit', how: 'Fit the payload bay and its experiment racks.' }, { name: 'Samples and results come home', how: 'Add a sealed box that brings samples and results home.' }] },
    { id: 'm12', name: 'Kestrel carries enough fuel to reach orbit', value: 6, effort: 21, visualKey: 'fuel', tags: ['propulsion'],
      how: 'Fit fuel tanks, pumps and pipes that feed the engine.',
      splits: [{ name: 'The tanks hold and feed fuel on the ground', how: 'Fit the fuel tanks and the lines that fill them on the pad.' }, { name: 'The tanks feed the engine through the whole climb', how: 'Add the pumps and pipes that feed the engine through the climb.' }] },
  ],
  stakeholders: [
    {
      id: 'mission', name: 'Mission Control', agenda: 'A vehicle that can actually reach orbit',
      tagWeights: { propulsion: 1.0, avionics: 0.9, ops: 0.6, comms: 0.5, safety: 0.4, crew: 0.3, science: 0.2 },
      neglectDecay: 6,
    },
    {
      id: 'crew', name: 'Crew Safety', agenda: 'Nothing flies that risks the crew',
      tagWeights: { safety: 1.0, crew: 1.0, ops: 0.4, avionics: 0.4, propulsion: 0.3, comms: 0.2, science: 0.0 },
      neglectDecay: 8,
    },
    {
      id: 'funders', name: 'The Funders', agenda: 'Visible milestones and science return',
      tagWeights: { science: 1.0, comms: 0.7, ops: 0.5, propulsion: 0.5, avionics: 0.4, crew: 0.1, safety: 0.1 },
      neglectDecay: 6,
    },
  ],
  events: [
    {
      id: 'anomaly-flag', name: 'A pressure anomaly',
      narrative: 'A pressure anomaly shows up in testing. Crew Safety wants the launch abort system brought forward.',
      choices: [
        { label: 'Prioritise the abort system now', effects: { satisfaction: { crew: 12, funders: -4 }, scopeInjection: 'm10' },
          lesson: 'A real safety need can reorder the plan - but pulling work in mid-Sprint still costs the team focus.' },
        { label: 'Log it for a future Sprint', effects: { satisfaction: { crew: -8 } },
          lesson: 'Deferring is a valid call - just a bet: cheap now, expensive if it is called in.' },
      ],
    },
    {
      id: 'comms-gap', name: 'Signal dropouts',
      narrative: 'Ground stations keep losing the signal. Mission Control says a stronger telemetry link would help.',
      choices: [
        { label: 'Add the telemetry link this Sprint', effects: { satisfaction: { mission: 10, funders: 3 }, scopeInjection: 'm6' },
          lesson: 'Responding to a real operational pain builds trust - within reason, and without abandoning the Sprint Goal.' },
        { label: 'Hold the Sprint Goal, note it in the Backlog', effects: { satisfaction: { mission: -4 } },
          lesson: 'Protecting the Sprint Goal is legitimate; capture the need and order it for later.' },
      ],
    },
    {
      id: 'funders-impatient', name: 'The Funders want results',
      narrative: 'The Funders are frustrated there is no science to show yet and want the roadmap reshuffled.',
      choices: [
        { label: 'Reassure them and hold the plan', effects: { satisfaction: { funders: -6 } },
          lesson: 'Saying no protects focus, but it has a cost - keep stakeholders informed, not just deflected.' },
        { label: 'Promise the science payload next Sprint', effects: { satisfaction: { funders: 6, crew: -3 } },
          lesson: 'Committing the next Sprint to one stakeholder eases them now - and boxes the team in later.' },
      ],
    },
    {
      id: 'steady', name: 'A steady day',
      narrative: 'No fires today. The countdown is on schedule and the board is flowing.',
      choices: [
        { label: 'Keep the focus', effects: {},
          lesson: 'Not every day has drama - steady, boring delivery is exactly what good Sprints look like.' },
      ],
    },
  ],
  goalProposals: [
    { goal: 'Kestrel can climb under its own control', itemIds: ['m2', 'm1'] },
    { goal: 'The crew is safe on the way up: in touch with the ground, watched live and able to escape', itemIds: ['m3', 'm6', 'm10'] },
    { goal: 'Kestrel proves it can fly on a test hop, with the crew in touch throughout', itemIds: ['m7', 'm3'] },
    { goal: 'The crew comes home safely, and Mission Control sees it happen', itemIds: ['m8', 'm6'] },
    { goal: 'Kestrel docks with the station, with power for the week and the ground on the line', itemIds: ['m5', 'm9', 'm3'] },
    { goal: 'The mission returns real science, with power to run it', itemIds: ['m11', 'm9'] },
    // Every item is in at least one proposal (7 December 2026): fuel and life support had none.
    { goal: 'Kestrel has the engine and the fuel to reach orbit', itemIds: ['m2', 'm12'] },
    { goal: 'A crew of three can live aboard for a week, with power to do it', itemIds: ['m4', 'm9'] },
  ],
  tagOutcomes: {
    avionics: 'the vehicle can fly itself accurately',
    propulsion: 'the vehicle can reach orbit',
    comms: 'the ground can stay in contact',
    crew: 'the crew can live and work aboard',
    ops: 'mission control can run the flight smoothly',
    safety: 'the crew comes home safely',
    power: 'the spacecraft has the power it needs',
    science: 'the mission returns real science',
  },
};

/** Every theme the sim can run. Adding one here makes it selectable at the intro
 *  and re-skins the whole game - the engine reads a theme's data, never its name. */
export const THEMES: ThemeConfig[] = [bookingTheme, missionTheme];

/** Resolve a theme by id, defaulting to the booking theme if the id is unknown. */
export const getTheme = (id: string): ThemeConfig =>
  THEMES.find((t) => t.id === id) ?? bookingTheme;

/** The default theme (used where a single theme is needed, e.g. the initial state
 *  before the player has chosen, and the booking-based constants below). */
export const ACTIVE_THEME: ThemeConfig = bookingTheme;
