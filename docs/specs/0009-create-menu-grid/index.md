# 0009. Create menu on the grid

**Date**: 2026-12-15
**Status**: Accepted

## Summary

Clicking an empty spot in the week or month grid opens a small menu (create Stint, create Task, create Note, create Event) at the pointer, and the new item lands on that day at that time. Popups (features 14 to 16) are not built yet, so a new item appears as `untitled`, gets selected and focused, and fires the existing "open item" seam; when the popups land they open from it with no change here. A Stint made from the grid is a finished block with 0 focused minutes (you fill in the real focus later), and the entry hides while a Stint is running or paused. This is the first feature that writes to the data store, in memory only: nothing survives a reload until Phase 3.

## Requirements

**User stories**:
- As someone planning my week, I want to click a time on the grid and pick what to create, so that a new task, note, event or Stint appears right where I clicked.
- As someone who logs focus after the fact, I want to drop a Stint block on any slot, so that my calendar shows when I worked even if I did not run the timer.
- As someone who uses the keyboard inside menus, I want arrows, Enter, Escape and a letter per row to work once the menu is open, so that I never have to aim at a small row.
- As the builder of features 14 to 16, I want every new item to arrive selected through the `onOpenItem` seam, so that each popup only has to open, not create.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):
- **AC-1**: In the week view, a primary click on empty space in a day column (the existing `onEmptyClick` rule of spec 0006 AC-11: no button ancestor) opens the create menu at the pointer, for that day and the minute under the pointer rounded down to 15. The menu matches Figma `Element creation 1/2` (`2618:2045`): the `Menu` surface from spec 0002 with, in this order, `create Stint` (Stint logomark), `create Task` (`square-check`), `create Note` (`text-edit`), `create Event` (`calendar-1`), each row with a trailing key chip `S`, `T`, `N`, `E`. The menu is named `Create on Wednesday 16 December at 11:15` (full day label, time in `formatMinutes`). Right clicks never open it.
- **AC-2**: In the month view, a primary click on empty space in a card of the shown month (spec 0007 AC-6 rule) opens the same menu at the pointer, for that day at the current time of day rounded down to 15, read with `useReadNow()`. A click on a greyed card (other month) opens nothing. A click on an empty card while the day popover is open closes the popover and then opens the menu (spec 0007 AC-5: an outside click closes it, then acts as normal). On a past or future day the time is still today's time of day.
- **AC-3**: `create Stint` shows on any slot, past or future, only when no Stint is running or paused (`useStint()` is undefined). While one is live the row is left out (not disabled), the menu has three rows, and `S` does nothing.
- **AC-4**: Picking `create Task`, `create Note` or `create Event` adds one item on the clicked day at the clicked minute, shaped exactly as the **New item shapes** table below: no project, empty title (shown as `untitled`), events one hour long and capped at midnight. It shows in place at once (week: in the cascade at its time; month: as a row in day order, or counted in `+N items` when the card is full).
- **AC-5**: Picking `create Stint` adds a finished Stint block on the clicked day: start at the clicked minute, end one hour later capped at midnight, `focusedMin` 0, no title, no notes. It never starts the Stint clock, never changes the Stint bar, and Stats (feature 23) adds nothing for it until its focused time is set.
- **AC-6**: After a pick the menu closes, and the new item is selected (`aria-current="true"`), focused, scrolled into view clear of the sticky header, and `onOpenItem(date, id)` fires exactly once. In the month view the clicked day becomes the view's date; the new item counts as visible when its index in the day's list is below the number of rows `fitDay` shows for that card, and otherwise focus goes to the day card instead, the item is still selected and `onOpenItem` still fires once.
- **AC-7**: When the menu opens, focus moves to its first row. `↑` and `↓` move between rows, `Enter` or `Space` picks the highlighted row, and `S`, `T`, `N`, `E` pick their row directly. `Escape` closes it with nothing created and focus back on the element that had it when the menu opened (the same after an outside click). While the menu is open, app shortcuts (`W` `M` `T` `C` `K` `S` `P`, arrows, `Escape`) do not fire, and no key reaches the grid.
- **AC-8**: A click anywhere outside the open menu (grid, item, bottom bar) only closes it: nothing is created, no new menu opens, nothing is selected and no bottom bar control acts. The page does not scroll while the menu is open. A view change while it is open (browser back or forward) closes it.
- **AC-9**: Creating replaces the items array in the data store with a new one holding every old item unchanged plus the new one; no existing item or array is mutated. Nothing is written to any storage: a reload shows the fixtures again.
- **AC-10**: Stories cover the menu with all four rows, with a running Stint and with a paused Stint (three rows), and the app flow on the fixture scenarios with `STORY_NOW`. Play functions check AC-1 to AC-8: a week click then `create Task` puts an `untitled` task at the clicked slot, selected; a month click then `E` creates an event at the story time; `Escape` and an outside click create nothing; the Stint row hides while a Stint is live. Every story passes the Storybook a11y check.

