// Worked examples for each model, in several contexts. Within a context every model is about the
// same product, so the set shows how the models connect: the Impact Map's deliverables turn up as
// the backlog's Epics, the journey's pains as the Opportunity Solution Tree's opportunities.
//
//   zoo      Meadowbrook Zoo, the zoo learners build on the Product Owner route (docs/ZOO_PO_ROUTE.md)
//   mobile   Sprout, a habit tracker app
//   saas     Rota, shift scheduling software for care homes
//   service  a council's resident parking permit service
//   course   a two-day Product Owner course
//
// Story Map examples tag every smaller story with a slice and keep a Slices branch, so they open in
// the App's User Story Map as they are (adapters/storyMap.ts).

import { MindNode, mindNode as n } from './tree';

export interface ExampleContext {
  key: string;
  name: string;
  /** The product the examples are about, in a few words. */
  product: string;
}

export const EXAMPLE_CONTEXTS: ExampleContext[] = [
  { key: 'zoo', name: 'Zoo', product: 'Meadowbrook Zoo, a family day out' },
  { key: 'mobile', name: 'Mobile app', product: 'Sprout, a habit tracker app' },
  { key: 'saas', name: 'B2B software', product: 'Rota, shift scheduling for care homes' },
  { key: 'service', name: 'Public service', product: 'A council parking permit service' },
  { key: 'course', name: 'Training course', product: 'A two-day Product Owner course' },
];

type Examples = Record<string, () => MindNode>;

// ── Meadowbrook Zoo ──────────────────────────────────────────────────────────────────────────────

const ZOO: Examples = {
  backlog: () =>
    n('Families plan a great day out at Meadowbrook Zoo', [
      n('Plan the visit online', [
        n('Tickets', [
          n('As a parent, I want to buy family tickets online, so that we skip the queue', [
            n('Add the family ticket type'),
            n('Take card payments'),
            n('Email the e-ticket'),
          ]),
          n('As a member, I want my pass on my phone, so that I never forget it'),
        ]),
        n('Opening times', [n("As a visitor, I want today's hours on the home page, so that we arrive in time")]),
      ]),
      n('Find your way around', [
        n('Park map', [
          n('As a child, I want to see where the lions are, so that we go there first'),
          n('As a wheelchair user, I want step-free routes marked, so that I can plan my route'),
        ]),
      ]),
      n('Feeding times and talks', [
        n('Daily timetable', [n('As a visitor, I want a reminder before the penguin feed, so that we do not miss it')]),
      ]),
      n('Eat and rest', [n('Cafe', [n('As a parent, I want to see what is gluten free, so that I can feed everyone')])]),
    ]),

  'story-map': () =>
    n('Meadowbrook Zoo: a family day out', [
      n('Plan the visit', [
        n('Buy tickets', [n('Pay online [Now]'), n('Family discount [Next]'), n('Gift vouchers [Later]')]),
        n('Check opening times', [n("Show today's hours [Now]"), n('Holiday hours [Next]')]),
      ]),
      n('Arrive', [
        n('Park the car', [n('Car park directions [Now]'), n('Pre-book a space [Later]')]),
        n('Get in', [n('Scan the e-ticket [Now]')]),
      ]),
      n('Explore', [
        n('Find the animals', [n('Printed map [Now]'), n('Live map on the phone [Next]')]),
        n('See the feeding', [n('Feeding times board [Now]'), n('Reminders [Next]')]),
      ]),
      n('Slices', [
        n('Now', [n('Product Goal: A family can plan, arrive and find their way round')]),
        n('Next'),
        n('Later'),
      ]),
    ]),

  journey: () =>
    n('Sam, a parent planning a Saturday with two young children', [
      n('Decide', [
        n('Compares the zoo with the soft play', [n('Thinks: will it rain?'), n('Pain: no idea how busy it will be', [n('Show how busy each day usually is')])]),
      ]),
      n('Book', [n('Buys tickets on the phone', [n('Feels: rushed, the children are shouting'), n('Pain: the form wants an account', [n('Let guests check out')])])]),
      n('Visit', [
        n('Finds the penguins', [n('Feels: lost, the map is hard to read'), n('Pain: the toddler is tired', [n('Mark the benches and short routes')])]),
      ]),
      n('Remember', [n('Shares the photos', [n('Thinks: we should come back', [n('Offer the membership on the way out')])])]),
    ]),

  'impact-map': () =>
    n('Grow family visits by 20% by next summer', [
      n('Parents', [
        n('Plan a visit in under five minutes', [n('Online family tickets', [n('Buy a family ticket online')]), n('Busy-day forecast')]),
        n('Come back within the year', [n('Membership offer at the exit')]),
      ]),
      n('Schools', [n('Book a class trip without phoning', [n('School booking form')])]),
      n('Local press', [n('Write about the new penguin pool', [n('Press day at the opening')])]),
    ]),

  ost: () =>
    n('More families return within a year', [
      n('The day out felt too short to be worth the price', [
        n('Children get tired before lunch', [
          n('Shorter loop routes', [n('Test: paper map with a short loop for one weekend')]),
          n('More places to rest', [n('Test: count bench use for a week')]),
        ]),
      ]),
      n('Parents forget the zoo exists', [
        n('Nothing reminds them after the visit', [n('Seasonal email', [n("Test: one email to last month's visitors")])]),
      ]),
    ]),

  okr: () =>
    n('Meadowbrook Zoo is the family day out the whole county talks about', [
      n('Families love planning a visit', [
        n('Online bookings from 30% to 60% of tickets', [n('Family tickets online', [n('Build the checkout')])]),
        n('Average planning time under five minutes', [n('Single page for the day')]),
      ]),
      n('Every visit ends with a reason to return', [n('Membership sign-ups up 25%', [n('Offer at the exit', [n('Design the exit sign')])])]),
    ]),
};

