# Mind Maps

Mind maps as a way into the modelling tools: think in MindManager (or any mind map tool), bring
the map into the App, and take the App's models back out as mind maps.

Decided with Al, 30 November 2026: **one engine, two front doors.** It is for Al first, and should
grow into a tool other people use.

## The Idea: The Level Says What A Node Is

A model is a tree where the depth of a node gives its type. On a Product Backlog map the centre is
the Product Goal, the first branches are Epics, then Features, then User Stories, then the Tasks of
a Sprint plan. The centre is always the purpose the rest serves, so every branch can be asked "how
does this move us towards the centre?".

The models live in `src/lib/mindMap/models.ts`: Product Backlog, User Story Map, User Journey,
Impact Map, Opportunity Solution Tree, OKRs. Each level has an open question, in the coaching style
of [VISION_TO_VALUE.md](VISION_TO_VALUE.md). Adding a model is adding an entry.

Depth gives the default type; real maps are uneven, so a reader flattens or reports what does not
fit rather than refusing it.

## The Engine (`src/lib/mindMap/`)

No Supabase, no React: plain TypeScript, so either door can use it and it can be lifted out.

| File | What it does |
|---|---|
| `tree.ts` | The one shape: `MindNode { id, text, note?, children }` |
| `freemind.ts` | Writes and reads FreeMind `.mm`, the format most tools import |
| `mindmanager.ts` | **Reads** MindManager `.mmap` (a zip; the tree is in `Document.xml`) |
| `opml.ts` | Writes and reads OPML 2.0, notes in `_note` |
| `markdown.ts` | Writes and reads a Markdown outline (bullets, or headings for upper levels) |
| `files.ts` | One entry point for a dropped file; picks the reader by extension, then by content |
| `models.ts` | The models and their levels |
| `adapters/` | App artifact to tree and back, one file per artifact |

**We write `.mm`, never `.mmap`.** A hand-written `.mmap` without MindManager's full schema has
crashed MindManager 13. MindManager opens `.mm` with File > Import > FreeMind. Reading `.mmap` is
safe and saves Al an export step: save in MindManager, import the file as it is. Files from before
MindManager 6 are not zips and are refused with a way forward.

**The `.mm` carries what the studio shows** (checked in MindManager on 1 Dec 2026):

- **Level names** go as a FreeMind attribute, `<attribute NAME="Level" VALUE="Story"/>`, which
  MindManager shows as a tag on the topic. FreeMind's `DETAILS` text is ignored by MindManager,
  and MindManager callouts cannot be written in `.mm` at all. Reading a `.mm` ignores the
  attribute: the level always comes from depth.
