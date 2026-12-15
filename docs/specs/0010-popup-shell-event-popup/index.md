# 0010. Item popup host and the event popup

**Date**: 2026-12-16
**Status**: In Progress

## Summary

Clicking an event on the week or month grid opens its popup beside it, drawn like the Figma `overlay-event` frame. You can edit the title, link, notes, project (the heart), length, repeat, start and end there, and every change saves as you make it (in memory only, as in all of Phase 1). The popup is mounted once by `App` through a new `item-popup` feature that later features fill in for Stints, tasks, routines, processes and reminders. Events can now repeat daily, weekly or monthly: the event stores one `repeat` value and the grid shows a copy on every scheduled day, and an edit from any copy changes them all.

## Requirements

**User stories**:
- As someone planning my week, I want to click an event and change its time, title or link right there, so that my calendar stays correct without a separate edit screen.
- As someone who just created an event from the grid, I want its popup to open with the title ready to type, so that naming it is one step.
- As someone with a weekly meeting, I want to set an event to repeat, so that it shows on every week without making it again.
- As someone who joins calls from the calendar, I want the link one click away, so that I can join the meeting as it starts.
- As a keyboard user, I want every control in the popup reachable by `Tab` and `Escape` to close it, so that I never need the mouse.
- As the builder of features 15 and 16, I want one popup host that already opens, places and closes item popups, so that I only add a body per item type.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):
- **AC-1**: A click on an event (or `Enter` on a focused one) in the week grid, in a month card row, or in a month day popover row opens that event's popup. In the week grid and a visible month row it sits beside the item (`side="right"`, top edges aligned, 8 apart); from a day popover row, or for a new event counted in `+N items`, the day popover closes and the popup sits beside the day card. Near a screen edge it flips or shifts to stay fully on screen (8 collision padding). Only one item popup is open at a time: a click on another event opens that event's popup instead, with focus in its title. A click on the open event's own item keeps the popup open (focus moves to the item), and `Enter` on it then moves focus back into the title. Items of other types still only get selected (their popups come with features 15 and 16); opening one, by click or `Enter`, closes an open event popup. When the event scrolls out of the grid's scroll area the popup hides and comes back when the event scrolls back in.
- **AC-2**: The popup matches Figma `overlay-event` (`2618:2660`): `w-popup-md` (360), the `PopupShell` surface; a header with the 18 `calendar-1` icon, the title, then the heart, `⋯` and close icon buttons; a link row; a notes area; and a bottom row of four outline controls: length (`hourglass` plus the length), repeat (`repeat` plus `D`, `W` or `M`), start and end (each `clock` plus the time plus `chevron-bottom`). The popup is a non modal dialog named by the event's title (`untitled` when empty).
- **AC-3**: The title is an editable field in the header, styled as the Figma title (`text-14 font-semibold`, placeholder `untitled`, labelled `Title`). It takes focus when the popup opens, caret at the end (`setSelectionRange(length, length)`). Each keystroke saves (no length limit): the grid item shows the new title at once, and a title that is empty or only spaces shows as `untitled` on the grid.
- **AC-4**: The link row is an editable field (`chain-link-4` icon, placeholder `Add a link`, labelled `Link`). Each change saves the text trimmed; an empty result saves `null`. A trailing `Open link` button (`square-arrow-top-right`) shows only when `safeHref` accepts the saved link, and opens it in a new tab with `noopener noreferrer`. An unsafe link (for example `javascript:`) and a bare domain with no scheme (`example.com`) stay as typed text with no open button; no scheme is ever added.
- **AC-5**: The notes area is a rich text editor (TipTap) with the placeholder `Add notes`, labelled `Notes`. Each change saves the document; a document with no text saves `null`. A link in the notes comes from typing or pasting an http or https URL (autolink); links do not open on click while editing, and no other scheme becomes a link. Notes grow up to a max height, then scroll inside the area, and the whole popup never grows past the space on screen (its body scrolls).
- **AC-6**: The start control lists 00:00 to 23:45 in 15 minute steps (plus the current start when it is off the 15 minute grid, in order), in `formatMinutes`. Picking a start keeps the length: the end becomes `min(start + length, 1440)`. The event moves on the grid at once and the popup stays beside it.
- **AC-7**: The end control lists every 15 minute step from `start + 15` to 24:00 (plus the current end when it is off the grid), each option showing its time and the resulting length (`12:00 · 1h`); the closed control shows only the time. Picking an end sets it; the start never changes.
- **AC-8**: The length control shows the current length with `formatLength` (`15m`, `45m`, `1h`, `1.5h`, `2h`, `1h10m`) and opens a menu of `15m`, `30m`, `45m`, `1h`, `1.5h`, `2h`. Picking one sets `end = start + length`. A length that would end after 24:00 is shown disabled. The current length is checked when it is in the list; a length not in the list (`1h10m`) checks nothing.
- **AC-9**: The repeat control shows the `repeat` icon with `D`, `W` or `M`, or the icon alone when the event does not repeat (labelled `Repeat: off`, `Repeat: weekly` and so on). Its menu offers `Does not repeat`, `Daily`, `Weekly`, `Monthly`, the current one checked. A repeating event shows a copy on every scheduled day after its own date, in both views: every day (daily), the same weekday (weekly), or the same day of the month, clamped to the last day in shorter months (monthly). Opening any copy opens the same event, and every edit (title, link, notes, project, times, repeat) changes the event and all its copies. `Does not repeat` removes every copy and keeps the event on its own date. When the open copy stops existing because of a repeat change (for example `Does not repeat`, or weekly to monthly), the popup stays open on the event and moves beside the event's own item, or beside the clicked day's column or card when that item is not on screen.
- **AC-10**: The heart is the project picker (spec 0004). With no project it is the outline heart on a `muted` fill (Figma), labelled `Add to a project`; with a project it is the filled heart in the project's base color (`--color-project-<colorKey>`), labelled `Project: <name>`; on a deleted project it is a filled `muted-foreground` heart labelled `Project: ~deleted-<name>`. It opens a menu, in this order: a checked, disabled `~deleted-<name>` row (only on a deleted project), `No project` (only when one is set), then the projects that are not deleted in store order, each with its color dot and a check on the current one. Picking one sets the event's project and its grid tint changes at once.
- **AC-11**: The `⋯` button opens a menu with `Delete event` (`trash-can`). It removes the event (and with it every copy of a repeating event), closes the popup, and moves focus to the column (week) or card (month) of the day the popup was opened on (for a copy, the copy's day, not the event's own date). Nothing asks to confirm.
- **AC-12**: `Escape`, the close button, or a click outside closes the popup. `Escape` while a menu or time list inside it is open closes only that menu or list. A click outside on an empty grid slot only closes the popup: no create menu opens. A view change (week or month switch, previous, next, Today, browser back or forward) closes it, and so does the event disappearing. Focus after closing: `Escape` or the close button return it to the event's item (or to the opened day's column or card when the item is not on screen); a click outside leaves it where the click put it; a view change leaves it to the grid's own rules; a delete or disappearance moves it to the opened day's column or card. Selection and focus marks that pointed at a copy that no longer exists are harmless: the grid shows nothing selected and arrow keys start from its usual entry item.
- **AC-13**: Every control is reachable by `Tab` in this order: title, heart, `⋯`, close, link, open link (when shown), notes, length, repeat, start, end. While the popup is open, the registry's app shortcuts (`W` `M` `T` `C` `K` `S` `P`, arrows, `Escape`) never fire, even with focus on a popup button, and the grid's `Escape` deselect stays off. The grid's own arrow keys still work when focus is on a grid item; moving focus to another item that way closes the popup (focus left it).
- **AC-14**: An event created from the create menu (spec 0009) opens its popup straight away, with the empty title focused. In the month view, when the new event is counted in `+N items`, the popup sits beside the day card.
- **AC-15**: Every edit replaces the items array in the data store with a new one in which only the edited event is a new object; nothing is mutated, and nothing is written to any storage (a reload shows the fixtures again). Times always keep `0 ≤ startMin < endMin ≤ 1440` with `endMin - startMin ≥ 15`.
- **AC-16**: Named stories cover the event popup on fixtures (`WithLink`, `NoLink`, `UnsafeLink`, `LongNotes`, `Repeating`, `DeletedProject`, `NearRightEdge`, `NearBottomEdge`, the edge ones by placing the anchor at the viewport's edge) and the app flow on the fixture scenarios with `STORY_NOW` (`loaders: [fixtureLoader(scenario)]`). Play functions check AC-1, AC-3, AC-6 to AC-9, AC-11 to AC-14, and every story passes the Storybook a11y check.

## Decision

**Chosen option**: Option 1: one item popup host in a new `src/features/item-popup/` feature, mounted by `App` and opened through a widened `onOpenItem(date, id, getAnchor)` seam; an event body built from shared `src/ui` parts; repeat stored as one field on the event with copies derived when reading.

`App` holds which item is open and where; the grids only report what was opened and the element it sits on; `src/data` owns the edits and the repeat copies.

**Implementation skills**: `tiptap` (`ueberdosis/tiptap`, `.claude/skills/tiptap/`, the notes editor) · `shadcn` (`shadcn-ui/ui`, `.claude/skills/shadcn/`, the Radix Select and DropdownMenu parts) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.claude/skills/vercel-react-best-practices/`) · `vercel-composition-patterns` (`vercel-labs/agent-skills`, `.claude/skills/vercel-composition-patterns/`) · `vitest` (`antfu/skills`, `.claude/skills/vitest/`) · `write-stories` (`storybookjs/skills`, `.claude/skills/write-stories/`) · `test-stories` (`storybookjs/skills`, `.claude/skills/test-stories/`)

**Calls made in this spec** (each with the runner up; this ran unattended, so each takes the recommended pick):
- **Design source is Figma**, frame `overlay-event` (`2618:2660`) in file `XdMqWjEsKmr3gcvzPFwuHX`, inside `overlays` (`2615:14320`). Read it with the Figma MCP at build time; Figma wins over this spec on sizes. Runner up: `design.md` only (it has no event popup layout).
- **The heart is the project picker**, as spec 0004 already settled (there is no favorite field). This feature builds the picking menu only; feature 19 adds create, rename and recolor to the same menu and the tint polish. Runner up: a dead heart until feature 19 (ships a button that does nothing).
- **Repeat is one field on the event**: `repeat: RepeatKind | null`. Copies are derived when reading a range, with the id `<eventId>:<date>` (the routine copy pattern), and only on days after the event's own date. Every edit applies to the whole series; there are no per day exceptions, no end date and no "this day only" in Phase 1. Runner up: a rule plus stored copies like routines (spec 0004); routines need it because each copy is checked off on its own, events have no per day state, so it is model weight with no use yet. The field leaves room to add `skip` and `endDate` later without a reshape.
- **One scheduling helper for both repeats.** Pull the `switch` out of `isRoutineScheduled` into a pure `isRepeatDay(repeat, startDate, date)` in `src/data/repeat.ts`; routines and events both call it. Runner up: a second copy of the switch.
- **The title is edited in the header.** `PopupShell` gains an optional `titleField` slot: when given, it renders in place of the visible title, and the `h2` stays as screen reader text so the dialog keeps its name. Runner up: a title field in the body (not in Figma, and the header would show the title twice).
- **Notes use TipTap**, in a new shared `RichTextField` in `src/ui/`, loaded with `React.lazy` so the editor code only downloads when a popup with notes first opens (fallback: an empty field of the same size). StarterKit plus Link (`autolink`, `linkOnPaste`, `openOnClick: false`, only http and https allowed through `isAllowedUri`), no toolbar and no link shortcut yet; the Stint popup (15) and the Notes view (18) reuse it. The editor is uncontrolled: it takes the stored document once as its initial content and saves through `onUpdate` (no `setContent` from props, so no update loop). The `Suspense` fallback is a non focusable box with the same min height, so the title keeps focus and the tab order does not shift when the editor arrives. It mounts only inside an open popup, which keeps the AGENTS.md rule (one editor, on the item being edited). Runner up: a plain `TextArea` turned into paragraphs (loses links and formatting, and would be replaced by 15 and 18 anyway).
- **Times use Radix Select.** A new `TimeSelect` in `src/ui/` (trigger: outline button with `clock`, the time and `chevron-bottom`; content: a scrolling list in the `Menu` surface, the selected option scrolled into view on open, typeahead on). The trigger renders explicit `Select.Value` children (the time only), so the end list's `12:00 · 1h` option text never shows on the closed control. Select and `Menu` content render inside the `PopupShell` React tree, so Radix treats them as nested layers: pressing in them does not dismiss the popup, and `Escape` closes only them. Runner up: a `Menu` of 96 rows (no listbox semantics, no selected value).
- **Length and repeat use `Menu`** (Radix DropdownMenu) with radio items. Runner up: a segmented control in the popup (not in Figma).
- **The `⋯` menu holds only `Delete event`** for now, with no confirm and no undo (in memory, Phase 1). Runner up: also Copy, Cut, Paste (MVP right click items), which wait for clipboard and move work (feature 20).
- **The seam carries a live anchor getter.** `onOpenItem(date, id, getAnchor: () => HTMLElement | null)` on both grids. Each grid builds it from one `anchorFor(date, id)` helper used by both `select` and the `reveal` effect: it looks up the DOM at call time, never a stored element. Week: the item button `[data-column=date] [data-item=id]`, else the `[data-column=date]` column. Month: the row `[data-day=date] [data-item=id]` when the card renders it, else the `[data-day=date]` card (so a row pushed into `+N` by an edit falls back to its card); a row opened from the day popover closes the popover first (its own focus return skipped, as in the 0009 reveal fix) and anchors to the card. `PopupShell` gains `getAnchor?: () => HTMLElement | null`, rendered as a Radix `Popover.Anchor` with a `virtualRef` whose `getBoundingClientRect` calls `getAnchor()` (its `contextElement` is the same live element), plus `updatePositionStrategy="always"` and `hideWhenDetached` while open so moves, reorders and scrolling are followed. When `getAnchor()` returns `null` the host closes (reason `gone`). Runner up: pass the element itself (goes stale after a re-render, a detached element measures as zero and the popup jumps to the corner).
- **Close reasons drive focus.** `PopupShell` reports why it closes: `onOpenChange(false, reason)` with `reason` one of `'escape' | 'close-button' | 'outside'` (from `onEscapeKeyDown`, the close button, and `onPointerDownOutside` or `onFocusOutside`). `App` adds `'switch' | 'view' | 'gone' | 'delete'`. `PopupShell` takes `returnFocus?: () => HTMLElement | null` and calls it in `onCloseAutoFocus` (with `preventDefault` always): `App` returns the item or day for `escape` and `close-button`, the opened day's column or card for `delete` and `gone`, and `null` (leave focus alone) for `outside`, `switch` and `view`. Runner up: always refocus the item (pulls focus back from wherever an outside click put it).
- **One popup instance per open item.** `App` renders the host with `key` set to the open id, so switching items mounts a fresh popup and the old one unmounts with no exit animation. Its close reason is `switch`, so its focus return does nothing and focus stays in the new title (a play test proves the new title still has focus after the old popup's deferred close autofocus).
- **A click away only closes.** When `PopupShell` closes with reason `outside` from a pointer press (`onPointerDownOutside` only, never focus), `App` sets a "swallow" flag; the next `onEmptyClick` sees it, clears it and does nothing. A window `pointerdown` listener in the capture phase clears the flag first on every press, so it never eats a later click. Grid empty clicks fire on `click`, after Radix's `pointerdown` close, so the order holds; a touch press works the same way. A press on another item is not affected (it opens that item). The flag does not depend on animation timing. Runner up: make the popup modal (would block clicking straight from one event to the next).
- **A press on the open item does not dismiss.** `PopupShell`'s keep open rule tests the press or focus target with `target.closest('[data-item="<id>"]')` for the open id (passed as `keepOpenOnItem?: string`), instead of `anchorRef.contains`. Clicking the open event leaves the popup open; the grid's `select` then focuses the item (accepted), and `onOpenItem` for the same id only asks the host to focus its title on `Enter` (a click leaves focus on the item). Opening a non event item calls `onOpenItem` too: `App` closes any open event popup (reason `switch`) and opens nothing.
- **A copy that stops existing retargets.** The host resolves the open id each render: the item itself, else (an event copy id) `findEventSeries(items, id)`. When the series still exists but the copy does not, the host retargets to the series id with the same opened date, and `getAnchor` resolves the series' own item or falls back to that date's column or card. It closes (reason `gone`) only when the series is gone. Delete closes with reason `delete` first, so the later "gone" render is ignored (a second close is a no op).
- **Icons.** Every icon named here is already generated (`calendar-1`, `hourglass`, `repeat`, `clock`, `chevron-bottom`, `chain-link-4`, `square-arrow-top-right`, `trash-can`, `heart-2` with its `filled` prop, `dot-grid-1x3-horizontal`, `cross-large`), so no icon sync is needed.
- **Shortcuts.** Add `item-popup` to `ScopeId` with no bindings; the host pushes it with `useScope` while open, so no app binding fires (the registry only matches the top scope) and `useOverlayOpen()` is true. `Escape` stays Radix's own.
- **Saving.** One typed action `updateEvent(id, patch)` where `EventPatch` is `Partial<Pick<EventItem, 'title' | 'link' | 'notes' | 'projectId' | 'startMin' | 'endMin' | 'repeat'>>`, through a pure `applyEventPatch(event, patch)` that trims the link (empty to `null`), turns a textless notes document into `null`, and keeps the time invariants: `startMin` is clamped to 0 to 1425, then `endMin` to `startMin + 15` to 1440; a patch with only one of the two never shifts the other on its own (the popup sends both when picking a start). Plus `deleteItem(id)`. Both actions resolve the id through `findEventSeries` first, so any later caller (move, delete key, clipboard) that passes a copy id writes to the series, never to a copy. Every keystroke saves; no debounce (in memory and cheap; Phase 3 decides batching for the network). Runner up: save on close (loses edits if the tab closes, and the scope asks for saving as you change).
- **Length labels**: a pure `formatLength(minutes)` in `src/lib/dates.ts`: under 60 is `Nm`; whole hours `Nh`; whole half hours `N.5h`; otherwise `NhMm`.
- **Focus on open is always the title**, new or existing (the MVP focused the title for a picked event). Runner up: the close button for existing events (one more `Tab` to start typing).
- **The grid look of a repeating event does not change** in this feature; a repeat chip on event blocks is a follow-up.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Feature design

**Layout** (Figma `overlay-event`, `2618:2660`): 360 wide, `PopupShell` p 6, gap 6. Header 36 tall: title group at 10 (18 icon, 8 gap, title field filling the space), then the heart (36, `outline` `IconButton`, which draws the Figma `muted` fill), `⋯` and close (ghost), gap 4. Link row 36 tall, `rounded-12`, `subtle` fill as `LinkField` draws today. Notes area about 128 tall in Figma, `min-h` 64, grows to a max of about 160, then scrolls. Bottom row 36 tall, gap 6: length (about 59), repeat (about 59), start (about 105), end (about 105), outline buttons with 16 icons and `text-13` labels.

**Data model sketch** (one field added; no new entity):

| Entity | Change | Notes |
|---|---|---|
| `EventItem` | add `repeat: RepeatKind \| null` (required, `null` means it does not repeat) | `RepeatKind` is the existing `'daily' \| 'weekly' \| 'monthly'` |
| event copy (derived, never stored) | an `EventItem` with `id: '<eventId>:<date>'`, `placement: { kind: 'day', date }`, every other field (`order` included) from the event | only for `date > event.placement.date` where `isRepeatDay(repeat, event.placement.date, date)` |

Ids: a stored event id never contains `:` (`crypto.randomUUID()` and the fixture ids already do not), so `<eventId>:<date>` splits on the last `:` without doubt; `findEventSeries` also requires the suffix to pass `isDateKey`.

Fixtures: every event gets `repeat: null`. The `busy` scenario adds one weekly event, `Everyaisle weekly`, on the Monday of `now`'s week, 10:00 to 11:00, with a link and two lines of notes; the default, `empty` and `overlap` fixtures stay as they are, so existing count tests do not move. `buildNewItem('event', …)` adds `repeat: null`. `checkFixture` accepts `repeat` on events, checks that no stored id contains `:`, and treats copies like routine copies (judged on `selectItemsInRange` output, so a copy day is not "empty"). No migration (Phase 1 stores nothing); Phase 3 adds a nullable `repeat` column on events.

**State transitions**:
- Popup: closed → open (`onOpenItem` for an event) → closing (`Escape`, close button, click outside, view change, item gone, delete) → closed. Open on item A → open on item B (`onOpenItem` for B: a fresh instance, no closing step).
- Swallow flag: clear → set (closed by an outside press) → clear (the next `onEmptyClick`, or the next `pointerdown` in the capture phase).
- Event repeat: `null` ↔ `daily` ↔ `weekly` ↔ `monthly`, any to any; copies follow at once.
- Event: exists → deleted (`Delete event`). Nothing else about its lifecycle changes.

**Interface surface** (no network API; the components, hooks, actions and pure functions this adds or changes):

| Name | Kind | Inputs | Output | Where used | Notes |
|---|---|---|---|---|---|
| `isRepeatDay` | pure (`src/data/repeat.ts`) | `repeat: RepeatKind`, `startDate`, `date` | `boolean` | `isRoutineScheduled`, `eventCopies` | the switch moved out of `isRoutineScheduled`, `never` check kept |
| `eventCopies` | pure (`src/data/events.ts`) | `items`, `from`, `to` | `readonly EventItem[]` | `selectItemsInRange` | one copy per scheduled day after each repeating event's own date, inside the range |
| `findEventSeries` | pure (`src/data/events.ts`) | `items`, `id` | `EventItem \| undefined` | `selectItem`, the host | the stored event for its own id or for a `<eventId>:<date>` copy id (the suffix must pass `isDateKey` and be a scheduled day) |
| `selectItem` | pure (changed) | `state`, `id` | `Item \| undefined` | `useItem` | also resolves an event copy id to the copy |
| `applyEventPatch` | pure (`src/data/events.ts`) | `event`, `patch: EventPatch` | `EventItem` | `updateEvent` | trims link, empty to `null`; textless notes to `null`; clamps `endMin` to `start + 15 … 1440`; returns the same object when nothing changes |
| `updateEvent` | store action (`src/data/actions.ts`) | `id` (the stored event id), `patch` | `void` | event popup | replaces the array with the patched event; unknown id or non event does nothing |
| `deleteItem` | store action (`src/data/actions.ts`) | `id` | `void` | event popup | new array without the item; unknown id does nothing |
| `startOptions`, `endOptions`, `lengthOptions` | pure (`src/features/item-popup/event/times.ts`) | `startMin`, `endMin` | option lists (minute, label, disabled) | event popup | AC-6 to AC-8, off grid values inserted in order |
| `formatLength` | pure (`src/lib/dates.ts`) | `minutes` | `string` | event popup | AC-8 labels |
| `PopupShell` | component (changed) | adds `titleField?: ReactNode`, `getAnchor?: () => HTMLElement \| null`, `keepOpenOnItem?: string`, `returnFocus?: () => HTMLElement \| null`; `onOpenChange(open, reason?)` | | host | virtual anchor from `getAnchor`, `updatePositionStrategy="always"`, `hideWhenDetached`; close reasons; a press or focus on `[data-item="<keepOpenOnItem>"]` does not dismiss; existing `trigger` and `anchor` uses unchanged |
| `LinkField` | component (changed) | `value`, `onChange(value)`, `aria-label`, `placeholder`, icons | | event popup | editable input, open button only for `safeHref` |
| `TimeSelect` | component (new, `src/ui/`) | `value`, `options`, `onChange(minute)`, `aria-label`, icons | | event popup | Radix Select, AC-6, AC-7 |
| `RichTextField` | component (new, `src/ui/`, lazy) | `value: RichText \| null`, `onChange(doc)`, `aria-label`, `placeholder` | | event popup, later 15 and 18 | TipTap StarterKit plus Link |
| `ItemPopup` | component (`src/features/item-popup/`) | `target: { id, date, getAnchor, focusTitle: number } \| null`, `onClose(reason)`, `onRetarget(id)`, `returnFocus(reason)` | | `App` | resolves the item (`useItem`, then `findEventSeries` for a copy id); a `switch` on `item.type` with a `never` check; `event` renders `EventPopup`, every other type renders nothing for now; retargets or closes per the calls above; pushes the `item-popup` scope; `focusTitle` changing focuses the title |
| `EventPopup` | component (`src/features/item-popup/event/`) | `event` (the series), `getAnchor`, `onClose(reason)` | | `ItemPopup` | the body of AC-2 to AC-11; delete calls `deleteItem` then `onClose('delete')` |
| `ProjectHeart` | component (`src/features/item-popup/`) | `projectId`, `onChange(projectId \| null)` | | every item popup with a heart | AC-10; reads `useProjects`, `useProject` |
| `WeekGrid`, `MonthGrid` | components (changed) | `onOpenItem?(date, id, getAnchor)` | | `App` | one `anchorFor(date, id)` per grid, used by `select` and the reveal effect (rules in the calls above); month closes the day popover before opening from it |
| `App` | composition root (changed) | | | | `useItemPopup`: holds the target, the last close reason, the swallow flag and the close effect over the view key; opens only for events (a non event closes it); same id again bumps `focusTitle` on `Enter`; passes `onOpenItem` to the grids and guards `onEmptyClick` |
| `BINDINGS` / `ScopeId` | table (changed) | | | | adds `item-popup` to `ScopeId`, no bindings |

**Value sourcing**:

| Action | Value produced / displayed | Source |
|---|---|---|
| open | which item | `onOpenItem`'s `id` |
| open | the event shown and edited | `findEventSeries(items, id)` (a copy id resolves to its event) |
| open | position | `getAnchor()` from the grid's `anchorFor(date, id)`, called at every position update |
| open | whether the open id is an event | `useItem(id)?.type`, or `findEventSeries` for a copy id |
| open | dialog name | the event's `title`, or `untitled` when blank |
| open | heart state, color and label | `event.projectId` and `useProject(event.projectId)` (name, `colorKey` → `--color-project-<colorKey>`, `deleted`) |
| open | project menu rows and order | the deleted row (if any), `No project` (if set), then `useProjects()` not deleted, in store order |
| open | link text and open button | `event.link`, `safeHref(event.link)` |
| open | notes | `event.notes` |
| open | length label | `formatLength(event.endMin - event.startMin)` |
| open | repeat label | `event.repeat` → `D` `W` `M` or icon alone |
| open | start and end labels | `formatMinutes(event.startMin)`, `formatMinutes(event.endMin)` |
| open | start, end, length options | `startOptions`, `endOptions`, `lengthOptions` from the event's times; length steps decided here (15, 30, 45, 60, 90, 120) |
| edit title | stored title | the field's value as typed (not trimmed) |
| edit link | stored link | the field's value trimmed, empty to `null` |
| edit notes | stored notes | `editor.getJSON()`; `null` when `richTextToPlain` is empty |
| pick project | `projectId` | the picked project's id, or `null` for `No project` |
| pick start | `startMin`, `endMin` | the picked minute; `min(start + (old end − old start), 1440)` |
| pick end | `endMin` | the picked minute |
| pick length | `endMin` | `startMin + length` (enabled only when `≤ 1440`) |
| pick repeat | `repeat` | the picked kind, or `null` |
| show copies | copy days | `isRepeatDay(event.repeat, event.placement.date, date)` for each `date` in the range after the event's date |
| delete | the removed item | the series id from `findEventSeries` |
| delete | where focus goes | the opened date's `[data-column]` (week) or `[data-day]` (month) |
| repeat change on a copy | the new target | the series id from `findEventSeries`, same opened date |
| close | why it closed | `PopupShell`'s reason (`escape`, `close-button`, `outside`) or `App`'s (`switch`, `view`, `gone`, `delete`) |
| close | where focus goes | by reason, per the calls above: `getAnchor()` for `escape` and `close-button`; the opened day for `delete` and `gone`; nothing for `outside`, `switch`, `view` |
| empty click after close | whether to open the create menu | the swallow flag in `useItemPopup` |
| view change | close | the same view key `App` already builds for the create menu (`view`, `from`, `to`, navigation count) |

**Key invariants**:
- `0 ≤ startMin < endMin ≤ 1440` and `endMin − startMin ≥ 15` after every edit; an event never crosses midnight (spec 0004).
- A copy is never stored: it exists only in what `selectItemsInRange` returns, and every write goes to the stored event.
- A copy is only on a day after its event's own date, and only on a day `isRepeatDay` accepts.
- At most one item popup is open, and it is never open together with the create menu (an empty click while it is open only closes it; the create menu is modal).
- Edits never mutate: the array is new, only the edited event is a new object.
- The grids never import the item popup feature or the store; `App` connects them.
- A TipTap editor exists only inside the open popup.

**Security model**: none new. Client only, mock data, nothing persists or leaves the browser. Titles and notes render as text or through TipTap's schema, never as raw HTML. A link opens only through `safeHref` (http and https), in a new tab with `noopener noreferrer`.

**Critical test scenarios** (each maps to an acceptance criterion):
- Happy path, week: click an event, the popup opens beside it named by its title with the title focused; type a new title, the grid item shows it; pick a start one hour later, the event moves and keeps its length, verifies **AC-1**, **AC-3**, **AC-6**
- New event: create an event from an empty slot, the popup opens with an empty `untitled` title focused; type a name; in the month view on a full card the popup sits beside the day card, verifies **AC-14**
- Times: pick end 24:00 from a 23:00 start, then `2h` is disabled; an event at 11:10 to 12:10 lists both off grid values in order, verifies **AC-7**, **AC-8**, **AC-15**
- Repeat: set `Weekly` on a Wednesday event, the next weeks show it on Wednesday; open a copy and rename it, every copy changes; set `Does not repeat`, copies vanish; a monthly event on the 31st shows on 30 April, verifies **AC-9**
- Heart: pick a project, the heart fills and the event takes the tint; pick `No project`, it goes back; an event on a deleted project shows the disabled `~deleted-` row, verifies **AC-10**
- Delete: `⋯` then `Delete event` on a repeating event removes every copy and focus moves to the day, verifies **AC-11**
- Failure case, dismiss: `Escape` inside the start list closes only the list; a click on an empty slot closes the popup and opens no create menu, and a second click then opens it; `W` with focus on the heart does nothing; switching the week closes the popup; a click on the side panel leaves focus there, verifies **AC-12**, **AC-13**
- Switch: with event A open, click event B: B's popup is open with its title focused after a tick (the old popup's deferred focus return did not steal it); click a task: the popup closes, verifies **AC-1**
- Copy retarget: open a copy, set `Does not repeat`: the popup stays open beside the event's own item (or its day), and the stale selection mark breaks nothing; arrow keys still move, verifies **AC-9**, **AC-12**
- Repeat dates (unit): `isRepeatDay` on 29 February, the 31st into 30 day months and weekly across a clock change; `findEventSeries` with malformed ids (`x:`, `x:notadate`, `a:b:2026-12-16`) and an unscheduled date, verifies **AC-9**
- Link: `javascript:alert(1)` saves as text with no open button; a cleared link saves `null`, verifies **AC-4**
- Purity: `applyEventPatch` per field, `eventCopies` across month ends and the routine scheduling tests unchanged after the `isRepeatDay` move; `updateEvent` keeps every other item's identity, verifies **AC-9**, **AC-15**
- Auth/permission: not applicable (no accounts in Phase 1).

**Files** (target layout):

| File | Role |
|---|---|
| `src/data/types.ts` | `repeat` on `EventItem` |
| `src/data/repeat.ts` (+ test) | `isRepeatDay` |
| `src/data/events.ts` (+ test) | `eventCopies`, `findEventSeries`, `applyEventPatch`, `EventPatch` |
| `src/data/routines.ts`, `selectors.ts`, `create.ts`, `actions.ts`, `fixtures/*` | the moved switch, copies in the range, `repeat: null`, `updateEvent`, `deleteItem`, the weekly fixture event |
| `src/lib/dates.ts` (+ test) | `formatLength` |
| `src/ui/PopupShell.tsx`, `LinkField.tsx`, `TimeSelect.tsx`, `RichTextField.tsx` (+ stories) | the shared parts |
| `src/features/item-popup/` (`ItemPopup.tsx`, `ProjectHeart.tsx`, `event/EventPopup.tsx`, `event/times.ts` + test, stories, `index.ts`, `AGENTS.md` by `/sync`) | the host and the event body |
| `src/features/week-grid/*`, `src/features/month-view/*` | the anchor in the seam, the day popover closing |
| `src/app/App.tsx`, `src/app/shortcuts/bindings.ts`, `src/app/App.stories.tsx` | wiring, scope, flow stories |
| `design.md` | a short event popup note |

## Build plan

Ordered for the Facade approach: the in memory data change is small and everything reads it, so it goes first; then the shared parts, then the popup on fixtures in stories, and last the wiring and the full flow.

1. **Event data: repeat and edits.** `repeat` on `EventItem`; `isRepeatDay` pulled out of `isRoutineScheduled` (routine tests stay green); `eventCopies` in `selectItemsInRange` and copy ids in `selectItem`; `findEventSeries`, `applyEventPatch`, `updateEvent`, `deleteItem`; `repeat: null` in `buildNewItem` and fixtures, the weekly event in the `busy` scenario, the `checkFixture` id and copy rules; `formatLength`; unit tests for each (including the repeat date and malformed id cases). Satisfies **AC-6**, **AC-7**, **AC-8**, **AC-9**, **AC-11**, **AC-15**
2. **Shared popup parts.** `PopupShell` gets `titleField`, `getAnchor` (virtual anchor, `updatePositionStrategy="always"`, `hideWhenDetached`), `keepOpenOnItem`, `returnFocus` and close reasons, with its existing stories still green; `LinkField` becomes editable; new `TimeSelect` (Radix Select, explicit value children) and lazy uncontrolled `RichTextField` (TipTap, http and https autolinks); stories for each with a11y checks. Satisfies **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-13**
3. **The item popup feature.** `src/features/item-popup/`: `ItemPopup` host (type switch, `item-popup` scope, closes when the item is gone), `ProjectHeart`, `EventPopup` with the header, link, notes, length and repeat menus, start and end lists from `times.ts` (tested), `Delete event`; stories on fixtures for every state in AC-16. Satisfies **AC-2** to **AC-11**, **AC-13**, **AC-16**
4. **Wire it and prove the flow.** `onOpenItem(date, id, getAnchor)` in both grids through one `anchorFor` helper each, used by `select` and the reveal effect (month: the day popover closes first and the card anchors); `useItemPopup` in `App` (events only, switch by `key`, close reasons and focus rules, retarget, close on view change, the swallow flag, `Enter` on the open item focusing the title), `onOpenItem` passed to the grids so the create flow opens the popup; `item-popup` in `ScopeId`; App stories with play functions for the week and month flows, the create flow, dismissal and shortcuts; a short `design.md` note. Satisfies **AC-1**, **AC-12**, **AC-13**, **AC-14**, **AC-16**

## Consequences

**Positive**:
- Features 15 and 16 only add a body per item type to a host that already opens, places, closes and guards popups.
- Events can repeat with one field and no stored copies, so Phase 3 adds one nullable column.
- `RichTextField`, `TimeSelect` and the editable `LinkField` are shared parts the Stint popup and the Notes view reuse.
- New events from the grid can finally be named and timed, which closes the 0009 gap where they stayed `untitled`.

**Negative / tradeoffs**:
- Every edit changes the whole series: you cannot move or delete one day of a weekly meeting, and `Does not repeat` removes past copies too. Fine for Phase 1, but users will ask for "this day only" (follow-up).
- Saving on every keystroke redraws the event's day each time. Cheap in memory; Phase 3 must batch before it hits the network.
- TipTap adds a large chunk to the bundle. Loading it lazily keeps it off the first paint, but the first popup with notes waits for it once.
- `Delete event` has no confirm and no undo. Losing an event is cheap on fixtures but not once data is real (follow-up before Phase 3).
- The heart menu here is a partial project picker; feature 19 must extend this one menu, not build a second.
- The seam signature changes again on both grids, so their stories and the 0006, 0007 and 0009 seam notes change with it.
- `Tab` cannot reach the popup from the grid (it is rendered in a portal, at the end of the page); with focus on the open item, `Enter` brings you back into the title instead.
- A popup whose event scrolls out of the grid hides rather than closing, so it can reappear when you scroll back.

**Neutral**:
- `isRoutineScheduled` now delegates to `isRepeatDay`; behavior is unchanged.
- A new `item-popup` scope id joins the shortcut table, with no bindings of its own.
- Copy ids follow the routine pattern (`<id>:<date>`), so selection and focus marks work on copies with no grid change.

## Follow-up

- [ ] "This day only" edits and deletes for repeating events, and an end date (add `skip` and `endDate` to the event; the field shape allows it). Add to the scope's Deferred list.
- [ ] A repeat chip (`D` `W` `M`) on repeating event blocks in the grids, once Figma draws one.
- [ ] Undo, or a confirm, for `Delete event` before Phase 3 makes data real.
- [ ] Feature 19: extend `ProjectHeart`'s menu with create, rename and recolor; do not build a second picker.
- [ ] Features 15 and 16: add their bodies to `ItemPopup`'s type switch and reuse `RichTextField`, `TimeSelect` and `ProjectHeart` (the Figma process, routine and reminder popups have no heart).
- [ ] Feature 20 (move and resize): moving a copy of a repeating event needs a rule (move the series, or wait for "this day only").
- [ ] Phase 3: batch or debounce edits before they become network writes; add the `repeat` column.
- [ ] Specs 0006, 0007 and 0009: note that `onOpenItem` now carries an anchor getter (`/sync` flags these).
- [ ] A link shortcut (`⌘K`, as in the MVP) for notes and titles, once a text menu exists.
- [ ] Settings (feature 24) switches `formatMinutes` to 12 hour time; the time lists follow it with no change here.