// ── Sprout, a habit tracker app ──────────────────────────────────────────────────────────────────

const MOBILE: Examples = {
  backlog: () =>
    n('People keep a new habit going for 30 days with Sprout', [
      n('Get started in a minute', [
        n('Onboarding', [
          n('As a new user, I want to pick a habit from suggestions, so that I do not start with a blank page', [
            n('Write ten starter habits'),
            n('Build the suggestion picker'),
          ]),
          n('As a new user, I want to try the app before making an account, so that I can see if it suits me'),
        ]),
      ]),
      n('Check in every day', [
        n('Daily check-in', [
          n('As a user, I want to tick off a habit from the notification, so that it takes two seconds', [
            n('Add the action to the notification'),
            n('Record the check-in offline and sync later'),
          ]),
          n('As a user, I want a home screen widget, so that I see my streak without opening the app'),
        ]),
        n('Reminders', [n('As a user, I want to choose when I am reminded, so that it fits my day')]),
      ]),
      n('Stay motivated', [
        n('Streaks', [
          n('As a user, I want to see my streak grow, so that I do not want to break it'),
          n('As a user, I want one missed day forgiven, so that a bad day does not wipe my progress'),
        ]),
      ]),
      n('Do it with friends', [n('Shared habits', [n('As a user, I want to share a habit with a friend, so that we keep each other going')])]),
    ]),

  'story-map': () =>
    n('Sprout: building a habit that sticks', [
      n('Start', [
        n('Install and open', [n('No account needed to try [Now]'), n('Sign in with Apple or Google [Next]')]),
        n('Choose a habit', [n('Pick from suggestions [Now]'), n('Write your own [Now]'), n('Habit packs [Later]')]),
      ]),
      n('Do it daily', [
        n('Get reminded', [n('One daily reminder [Now]'), n('Smart reminder time [Later]')]),
        n('Check in', [n('Tick off in the app [Now]'), n('Tick off from the notification [Next]'), n('Home screen widget [Next]')]),
      ]),
      n('Keep going', [
        n('See progress', [n('Current streak [Now]'), n('Monthly calendar [Next]')]),
        n('Get back on track', [n('One missed day forgiven [Next]'), n('Restart without shame [Later]')]),
      ]),
      n('Slices', [
        n('Now', [n('Product Goal: Someone can choose a habit and check in every day for a week')]),
        n('Next', [n('Product Goal: Checking in takes under five seconds')]),
        n('Later'),
      ]),
    ]),

  journey: () =>
    n('Priya, 34, wants to read every night instead of scrolling', [
      n('Discover', [
        n('Sees Sprout in the app store charts', [n('Thinks: I have tried three of these already'), n('Pain: every app looks the same', [n('Show a real streak in the screenshots')])]),
      ]),
      n('First day', [
        n('Sets up her reading habit', [n('Feels: hopeful, a fresh start'), n('Pain: asked to make an account first', [n('Let her try it before signing up')])]),
      ]),
      n('First week', [
        n('Checks in each night', [n('Feels: proud on day five'), n('Pain: forgets on Friday night out', [n('Forgive one missed day')])]),
      ]),
      n('Day 30', [n('Hits a month', [n('Thinks: I could add a second habit', [n('Suggest the next habit at the right moment')])])]),
    ]),

  'impact-map': () =>
    n('Double 30-day retention, from 12% to 24%, by June', [
      n('New users', [
        n('Check in on their first three days', [n('Starter habit suggestions', [n('Pick a habit from suggestions')]), n('Reminder at a time they choose')]),
      ]),
      n('Lapsing users', [
        n('Come back after a missed day', [n('Streak forgiveness', [n('Forgive one missed day a week')]), n('Kind nudge the next morning')]),
      ]),
      n('Friends of users', [n('Join to keep a friend company', [n('Shared habits', [n('Invite a friend to a habit')])])]),
    ]),

  ost: () =>
    n('More people still checking in on day 30', [
      n('Checking in is a chore', [
        n('Opening the app takes too long', [
          n('Check in from the notification', [n('Test: fake door button in the notification for a week')]),
          n('Home screen widget', [n('Test: ask ten users to try a prototype widget')]),
        ]),
      ]),
      n('One bad day ends the habit', [
        n('Losing the streak feels like failing', [n('Forgive one missed day', [n('Test: turn it on for half of new users')])]),
      ]),
    ]),

  okr: () =>
    n('Sprout helps people become who they want to be, one day at a time', [
      n('New users get a habit off the ground', [
        n('Day 7 retention from 30% to 45%', [n('Starter habits', [n('Write ten starter habits')])]),
        n('80% of new users check in on day one', [n('Onboarding in under a minute')]),
      ]),
      n('Habits survive real life', [n('30-day retention from 12% to 24%', [n('Streak forgiveness', [n('Design the forgiven-day badge')])])]),
    ]),
};

