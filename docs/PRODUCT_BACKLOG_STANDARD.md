# The Product Backlog Standard

One definition of a Product Backlog item (PBI) for every tool in the app, so that tools can be used in combination: a Mind Map's Epic, an Impact Map's deliverable and a Story Map's slice all arrive as the same kind of thing, and the Product Backlog, the Zoo Game and the exports to Jira, Azure DevOps, Businessmap and Trello all read it the same way.

Written 1 December 2026. Status: **draft for Al's review**. Nothing in the code depends on it yet.

## Why

Eight tools write Product Backlog items today, each its own way (as of 1 December 2026):

| Tool | Keeps Epic, Feature, Story | Records where it came from | Skips what it already sent |
|---|---|---|---|
| Product Backlog | By hand | n/a | n/a |
| User Story Map, send a slice | Yes | Yes | Yes, since 2 December 2026 |
| Impact Map, send to backlog | No | Yes | Yes |
| Journey Map, send a row | No | Yes | Yes, since 2 December 2026 |
| Coaching Studio, harvest | No | Yes, since 2 December 2026 | Yes, since 2 December 2026 |
| Project Modelling Canvas | No | Yes | Yes, since 2 December 2026 |
| User Story Canvas | No | No | No |
| Mind Map Studio, open in the Product Backlog | Yes | No | No |

Titles are cut at 120 characters, 200, or not at all. The source label is written differently by each tool. The User Story Canvas and story splitting also write to a second set of tables (`user_stories`, `epics`, `features`) with their own statuses and priorities.

## The Words

Scrum's words come from the 2020 Scrum Guide and mean what the Guide says. The rest are common practice, and the app says so where it teaches them.

| Word | Meaning | Whose |
|---|---|---|
| **Product Goal** | "A future state of the product which can serve as a target for the Scrum Team to plan against." It "is in the Product Backlog." One at a time: "They must fulfill (or abandon) one objective before taking on the next." | Scrum |
| **Product Backlog** | "An emergent, ordered list of what is needed to improve the product." | Scrum |
| **Product Backlog item (PBI)** | One entry in the Product Backlog. Refinement adds "details, such as a description, order, and size. Attributes often vary with the domain of work." | Scrum |
| **Epic, Feature, User Story** | Three levels of PBI, largest to smallest. An Epic is too big for a Sprint and is split into Features; a Feature into User Stories. On a story map they are the activity, the user task and the detail (see "Story Mapping"). | Common practice, not the Guide |
| **Task** | The Developers' plan for one PBI: "smaller work items of one day or less". It belongs to the Sprint Backlog, not the Product Backlog. | The Guide describes it; "task" is common practice |
| **Ready** | "Product Backlog items that can be Done by the Scrum Team within one Sprint are deemed ready for selection in a Sprint Planning event." | Scrum |
| **Done** | The item meets the Definition of Done: "The moment a Product Backlog item meets the Definition of Done, an Increment is born." | Scrum |
| **Released** | Made available in an environment: test, staging or live. Release and deployment are the same thing here. The Guide does not make the Sprint Review a gate: "an Increment may be delivered to stakeholders prior to the end of the Sprint. The Sprint Review should never be considered a gate to releasing value." | The Guide's wording on delivery; "released" as a status is common practice |

## A PBI

Every tool reads and writes these. The names are the database columns in `backlog_items`.

| Field | What it holds | Rule |
|---|---|---|
| `title` | A short name for the item | Required. At most 200 characters; a longer text goes into `description` whole and the title is cut at a word with "..." |
| `description` | The body: for a User Story, "As a ..., I want ..., so that ..." | Plain text with line breaks |
| `item_type` | The level: `epic`, `feature` or `story` | Required. The level only, never what the item is about |
| `parent_item_id` | The item one level up | At most one parent. A story may sit directly under an epic |
| `backlog_position` | The order | The order **is** the priority. Lower comes first |
| `status` | Where it is: `idea`, `refined`, `ready`, `in_progress`, `done` | Grouped as To Do (idea, refined, ready), In Progress (in_progress), Done (done). See "Released" below |
| `acceptance_criteria` | What makes this item correct | A list, one criterion per entry. Not the Definition of Done, which is product-wide |
| `estimated_effort` | Size, as the Developers estimate it | Empty means not sized yet, which is not the same as small |
| `tags` | What the item is about: an area, a kind of thing, a theme | Free text, lower case |
| `target_release` | The timebox it is aimed at | Free text (a slice name, a release, a Sprint) |
| `source` | Where it came from, in words | One format for every tool: `<Tool>: <the thing it came from>`, for example `Story Map: Now`, `Mind map: Families plan a great day out` |
| `priority`, `priority_data`, `estimated_value` | Kept for teams that order with MoSCoW or WSJF | Optional. Never shown as a priority when the backlog is in Simple mode |

