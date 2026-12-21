# Scope: Stint (main product)

Stint is a calendar you plan your week in and do focused work from (Stints), free for the public at stint.now. This scope covers the main product built from the v2 redesign in Figma (file `Stint`, page `Stint v2`, section `Stint Main`). When it reaches full parity with `/prototype`, users' data moves over and `/prototype` is removed.

**Build approach:** Facade (build every key screen on mock data first, then wire real data screen by screen). Phase 1 is a validated shell, not production complete: nothing persists until the wiring phases.
**Workflow:** Beta (after `/develop`: `/check verify`, then `/test`). The project default level of rigor. `/architect` is the recommended first stop for a feature with a real decision, but skippable when you already know the build. Any feature can carry its own tag (e.g. `· GA`) to do more or less.

**Behavior baseline:** unless a feature below says otherwise, behavior follows `prototype/MVP-SPECS.md`. The design wins where the two disagree.

**What changes from the MVP:**
- The week view is a time grid (hours down the side). Every item gets a time: the slot you clicked, or now.
- The month view becomes day cards with a few items each and `+N items`.
- Navigation moves to a bottom bar: date range (`C`) opening a mini calendar with Weekly `W` / Monthly `M` / Today `T`, a Stint bar in the middle (`K` start, `⌘P` pause, `⌘esc` stop), Stats `S`, Plan `P`, and an avatar menu.
- Clicking the grid opens a create menu (Stint, Task, Note, Event) at that time. "Create Stint" only shows when no Stint is running. A Stint started from the bottom bar starts now.
- Routines and processes show as their own items with a repeat chip (`D` `W` `M`) or a percentage, not grouped rows. Events can repeat.
- New: a Reminder item (message + time), a full Notes view, and a heart on item popups.
- Visuals: Geist only (no pixel or 7 segment fonts), a new type scale, Central icons, same color palette plus soft tints for project fills.
- Phones get a simple day list until mobile is designed.
- Plan, Stats and Settings are not redesigned yet: they come over in the new style with MVP behavior.

_These are recommendations to keep your build orderly, not requirements. Skip anything that does not fit: if you already know how to build a feature, use `/develop` and skip `/architect`. You decide when a feature is `done`._

## At a glance

| # | Feature | Phase | Status |
|---|---------|-------|--------|
| 1 | Public site pages | Existing | existing |
| 2 | Hosting, domain and sign in email | Existing | existing |
| 3 | Prototype database and sync | Existing | existing |
| 4 | Main app stack & architecture | Foundation | done |
| 5 | Coding standards & tooling | Foundation | planned |
| 6 | Visual direction & design system v2 | Foundation | done |
| 7 | Central icon set | Foundation | done |
| 8 | Mock data fixtures | Foundation | done |
| 9 | App shell & bottom bar | Phase 1: Clickable shell | done |
| 10 | Week time grid | Phase 1: Clickable shell | done |
| 11 | Month view | Phase 1: Clickable shell | done |
| 12 | View switcher & mini calendar | Phase 1: Clickable shell | done |
| 13 | Create menu on the grid | Phase 1: Clickable shell | done |
| 14 | Popup shell & event popup | Phase 1: Clickable shell | done |
| 15 | Stint block & Stint popup | Phase 1: Clickable shell | done |
| 16 | Tasks, routines, processes & reminders | Phase 1: Clickable shell | done |
| 17 | Stint bar | Phase 1: Clickable shell | done |
| 18 | Notes view | Phase 1: Clickable shell | done |
| 19 | Projects in the new style | Phase 1: Clickable shell | done |
| 20 | Move & resize on the grid | Phase 1: Clickable shell | done |
| 21 | Phone day list | Phase 1: Clickable shell | planned |
| 22 | Plan panel (carried over) | Phase 1: Clickable shell | planned |
| 23 | Stats panel (carried over) | Phase 1: Clickable shell | planned |
| 24 | Avatar menu & Settings (carried over) | Phase 1: Clickable shell | planned |
| 25 | Sign in screen | Phase 1: Clickable shell | planned |
| 34 | Error monitoring & analytics | Phase 1: Clickable shell | planned |
| 26 | Real sign in | Phase 2: Wire auth | planned |
| 27 | Data model v2 | Phase 3: Wire data | planned |
| 28 | Saving items on the device | Phase 3: Wire data | planned |
| 29 | Sync across devices | Phase 4: Wire sync | planned |
| 30 | Real Stint timing & time's up | Phase 5: Wire behavior | planned |
| 31 | Reminders that ring | Phase 5: Wire behavior | planned |
| 32 | Prototype data migration | Phase 6: Cutover | planned |
| 33 | Cutover & retire /prototype | Phase 6: Cutover | planned |