// ── Rota, shift scheduling for care homes ────────────────────────────────────────────────────────

const SAAS: Examples = {
  backlog: () =>
    n("Care home managers publish next week's rota in ten minutes", [
      n('Build the rota', [
        n('Shift templates', [
          n('As a manager, I want to copy last week, so that I only change what is different', [
            n('Copy a week of shifts'),
            n('Flag clashes after copying'),
          ]),
          n('As a manager, I want to save a standard week, so that I start from it every time'),
        ]),
        n('Cover rules', [n('As a manager, I want a warning when a shift has too few carers, so that we stay safe')]),
      ]),
      n('Staff see their shifts', [
        n('Staff app', [
          n('As a carer, I want my shifts on my phone, so that I stop asking the office'),
          n('As a carer, I want to swap a shift with a colleague, so that I can handle a family emergency'),
        ]),
      ]),
      n('Fill the gaps', [n('Open shifts', [n('As a manager, I want to offer an open shift to bank staff, so that it is filled without phone calls')])]),
      n('Pay and reports', [n('Payroll export', [n('As an administrator, I want hours exported to payroll, so that I do not retype them')])]),
    ]),

  'story-map': () =>
    n('Rota: from blank week to everyone knowing their shifts', [
      n('Set up', [
        n('Add the team', [n('Import staff from a spreadsheet [Now]'), n('Invite staff by text [Next]')]),
        n('Describe the home', [n('Shift types and times [Now]'), n('Minimum cover per shift [Next]')]),
      ]),
      n('Plan the week', [
        n('Build the rota', [n('Drag carers onto shifts [Now]'), n('Copy last week [Now]'), n('Suggest a rota automatically [Later]')]),
        n('Check it', [n('Clash warnings [Now]'), n('Cover warnings [Next]')]),
      ]),
      n('Run the week', [
        n('Tell the team', [n('Publish and notify [Now]'), n('Staff app [Next]')]),
        n('Handle changes', [n('Swap requests [Next]'), n('Offer open shifts [Later]')]),
      ]),
      n('Slices', [
        n('Now', [n('Product Goal: A manager can build and publish a week without a spreadsheet')]),
        n('Next', [n('Product Goal: Staff stop phoning the office about their shifts')]),
        n('Later'),
      ]),
    ]),

  journey: () =>
    n('Dawn, deputy manager at a 40-bed care home', [
      n('Plan', [
        n('Builds next week on Sunday evening', [n('Feels: resentful, it eats her weekend'), n('Pain: starts from a blank spreadsheet', [n('Copy last week as the starting point')])]),
      ]),
      n('Publish', [
        n('Prints the rota for the staff room', [n('Thinks: someone will miss the change'), n('Pain: changes after printing get lost', [n('Notify staff of every change')])]),
      ]),
      n('Cover', [
        n('A carer calls in sick at 6am', [n('Feels: panic, phoning round in the dark'), n('Pain: no idea who is free', [n('Offer the shift to everyone available at once')])]),
      ]),
      n('Pay', [n('Totals hours for payroll', [n('Pain: retyping hours', [n('Export hours to payroll')])])]),
    ]),

  'impact-map': () =>
    n('Win 50 care homes as paying customers by March', [
      n('Deputy managers', [
        n('Plan the week in Rota, not a spreadsheet', [n('Copy last week', [n('Copy a week of shifts')]), n('Spreadsheet import')]),
      ]),
      n('Care home owners', [n('Buy after a two-week trial', [n('Hours saved report', [n('Show hours saved in the trial')])])]),
      n('Carers', [n('Ask for Rota at their next job', [n('Staff app', [n('See my shifts on my phone')])])]),
    ]),

  ost: () =>
    n('More trial homes become paying customers', [
      n('Setting up takes too long to see the value', [
        n('Adding 40 staff by hand is tedious', [
          n('Spreadsheet import', [n('Test: import three real rotas by hand, time it')]),
          n('Set up for them on a call', [n('Test: offer setup calls to five trials')]),
        ]),
      ]),
      n('Owners cannot see what they get for the money', [
        n('Time saved is invisible', [n('Hours saved report', [n('Test: email trial owners a hand-made report')])]),
      ]),
    ]),

  okr: () =>
    n('No care home manager loses a weekend to the rota again', [
      n('Trials turn into customers', [
        n('Trial to paid from 15% to 30%', [n('Spreadsheet import', [n('Build the column matcher')])]),
        n('Time to first published rota under one day', [n('Guided setup')]),
      ]),
      n('Customers stay', [n('Monthly churn under 2%', [n('Staff app', [n('Publish to the app stores')])])]),
    ]),
};

