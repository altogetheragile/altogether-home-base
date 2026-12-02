// The AI Tools Hub card for each live tool (see src/pages/AIToolsHub.tsx). Names, routes and
// stages come from the pipeline registry; this holds only what the hub says about each.

export type Mode = "Coached" | "Guided" | "Free-form";

export interface HubCard {
  key: string;
  /** What you get from it, in one line. */
  line: string;
  mode: Mode;
  /** Where its work goes next, when it hands on. */
  sendsTo?: string;
}

/** Display order. Every live tool in the registry has exactly one card. */
export const HUB_CARDS: HubCard[] = [
  { key: "coaching-session", mode: "Coached", line: "Bring whatever is on your mind. The coach helps you think it through, then sends each goal, idea, probe or measure to the tool where it belongs.", sendsTo: "Any tool" },
  { key: "product-vision", mode: "Coached", line: "Say who it is for, what changes for them and why you, on one page." },
  { key: "business-case", mode: "Coached", line: "Make the case for the change: the options, the costs and benefits, and the risks." },
  { key: "bmc", mode: "Coached", line: "See how the idea creates, delivers and captures value, one block at a time." },
  { key: "impact-map", mode: "Guided", line: "Trace a goal through the people who can move it to what you might build.", sendsTo: "Product Backlog" },
  { key: "persona", mode: "Coached", line: "Meet the person you are building for, and say what you know about them." },
  { key: "journey-map", mode: "Coached", line: "Walk a persona through their journey to find the pains worth solving.", sendsTo: "User Story Map, Product Backlog" },
  { key: "story-map", mode: "Coached", line: "Lay out the user's flow and slice the thinnest release that still works.", sendsTo: "Product Backlog" },
  { key: "user_story", mode: "Free-form", line: "Draft user stories with AI and arrange them on a canvas." },
  { key: "product-backlog", mode: "Free-form", line: "Order what comes next, with every item tracing back to where it came from." },
  { key: "ways-of-working", mode: "Coached", line: "Agree how the team works, and pick one thing to improve at each retrospective." },
  { key: "probe-tracker", mode: "Coached", line: "Run each option as a safe-to-fail probe, then keep it or kill it." },
  { key: "benefits-scorecard", mode: "Coached", line: "Check whether the numbers actually moved, against a target you set first." },
  { key: "project-model", mode: "Free-form", line: "Sketch the Initiative freely with hexagons, knowledge items and sticky notes.", sendsTo: "Product Backlog" },
];

/** A tool on the hub that is not a pipeline stage tool: it saves no artifact and has its own
 *  switch in Admin, so it shows only when that switch is on. */
export interface HubExtra extends HubCard {
  name: string;
  route: string;
  /** The site setting, `show_<feature>`, that turns it on. */
  feature: string;
}

export const HUB_EXTRAS: HubExtra[] = [
  { key: "mind-map", name: "Mind Map Studio", route: "/mind-map", feature: "mind_maps", mode: "Free-form", line: "Think in branches, then open the map as a product backlog.", sendsTo: "Product Backlog" },
];