## Already there (for context)

### 1. Public site pages · existing
Homepage, Guide, Privacy and Terms, static and outside the app. They stay at the root; the Guide gets rewritten at cutover (feature 33). code in `prototype/site/`

### 2. Hosting, domain and sign in email · existing
stint.now on Cloudflare (static assets, built from `main`), sign in emails through custom SMTP. code in `wrangler.jsonc`, `supabase/config.toml`

### 3. Prototype database and sync · existing
Postgres schema with row level security, delta sync with tombstones, the `delete-account` function. The main product reuses or evolves it (feature 27). code in `supabase/`, `prototype/lib/sync.ts`

## Foundations

### 4. Main app stack & architecture · done
Decide how the main app lives next to `/prototype` in this repo and on stint.now, which prototype libraries carry over or get dropped, and what the new design adds (a Notes view, many single key shortcuts, a time grid).
**Done when:** the decision is recorded in a spec, the main app boots at `/` locally and on a preview build, and `/prototype/` keeps working untouched.
spec [0001](../specs/0001-main-app-stack-architecture/index.md) · code in `src/app/`, `vite.config.ts`, `wrangler.app.jsonc`, `prototype/shared/`







- [x] Decide the stack (spec): `/architect main app stack & architecture`
- [x] Scaffold from the decision: `/develop main app stack & architecture`
- [x] Verify it: `/check verify main app stack & architecture`
- [x] Test it: `/test main app stack & architecture` · skipped (build and verify passed; marked done 2026-12-10)

### 5. Coding standards & tooling
Write the main app's conventions (the prototype's "throwaway is OK" bar does not apply here) and make lint, format and checks run.
**Done when:** a root `AGENTS.md` describes the real main app stack, and lint and typecheck run clean on it.





- [x] Capture conventions + tooling choices: `/audit`

### 6. Visual direction & design system v2 · done
Turn the Figma v2 look into the written style guide and base components: Geist only, the new type scale, the same palette plus project tint fills, surfaces, radii, the `sm` and `overlay` shadows, key binding chips, buttons, segmented controls, chips and the popup shell.
**Done when:** `design.md` documents type, color, spacing, radius, shadow and icon rules taken from Figma, and the base components render them with visible focus and keyboard use.
spec [0002](../specs/0002-visual-direction-design-system/index.md) · code in `src/index.css`, `design.md`, `src/ui/`, `src/app/foundations/`


- [x] Design it (spec): `/architect visual direction & design system v2`
- [x] Build it: `/develop visual direction & design system v2`
  - [x] v2 tokens, `cn()` merge config and the Foundations page (AC-2, AC-10, AC-11)
  - [x] `design.md`, Storybook a11y in error mode, pure helpers (AC-1, AC-5, AC-7, AC-9)
  - [x] Button, IconButton, KeyChip and SegmentedControl (AC-3, AC-4, AC-5, AC-6)
  - [x] MetaChip, fields, LinkField and ProgressBar (AC-7)
  - [x] PopupShell and Menu with motion (AC-8, AC-11)
- [x] Verify it: `/check verify visual direction & design system v2`
- [x] Test it: `/test visual direction & design system v2`

### 7. Central icon set · done
Bring the Central icons used in the design into code in one consistent way, replacing the pixel icons.
**Done when:** every icon the v2 screens use is available as a component at the design's sizes, takes the current text color, and adding a new one from the Figma file is a documented, repeatable step.
spec [0003](../specs/0003-central-icon-set/index.md) · code in `src/ui/icons/`, `scripts/icons/`



- [x] Design it (spec): `/architect central icon set`
- [x] Build it: `/develop central icon set`
  - [x] Tooling, test fixtures and the pure helpers (AC-1, AC-2, AC-6, AC-9)
  - [x] Icon wrapper, size scale and accessibility (AC-3, AC-4, AC-5)
  - [x] Figma sync and the `clock` tracer end to end (AC-1, AC-2, AC-3, AC-4, AC-5)
  - [x] Name index and the first batch of icons (AC-6, AC-7)
  - [x] Replace placeholders, update `design.md`, add the guard test (AC-7, AC-8, AC-9)
- [x] Verify it: `/check verify central icon set`
- [x] Test it: `/test central icon set` · skipped (build and verify passed; marked done 2026-12-12)