// ── A council parking permit service ─────────────────────────────────────────────────────────────

const SERVICE: Examples = {
  backlog: () =>
    n('Residents get a parking permit online in one go, without phoning', [
      n('Apply online', [
        n('Eligibility', [
          n('As a resident, I want to check I can apply before I start, so that I do not waste my time', [
            n('Postcode check against permit zones'),
            n('Explain why someone is not eligible'),
          ]),
        ]),
        n('Proof of address', [
          n('As a resident, I want to upload a photo of a bill, so that I do not have to post anything'),
          n('As a resident, I want the council to check my council tax record, so that I need no proof at all'),
        ]),
      ]),
      n('Pay and get the permit', [
        n('Payment', [n('As a resident, I want to pay by card or Apple Pay, so that it is done in one sitting')]),
        n('Digital permit', [n('As a resident, I want the permit linked to my number plate, so that there is nothing to display')]),
      ]),
      n('Renew and change', [
        n('Renewal', [n('As a resident, I want a reminder a month before expiry, so that I am never fined')]),
        n('Change of car', [n('As a resident, I want to change my number plate online, so that a new car is not a problem')]),
      ]),
    ]),

  'story-map': () =>
    n('Get a resident parking permit', [
      n('Find out', [
        n('Check eligibility', [n('Postcode check [Now]'), n('Price for my car [Next]')]),
      ]),
      n('Apply', [
        n('Give details', [n('Name, address and number plate [Now]'), n('Save and come back later [Later]')]),
        n('Prove it', [n('Upload a bill [Now]'), n('Automatic council tax check [Next]')]),
      ]),
      n('Pay', [n('Pay for the permit', [n('Card payment [Now]'), n('Apple Pay and Google Pay [Next]'), n('Pay monthly [Later]')])]),
      n('Use and renew', [
        n('Use the permit', [n('Permit linked to the plate [Now]'), n('Visitor permits [Later]')]),
        n('Renew', [n('Expiry reminder [Next]'), n('Renew in two clicks [Next]')]),
      ]),
      n('Slices', [
        n('Now', [n('Product Goal: A resident can apply, pay and be allowed to park, all online')]),
        n('Next', [n('Product Goal: Nobody needs to send proof of address')]),
        n('Later'),
      ]),
    ]),

  journey: () =>
    n('Tom, who has just moved into a permit zone', [
      n('Realise', [
        n('Finds a warning notice on his car', [n('Feels: anxious, a fine is coming'), n('Pain: did not know the zone existed', [n('Tell new residents when they register for council tax')])]),
      ]),
      n('Apply', [
        n('Searches the council website', [n('Thinks: is this the right form?'), n('Pain: three pages say different things', [n('One page, one start button')])]),
      ]),
      n('Prove', [
        n('Hunts for a bill in his name', [n('Pain: he has only just moved, nothing is in his name yet', [n('Accept a tenancy agreement'), n('Check the council tax record instead')])]),
      ]),
      n('Wait', [n('Waits for the permit to arrive', [n('Feels: stuck, he cannot park meanwhile', [n('Permit active the moment he pays')])])]),
    ]),

  'impact-map': () =>
    n('Halve calls about parking permits by the end of the year', [
      n('Residents', [
        n('Apply online without help', [n('Eligibility checker', [n('Check my postcode before I start')]), n('Plain-English form')]),
        n('Renew before the permit expires', [n('Renewal reminders', [n('Email a month before expiry')])]),
      ]),
      n('Contact centre staff', [n('Point callers to the online service', [n('Call script with the short link')])]),
      n('Enforcement officers', [n('Check permits without paper', [n('Plate lookup on their handhelds')])]),
    ]),

  ost: () =>
    n('More residents complete their application online', [
      n('People give up at proof of address', [
        n('New residents have no bills yet', [
          n('Accept a tenancy agreement', [n('Test: allow it for a month, count completions')]),
          n('Check council tax records', [n('Test: match 50 past applications by hand')]),
        ]),
      ]),
      n('People are not sure they are eligible', [
        n('Zone maps are hard to read', [n('Postcode checker', [n('Test: paper prototype with five residents')])]),
      ]),
    ]),

  okr: () =>
    n('Every council service is easy enough to use first time, without help', [
      n('Parking permits are a fully online service', [
        n('Online applications from 55% to 90%', [n('Proof of address without paperwork', [n('Agree the data share with council tax')])]),
        n('Calls about permits down 50%', [n('Renewal reminders')]),
      ]),
      n('Residents trust the service', [n('Satisfaction from 3.1 to 4.2 out of 5', [n('Plain-English content', [n('Rewrite the eligibility page')])])]),
    ]),
};