- **Sides** follow the studio's layout. FreeMind lists each side top to bottom, and our maps read
  clockwise, so the left side is written bottom branch first, and read back reversed when every
  right branch comes before every left one. Files with sides mixed (our exports before this, or
  other tools') keep file order.
- **Colours**: each branch's line colour (`<edge COLOR>`) and a tint behind its first topic.

**The contract rule:** the App's artifact types (`StoryMap`, `ImpactMap`, `JourneyMap`) are the
contract. The mind map side converts into and out of them; it never defines its own version of a
story map. Two models of the same thing drift apart.

## Story Map Adapter

A mind map has no rows, so the Now / Next / Later slices travel as plain text that survives every
format and can be edited by hand in MindManager:

- each smaller story carries its slice as a tag: `Pay online [Now]`
- a last branch called **Slices** lists the slices in order, each with `Product Goal: ...` beneath it

On import, tags match slices whatever the case; a tag with no slice adds one; a story with no tag
is Not sliced yet; nodes deeper than a smaller story join the smaller stories under their story,
and the import says so. Our own `.mm` keeps node ids, so a map that goes out and comes back keeps
them; MindManager drops them, which matters only once we merge rather than replace.

## Backlog Adapter

A Product Backlog map opens in the Product Backlog tool (Save as > Open in the Product Backlog,
shown when Projects is on or to an admin). `adapters/backlog.ts` turns depth into `item_type`:
Epic, Feature, User Story, each with `parent_item_id` set to the item above it, in the map's
clockwise order. The centre, the Product Goal, becomes every item's `source`. A note becomes the
item's description.

The Product Backlog has no tasks, because tasks belong to a Sprint plan, so ideas below a story go
into its description under "Tasks:", deeper ones indented. Empty leaves are dropped. The page is
told what changed shape.

The hand-off waits in `sessionStorage` until a signed-in visitor sees it, so going via sign in
does not lose it. It arrives as the unsaved draft; Save to Initiative writes it to
`backlog_items`, which now keeps each child's parent (it used to write the draft flat). The
backlog page's Export already does the Jira / Azure DevOps CSV.

## Front Door 1: In The App (Increment 1, built)

The Story Map toolbar has **Mind map** (download `.mm`) and **Import** (`.mm`, `.mmap`, OPML or
Markdown; replaces the map after a confirm).

## Front Door 2: Mind Map Studio (Increment 2, built)

`/mind-map`, for anyone, no account. `src/components/mindMap/`:

| File | What it does |
|---|---|
| `MindMapStudio.tsx` | The page: toolbar, keyboard, undo, the coaching card, the start screen |
| `MindMapCanvas.tsx` | Pan, zoom, select, drag a branch onto another, type in place |
| `MapDrawing.tsx` | The map as SVG; the same drawing makes the PNG and SVG exports |
| `MindMapOutline.tsx` | The same tree as an outline |
| `look.ts` | Branch colours, fonts, text measuring |

- **Visual first.** Branches are tapering ribbons in one colour per first branch; first branches are
  pills; deeper ideas sit on a line in their branch colour. `src/lib/mindMap/layout.ts` places
  everything (balanced, read clockwise) and is tested on its own.
- **The model names the levels.** Level names show above each node (toggle "Levels"), the outline
  labels every row, and the coaching card shows where the chosen idea sits in the chain and asks
  the question that draws out the next level ("What capability makes up this Epic?").
- **Keyboard like MindManager.** Tab adds a child, Enter a sibling after, Shift+Enter a sibling
  before, typing replaces the text, F2 edits, Space folds, arrows move by where things are on
  screen, Alt+arrows reorder, Cmd+Z undoes. Typing into one idea is one undo step.
- **"+" handles like MindManager** round the chosen idea: out from the centre adds a child, above and
  below add an idea beside it (on the left's first branches, read clockwise, above comes after),
  back towards the centre inserts a parent (`insertParent` in `edit.ts`). The centre takes children
  only, either side. They sit on the screen, not in the drawing, so exports never show them.
- **Examples in five contexts** (`src/lib/mindMap/examples.ts`): Meadowbrook Zoo, Sprout (a habit
  tracker app), Rota (shift scheduling for care homes), a council parking permit service and a
  two-day Product Owner course. Within a context every model is about the same product. Chosen on
  the start screen ("Examples from"), remembered in the browser. A test holds every example to the
  house style and checks the Story Map ones open in the App unchanged.
- **Branches with their own levels.** A model can name a first branch whose levels mean something
  else: on a Story Map, "Slices" reads Slices > Slice > Product Goal, not Backbone step > Story.
- **Three views.** Map, map and outline, outline. One tree, so they cannot disagree.
- **Files.** Save as `.mm`, PNG, SVG, OPML, Markdown; open `.mm`, `.mmap`, OPML, Markdown.
  A Story Map model opens in the App's User Story Map when AI Tools is on (or for an admin).
- **My Maps** (`src/lib/mindMap/library.ts`, localStorage `mindMaps.library.v2`): every map kept side
  by side, most recent first, with a preview, its model, size and when it changed. Open, copy,
  delete (asks first). New starts another map; the one you had stays in the list. Each save reads
  the stored list afresh and changes only its own map, so two tabs do not overwrite each other.
  The single map from before the list (`mindMaps.current.v1`) moves in on first load. A map with
  nothing in it is not listed, and neither is an example until its first change: "See an example"
  opens a copy marked `example`, with a line saying so, and looking leaves no trace. The examples
  themselves are code (`examples.ts`) and never change.
- **Switch:** `site_settings.show_mind_maps`, off by default; in the Site editor under
  "Inside Resources". Admins see the page with a banner while it is off.

**Safari gotcha found building it:** WebKit resolves `url(#id)` to the first element with that id in
the page and does not re-resolve when it goes. The start screen's previews shared gradient ids
with the map, and closing it left the centre with no fill. Every drawing now has its own ids
(`useId`).

## Later

- Saving maps to the account when signed in, so they follow you between devices, and to an Initiative
- Impact Map and Journey Map adapters (the types are already trees)
- Re-import that merges by id instead of replacing
- Coached questions per node through `coach-reflect`, on request only: the coach asks, it does not
  write the map
- Cross-links (one story serving two journey steps) as FreeMind arrow links