### 8. Mock data fixtures · done
A believable week and month of items (every type, with projects, repeats, a running and a paused Stint) so the Phase 1 screens look real. Shaped like the v2 item model the design implies.
**Done when:** every screen in Phase 1 can render from the fixtures, including empty, busy and overlapping days.
spec [0004](../specs/0004-v2-item-model-fixtures.md) · code in `src/data/`, `src/lib/`

- [x] Design it (spec): `/architect mock data fixtures`
- [x] Build it: `/develop mock data fixtures`
  - [x] Types, rich text and date helpers (AC-1, AC-10)
  - [x] Fixture builder, projects, plan items and `checkFixture` (AC-2, AC-3, AC-7, AC-11, AC-12)
  - [x] Routine copies and process visibility (AC-4, AC-5)
  - [x] Stint item, clock and live time (AC-6)
  - [x] Named scenarios for stories (AC-9)
  - [x] Data and session stores, read hooks, story decorator (AC-8, AC-11)
- [x] Verify it: `/check verify mock data fixtures`
- [x] Test it: `/test mock data fixtures`

## Phase 1: Clickable shell (mock data, nothing persists)

### 9. App shell & bottom bar · done
The page frame and the bottom bar: date range button, the Stint bar slot, Stats and Plan buttons with their key hints, the avatar. Owns the app wide keyboard shortcuts.
**Done when:** the shell renders like the Figma frames, every bottom bar control and shortcut (`C` `K` `S` `P`) responds, and shortcuts never fire while typing in a field.
spec [0005](../specs/0005-app-shell-bottom-bar/index.md)
code in `src/app/` (shell, view, shortcuts)

- [x] Design it (spec): `/architect app shell & bottom bar`
- [x] Build it: `/develop app shell & bottom bar`
  - [x] Frame and bottom bar on screen, with the mock user avatar (AC-1, AC-3, AC-5, AC-13)
  - [x] View store, URL sync and the date range label (AC-2, AC-6, AC-7)
  - [x] Side panels, Notes overlay, popover and menu as stubs (AC-2, AC-4, AC-5, AC-7)
  - [x] Keyboard registry and every Phase 1 binding wired (AC-8, AC-9, AC-10, AC-11)
  - [x] Narrow widths and the shell docs in `design.md` (AC-12, AC-13)
- [x] Verify it: `/check verify app shell & bottom bar`
- [x] Test it: `/test app shell & bottom bar`

### 10. Week time grid · done
Seven day columns with hour rows, today's date chip and a now line. Items sit at their time: events and Stints as blocks as tall as their length, short items as compact rows, all handling overlaps.
**Done when:** a week of fixtures renders like the Figma week view, the grid scrolls to the current hour, and overlapping items stay readable.
spec [0006](../specs/0006-week-time-grid/index.md) · code in `src/features/week-grid/`, `src/ui/calendar-item/`, `src/lib/time-grid.ts`

- [x] Design it (spec): `/architect week time grid`
- [x] Build it: `/develop week time grid`
  - [x] Time required on every day item, fixtures with real times (AC-9)
  - [x] Grid frame: header, gutter, hours, today chip, scroll to now (AC-1, AC-2, AC-8)
  - [x] Cascade layout and the base item look in `src/ui/calendar-item/` (AC-3, AC-4, AC-5, AC-6)
  - [x] Now line and the minute clock (AC-7, AC-13): built; AC-13 has no automated render count test, accepted on a manual check
  - [x] Keyboard, selection seams, accessible names and stories (AC-10, AC-11, AC-12, AC-14)
- [x] Verify it: `/check verify week time grid`
- [x] Test it: `/test week time grid`

### 11. Month view · done
Day cards for the month with their first few items, `+N items` for the rest, and greyed days outside the month.
**Done when:** a month of fixtures renders like the Figma month view and `+N items` reveals the rest of the day.
spec [0007](../specs/0007-month-view/index.md) · code in `src/features/month-view/`

- [x] Design it (spec): `/architect month view`
- [x] Build it: `/develop month view`
  - [x] Shared item helpers, the clock reader and the history replace rule (AC-8, AC-10)
  - [x] Grid frame: weeks of cards, today chip, greyed days (AC-1, AC-2)
  - [x] Items and fitting: rows, slots from one measurement, `+N items` (AC-2, AC-3, AC-4)
  - [x] Selection, seams, day by day keyboard and names (AC-6, AC-7, AC-9, AC-11)
  - [x] Day popover, then the stories and `design.md` (AC-5, AC-12)
- [x] Verify it: `/check verify month view`
- [x] Test it: `/test month view`