Two more, added 2 December 2026 (`20261202100000_a_pbi_knows_its_other_ids_and_what_it_waits_on.sql`):

| Field | What it holds | Rule |
|---|---|---|
| `external_ids` | Its id in other tools, by tool: `{"jira": "ZOO-12", "azure-devops": "4521"}` | A second export updates the item it made, rather than making another |
| `backlog_item_dependencies` | Pairs: `item_id` cannot be Done until `depends_on_id` is | Both in the same Initiative; never itself. Shown, not enforced, like Jira's "blocks" |

### Level And Kind Are Separate

`item_type` says how big an item is in the hierarchy. What it is about goes in `tags`. A "Penguin Habitat" is a `story` tagged `waterside` and `enclosure`, not an item of type "enclosure". The tools in "Mapping To Other Tools" below work the same way.

### Released

Released, deployed, gone live and launched mean the same thing. An item is released **to an environment**, and live production is only one of them: a team may release to a test or staging environment first.

Whether releasing is part of Done depends on the team. If their Definition of Done includes releasing to live, an item is not `done` until it is live. If it does not, releasing is a step after Done.

Neither is a status in the table today. Until it is needed outside the Zoo Game, an item that is released is `done` and its `target_release` says where it went. A future field for the environment (test, staging, live) would let "released to staging" and "released to live" both be recorded.

### Tasks