// ── A two-day Product Owner course ───────────────────────────────────────────────────────────────

const COURSE: Examples = {
  backlog: () =>
    n('Learners leave able to run their own Product Backlog on Monday', [
      n('Before the course', [
        n('Joining pack', [
          n('As a learner, I want to know what to bring, so that I can use my own product on the day', [
            n('Write the joining email'),
            n('Ask each learner for one product challenge'),
          ]),
        ]),
      ]),
      n('Day 1: from vision to backlog', [
        n('Product vision', [n('As a learner, I want to write a vision for my own product, so that I leave with something real')]),
        n('Story mapping', [
          n('As a learner, I want to map a journey in a team, so that I see how stories fit together'),
          n('As a learner, I want to slice the map into goals, so that I know what to build first'),
        ]),
      ]),
      n('Day 2: ordering and refining', [
        n('Ordering by value', [n('As a learner, I want to practise ordering with real trade-offs, so that I can defend my choices')]),
        n('Refinement', [n('As a learner, I want to split a large story, so that it fits in a Sprint')]),
      ]),
      n('After the course', [n('Follow-up', [n('As a learner, I want a check-in call a month later, so that I get help when I am stuck')])]),
    ]),

  'story-map': () =>
    n('A Product Owner course, from booking to Monday morning', [
      n('Choose and book', [
        n('Find the course', [n('Course page with outcomes [Now]'), n('Video from a past learner [Later]')]),
        n('Book a place', [n('Book and pay online [Now]'), n('Invoice for employers [Next]')]),
      ]),
      n('Prepare', [n('Get ready', [n('Joining email [Now]'), n('Bring your own product challenge [Next]')])]),
      n('Learn', [
        n('Day 1', [n('Vision board [Now]'), n('Story mapping exercise [Now]')]),
        n('Day 2', [n('Ordering game [Now]'), n('Splitting stories [Now]'), n('Practise refinement with a real team [Later]')]),
      ]),
      n('Apply', [n('Back at work', [n('One-page summary [Now]'), n('Follow-up call [Next]'), n('Alumni community [Later]')])]),
      n('Slices', [
        n('Now', [n('Product Goal: A learner can book, attend and leave with a backlog of their own')]),
        n('Next', [n('Product Goal: Learners are still using what they learned a month later')]),
        n('Later'),
      ]),
    ]),

  journey: () =>
    n('Jo, a new Product Owner sent on the course by her manager', [
      n('Before', [
        n('Gets the joining email', [n('Thinks: will this be another slide deck?'), n('Pain: does not know what to bring', [n('Ask for one real product challenge')])]),
      ]),
      n('Day 1', [
        n('Writes a vision for her product', [n('Feels: lit up, it is her real work'), n('Pain: worried she is the only beginner', [n('Mix teams by experience')])]),
      ]),
      n('Day 2', [
        n('Orders a backlog under pressure', [n('Feels: stretched, in a good way'), n('Pain: wonders how this works with her stakeholders', [n('Role-play the stakeholder conversation')])]),
      ]),
      n('Monday', [n('Back with her team', [n('Thinks: where do I start?', [n('First-week checklist in the summary')])])]),
    ]),

  'impact-map': () =>
    n('Fill every public course date for the next six months', [
      n('Past learners', [
        n('Recommend the course to a colleague', [n('Follow-up call', [n('Book my follow-up call')]), n('Referral discount')]),
      ]),
      n('Line managers', [n('Send their whole team', [n('Team booking', [n('Book five places in one go')])])]),
      n('People searching for courses', [n('Choose this course over others', [n('Outcomes on the course page', [n('Write what learners can do on Monday')])])]),
    ]),

  ost: () =>
    n('More learners use what they learned in their first month', [
      n('Back at work, there is no time to apply it', [
        n('The team carries on as before', [
          n('Bring the team to day 2', [n('Test: invite one team member free on one course')]),
          n('First-week checklist', [n('Test: send a checklist and ask what they used')]),
        ]),
      ]),
      n('Learners forget the details', [
        n('Notes are lost after a week', [n('One-page summary', [n('Test: hand out a summary, ask a month later')])]),
      ]),
    ]),

  okr: () =>
    n('Every learner changes something real in their work', [
      n('Learning sticks', [
        n('70% of learners report a change after a month', [n('Follow-up call', [n('Set up the booking link')])]),
        n('Average rating of 4.7 or more', [n('Bring your own product challenge')]),
      ]),
      n('Courses are full', [n('90% of places filled', [n('Team booking', [n('Add a group price')])])]),
    ]),
};

const BY_CONTEXT: Record<string, Examples> = { zoo: ZOO, mobile: MOBILE, saas: SAAS, service: SERVICE, course: COURSE };

/** A fresh copy of the example for this model in this context; the zoo when either is unknown. */
export const exampleFor = (modelKey: string, contextKey = 'zoo'): MindNode => {
  const set = BY_CONTEXT[contextKey] ?? ZOO;
  return (set[modelKey] ?? set.backlog)();
};