### 12. View switcher & mini calendar · done · assumed decision (spec 0008)
The date range button opens a small panel: a month calendar to jump to any date, Weekly / Monthly, and Today.
**Done when:** `C` opens it, `W` `M` `T` switch view or jump to today, picking a date moves the view there, and the date range label stays correct.
spec [0008](../specs/0008-view-switcher-mini-calendar/index.md) (Assumed, `/architect` to ratify) · code in `src/features/date-range/`

- [x] Build it: `/develop view switcher & mini calendar`
  - [x] Pure calendar helpers with tests (AC-3, AC-4, AC-6)
  - [x] Panel from Figma: header less popup, switch and Today (AC-1, AC-2, AC-7)
  - [x] Mini calendar: weeks, marks, month arrows, picking and keyboard (AC-3, AC-4, AC-5, AC-6, AC-8)
  - [x] Wired into the bar, stub removed, stories and `design.md` (AC-1 to AC-8)
- [x] Verify it: `/check verify view switcher & mini calendar`
- [x] Test it: `/test view switcher & mini calendar`

### 13. Create menu on the grid · done
Clicking a slot opens a small menu (Stint, Task, Note, Event) and the new item takes the clicked time. "Stint" is hidden while a Stint is running. The new item opens its popup.
**Done when:** each type can be created from any slot at that slot's time, and the menu works by mouse and keyboard. The spec decides what happens to typed shortcuts like `5pm Call Jon`.
spec [0009](../specs/0009-create-menu-grid/index.md) · code in `src/features/create-menu/`, `src/data/create.ts`, `src/app/App.tsx`

- [x] Design it (spec): `/architect create menu on the grid`
- [x] Build it: `/develop create menu on the grid`
  - [x] Build and add new items: pure builder, order rule, `createItem`, 0 focus Stint rule (AC-4, AC-5, AC-9)
  - [x] Grid seam with the pointer and the `reveal` prop in week and month (AC-1, AC-2, AC-6)
  - [x] The modal create menu: rows, `S` `T` `N` `E` chips, Stint rule, scope and focus (AC-1, AC-3, AC-7, AC-8)
  - [x] Wired in `App`, the full flow stories and the `design.md` note (AC-2, AC-5 to AC-8, AC-10)
- [x] Verify it: `/check verify create menu on the grid`
- [x] Test it: `/test create menu on the grid`

### 14. Popup shell & event popup · done
The shared popup frame (type icon, title, heart, `⋯` menu, close) and the event popup: link with open button, notes, length, repeat, start and end. The spec decides what the heart does.
**Done when:** the event popup matches Figma, edits save as they change, `Escape` and clicking outside close it, and it stays on screen near edges.
spec [0010](../specs/0010-popup-shell-event-popup/index.md) · code in `src/features/item-popup/`, `src/ui/`, `src/data/events.ts`, `src/app/App.tsx`, `src/app/useItemPopup.ts`

- [x] Design it (spec): `/architect popup shell & event popup`
- [x] Build it: `/develop popup shell & event popup`
  - [x] Event data: the `repeat` field, derived copies, `updateEvent` and `deleteItem` (AC-6 to AC-9, AC-11, AC-15)
  - [x] Shared popup parts: `PopupShell` anchor getter and close reasons, editable link, `TimeSelect`, lazy `RichTextField` (AC-2 to AC-5, AC-13)
  - [x] The item popup feature: host, heart project menu, event body, length, repeat, times and delete (AC-2 to AC-11, AC-13, AC-16)
  - [x] Wired in `App` and the grids: anchors, switching, dismiss rules, create flow, flow stories and the `design.md` note (AC-1, AC-12 to AC-14, AC-16)
- [x] Verify it: `/check verify popup shell & event popup`
- [x] Test it: `/test popup shell & event popup`

### 15. Stint block & Stint popup · done
How a Stint looks on the grid (finished, running in black, paused in grey, with focused time and tasks done) and its popup: name, tasks, notes, focused time, tasks count, time range.
**Done when:** all three Stint states render like Figma and the popup edits name, tasks and notes on fixtures.
spec [0011](../specs/0011-stint-block-stint-popup/index.md) · code in `src/features/item-popup/stint/`, `src/ui/calendar-item/`, `src/ui/TaskCheckbox.tsx`, `src/lib/calendar-item.ts`, `src/data/`, `src/app/useItemPopup.ts`





