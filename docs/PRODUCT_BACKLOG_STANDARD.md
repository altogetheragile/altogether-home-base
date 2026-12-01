# The Product Backlog Standard

One definition of a Product Backlog item (PBI) for every tool in the app, so that tools can be used in combination: a Mind Map's Epic, an Impact Map's deliverable and a Story Map's slice all arrive as the same kind of thing, and the Product Backlog, the Zoo Game and the exports to Jira, Azure DevOps, Businessmap and Trello all read it the same way.

Written 1 December 2026. Status: **draft for Al's review**. Nothing in the code depends on it yet.

## Why

Eight tools write Product Backlog items today, each its own way (as of 1 December 2026):

| Tool | Keeps Epic, Feature, Story | Records where it came from | Skips what it already sent |
|---|---|---|---|
| Product Backlog | By hand | n/a | n/a |
| User Story Map, send a slice | Yes | Yes | No |
| Impact Map, send to backlog | No | Yes | Yes |
| Journey Map, send a row | No | Yes | No |
| Coaching Studio, harvest | No | No | No |
| Project Modelling Canvas | No | No | No |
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
| **Epic, Feature, User Story** | Three levels of PBI, largest to smallest. An Epic is too big for a Sprint and is split into Features; a Feature into User Stories. | Common practice, not the Guide |
| **Task** | The Developers' plan for one PBI: "smaller work items of one day or less". It belongs to the Sprint Backlog, not the Product Backlog. | The Guide describes it; "task" is common practice |
| **Ready** | "Product Backlog items that can be Done by the Scrum Team within one Sprint are deemed ready for selection in a Sprint Planning event." | Scrum |
| **Done** | The item meets the Definition of Done: "The moment a Product Backlog item meets the Definition of Done, an Increment is born." | Scrum |
| **Released** | Delivered to its users. Separate from Done: "an Increment may be delivered to stakeholders prior to the end of the Sprint. The Sprint Review should never be considered a gate to releasing value." | Scrum's distinction; "released" as a status is common practice |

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

Two things the table does not hold yet, both needing a migration (Phase 3):

- **Its id in another tool**, so a second export updates rather than duplicates.
- **Depends on**, an item that must be Done first (the lion and its enclosure).

### Level And Kind Are Separate

`item_type` says how big an item is in the hierarchy. What it is about goes in `tags`. A "Penguin Habitat" is a `story` tagged `waterside` and `enclosure`, not an item of type "enclosure". The tools in "Mapping To Other Tools" below work the same way.

### Released

Released is a step after Done, not a status in its own right in the table today. Until it is needed outside the Zoo Game, an item that is released is `done` and its `target_release` says where it went.

### Tasks

Tasks are not PBIs. They are kept out of the Product Backlog. Where a tool produces them before there is a Sprint Backlog to hold them (Mind Map Studio's fourth level), they go into their story's `description` under "Tasks:", one per line, and the person is told.

## Sending To The Backlog

Every tool sends through one path (Phase 3, `src/lib/backlog/`). A tool's only job is to turn its own content into PBIs; the path does the rest, the same way every time:

1. **The tree is kept.** Each PBI names its parent by the sending tool's own id; the path creates parents before children and links them.
2. **Added at the end.** New items go after everything already in the backlog, in the order sent.
3. **Where it came from is recorded.** One `project_artifact_links` row per item, `derived_from`, from `<artifact id>#<kind>:<node id>`, as the Impact Map and Story Map do today.
4. **Nothing twice.** An item already sent from the same source to the same backlog is skipped, and the person is told how many were.
5. **One message.** "Sent 12 items (3 already there)".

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

## Open Questions

- Whether "Released" becomes a status in `backlog_items`, or stays the Zoo Game's.
- Whether the title limit is 120 or 200 characters. 200 is proposed: it is what Coaching Studio already uses, and it is inside Azure DevOps's 255. Jira's limit was not found in its docs.
- Whether the old `user_stories`, `epics` and `features` tables (5 stories and 3 epics on 1 December 2026) are folded into `backlog_items` (proposed) or left as they are.
