# Build A Zoo: Product Owner Route Test Run

The facilitator pack for the first run of the Product Owner route (`docs/ZOO_PO_ROUTE.md`, Build Order step 0). Written 1 December 2026.

The run is a test of the route, not a course. It answers three questions before anything else is built:

1. **Does the hand-over feel like a payoff?** If a team's discovery work visibly changes the zoo they then run, the import is worth building.
2. **Are the Wizard's three questions enough?** Which areas, for whom, which first. If a day's discovery cannot fit through them, the import has to carry more, and we need to know what.
3. **Where does the route catch?** Every place a tool is missing, awkward or slow goes in the friction log, and from there onto the "PO Route" backlog in the Build A Zoo Initiative.

The hand-over is done by hand. Tools that do not exist yet have stand-ins. Timings are guesses for the run to correct.

## Before The Day

- [ ] One Initiative per team in the app, named for the team, so each team's artifacts stay together.
- [ ] Print the press release (Handout 1), one per person.
- [ ] Print the step sheets (Sheets 1 to 8), one set per team.
- [ ] Print the hand-over sheet (Sheet 9) for the facilitator only.
- [ ] Sticky notes in three colours (activity, user task, detail), markers, a wall per team.
- [ ] The zoo game open on the facilitator's screen at `/zoo-game`, at the Backlog Wizard.
- [ ] The friction log (end of this pack) to hand, for the facilitator.

## The Day At A Glance

| Time | Step | Tool | Credit |
|---|---|---|---|
| 0:00 | Handout: the press release | Paper | Amazon "working backwards" |
| 0:15 | 1. Vision | Product Vision Canvas (`/canvases`) | Roman Pichler |
| 0:45 | 2. Stakeholders | Power/Interest Grid: **stand-in** | Mendelow |
| 1:15 | 3. Who it serves | Persona Studio (`/personas`) | Alan Cooper |
| 1:45 | Value Proposition Canvas | **Skipped** for this run | Strategyzer |
| 1:45 | 4. Their experience | Customer Journey Map (`/journey-map`) | Common practice |
| 2:45 | 5. What it could do | User Story Map (`/story-map`) | Jeff Patton |
| 4:00 | 6. What first | Now, Next, Later slices on the map | Janna Bastow; Patton's release slices |
| 4:30 | 7. The Product Backlog | Send Now to the Product Backlog, order by WSJF | Don Reinertsen |
| 5:15 | Hand-over into the zoo | **By hand** (Sheet 9) | |
| 5:30 | 8. The Sprint | Sprint Goal as a hypothesis, then play | Scrum Guide; Gothelf and Seiden |
| 6:30 | Debrief | The three questions at the top | |

## Whose Rule Is It

Say this at the start and again whenever a step leans on it. Learners should always know which rules are Scrum's and which are the course's.

**Scrum's (2020 Scrum Guide).** "The Product Goal is in the Product Backlog. The rest of the Product Backlog emerges to define 'what' will fulfill the Product Goal." The Product Owner orders the Product Backlog. "They must fulfill (or abandon) one objective before taking on the next." The Sprint Goal is the single objective for the Sprint.

**The course's.** The tools and their order. Now, Next and Later. WSJF as the way to order. The hypothesis format for goals. That a Product Goal covers two to six months is Pichler's view; the Guide calls it "the long-term objective" and puts no time on it.

---

## Handout 1: The Press Release

The text is in `docs/ZOO_PO_ROUTE.md` under "The Press Release". Hand it out as it stands.

**Facilitator notes.** The press release is given, not written. It fixes the product and its scope, so whatever the learners invent is something the game can build. It names all four areas without saying which opens first, and all three visitor groups without saying which matters most. Those are the learners' calls; do not answer them.

---

## Sheet 1: Vision

**Tool.** Product Vision Canvas, in the team's Initiative.

**Do.** Fill the canvas from the press release: the vision, the target group, the needs, the product and the business goals. Keep the vision to one sentence that would still be true if the zoo had different animals.

**Carry forward.** The vision sentence and the target group.