- [x] Design it (spec): `/architect stint block & stint popup`
- [x] Build it: `/develop stint block & stint popup`
  - [x] Stint and task data: counts, `updateStint`, `addStintTask`, `updateTask`, the delete cascade and guard, `findPopupItem`, the `stintDetails` scenario (AC-9, AC-10, AC-11, AC-15, AC-17)
  - [x] The three looks on the grids: tone, `(paused)`, chips, live focused time, task counts and names in week and month (AC-1 to AC-6, AC-18)
  - [x] The Stint popup body: `TaskCheckbox`, title, heart, tasks and add line, notes, read only facts, `Delete Stint` (AC-8 to AC-16, AC-18)
  - [x] Wired in the popup host and `useItemPopup`, the create flow and the flow stories, the `design.md` note (AC-7, AC-13, AC-15, AC-16, AC-18)
- [x] Verify it: `/check verify stint block & stint popup`
- [x] Test it: `/test stint block & stint popup`

### 16. Tasks, routines, processes & reminders · done
The compact items: task with checkbox, repeat chip (`D` `W` `M`) for routines, process with percentage and its progress popup, the routine repeat popup, and the new Reminder item (message + time). Includes notes as short grid items.
**Done when:** each type renders and checks off like Figma, and the process, routine and reminder popups edit their values on fixtures.
spec [0012](../specs/0012-tasks-routines-processes-reminders/index.md) · code in `src/data/`, `src/lib/calendar-item.ts`, `src/ui/calendar-item/`, `src/features/item-popup/`

- [x] Design it (spec): `/architect tasks, routines, processes & reminders`
- [x] Build it: `/develop tasks, routines, processes & reminders`
  - [x] Data: `remind` and `anchorDate`, routine check off and the rule split, stop repeating and remove this day, process, reminder and note writes, the `compactItems` scenario (AC-2, AC-11, AC-12, AC-14, AC-19)
  - [x] Rows on both grids: the grid checkbox, repeat, percentage and bell chips, the reminder time, done look and names (AC-1 to AC-7, AC-20)
  - [x] The five popup bodies: task, routine, process, reminder and note, with `Slider` and the checkbox menu item (AC-9 to AC-16, AC-18, AC-20)
  - [x] Wired in the popup host and `useItemPopup`, `create Reminder` on `R`, flow stories and the `design.md` note (AC-8, AC-17, AC-18, AC-20)
- [x] Verify it: `/check verify tasks, routines, processes & reminders`
- [x] Test it: `/test tasks, routines, processes & reminders`

### 17. Stint bar · done
The bar's three states: empty ("Start a Stint…"), running (black, live time) and paused. Starting from the bar starts a Stint now. Time's up is not designed yet, so the spec carries the MVP time's up flow into the new style.
**Done when:** `K` starts a Stint now, `⌘P` pauses and resumes, `⌘esc` stops, the matching block on the grid updates live, and the time's up state appears (on a fake clock).
spec [0013](../specs/0013-stint-bar/index.md) · code in `src/data/`, `src/app/clock.tsx`, `src/app/shortcuts/`, `src/features/stint-bar/`

- [x] Design it (spec): `/architect stint bar`
- [x] Build it: `/develop stint bar`
  - [x] Clock rules and actions: start, pause, resume, stop, discard, extend and finish as pure functions and store actions, the focused time cap and `liveEndMin` at midnight and time's up (AC-4, AC-8 to AC-12, AC-16, AC-17, AC-21)
  - [x] Fixtures, the dev `?stint=` switch, the second clock, the exact `useReadNow`, the fake clock story frame, and the start and length parsing (AC-3, AC-7, AC-22)
  - [x] The bar: start field, running, paused and time's up bars, the `anyScope` shortcuts and `K`, announcements, narrow widths (AC-1, AC-2, AC-4 to AC-11, AC-13, AC-19, AC-20)
  - [x] The time's up screen with extend and Done, then flow stories on the fake clock and the `design.md` note (AC-12 to AC-18, AC-22)
- [x] Verify it: `/check verify stint bar`
- [x] Review it: `/check review stint bar`
- [x] Test it: `/test stint bar`

### 18. Notes view · done
A large panel listing every note grouped by month, with the selected note open beside it (title + body).
**Done when:** the Notes view opens from a note, lists notes newest first by month, and editing a note updates its item on the grid.
spec [0014](../specs/0014-notes-view/index.md) · code in `src/features/notes-view/`, `src/app/shell/NotesOverlay.tsx`, `src/app/view/`, `src/ui/MoreMenu.tsx`