Tasks are not PBIs. They are kept out of the Product Backlog. Where a tool produces them before there is a Sprint Backlog to hold them (Mind Map Studio's fourth level), they go into their story's `description` under "Tasks:", one per line, and the person is told.

## Story Mapping

The Story Map takes its structure from Jeff Patton (*User Story Mapping*). Agreed with Al, 1 December 2026. The points about Patton below come from knowledge of his book, not a fresh reading of it.

### Three Tiers

| Tier | On the map | Becomes in the backlog | Size |
|---|---|---|---|
| **Activity** | Along the top, in the order the user does them: the backbone | Epic | Too big to build |
| **User task** | Beneath its activity, left to right in the order the user does them | Feature | About a Sprint, or more |
| **Detail** | Beneath its user task: the variations, exceptions and "what about" cases | User Story | Small enough to build and test in a Sprint |

"User task" is always said in full on the map. A plain "task" is the Developers' work in the Sprint Backlog (see "The Words"), and the two must not be confused.

### Rules

- **Activities** are named as something the user does ("Eat and drink safely"), placed in the order they do them, not prioritised (the backbone is the spine: all of it is needed), and never deleted once split. They stay as context.
- **User tasks** are steps inside an activity ("Check a dish for allergens"), ordered left to right as the user would do them and top to bottom by how necessary they are.
- **Details** are small enough to build and test in a Sprint, and each carries its own acceptance criteria.

### Principles

1. **A story is a conversation, not a document.** The card is a reminder to talk; shared understanding matters more than written detail. "As a ..., I want ..., so that ..." is a useful way to start the conversation, not a requirement.
2. **Titles are verbs.** "Check a dish for allergens", not "Allergens".
3. **Split thin and end to end.** A little of every activity first, then depth: the walking skeleton. Slices cut across details only, so every activity keeps something in the first slice.
4. **Slices are named by outcome.** "Now: Visitors can plan their trip", not "Release 1". Now, Next and Later are the positions, set by where a slice sits and never typed; the outcome is what the team writes, and it moves with the slice. Each slice also carries its Product Goal. In the app (2 December 2026): `slicePosition` and `sliceLabel` in `src/types/storyMap.ts`; a detail's mind map tag is its position, `[Now]`; a backlog item's `target_release` is the outcome.
5. **Acceptance criteria and the Definition of Done stay separate.** Criteria belong to one story and are written Given / When / Then where that helps. The Definition of Done is the bar for every item.

### Fields For A Product Or Course

A product or a course case may need fields of its own. The AI product case adds Stakes, Data source and Fallback to every story, so each one answers "what happens when the model does not know?". These stay out of the standard's core: a tool carries them for the case that needs them, and rules that apply to every story (for example "always show the source") belong in the Definition of Done.

## Sending To The Backlog

Every tool sends through one path (Phase 3, `src/lib/backlog/`). A tool's only job is to turn its own content into PBIs; the path does the rest, the same way every time:

1. **The tree is kept.** Each PBI names its parent by the sending tool's own id; the path creates parents before children and links them.
2. **Added at the end.** New items go after everything already in the backlog, in the order sent.
3. **Where it came from is recorded.** One `project_artifact_links` row per item, `derived_from`, from `<artifact id>#<kind>:<node id>`, as the Impact Map and Story Map do today.
4. **Nothing twice.** An item already sent from the same source to the same backlog is skipped, and the person is told how many were.
5. **One message.** "Sent 12 items to the backlog (3 already there)".

Built 2 December 2026: `src/lib/backlog/send.ts` (`sendToBacklog`, with `planSend`, `pbiTitle` and `sourceLabel`). The User Story Map, Impact Map, Journey Map, Project Modelling Canvas and Coaching Studio send through it. A step or user task sent with one slice is reused when a later slice is sent, so the later slice's stories hang under the epic and feature already there. The slice link goes on each User Story sent from it. Still to move: the User Story Canvas (it also writes `user_stories`, so it waits for that table to fold into `backlog_items`) and Mind Map Studio (it hands an unsaved map to the Product Backlog page, not to the database).

## Mapping To Other Tools

Checked on 1 December 2026 against each vendor's own documentation. **V** = read in the official docs. **K** = Businessmap: its knowledge base refuses automated reading, so these rest on search excerpts of its official articles and need confirming in a live account. **?** = not found in official docs.

| Standard | Jira Cloud | Azure DevOps | Businessmap (was Kanbanize) | Trello |
|---|---|---|---|---|
| `title` | Summary ? | Title, up to 255 characters, the one field every type requires V | Title, the one required import column K | `name` V |
| `description` | Description ? | Description (HTML) V | Description ? | `desc` V |
| `item_type` | Work type: Epic (parent level); Story, Task, Bug (standard level); Subtask (child level) V | Scrum process: Epic > Feature > Product Backlog Item > Task. Agile: Epic > Feature > User Story > Task. Basic: Epic > Issue > Task. CMMI: Epic > Feature > Requirement > Task V | Card types, set per board, no fixed hierarchy K | None built in; a label by convention |
| `parent_item_id` | Parent (Epic Link is deprecated) V; one parent ? | Parent-Child: "A work item can have only one Parent" V | **Many parents** allowed K | None |
| `backlog_position` | Rank V. **Lost on CSV import** ("Work item rank will not be retained") V | Backlog Priority (Scrum); Stack Rank (Agile, Basic, CMMI) V | Position in its column ? | `pos` ("top", "bottom" or a number) |
| `status` | Status, each in one of To do, In progress, Done; the categories cannot be changed V | State, in Proposed, In Progress, Resolved, Completed or Removed. **CSV import cannot set it**: everything starts New V | Columns; default board Requested, In Progress, Done, plus Backlog and Archive K | The list it is in V |
| `acceptance_criteria` | None built in | Acceptance Criteria (HTML) on PBI, Feature, Epic and Bug, and on the Agile User Story V | None built in; subtasks or a custom field | A checklist V |
| `estimated_effort` | Story point estimate (team-managed) V; Story Points (company-managed) ? | Effort (Scrum), Story Points (Agile), Size (CMMI) V | Card size: free, T-shirt or Fibonacci per board; empty counts as 1 K | None |
| `tags` | Labels, one per column on CSV import V | Tags V | Tags K | Labels V |
| `target_release` | Sprint, Fix version ? | Iteration Path V | None documented | None |
| Tasks | Subtask V | Task, as a child V | Subtasks and child cards K | Checklist items V |
| Depends on | "Blocks" link V; enforces nothing ? | Predecessor / Successor V | Predecessor / Successor; the successor is blocked until the predecessor is done K | None |
| Its id there | Key, like ABC-123 V | ID, a number V | Card ID, plus an optional Custom Card ID K | `id`, `idShort`, `shortLink` V |
| Bulk import | CSV with "Work item ID", "Work type" and "Parent"; a parent row must come before its children V | CSV; the hierarchy is indented "Title 1", "Title 2" columns; up to 1,000 items a file V | **Excel, not CSV** K | **No general import**: copy and paste, the API, or a Power-Up V |

What this settles:

- **One parent, three levels** is the shape every tool can take. Azure DevOps's Scrum process is the closest match: Epic > Feature > Product Backlog Item > Task, which is the standard with "User Story" called "Product Backlog Item".
- **Order does not survive an import** into Jira, and Azure DevOps uses a different field per process. The export writes items in backlog order and says so; it cannot promise the rank lands.
- **Statuses fall into three groups everywhere** (Azure DevOps splits Done into Resolved and Completed). Our To Do / In Progress / Done grouping maps to all of them.
- **Businessmap allows many parents.** The standard keeps one. Nothing is imported from Businessmap today, so nothing is lost; an importer would have to choose.
- **Jira now says "work item", "work type" and "space"** in place of issue, issue type and project. Older help pages and many CSVs still use the old names.

### Our Exports Today

`src/utils/backlog/backlogCsv.ts` predates this check and falls short of it:

| Export | Problem |
|---|---|
| Jira | Writes "Epic Link", which Jira has deprecated, and no "Work type" or "Parent", so everything arrives as one type with no hierarchy |
| Azure DevOps | No work item type column and no "Title 1" / "Title 2" hierarchy, so the tree is lost |
| Trello | Trello has no general CSV import, so this file cannot be opened in Trello without a Power-Up |

Putting these right is part of Phase 3, once items carry their tree everywhere.

## The Zoo Game

The Zoo Game keeps its own `BacklogItem` (`src/components/zooGame/types.ts`) and never reads or writes `backlog_items`. It shares the standard's words and gets one translation file for the hand-over from the Product Owner route (`docs/ZOO_PO_ROUTE.md`). The hand-over is one way: nothing goes back from the game.

| Standard | Zoo Game | Note |
|---|---|---|
| `title` | `name` (and `needName`, what was asked before the Developers chose how) | |
| `description` | `story` | |
| `item_type` | `category`: `need` and `epic` are levels; `enclosure`, `exhibit`, `amenity`, `flora`, `path` are kinds | Levels map to `item_type`; kinds to `tags` |
| `parent_item_id` | An epic holds `epicMembers` until it is split; split items do not point back | The translation keeps the epic as the parent |
| `backlog_position` | Position in the backlog list | The order is the priority, as in the zoo |
| `status` | `backlog`, `committed`, `done`, `open` | backlog is To Do; committed is In Progress; done is Done; open is Released |
| `acceptance_criteria` | `acceptance[]` | |
| `estimated_effort` | `estimate`, with `unsized` until the Developers size it | |
| `target_release` | `sprintNumber` | |
| `tags` | `zone`, and the kind from `category` | |
| Depends on | `enclosureId` on an animal | The first real use of the link |
| Tasks | `tasks[]`, the Developers' plan, ticked off | Exactly the standard's view of tasks |

**What crosses into the game.** A PBI crosses only if it names something the game can build: an area, an animal, a habitat, a facility, a path or bridge, or scenery. Anything else stays where it was made.

## Synonyms

The app teaches one word and recognises the others: the interface uses the word in the first column, an import accepts any word in the second, and the first time a learner meets a term it can say what it is often called. "Same" means interchangeable; "nearly" means the difference is worth teaching.

| Our word | Also called | Same or nearly | Where you will hear it |
|---|---|---|---|
| Sprint | Iteration | Same | Azure DevOps, SAFe, XP |
| Sprint | Timebox, delivery timebox | Nearly: every Scrum event is timeboxed; the Sprint is the one that holds the others | Many methods |
| Daily Scrum | Daily stand-up, stand-up, huddle | Nearly: the Daily Scrum is for the Developers, about progress toward the Sprint Goal, and nobody has to stand | Everywhere |
| Product Backlog | Backlog | Same | Jira, Trello |
| Product Backlog item | Work item, issue, card, ticket, requirement | Same in a backlog tool | Jira ("work item"), Azure DevOps, Businessmap, Trello |
| Epic | Epic | Same word, different size: a SAFe Epic is far larger | SAFe |
| Feature | Capability, theme | Nearly | SAFe |
| User Story | Story, Product Backlog Item | Same | Azure DevOps's Scrum process calls this level "Product Backlog Item" |
| Released | Deployed, live, launched, shipped, gone live | Same | Everywhere |
| Done | Complete, closed, resolved | Nearly: Done means it meets the Definition of Done, not only that the work stopped | Jira, Azure DevOps |
| Increment | Version, build | Nearly: an Increment exists once an item is Done, released or not | Jira ("Fix version") |
| Product Goal | Release goal, objective, milestone | Nearly | Older Scrum, OKRs |
| Sprint Review | Demo, showcase | Not the same: the Review is a working session with stakeholders, not a presentation | Everywhere |
| Sprint Retrospective | Retro, lessons learned | Nearly: lessons learned usually happens once, at the end | Retro everywhere; lessons learned in project management |
| Developers | Development Team, dev team | Same people; the 2020 Guide dropped "Development Team" | Scrum before 2020 |
| Size | Estimate, story points, effort | Nearly: story points are one unit of size, and not a Scrum term | Jira, Azure DevOps |
| Activity (story map) | Backbone, backbone step | Same | Patton; the app before December 2026 |
| User task (story map) | Step, walking skeleton card | Same | Patton |
| Detail (story map) | Smaller story, sub-story | Same | The app before December 2026 |

The SAFe entries are from knowledge of SAFe, not checked against its glossary.

## Open Questions

- Whether "Released" becomes a status in `backlog_items` with an environment, or stays the Zoo Game's.
- Whether the title limit is 120 or 200 characters. 200 is proposed: it is what Coaching Studio already uses, and it is inside Azure DevOps's 255. Jira's limit was not found in its docs.
- Whether the old `user_stories`, `epics` and `features` tables (5 stories and 3 epics on 1 December 2026) are folded into `backlog_items` (proposed) or left as they are.