**Facilitator notes.** Watch for a vision that is a feature list ("a zoo with lions and a cafe"). Ask what would still be true if every animal changed.

**Watch for.** Does the canvas ask anything the press release has already answered? That is time the route could save.

---

## Sheet 2: Stakeholders

**Tool.** No Power/Interest Grid in the app yet. **Stand-in:** a two-by-two on the wall (power up the side, interest along the bottom), or the Impact Map's actors at `/impact-map` ("whose behaviour can help or hinder the goal").

**Do.** Name everyone with a stake in the zoo. Place each one: manage closely (high power, high interest), keep satisfied, keep informed, monitor.

**Carry forward.** The "manage closely" quarter. These people are invited to the Sprint Review.

**Facilitator notes.** The game's Sprint Review draws on six stakeholders (Sheet 9). Do not show the learners the list; see who they find on their own.

**Watch for.** Did the Impact Map stand-in help or get in the way? This decides how much the real grid matters (Build Order step 4).

---

## Sheet 3: Who It Serves

**Tool.** Persona Studio, in the team's Initiative.

**Do.** One persona per visitor group the team wants to serve, at least one. Choose one as the **primary persona**: the visitor the zoo is mainly for. Persona Studio has no way to mark it yet, so start that persona's name with "Primary:".

**Carry forward.** The primary persona and the visitor group it belongs to.

**Facilitator notes.** The primary persona must belong to one of the press release's three groups: families with young children, animal enthusiasts, or visitors wanting a comfortable, unhurried day. Say so if a team invents a fourth; the game cannot simulate one.

**Skipped this run:** the Value Proposition Canvas. Strategyzer's licence terms need checking before it is built into the product. Note on the friction log if a team clearly needed it.

---

## Sheet 4: Their Experience

**Tool.** Customer Journey Map (`/journey-map`), in the team's Initiative.

**Do.** The primary persona's day at the zoo, from deciding to go to getting home. For each stage: what they do, think and feel, where it hurts, and the opportunity.

**Carry forward.** The pains and opportunities. They become stories on the map.

**Facilitator notes.** The game simulates the visit: arrive, come in through the entrance, walk the paths between areas, eat, use the toilets, rest, leave. A journey that skips food or rest is a journey the game will punish later, and that is the lesson. Do not prompt for it.

**Watch for.** Teams spending long on stages the game does not model (booking tickets, the drive). The zoo preset for the journey map (Build Order step 3) would start them at the gate.

---

## Sheet 5: What It Could Do

**Tool.** User Story Map, in the team's Initiative.

**Do.** Built as a group, one tier at a time: write alone in silence, share, group and consolidate.

1. **Activities.** What the visitor does, named as a verb ("Eat and drink"), left to right in the order of their day. Not prioritised: the visitor needs all of them.
2. **User tasks.** The steps the visitor takes inside each activity ("Find somewhere to sit"), left to right as they would do them, top to bottom by how necessary they are.
3. **Details.** Under each user task, the variations, exceptions and "what about" cases, small enough to build in a Sprint, highest priority at the top.

Titles are verbs. "As a ..., I want ..., so that ..." is a good way to start the conversation about a detail, not a form to fill in.

Learners may know the tiers as the backbone, stories and smaller stories. The app says so in its help and when you hover over a tier.

**Carry forward.** The whole map.

**Facilitator notes.** Say "user task" in full: a plain "task" is the Developers' work in the Sprint Backlog, later in the day. Left to right is the sequence; top to bottom, priority falls and detail rises. Every pain from the journey map should land somewhere on the map. Ask "where did the hungry family go?" if one has not.

---

## Sheet 6: What First

**Tool.** The slices on the same Story Map.

**Do.** Draw the Now, Next and Later lines across the details. Every activity keeps something in Now (the walking skeleton). Name each slice by its outcome, "Now: Visitors can find their way round", not "Release 1". Write each slice's Product Goal in the hypothesis format:

> We believe **[this outcome]** will result in **[this benefit]**. We will know when **[this measure]**.

**Carry forward.** The Now slice and its Product Goal.