- [x] Design it (spec): `/architect notes view`
- [x] Build it: `/develop notes view`
  - [x] Pure list helpers, the `notesArchive` fixture, and the `note` value in the view store and URL (AC-2, AC-5, AC-9, AC-10, AC-12)
  - [x] The dialog frame at Figma size with its `⋯` menu (`MoreMenu` moved to `src/ui/`), focus on open and close (AC-1, AC-8, AC-9)
  - [x] The month grouped list with keyboard selection, the detail editor and the empty state (AC-2 to AC-6, AC-11 to AC-13)
  - [x] Delete from the Notes view and `Open in Notes` from the note popup (AC-7, AC-10)
  - [x] Stories with play functions and the `design.md` note (AC-14)
- [x] Verify it: `/check verify notes view`
- [x] Review it: `/check review notes view`
- [x] Test it: `/test notes view`

### 19. Projects in the new style · in-progress
Projects keep their MVP behavior (one per item, picker, create, rename, recolor, delete) and now show as a soft tint fill on items.
**Done when:** items take their project's tint on both views, and the project picker works from items and popups in the new style.
code in `src/features/item-popup/` (`ProjectHeart.tsx`, `ProjectList.tsx`, `ProjectForm.tsx`), `src/data/projects.ts` · no spec, built from the MVP behavior in `prototype/MVP-SPECS.md` (Projects)

- [x] Build it: `/develop projects in the new style`
  - [x] Project rules and actions: create, rename, recolor, delete and search as pure functions and store actions
  - [x] The picker: search, pencil per row, create and edit form, delete, Esc steps back, stories
- [x] Verify it: `/check verify projects in the new style` · passed in Chrome 2026-12-21: heart opens the list, Esc in the create and edit forms steps back to the list; `#` and right click "Project…" dropped from this feature (see the backlog)
- [x] Test it: `/test projects in the new style`

### 20. Move & resize on the grid · in-progress
Drag items to another day or time, stretch events and Stints to change their length, plus the right click menu with copy, cut, paste and clear.
**Done when:** dragging moves an item and its time follows, resizing changes length in clean steps, and cut and paste can move an item to another week or month.
code in `src/features/week-grid/`, `src/features/month-view/`, `src/features/item-menu/`, `src/ui/drag/`, `src/data/move.ts`, `src/data/clipboard.ts`, `src/lib/drag.ts` · spec [0015](../specs/0015-move-resize-grid/index.md)

- [x] Design it (spec): `/architect move & resize on the grid`
- [x] Build it: `/develop move & resize on the grid`
  - [x] Week drag: the pointer controller, the preview and the simple types, with the render budget test (AC-1 to AC-4, AC-17)
  - [x] Routine copies, repeating series and processes move by their own rules (AC-5 to AC-7)
  - [x] Resize from the bottom edge, and drag between month cards (AC-8, AC-9)
  - [x] Copy, cut, paste and clear, with the right click menu (AC-10 to AC-14)
  - [x] Keys, keyboard moves and spoken announcements (AC-15, AC-16)
- [x] Verify it: `/check verify move & resize on the grid` · all steps passed in Chrome 2026-12-21
- [x] Test it: `/test move & resize on the grid`

### 21. Phone day list
On phones, the week as a stacked list of days in the new style, enough to read and add items. A stopgap until mobile is designed. Stints stay computer only, as in the MVP.
**Done when:** a phone shows the week's days with their items, you can add and check off items, and swiping changes the week.






- [ ] Build it: `/develop phone day list`

### 22. Plan panel (carried over) · Alpha
The MVP Plan drawer (monthly and weekly goals, notes, backlog) restyled to v2 until you redesign it.
**Done when:** `P` opens it from the bottom bar and it behaves as in the MVP, in the new style.






- [ ] Build it: `/develop plan panel`