## Decision

**Chosen option**: Option 1: one modal create menu owned by a `create-menu` feature and mounted by `App`, opened through a widened `onEmptyClick` seam that carries the pointer, with the new item handed back to the grid as a `reveal` prop, built by a pure function and added by the first data store action.

The grids stay in charge of their own selection; the menu feature owns the menu; `src/data` owns building and adding the item; `App` wires the three together.

**Implementation skills**: `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.claude/skills/vercel-react-best-practices/`) · `vercel-composition-patterns` (`vercel-labs/agent-skills`, `.claude/skills/vercel-composition-patterns/`) · `shadcn` (`shadcn-ui/ui`, `.claude/skills/shadcn/`, the Radix DropdownMenu under `Menu`) · `vitest` (`antfu/skills`, `.claude/skills/vitest/`) · `write-stories` (`storybookjs/skills`, `.claude/skills/write-stories/`) · `test-stories` (`storybookjs/skills`, `.claude/skills/test-stories/`)

**Calls made in this spec** (small decisions settled here, each with the runner up):
- **The menu is modal** (`modal` on the Radix root). Radix then swallows the outside pointer down, so a click away only closes (AC-8), the page cannot scroll the menu off its point, and the page behind is hidden from screen readers while it is open. Prove it with the outside click play test under `prefers-reduced-motion: reduce` too (no exit animation, so the menu unmounts at once): if the click of the closing gesture still reaches the grid, `App` ignores `onEmptyClick` while a request is open or still closing (until the menu's exit finishes). Runner up: non modal plus a flag that ignores the next `onEmptyClick` after a dismiss (more state, and a click on an item or the bottom bar would still act).
- **Anchored by a zero size trigger at the pointer.** `CreateMenu` renders `MenuTrigger asChild` around an empty `position: fixed` `<span>` at the click's `clientX` and `clientY` (`aria-hidden`, `tabIndex={-1}`, no handlers of its own), and the content opens from it with the usual collision handling (`side="bottom"`, `align="start"`, `sideOffset={0}` so the corner sits on the pointer). Runner up: Radix Popover with a virtual anchor and a hand made list (loses the menu roles and keyboard model `Menu` already has).
- **The seam carries the pointer; the new item comes back as a prop.** `onEmptyClick(request: CreateRequest)` replaces `onEmptyClick(date, minute)` on both grids. After a pick, `App` sets `reveal = { date, id }` and passes it to the grid as a prop. Each grid acts on it in a layout effect only once the id is in its own items for that date (the store update has rendered): it sets its selection and focus marks, focuses the item's button, scrolls it clear of the header, calls `onOpenItem` once, then calls `onRevealed()` so `App` clears the prop. Week `select` gets an id based path that does not need the clicked button. Runner up: a `reveal(id)` callback inside the request (it runs before the new item renders, so the grid cannot find it, and it closes over a stale week).
- **Focus rules.** On open, `onOpenAutoFocus` focuses the first row (a pointer open in Radix focuses the content box, not a row). At open time `App` stores `document.activeElement`. On a pick, `onCloseAutoFocus` calls `preventDefault` so focus stays with the revealed item; on `Escape` or a click away it restores the stored element. `App` keeps the last request mounted with `open` false until the exit animation ends, so the animation and the focus return still run. `onClose` is safe to call twice (Radix `onOpenChange(false)` follows an item's `onSelect`).
- **Default length is 60 minutes** for events and Stints, the `1h` chip in Figma `Element creation 2/2` (`2618:1895`). The popups (features 14 and 15) hold the start and end pickers where you set the real times. Runner up: 30 minutes, the MVP's typed event default.
- **Ids come from `crypto.randomUUID()` in the store action**, the one impure edge; the builder takes the id as input and stays pure. Runner up: a counter in the store (ids would collide with fixture ids across stories).
- **`order` is the highest `order` among stored items placed on that day that are not processes, plus 1** (0 when none). A new item then sorts after stored items at the same minute, and before processes (always last at a minute, `compareDayItems`). Against a routine copy (generated with `order` 1000) it sorts after when the day's stored orders reach 1000, and before otherwise. Runner up: 0 (would sort before existing items at the same minute).
- **A finished Stint with 0 focus is now valid**: it means a planned or not yet logged block. Update the `focusedMin` doc comment in `types.ts` and the finished Stint rule in `checkFixture` (today `1` to length) to `0` to length. Stats (feature 23) treats 0 as nothing. Runner up: a new `planned` status (a model change for a Phase 1 feature).
- **The Stint row is left out, not disabled**, while a Stint is live (matches the scope: "hidden while a Stint is running"). Runner up: a disabled row with a hint (adds a row that does nothing).
- **Row keys are app bindings.** `createMenu.stint` `S`, `createMenu.task` `T`, `createMenu.note` `N`, `createMenu.event` `E` go in `BINDINGS` under a new `create-menu` scope, so the chips read from the one table (spec 0005). The registry matches only the top scope, so these letters never reach the app scope, and `Escape` is Radix's own (no binding). The four handlers register with `useShortcut` only while the menu is open; `createMenu.stint` passes `enabled = !stintLive`. Each row is a small `CreateMenuRow` component that reads its chip text with `useShortcutLabel(id)` (a hook cannot run in a loop). Radix typeahead does not `preventDefault`, so the window listener sees the letters; add no `onKeyDown` of your own that prevents them first. Opening sets `useOverlayOpen()` true, so the grids' `Escape` deselect stays off while it is open. Runner up: Radix typeahead alone (every label starts with `create`, so it cannot tell the rows apart).
- **Labels follow Figma**: lowercase `create` plus the type name (`create Stint`, `create Task`, `create Note`, `create Event`).
- **Typed times are out.** The slot gives the time, so nothing parses `5pm Call Jon`; a typed quick add is deferred.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Feature design

**Layout** (from Figma `Element creation 1/2`, `2617:1697`, menu `2618:2045`): a menu at least 120 wide (it grows so every label shows in full), 4 padding, 24 tall rows 2 apart, 14 icons, `text-12` labels, the `Menu` and `MenuItem` parts unchanged (spec 0002, `design.md`). The key chips are an addition to Figma, made with the `shortcut` prop `MenuItem` already has. The menu's top left corner sits at the pointer; near the right or bottom edge Radix flips or shifts it to stay on screen (8 collision padding). No slot preview is drawn under the menu.

**Data model sketch** (no new entity; four existing item types from spec 0004, built new):

*New item shapes* (every new item: `id` from `crypto.randomUUID()`, `placement: { kind: 'day', date }`, `projectId: null`, `order` as in the calls above):

| Type | Fields at creation |
|---|---|
| `task` | `text: ''`, `done: false`, `startMin: minute` |
| `note` | `title: ''`, `body: richText('')` (one empty paragraph; `richText()` with no argument has none), `startMin: minute` |
| `event` | `title: ''`, `startMin: minute`, `endMin: min(minute + 60, 1440)`, `link: null`, `notes: null` |
| `stint` | `title: null`, `status: 'finished'`, `startMin: minute`, `endMin: min(minute + 60, 1440)`, `focusedMin: 0`, `notes: null` |

`CreatableType = 'stint' | 'task' | 'note' | 'event'`. `CreateRequest` (in `src/lib/create-request.ts`, shared by both grids and the menu): `{ date: DateKey, minute: Minutes, point: { x: number, y: number } }`. `RevealTarget` (same file): `{ date: DateKey, id: string }`. `buildNewItem` returns `Item` from one `switch` case per type (ending in a `never` check), with `kind: 'day'` typed so the task and note placement unions narrow.

**State transitions**: nothing stored beyond the new item. Menu: closed → open (empty click) → closing (a pick, `Escape`, outside click, view change; the request stays mounted with `open` false) → closed (exit animation done). Reveal: none → pending (a pick) → none (the grid found the item and called `onRevealed`). Item: does not exist → exists, selected (a pick). A grid Stint is born `finished`; it never moves to `running`.

**Interface surface** (no network API; the components, hooks, actions and pure functions this adds or changes):

| Name | Kind | Inputs | Output | Where used | Notes |
|---|---|---|---|---|---|
| `buildNewItem` | pure (`src/data/create.ts`) | `type: CreatableType`, `date`, `minute`, `id`, `order` | the new `Item` | `createItem` | follows the shapes table; no clock, no random |
| `nextOrderOn` | pure (`src/data/create.ts`) | `items`, `date` | `number` | `createItem` | highest `order` among stored items with `placement.kind === 'day'` on `date`, processes left out, plus 1; 0 when none |
| `createItem` | store action (`src/data/actions.ts`, exported from `@/data`) | `type`, `date`, `minute` | the new id | `CreateMenu` | reads items, calls the two pure helpers, `setState` with a new array |
| `createMenuEntries` | pure (`src/features/create-menu/entries.ts`) | `stintLive: boolean` | the ordered rows (type, label, icon, binding id) | `CreateMenu` | leaves the Stint row out when `stintLive` |
| `createMenuLabel` | pure (`src/features/create-menu/entries.ts`) | `date`, `minute` | `string` | `CreateMenu` | `Create on Wednesday 16 December at 11:15` |
| `CreateMenu` | component (`src/features/create-menu/`) | `request: CreateRequest \| null`, `open: boolean`, `onCreated(target: RevealTarget)`, `onClose()`, `onClosed()` | the modal menu | `App` | named by `aria-label={createMenuLabel(...)}` on the content; pushes the `create-menu` scope while open; on a pick calls `createItem`, then `onCreated({ date, id })`; `onClosed` fires when the exit animation ends |
| `WeekGrid`, `MonthGrid` | components (changed) | `onEmptyClick?(request: CreateRequest)`, `onOpenItem?(date, id)`, `reveal?: RevealTarget`, `onRevealed?()` | | `App` | build the request from the click (`clientX`, `clientY`); a layout effect acts on `reveal` once the item is in the grid's items (select, focus, scroll, `onOpenItem` once, `onRevealed`) |
| `App` | composition root (changed) | | | | holds `request`, `open`, `reveal` and the element focused at open; passes a stable `useCallback` to `onEmptyClick` (the memoized days must not redraw); ignores `onEmptyClick` while a request is open or closing; closes the menu in an effect over `[from, to, navigations, view]` |
| `BINDINGS` | table (changed) | | | | adds `create-menu` to `ScopeId` and the four `createMenu.*` bindings |

**Value sourcing**:

| Action | Value produced / displayed | Source |
|---|---|---|
| open (week) | day | the clicked column's `data-column` date |
| open (week) | minute | `snapDown(yToMinute(pointerY), 15)`, as today (spec 0006) |
| open (month) | day | the clicked card's date (shown month only) |
| open (month) | minute | `snapDown(minutesOfDay(readNow()), 15)` with `useReadNow()`, as today (spec 0007) |
| open | menu position | the click event's `clientX`, `clientY` → `request.point` |
| open | menu name | `dayFullLabel(date)` and `formatMinutes(minute)` |
| open | Stint row shown | `useStint() === undefined` |
| pick | `id` | `crypto.randomUUID()` in `createItem` |
| pick | `order` | `nextOrderOn(items, date)` |
| pick | `startMin` | `request.minute` |
| pick | `endMin` (event, Stint) | `min(minute + 60, 1440)` (60 decided in this spec) |
| pick | `focusedMin`, `status` (Stint) | constants `0`, `'finished'` (decided with you in this spec) |
| pick | `projectId`, titles, `link`, `notes`, `body`, `done` | constants from the shapes table |
| pick | shown title | `untitled` for an empty title (spec 0006 AC-4) |
| reveal | which item | the `reveal` prop (`{ date, id }` from `createItem`'s return) |
| reveal | selection and focus | the grid's own selection and focus marks, set in its layout effect |
| reveal (month) | view's date | `reveal.date` |
| reveal (month) | visible or in `+N` | index of the id in that day's list below `fitDay(...)`'s shown count, inside `MonthGrid` |
| close | where focus goes | the revealed item after a pick; the element stored at open after `Escape` or a click away |

**Key invariants**:
- A finished Stint has `0 ≤ focusedMin ≤ endMin − startMin`; 0 means planned or not yet logged.
- A new item always has `startMin` in 0 to 1425 (a 15 minute step) and, for events and Stints, `startMin < endMin ≤ 1440`.
- At most one Stint is live, and creating never changes that: a grid Stint is always `finished`, and the Stint row only shows when none is live.
- `createItem` never mutates: old items keep their identity, the array is new.
- The grids never import the store or the menu feature; `App` is the only place that connects them.
- The create menu and any other overlay are never open together: the modal menu blocks pointer input, and the `create-menu` scope blocks the keys that open other overlays.

**Security model**: none new. Client only, mock data, nothing persists or leaves the browser. Titles render as text, never as HTML.

**Critical test scenarios** (each maps to an acceptance criterion):
- Happy path, week: click Wednesday at about 11:20, the menu opens at the pointer named `Create on Wednesday … at 11:15`, pick `create Task`, an `untitled` task shows at 11:15 selected and focused, `onOpenItem` called once, verifies **AC-1**, **AC-4**, **AC-6**
- Happy path, month: click an empty spot in a shown month card, press `E`, an event exists on that day at the story time rounded down to 15, one hour long, and the day is the view's date, verifies **AC-2**, **AC-4**, **AC-6**, **AC-7**
- Stint: with no live Stint, pick `create Stint` on a future slot: a finished block with 0 focus, the bar unchanged; with `runningStint` and `pausedStint` the menu has three rows and `S` does nothing, verifies **AC-3**, **AC-5**
- Edge: click at 23:45 and pick `create Event`: it runs 23:45 to 24:00, verifies **AC-4**
- Failure case, dismiss: `Escape` and a click on another empty spot each close the menu with the item count unchanged and no second menu (also under reduced motion), focus back where it was; `W` while open does nothing, verifies **AC-7**, **AC-8**
- Month full card: create on a day whose rows are full, the new item is counted in `+N items`, the day card has focus, `onOpenItem` fired once, verifies **AC-6**
- Play tests query `within(document.body)` for the menu, since the modal menu hides the rest of the page from the accessibility tree.
- Purity: `buildNewItem` per type against the shapes table, `nextOrderOn` on empty and busy days, and `createItem` leaves the old array and items untouched, verifies **AC-4**, **AC-5**, **AC-9**
- Auth/permission: not applicable (no accounts in Phase 1).

**Files** (target layout):

| File | Role |
|---|---|
| `src/data/create.ts` (+ `create.test.ts`) | `buildNewItem`, `nextOrderOn`, `CreatableType` |
| `src/data/actions.ts` | `createItem` |
| `src/lib/create-request.ts` | `CreateRequest` type |
| `src/features/create-menu/CreateMenu.tsx` | the menu, trigger at the point, scope, bindings |
| `src/features/create-menu/entries.ts` (+ `entries.test.ts`) | `createMenuEntries`, `createMenuLabel` |
| `src/features/create-menu/CreateMenu.stories.tsx` | menu states |
| `src/features/create-menu/index.ts` | public exports |
| `src/features/week-grid/*`, `src/features/month-view/*` | the widened seam and `reveal` |
| `src/app/App.tsx`, `src/app/shortcuts/bindings.ts` | wiring, scope and bindings |
| `src/app/App.stories.tsx` | the create flow play functions |

## Build plan

Ordered for the Facade approach: the data change is small and real (in memory), so it goes first and the rest builds on it, ending with the full flow on fixtures.

1. **Build and add new items.** `CreatableType`, `buildNewItem` and `nextOrderOn` in `src/data/create.ts` with unit tests per type, the midnight cap and the order rule (processes and routine copies left out); `createItem` in `src/data/actions.ts` exported from `@/data`, with a test that it replaces the array without mutating; the `focusedMin` doc comment and `checkFixture` accept a finished Stint with 0 focus. Satisfies **AC-4**, **AC-5**, **AC-9**
2. **Widen the grid seam and add reveal.** `CreateRequest` and `RevealTarget` in `src/lib/create-request.ts`; `WeekGrid` and `MonthGrid` pass the click's point, and take `reveal` and `onRevealed`: a layout effect waits for the id in the grid's items, then selects (week: an id based path beside `select`), focuses, scrolls clear of the header and calls `onOpenItem` once; month sets the view's date and falls back to the day card when the item is past `fitDay`'s shown rows; update the existing seam stories. Satisfies **AC-1**, **AC-2**, **AC-6**
3. **The create menu.** `src/features/create-menu/`: `createMenuEntries` and `createMenuLabel` with tests; `CreateMenu` as a modal `Menu` opened from a zero size `asChild` span trigger at the point (`sideOffset={0}`), `CreateMenuRow` with `useShortcutLabel` chips, the Stint row hidden while live, first row focused on open, `create-menu` in `ScopeId` and the four bindings registered only while open; stories for four rows, running and paused. Satisfies **AC-1**, **AC-3**, **AC-7**, **AC-8**
4. **Wire it and prove the flow.** `App` holds `request`, `open`, `reveal` and the element focused at open; a stable `onEmptyClick` that is ignored while the menu is open or closing; the close effect over `[from, to, navigations, view]`; the focus rules on pick and dismiss. App stories with play functions for the week and month flows, `Escape`, outside click, letter keys and live Stints; a short `design.md` note on the create menu (chips, modal). Satisfies **AC-2**, **AC-5**, **AC-6**, **AC-7**, **AC-8**, **AC-10**

## Consequences

**Positive**:
- Every later item feature (14 to 16) only opens a popup from `onOpenItem`; none of them has to know how items are made.
- The first write path is small and pure at its core, so Phase 3 (feature 28) swaps the store action for a saved one without touching the menu or the grids.
- One click away always means "cancel", with no surprise menu.

**Negative / tradeoffs**:
- **No keyboard way to open the menu yet.** You chose to skip a shortcut for now, so creating an item needs a pointer. That fails WCAG 2.1.1 (every function reachable by keyboard) for creation, and the scope's "works by keyboard" is met only once the menu is open. Tracked in Follow-up.
- Until features 14 to 16 land, a new item stays `untitled` with no way to name it or set its times, so Phase 1 creation is a demo of placement, not of editing.
- A Stint from the grid is a finished block even on a future slot, so the model now holds "finished" Stints that have not happened. Stats stays honest only because focus starts at 0; feature 15 must let you set focus, and feature 30 should decide whether a future block can later be started.
- The modal menu swallows the first outside click, including one on the bottom bar or an item, so it takes two clicks to act elsewhere.
- The seam signature changes on both grids, so their existing stories and the 0006 and 0007 seam descriptions change with it.

**Neutral**:
- A new `create-menu` scope id and four bindings join the table; `S` and `T` mean different things inside the menu than in the app, which the scope stack already handles.
- `checkFixture` is for fixtures only; created items are not run through it, but its finished Stint rule changes to allow 0 focus so a fixture can hold a planned block too.
- The grids gain a `reveal` prop and an effect that consumes it; any later feature that needs to show and select an item (search, the Notes view) can reuse it.

## Follow-up

- [ ] A keyboard way to open the create menu (for example a key on the focused day, or `Enter` on an empty day), to close the WCAG 2.1.1 gap. Add it to the scope's Deferred list.
- [ ] Typed quick add (`5pm Call Jon`, the MVP event shortcut): deferred, maybe as a command bar; the parser would follow MVP-SPECS "Events: typed or picked".
- [ ] Feature 14: the event popup opens from `onOpenItem` for a new event with its title focused; in the month view, when the new item sits in `+N`, decide where the popup anchors (the day card).
- [ ] Feature 15: let you set a grid Stint's focused time and times; feature 30 decides whether a future finished block can be started.
- [ ] Feature 23: Stats treats a finished Stint with 0 focus as nothing (no bar, no project time).
- [ ] Feature 16: Reminder (and routine or process) creation from the grid, if wanted, adds rows here.
- [ ] Specs 0006 and 0007: note that the `onEmptyClick` seam now takes a `CreateRequest` (`/sync` flags these).
