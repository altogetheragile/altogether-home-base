// A worked example for each model, all about one product: Meadowbrook Zoo, the zoo learners build
// on the Product Owner route (docs/ZOO_PO_ROUTE.md). One product across every model shows how the
// models connect.

import { MindNode, mindNode as n } from './tree';

const EXAMPLES: Record<string, () => MindNode> = {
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
        n('Nothing reminds them after the visit', [n('Seasonal email', [n('Test: one email to last month\'s visitors')])]),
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

export const exampleFor = (modelKey: string): MindNode => (EXAMPLES[modelKey] ?? EXAMPLES.backlog)();