### 23. Stats panel (carried over) · Alpha
The MVP Stats panel (month's focus time, a bar per day, focus by project) restyled to v2 until you redesign it.
**Done when:** `S` opens it from the bottom bar and it behaves as in the MVP, in the new style.






- [ ] Build it: `/develop stats panel`

### 24. Avatar menu & Settings (carried over) · Alpha
The avatar opens the account menu (email, Settings, Guide, sign out, Privacy and Terms) and the MVP Settings dialog, restyled.
**Done when:** every MVP setting and the delete account flow are reachable from the avatar, in the new style.






- [ ] Build it: `/develop avatar menu & settings`

### 25. Sign in screen
The MVP sign in screen (Google, or email and a 6 digit code) in the new style, stubbed in this phase.
**Done when:** signed out shows only this screen, and both paths walk through their steps on a stub.






- [ ] Build it: `/develop sign in screen`

### 34. Error monitoring & analytics · from spec 0001
Turn on Sentry (EU region, errors only, hidden source maps) and Cloudflare Web Analytics in the main app with the shell, as spec 0001's Observability rules set out, and add both providers to the privacy page in the same change.
**Done when:** a thrown error on next.stint.now shows in Sentry with a readable stack trace and no `.map` files are served, page views show in Web Analytics, local dev without settings sends nothing, and the privacy page names both.






- [ ] Build it: `/develop error monitoring & analytics`
- [ ] Verify it: `/check verify error monitoring & analytics`
- [ ] Test it: `/test error monitoring & analytics`

## Phase 2: Wire auth

### 26. Real sign in
Connect the sign in screen to the real accounts the prototype already uses, so the same people sign in to both.
**Done when:** Google and email code sign in work on the main app with existing accounts, sign out clears this device, and local dev without settings still runs offline.






- [ ] Build it: `/develop real sign in`

## Phase 3: Wire data

### 27. Data model v2 · needs a decision · GA
The item model the design needs: a time and length on every item, the Reminder type, repeats on events, routines and processes as individual items, note titles, the heart. It must map cleanly from prototype data.
**Done when:** the spec defines every item type and its fields, how each prototype row maps over (including items with no time), and the schema change applies without breaking `/prototype` before cutover.






- [ ] Design it (spec): `/architect data model v2`

### 28. Saving items on the device · needs a decision
Replace the fixtures with the real store: every create, edit, move and delete persists and survives a reload, repeats generate their copies. Uses its own storage, never the prototype's key.
**Done when:** everything from Phase 1 works on real saved data, offline included, and nothing from `/prototype` storage is read or overwritten.






- [ ] Design it (spec): `/architect saving items on the device`

## Phase 4: Wire sync

### 29. Sync across devices · needs a decision
Bring the prototype's cheap delta sync (changes only, tombstones, filtered realtime) to the v2 model, settings included.
**Done when:** an edit on one device shows on another within seconds, a fresh device loads the whole calendar, and offline edits sync on reconnect without loss.






- [ ] Design it (spec): `/architect sync across devices`

## Phase 5: Wire behavior

### 30. Real Stint timing & time's up · needs a decision
The real timer behind the Stint bar and blocks: pause, extend, discard in the first minute, time's up overlay, sound and notification, the close tab warning, a running Stint synced across devices.
**Done when:** every MVP Stint flow rule holds on the main app, and a Stint started on one device shows running on the others.






- [ ] Design it (spec): `/architect real stint timing & time's up`

### 31. Reminders that ring · needs a decision
What happens at a reminder's time: how it alerts you, and what happens when Stint isn't open.
**Done when:** a reminder alerts at its time in an open tab, and the spec records what happens with no tab open.






- [ ] Design it (spec): `/architect reminders that ring`

## Phase 6: Cutover

### 32. Prototype data migration · needs a decision · GA
Move every user's prototype calendar, projects, routines, processes and settings into the v2 model, with a check that nothing was lost and a way back.
**Done when:** a dry run on a copy of real data shows every item accounted for, untimed items get a predictable time, and a failed run can be rolled back.






- [ ] Design it (spec): `/architect prototype data migration`

### 33. Cutover & retire /prototype · needs a decision
Point stint.now at the main app, run the migration, redirect then remove `/prototype`, and update the Guide and legal pages to match.
**Done when:** stint.now serves the main app, `/prototype` links land in the main app, the Guide describes v2, and the prototype code and its build are removed.






- [ ] Design it (spec): `/architect cutover & retire /prototype`

## Deferred
Out of scope for the current build pass, kept so the plan stays honest.
- **Plan, Stats and Settings redesign**: design them in Figma, then rebuild features 22 to 24 · needs a decision
- **Real mobile design**: replaces the phone day list · needs a decision
- **Time's up and reminders with no tab open**: server push · needs a decision
- **Desktop timer**: parked, see `docs/desktop-parked.md` · needs a decision
- **Launch hardening**: two factor logins, sign in abuse protection, backups, see `docs/later.md`; a Content Security Policy for the main app (from spec 0001)
- **Offline app loading**: a service worker so the app opens with no connection and can be installed (from spec 0001) · needs a decision
- **Shortcut cheat sheet**: `?` opens a list of every shortcut, built from the bindings table (from spec 0005)
- **Linking Stints and tasks automatically**: an open question in the MVP spec · needs a decision
- **Keyboard way to open the create menu**: a key or `Enter` on a focused day, closing the WCAG 2.1.1 gap (from spec 0009) · needs a decision
- **Typed quick add**: `5pm Call Jon` style creation, maybe a command bar (from spec 0009) · needs a decision
- **Repeating events, this day only**: edit, move or delete one day of a repeating event, and an end date (`skip` and `endDate` on the event) (from spec 0010) · needs a decision
- **Stop shortcut off Apple**: `Ctrl+Esc` opens the Windows Start menu before the page sees it; the stop button still works, pick another key if testers hit it (from spec 0013) · needs a decision
- **Undo or confirm for deleting an item**: needed before Phase 3 makes data real, now also `Delete Stint` and removing a Stint's task (from specs 0010 and 0011) · needs a decision
- **Reorder a Stint's tasks**: drag them by a grip in the popup, as in the MVP, with `@dnd-kit/sortable` (feature 20 uses its own pointer controller) (from specs 0011 and 0015)
- **Long Stint task text wraps**: an auto growing field in the Stint popup in place of the one line field, if one line proves too tight (from spec 0011)
- **Remove a new item left blank**: a task, note, reminder or event made from the grid and closed untouched is removed, for every type at once (from spec 0012) · needs a decision
- **Custom routine repeats**: every two weeks, weekdays only, and similar cases Figma notes are missing (from spec 0012) · needs a decision
- **Notes view extras**: a key to open Notes (`Shift+N` is free), a `New note` control, and search once there are many notes (from spec 0014) · needs a decision
- **Drop a task onto a Stint, routine or processes row**: the MVP's drop that adds a task to a Stint, makes it a routine or a process; needs a drop target that is an item, not a time (from spec 0015) · needs a decision
- **Project shortcuts from the MVP**: typing `#` in a row or title opens the project list, and a right click "Project…" entry in the item menu (dropped from feature 19's verify, 2026-12-21) · needs a decision
- **More ways to drag**: from the month day popover, past the week's edge into the next week, and press and hold on touch screens (from spec 0015)
- **Check off on the grid by keyboard**: a way to check a focused task or routine row without opening its popup, if two steps prove slow (from spec 0012) · needs a decision

## Legend

**The decision box.** Every feature carries exactly one, the sub task whose label ends with `(spec)`. Its wording varies (`Design it (spec)` normally, `Decide the stack (spec)` on the stack feature), so skills locate it by that `(spec)` suffix, never by an exact label. Every other box is an execution box and `/architect` never ticks one.

**Feature lifecycle**: the scope updates as a feature moves; each row is what it shows and who sets it:

| State | Set by | The feature shows |
|---|---|---|
| `planned` · needs a decision | `/scope` | one box: `Design it (spec): /architect <feature>` |
| `in-progress` (designed) | **`/architect` at spec capture** | `Design it` ticked; spec linked; `Build it: /develop <feature>` + **2 to 5 milestones**; the tier's closing boxes (`Verify it` Alpha+, `Test it` Beta+, `Review it` + `Document it` GA); any surfaced follow up enrolled |
| `in-progress` (building) | `/develop` | milestone sub boxes tick one by one; code pointer filled |
| `in-progress` (verified) | `/check verify` | `Build it` + milestones ticked; `Verify it` ticked |
| `done` | **you, when you decide it is** (any skill sets it when you say so); `/sync` reconciles | boxes you ran ticked, skipped ones marked skipped; the tier's last stage (`Prototype` → after `/develop`; `Alpha` → after `/check verify`; `Beta`/`GA` → after `/test`) is the suggested point to call it done; `/sync` captures conventions |

- **Next step** = the first unticked box (always a command or a tracked milestone).
- **needs a decision** = run `/architect` first; otherwise straight to `/develop` (or `/audit` for standards & tooling). The tag drops once the spec is captured.
- **Atomic build tasks live in the spec's `## Build plan`, not here**: the scope carries only the milestone rollup.
- **Status** `planned` → `in-progress` → `done`, plus `existing` (before this workflow) and `dropped` (taken out of scope, kept for history).
- **Approach tag** beside a heading (e.g. `· Facade`) overrides the project default for that feature; no tag = inherits it.
- **Workflow tier tag** beside a heading (e.g. `· GA`, `· Alpha`) sets that one feature's rigor above or below the project default; no tag inherits the default.
- **Workflow** (header line) is the project default, what runs after `/develop`: **Prototype** = nothing (trust develop's own build time self check); **Alpha** = `/check verify`; **Beta** = `/check verify` then `/test`; **GA** = adds a fresh model `/check review` then `/document`. A feature built on an unratified decision (an `Assumed` spec) stays flagged, but that never blocks `done`.
- **Pointer line** (`spec <n> · code in <path>`): the spec link added by `/architect`, the code path by `/develop`.