**Facilitator notes.** The roadmap comes after the map because the map is too much for one Product Goal. The press release's last answer ("each area should earn its place") is a hint at a measure.

---

## Sheet 7: The Product Backlog

**Tool.** Story Map > send the Now slice to the Product Backlog. Then open the Product Backlog and choose WSJF.

**Do.** Order the backlog by WSJF: cost of delay divided by job size. The Product Owner gives the cost of delay; the Developers give the job size.

**Carry forward.** The ordered Product Backlog and its Product Goal.

**Facilitator notes.** WSJF is the course's choice, not Scrum's. It fits the zoo's own rule: the Product Owner says what, the Developers decide how.

---

## Sheet 8: The Sprint

**Tool.** The zoo game, after the hand-over (Sheet 9).

**Do.** At Sprint Planning, write the Sprint Goal as a hypothesis, with a measure the zoo can show (for example, "families stay longer than four hours", "food complaints halve"). Then play the Sprint.

**Facilitator notes.** The game takes the Sprint Goal as plain text for now; the measure is checked by eye at the Sprint Review (Build Order step 5).

---

## Sheet 9: The Hand-Over (Facilitator Only)

Today the game starts with three questions, the Backlog Wizard. Answer them from the team's work, and note everything the team did that the three questions had no room for.

| The Wizard asks | Take the answer from | Note if it did not fit |
|---|---|---|
| What will your zoo have in it? (areas) | The activities or user tasks on the map that name an area | |
| Who are you building it for? (families, enthusiasts or comfort seekers) | The primary persona's group | |
| Which will you open first? | The area at the top of the Now slice | |

Then, outside the Wizard, by hand:

| The zoo needs | From the team's work | How, today |
|---|---|---|
| The Product Backlog's order | The Now slice, in WSJF order | Compare with the order the Wizard produced; note where they differ |
| The Product Goal | The Now slice's goal | Read it out at the zoo's Sprint Planning |
| Sprint Review stakeholders | "Manage closely" | Match each to the game's six: Margaret (the owner), Dev (the head keeper), Councillor Hale (the council), Mrs Okafor (a local school), Tomas (a supplier), Joy (the visitor panel) |

**A story crosses into the game only if it names something the game can build.** A story that does not stays on the map. What the game can build today:

- **Areas:** Big Cats, Waterside, Savanna, Forest, Aviary.
- **Animals:** lion, tiger, leopard, cheetah; penguins, seals, otters, flamingos, reef; elephant, giraffe, zebra, rhino, hippo, buffalo, antelope, meerkats, camel; eagle, parrots, owl, toucan, peacock, ostrich, emu; bear, panda, wolves, fox, gorilla, monkeys, kangaroo.
- **Habitats:** small, medium and large enclosures; paddock; tank.
- **Facilities:** kiosk, cafe, toilets, picnic area, seating.
- **Getting about:** pathway, bridge, signpost, entrance.
- **Scenery:** trees, bushes, flowerbed, hedge, river, pond, rocks, fountain.

**Two mismatches to watch for**, found while writing this pack:

- **The car park.** The press release says visitors "arrive by car, park", and the journey map will start there, but the game has no car park. Any car park story stays on the map.
- **The gift shop.** The press release says "no rides, hotel or shop", but the game's toolbox has a Gift Shop. If a team asks for one, decide on the day and note it; the press release or the toolbox needs to change.

---

## The Friction Log

One line for every catch. It goes onto the "PO Route" backlog in the Build A Zoo Initiative afterwards.

| Step | What happened | Who hit it | How long it cost | Idea |
|---|---|---|---|---|
| | | | | |

## Debrief

Ask the team, then answer for yourself:

1. Did anything you did in the morning change what happened in the zoo? What?
2. Was there anything you worked out that the zoo ignored?
3. Which step would you cut if the day were half as long?

And for the build:

1. **Payoff:** did the hand-over feel like one? (Yes / Partly / No, and why)
2. **The Wizard:** were three questions enough? List what did not fit.
3. **Order:** which friction items block the import, and which can wait?
