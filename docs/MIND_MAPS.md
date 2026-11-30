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

## Front Door 1: In The App (Increment 1, built)

The Story Map toolbar has **Mind map** (download `.mm`) and **Import** (`.mm`, `.mmap`, OPML or
Markdown; replaces the map after a confirm).

## Front Door 2: Standalone (Increment 2, next)

A page anyone can use without signing in: pick a model, build the tree in an outline editor that
names each level ("Epic", "Feature") and asks its question, import any readable file, export
`.mm` / OPML / Markdown, and for the backlog model the Jira / ADO / Trello CSV the backlog
already writes. For a model with an App tool, "Open in the App" hands the tree over.

Open question before building: **AI Tools is switched off for the public**, so a page behind the
`ai_tools` guard is a 404 to anyone signed out. The standalone page needs its own switch (a new
`show_mind_maps` column) or to sit outside the guard.

## Later

- Impact Map and Journey Map adapters (the types are already trees)
- Re-import that merges by id instead of replacing
- Coached questions per node through `coach-reflect`, on request only: the coach asks, it does not
  write the map
- Cross-links (one story serving two journey steps) as FreeMind arrow links
