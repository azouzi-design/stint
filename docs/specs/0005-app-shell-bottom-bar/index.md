# 0005. App shell, bottom bar and keyboard registry

**Date**: 2026-12-13
**Status**: Accepted
**Amended by**: [0007](../0007-month-view/index.md): AC-6, a date change that keeps the view and its visible range writes a history replace, not a push.

## Summary

This spec is the page frame every Phase 1 screen sits in: a white calendar card on the gray canvas, a bottom bar under it (date range, Stint bar slot, Stats, Plan, avatar), and the place where the Plan and Stats panels and the Notes overlay open. It also builds the two things every later feature leans on: the view store (which view, which date, which panel, kept in the URL so reload and back work) and the keyboard registry (one list of shortcuts, with the rule that they never fire while you type). The panels and popovers the bar opens are small stubs with real state behind them, so features 12, 17, 18, 22, 23 and 24 only fill in a slot that already works.

## Requirements

**User stories**:
- As a planner, I want a calm full window calendar with my controls in one bar at the bottom, so that I always know where to go.
- As a keyboard user, I want single key shortcuts (`C` `K` `S` `P` `W` `M` `T` `←` `→`) that work anywhere except while I type, so that I can move fast without the mouse.
- As someone who reloads or shares a link, I want the view, date and open panel kept in the URL, so that reload and the back button bring me back to the same place.
- As the builder of later Phase 1 features, I want working slots, a view store and a shortcut registry, so that each feature only fills in its own part.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):
- **AC-1**: At 1440 × 880 the shell matches the Figma `Weekly View` frame (`2614:13653`): `muted` canvas, the calendar card inset 16 from the top, left and right, the 40 tall bottom bar 12 below the card and 12 above the window bottom, the date range button on the left, the Stint bar slot centered in the window, and Stats, Plan and the 36 avatar on the right (gap 8). The page itself never scrolls; content scrolls inside the calendar card.
- **AC-2**: The date range button shows the range for the current view and date, Monday to Sunday, joined by a plain hyphen with no spaces: week in one month `14-20 Dec 2026`, week across months `30 Nov-6 Dec 2026`, week across years `28 Dec 2026-3 Jan 2027`, month view `December 2026`, followed by a `C` key chip. Clicking it or pressing `C` opens the date range stub popover. `C` again or `Escape` closes it and returns focus to the button; a click outside closes it and leaves focus where you clicked. Inside the popover, `W`, `M` and `T` act and keep it open.
- **AC-3**: The Stint bar slot shows the empty state from Figma (Stint logomark, `Start a Stint…` placeholder, `K` chip). Pressing `K` moves keyboard focus to the slot, with its focus glow visible. The binding id is `stint.start`, so feature 17 swaps in "start a Stint now" without changing the table.
- **AC-4**: Clicking Stats or Plan, or pressing `S` or `P`, toggles that panel: `panel=stats|plan` in the URL (history replace), the button shows its pressed state while open, and only one panel is open at a time (`S` with Plan open switches to Stats). The panel opens as a card on the right of the calendar, with a title and a close button. Closing it while focus is inside returns focus to its bar button.
- **AC-5**: The avatar shows the mock user's initials on a round 36 button with an accessible name that includes the user's name. Clicking it opens the avatar stub menu; `Escape` or a click outside closes it.
- **AC-6**: `W` and `M` switch to week or month view, `T` jumps to today, `←` and `→` step one week (week view) or one month (month view) back or forward. Each change that moves view or date pushes a history entry, a change to the same value pushes nothing, the date range label updates, and the browser back button returns to the previous view and date.
- **AC-7**: Reloading restores view, date and panel from the URL. A missing or invalid `view`, `date` or `panel` falls back to week, today and no panel. A missing value is fine and nothing is written; an invalid value is removed from the URL with a history replace. Default values are never written (`view=week`, `date` equal to today, no panel), and query params the app does not own (Storybook's `id`, `utm_*`), the path and the hash are always kept. `date` accepts years 1970 to 2100 only. `?panel=notes` shows the Notes stub overlay, and closing it removes `panel` from the URL.
- **AC-8**: No single key shortcut fires while focus is in an input, textarea, select or content editable element, while text is being composed (IME), while Meta, Control or Alt is held (so `⌘C` copy still works), or on key auto repeat.
- **AC-9**: While any overlay is open (date range popover, avatar menu, Notes overlay, and later every popup and menu), app wide keys do not fire, so `S` and `P` cannot switch panels behind the Notes overlay. `Escape` closes only the top overlay and nothing behind it, and the overlay's own bindings still work (in the date range popover: `C` closes it, `W` `M` `T` act). Clicking a bar control while a popover or menu is open closes that overlay and acts in the same click (both are non modal).
- **AC-10**: With no overlay open and focus not in a text field, `Escape` closes the open side panel.
- **AC-11**: Letter shortcuts match the character typed, case insensitive, so the key labeled W on an AZERTY keyboard (where QWERTY has Z) triggers `W`. Every key chip and every `aria-keyshortcuts` value comes from the bindings table. A binding written `Mod+P` matches ⌘P on Apple platforms and Ctrl+P elsewhere. Chips show `⌘P` on Apple and `Ctrl P` elsewhere (no plus), `←` and `→` for the arrows and `Esc` for Escape; the matching `aria-keyshortcuts` values are `Meta+P`, `Control+P`, `ArrowLeft`, `ArrowRight` and `Escape`.
- **AC-12**: From 1024 px wide up, an open side panel narrows the calendar card. From 768 to 1023 px, nothing scrolls sideways, the Stint bar slot shrinks between 240 and 440 wide, stays centered and never overlaps the controls beside it, the date range label never wraps, and an open side panel lays over the right of the calendar card instead of narrowing it.
- **AC-13**: The shell has landmarks (`main` for the calendar, `aside` labelled by its panel title, `nav` labelled `Calendar controls` for the bottom bar), Stats and Plan expose their state with `aria-pressed`, every control is reachable by Tab in visual order with the focus glow, every icon only control has a label, and the shell stories pass the Storybook a11y check.

## Decision

**Chosen option**: Option 1: a composition root in `src/app` with slot props, an in house view store with URL sync, and an in house keyboard registry with a scope stack; every surface the bar opens is a stub with real state.

The shell lives in `src/app/shell/`, composes later features through `ReactNode` slots, owns the view store (`src/app/view/`) and the keyboard registry (`src/app/shortcuts/`), and ships stub surfaces that later features replace one slot at a time.

**Implementation skills**: `vercel-composition-patterns` (`vercel-labs/agent-skills`, `.claude/skills/vercel-composition-patterns/`) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.claude/skills/vercel-react-best-practices/`) · `shadcn` (`shadcn-ui/ui`, `.claude/skills/shadcn/`) · `vitest` (`antfu/skills`, `.claude/skills/vitest/`) · `write-stories` (`storybookjs/skills`, `.claude/skills/write-stories/`) · `test-stories` (`storybookjs/skills`, `.claude/skills/test-stories/`)

**Calls made in this spec** (small decisions settled here, each with the runner up):
- **Shell code sits in `src/app/shell/`, not a feature folder.** The bar hosts parts from features 12, 17, 22, 23 and 24, and a feature may not import another feature, so only the composition root may put them together. `BottomBar` takes `dateRange`, `stintSlot` and `account` as slot props. Runner up: `src/features/shell/` with render props (it breaks the import rule as soon as feature 17 lands).
- **The registry and view store are in `src/app/`**, so features import `useShortcut`, `useScope` and the view hooks from `@/app`, which `AGENTS.md` allows. Spec 0001 listed a `shortcuts` feature folder; this moves it, because every feature needs it. Runner up: `src/lib/` (but the registry holds state, and `src/lib` is for pure helpers).
- **One handler per binding id.** The table is a constant; a component attaches the action with `useShortcut(id, run)`. A second live handler for the same id logs a console error in dev, and the last one mounted wins. Runner up: actions inside the table (it would import every feature into one file).
- **Escape is owned by Radix inside overlays.** Radix listens on `document` in the capture phase, closes the top layer and calls `preventDefault()`. The registry's one listener sits on `window` in the bubble phase, so it runs after Radix and ignores any event that is already `defaultPrevented`. Every overlay also pushes its scope, so `shell.closePanel` cannot match while one is open; the `defaultPrevented` check is the backstop for an overlay that forgets. That is how one `Escape` never also closes the side panel (AC-9). Runner up: the registry handles Escape everywhere (it would fight Radix's own dismiss logic).
- **Overlay open state lives with the overlay, not in the view store.** Each overlay keeps its own `open` state (local or Radix) and calls `useScope(id, open)`; the scope stack is the one place that knows something is open (`useOverlayOpen()`). In the shell, opening the date range popover closes the account menu and the other way round, as a small local rule in `BottomBar`. Runner up: an `overlay` field in the view store (two sources of truth that drift when Radix closes on its own).
- **Entries are removed by token, never by popping the top.** `useScope` and `useShortcut` each add an entry with a unique token on effect and remove exactly that token on cleanup, so the StrictMode mount, unmount, mount cycle and out of order unmounts leave the stack correct. Handlers are read through a latest ref, so no stale closures. A scope is removed the moment `open` turns false, not after the exit animation. The duplicate handler warning counts only live entries, so StrictMode does not trigger it.
- **Triggers, scopes and bindings are never lazy.** The shell renders every trigger, every `useScope` and every binding eagerly, along with the side panel card frame (title and close button). Only the Plan, Stats and Notes bodies load with `React.lazy`, inside `PanelBoundary`, with an empty body as the Suspense fallback. The popover and menu stubs are a few lines and are not lazy. A failed chunk then shows the boundary message and never leaves the keyboard stuck.
- **History is written by one subscriber.** Actions only change the store. `url-sync` subscribes to the store, compares with `location` and pushes (view or date changed) or replaces (panel changed). `popstate` sets the store with writes suppressed, and closes any open overlay. All history calls go through a small injected adapter (`window.history` in the app, an in memory one in stories and tests). `pushState` and `replaceState` are wrapped: Safari throws `SecurityError` when they run too often; on failure the store keeps its state and the error goes to Sentry once feature 34 lands (a console warning until then).
- **No auto repeat in Phase 1.** All bindings ignore `event.repeat`, arrows included, so holding `→` does not flood the history with entries. A binding can opt in later with `repeat: true`.
- **Opening a side panel never moves focus**, so you stay on the calendar. On any close (close button, `Escape`, `S` or `P`, back button), the shell first checks `aside.contains(document.activeElement)` and, only if true, moves focus to that panel's bar button after the close. The Notes overlay returns focus to whatever opened it when there is one, else to `main`. Runner up: focus the panel on open (it takes you away from the grid on every `P`).
- **Popover focus.** `C` or `Escape` closes the date range popover and focuses its button; a click outside leaves focus where you clicked (Radix's default for non modal popovers, kept on purpose). `Enter` or a click on the Stint bar stub only focuses it in Phase 1.
- **The Stint bar slot is centered on the window.** Figma places it at x 468 in a 1440 bar, 32 px left of true center, which reads as a drafting offset. Runner up: copy the 468 offset (it would look off center at every other width).
- **Midnight moves `today`, not the anchor date.** If you are on this week at midnight on Sunday, the view stays put and `T` brings you to the new week. Runner up: follow today when the URL has no `date` (one more piece of state for a rare case). Because defaults are never written to the URL, a link with no `date` always opens on the day it is opened.
- **Dates stay in 1970 to 2100.** `parseUrlState` treats any other year as invalid, and `stepDate` stops at the edges. Month steps clamp the day, so 31 Jan, then 28 Feb, then back gives 28 Jan; accepted, since the view shows the whole month either way.
- **Stub copy is `Coming soon`.** The stub panels, popover and overlay show their real title plus `Coming soon`, never a feature number, because testers on next.stint.now see them.
- **Mock user** `Alex Martin` (`alex@example.com`) lives in `src/data/fixtures/` and in the session store as `user`. Feature 26 replaces it with the signed in user.

## Feature design

**Layout** (from Figma `Weekly View` `2614:13653` and `navigation` `2615:14286`; read the calendar card's radius, border and shadow from frame `calendar` `2614:13654` at build time, and if Figma disagrees with a value here, Figma wins):

```
┌ canvas: muted, h-dvh, p-16 (bottom 12), flex column, gap 12 ─────────────────┐
│ ┌ content row: flex, gap 12, min-h-0, flex-1 ───────────────────────────────┐ │
│ │ ┌ main: calendar card, background, rounded-16 ┐ ┌ aside: side panel card ┐ │ │
│ │ │ view slot (features 10/11; placeholder now)  │ │ w-panel 360, same look │ │ │
│ │ └──────────────────────────────────────────────┘ └────────────────────────┘ │ │
│ └───────────────────────────────────────────────────────────────────────────┘ │
│ ┌ nav: bottom bar, h-40, relative ────────────────────────────────────────────┐ │
│ │ [14-20 Dec 2026  C]      [◎ Start a Stint…       K]      [Stats S][Plan P](AM)│ │
│ └─────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────┘
```

- Date range: `Button` size `lg`, variant `outline`, the label in `text-13 font-medium`, `whitespace-nowrap`, shortcut chip from the table.
- Bar layout: three flex zones with gap 12. Left and right zones are `flex-1 basis-0` (equal widths, so the middle is centered on the window); the left zone aligns start, the right zone aligns end. The middle zone is `w-full max-w-stint-bar min-w-stint-bar-min` (440 down to 240), so it shrinks before it can overlap anything, with no absolute positioning.
- Stint bar slot: fills the middle zone. The stub (`StintBarStub`) is a 40 tall `background` button with radius 12, a `border` hairline and `shadow-sm`, holding `StintMark` 20, `Start a Stint…` in `text-13` `icon` color and a trailing `K` chip, as in Figma frame `2617:654`.
- Right group: `Button` `lg` Stats and Plan with `pressed` bound to the panel, gap 8, then the avatar: a 36 round `button`, `muted` fill, initials in `text-12 font-medium foreground`, focus glow.
- Side panel: under 1024 px (Tailwind `lg`) the aside is `absolute right-0` over the calendar card with `shadow-overlay`. Breakpoints use Tailwind's `md` (48rem) and `lg` (64rem). Media queries measure rem against the browser's default font size, not the 14 px root, so these are 768 and 1024 px at default settings.
- Below 768 px the shell still renders the desktop layout; feature 21 owns phones.

**New tokens** (add to `src/index.css` and `design.md` in the same commit): `--container-panel: calc(360rem / 14)` (side panel width, `w-panel`), `--container-stint-bar: calc(440rem / 14)` (`w-stint-bar`), `--container-stint-bar-min: calc(240rem / 14)` (`min-w-stint-bar-min`).

**Files** (target layout):

| Path | Holds |
|---|---|
| `src/app/App.tsx` | Replaces the placeholder: mounts the URL sync, the key listener and `AppShell` with every slot filled |
| `src/app/shell/AppShell.tsx` | The canvas, content row, calendar slot, side panel slot, Notes overlay slot, bottom bar |
| `src/app/shell/BottomBar.tsx` | Three zones, slot props `dateRange`, `stintSlot`, `account`, plus the Stats and Plan toggles |
| `src/app/shell/SidePanel.tsx` | The eager side panel card frame (title, close, `aside` landmark, focus return) around a lazy body |
| `src/app/shell/NotesOverlay.tsx` | The eager Notes overlay frame (Radix Dialog, `notes` scope) around a lazy body |
| `src/app/shell/stubs/` | `DateRangeStub`, `StintBarStub`, `AccountMenuStub` (eager); `PlanBodyStub`, `StatsBodyStub`, `NotesBodyStub` (each the default export of a `React.lazy` target, as 0001 asks) |
| `src/app/shell/PanelBoundary.tsx` | A small error boundary per panel slot: "This panel could not load." plus a Close button |
| `src/app/view/view-store.ts` | Zustand view store and its actions (never imported by screens) |
| `src/app/view/url-state.ts` (+ `.test.ts`) | Pure parse and serialize of the URL query |
| `src/app/view/range.ts` (+ `.test.ts`) | Pure `visibleRange` and `formatRangeLabel` |
| `src/app/view/hooks.ts` | `useView`, `useVisibleRange`, `useRangeLabel`, `usePanel` and the action functions |
| `src/app/view/url-sync.ts` | The edge: reads `location`, subscribes to the store and writes history through the adapter, listens to `popstate` |
| `src/app/view/history-adapter.ts` | `HistoryAdapter` type (`read()`, `push(search)`, `replace(search)`, `listen(fn)`), the browser one and an in memory one for stories and tests |
| `src/app/shortcuts/bindings.ts` | The bindings table (constant) |
| `src/app/shortcuts/match.ts` (+ `.test.ts`) | Pure `resolveBinding(keyEvent, stack, table, handled)` |
| `src/app/shortcuts/registry.ts` | Scope stack and handler store, the one `window` `keydown` listener |
| `src/app/shortcuts/hooks.ts` | `useShortcut`, `useScope`, `useShortcutLabel`, `useOverlayOpen` |
| `src/app/index.ts` | What features import: view hooks and actions, shortcut hooks, `ViewName`, `PanelName` |
| `src/lib/keyshortcuts.ts` (+ test) | Extended: `Mod` and `Ctrl` keys, `formatShortcut(keys, apple)`, `isApplePlatform(platform)` |
| `src/lib/initials.ts` (+ test) | Pure `initialsOf(name, email)` |
| `src/data/` | `User` type, `FIXTURE_USER`, `user` in the session store, `useUser()` hook |

**Data model sketch** (client state only; nothing persists):

| Owner | Field | Type | Rules |
|---|---|---|---|
| View store | `view` | `'week' \| 'month'` | default `week` |
| View store | `date` | `DateKey` (`yyyy-MM-dd`) | the anchor day; default `today`; any valid day, not normalized to Monday |
| View store | `panel` | `'plan' \| 'stats' \| 'notes' \| null` | default `null`; one at a time |
| Session store | `user` | `{ readonly name: string; readonly email: string } \| null` | `FIXTURE_USER` in Phase 1 |
| Bindings table | binding | `{ id: BindingId; keys: string; scope: ScopeId; label: string; whileTyping?: boolean; repeat?: boolean }` | `keys` is one key or `Mod+<key>`; ids are unique; `(scope, keys)` is unique |
| Registry | scope stack | `readonly { scope: ScopeId; token: symbol }[]` | `app` is always at the bottom and never removed; entries are removed by token |
| Registry | handlers | `readonly { id: BindingId; token: symbol; ref: { current: () => void } }[]` | at most one live handler per id (the last mounted wins, a second one warns in dev) |
| Overlay (each) | `open` | `boolean`, local or Radix state | drives `useScope(id, open)`; never in a store or the URL |

`ScopeId` in Phase 1: `app`, `date-range`, `account-menu`, `notes`. Later features add their own ids (popups, create menu).

**Bindings table** (Phase 1 contents):

| id | keys | scope | label | Phase 1 action |
|---|---|---|---|---|
| `shell.dateRange` | `C` | `app` | Date range | open the date range popover |
| `stint.start` | `K` | `app` | Start a Stint | focus the Stint bar slot (feature 17 replaces it) |
| `shell.stats` | `S` | `app` | Stats | toggle panel `stats` |
| `shell.plan` | `P` | `app` | Plan | toggle panel `plan` |
| `view.week` | `W` | `app` | Weekly | `setView('week')` |
| `view.month` | `M` | `app` | Monthly | `setView('month')` |
| `view.today` | `T` | `app` | Today | `goToToday()` |
| `view.previous` | `ArrowLeft` | `app` | Previous | `step(-1)` |
| `view.next` | `ArrowRight` | `app` | Next | `step(1)` |
| `shell.closePanel` | `Escape` | `app` | Close panel | `closePanel()` |
| `dateRange.close` | `C` | `date-range` | Close | close the popover and focus its button |
| `dateRange.week` / `.month` / `.today` | `W` / `M` / `T` | `date-range` | Weekly / Monthly / Today | same actions as the app ones |

Feature 17 adds `stint.pause` (`Mod+P`) and `stint.stop` (`Mod+Escape`), each with `whileTyping: true`, to this table.

**State transitions**:
- Panel: `null ⇄ plan`, `null ⇄ stats`, `plan ⇄ stats` (switch), `null ⇄ notes` (opened by feature 18 from a note, or by the URL). `togglePanel(p)`: open `p`, or close it if `p` is already open.
- While `panel` is `notes`, the Notes overlay holds the `notes` scope, so `S`, `P` and the view keys cannot fire; closing Notes (Radix `Escape`, its close button, a click on the veil, or back) sets `panel` to `null`.
- Bar overlays (one at a time): closed, date range open, or account menu open. Opening one closes the other. Each open overlay adds its scope entry and removes it the moment it closes.

**API surface** (functions and hooks; everything runs in the browser, there is no server):

| Function or hook | Kind | Key inputs | Key outputs | Access | Key failures |
|---|---|---|---|---|---|
| `parseUrlState(search, today)` | pure | `search: string`, `today: DateKey` | `{ view, date, panel, invalid: readonly ('view'\|'date'\|'panel')[] }` | `src/app` only | bad values (unknown view or panel, a malformed date, a year outside 1970 to 2100) go to `invalid`; a missing key is not invalid; never throws |
| `toSearch(state, current, today)` | pure | `{ view, date, panel }`, the current `search` string, `today` | the new `search`: `current` with `view`, `date`, `panel` set, or deleted when equal to the default (`week`, `today`, `null`); every other key kept in place | `src/app` only | none |
| `visibleRange(view, date)` | pure | `ViewName`, `DateKey` | `{ from: DateKey, to: DateKey }`, Monday to Sunday, or first to last of the month | `@/app` | none |
| `formatRangeLabel(view, date)` | pure | `ViewName`, `DateKey` | the AC-2 label, English month names | `@/app` | none |
| `stepDate(view, date, delta)` | pure | `ViewName`, `DateKey`, `-1 \| 1` | `DateKey`: ±7 days, or ±1 month with the day clamped (31 Jan + 1 month = 28 Feb) | `@/app` | a step past 1970 or 2100 returns `date` unchanged |
| `setView(view)`, `setDate(date)`, `goToToday()`, `step(delta)` | action | as named | store update only (the URL subscriber then pushes); same value means no change | `@/app` | none |
| `togglePanel(p)`, `closePanel()` | action | `PanelName` | store update only (the URL subscriber then replaces) | `@/app` | none |
| `useView()`, `useVisibleRange()`, `useRangeLabel()`, `usePanel()` | hook | none | the matching state | `@/app` | none |
| `useOverlayOpen()` | hook | none | `true` when the scope stack holds more than `app` | `@/app` | none |
| `resolveBinding(event, stack, table, handled)` | pure | a plain key event record, the stack, the table, the set of ids with a live handler | `BindingId \| undefined` | `src/app` only | no match gives `undefined` |
| `useShortcut(id, run, enabled?)` | hook | `BindingId`, `() => void`, `boolean` | attaches the handler while mounted and enabled | `@/app` | duplicate id logs in dev |
| `useScope(scope, active)` | hook | `ScopeId`, `boolean` | pushes the scope while `active`, pops on change or unmount | `@/app` | none |
| `useShortcutLabel(id)` | hook | `BindingId` | `{ shown: string, aria: string }`, e.g. `⌘P` or `Ctrl P` and `Meta+P` or `Control+P`; `←`, `→`, `Esc` for named keys | `@/app` | unknown id is a type error |
| `formatShortcut(keys, apple)`, `isApplePlatform(platform)` | pure | `string`, `boolean` / `string` | shown string / `boolean` | `@/lib/keyshortcuts` | none |
| `initialsOf(name, email)` | pure | `string`, `string` | up to 2 uppercase letters, else the first letter of the email, else `?` | `@/lib/initials` | none |
| `useUser()` | hook | none | `User \| null` | `@/data` | none |

**Matching rules** (`resolveBinding`, in order; the one listener is `window.addEventListener('keydown', …)` in the bubble phase, so Radix's capture listeners on `document` run first):
1. Ignore the event if `defaultPrevented`, if `isComposing`, `key === 'Process'` or `keyCode === 229` (Safari can end composition before the keydown), or if `repeat` and the binding lacks `repeat: true`.
2. Split modifiers: `Mod` means `metaKey` on Apple platforms and `ctrlKey` elsewhere. A single key binding needs Meta, Control and Alt all up. Shift is ignored for letters, so Caps Lock and Shift still match; Shift with a named key (`⇧←`) does not match.
3. Letters compare `event.key.toLowerCase()` against the binding key, also lowercased. Named keys (`ArrowLeft`, `Escape`) compare exactly.
4. If the target is a typing field, only bindings with `whileTyping: true` can match. Typing fields: `textarea`, `select`, any element with `isContentEditable`, and `input` except types `checkbox`, `radio`, `range`, `button`, `submit`, `reset`, `color` and `file`.
5. Only bindings whose scope is the top of the stack can match. `app` bindings therefore match only when the stack is exactly `[app]`.
6. Only ids with a live handler match. On a match, the listener calls `preventDefault()` and runs the handler.

**URL sync** (`url-sync.ts`, all history through the `HistoryAdapter`):
- Boot: `parseUrlState(adapter.read(), today)` fills the store. If `invalid` is not empty, `adapter.replace` with `toSearch` of the clean state, which deletes only the invalid keys. A bare URL stays bare.
- Actions only change the store. The subscriber compares the new `toSearch` result with the current search: if equal, nothing; if view or date changed, `push`; if only the panel changed, `replace`.
- `popstate`: parse again, set the store with writes suppressed (a flag the subscriber checks), and close any open overlay.
- `push` and `replace` are wrapped in `try`; on failure (Safari's `SecurityError` when called too often) the store keeps its state, the URL lags, and the error is reported (console warning now, Sentry from feature 34).
- Popups, menus and overlays never touch the URL.

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Date range label (AC-2) | range text | `formatRangeLabel(view, date)` from the view store; English month names from `date-fns` `format` with the default locale |
| Date range label (AC-2) | week start | Monday, `mondayOf` in `src/lib/dates.ts` (spec 0004) |
| `T` (AC-6) | today | session store `today` (`useSessionStore`, moved at midnight by `startMidnightTimer`) |
| `←` `→` (AC-6) | step size | `view`: 7 days in week view, 1 calendar month in month view (`stepDate`) |
| Boot (AC-7) | view, date, panel | `location.search`, falling back to `week`, `today`, `null` |
| Stats and Plan pressed state (AC-4) | pressed | `panel === 'stats'` or `panel === 'plan'` |
| Avatar (AC-5) | initials, accessible name | `initialsOf(user.name, user.email)` and `Account menu, ${user.name}` from `useUser()`; `FIXTURE_USER` in Phase 1 |
| Every chip and `aria-keyshortcuts` (AC-11) | shown keys and aria value | the bindings table through `useShortcutLabel`, with `isApplePlatform(navigator.userAgentData?.platform ?? navigator.platform)` read once at boot |
| App keys blocked (AC-9) | blocked or not | the scope stack length (more than `[app]`) |
| Side panel overlay or narrow (AC-12) | layout mode | CSS only: Tailwind `lg` breakpoint, no JavaScript |
| Stub text | `Coming soon` | decided in this spec |

**Key invariants**:
- `app` is always the bottom of the scope stack, and at most one overlay is open at a time in Phase 1.
- At most one side panel is open, and the URL `panel` equals the store `panel` after any action or `popstate` (the one exception: a history call Safari refused, where the URL lags until the next change).
- The app only ever writes `view`, `date` and `panel`; every other query key, the path and the hash pass through untouched.
- No binding ever fires while the target is editable unless it is marked `whileTyping`.
- Screens and `src/ui` never import `view-store.ts` or `registry.ts`; they use `@/app` hooks. Extend the ESLint `no-restricted-imports` patterns with `**/app/view/view-store` and `**/app/shortcuts/registry`.
- The bindings table is the only place a shortcut key is written; chips never hardcode a key.
- `src/ui` gains no new parts and keeps the semantic token rule; new sizes go through the three new tokens.

**Security model**: There is no auth and no persisted data in Phase 1, and the shell shows only the fixture user. URL params are untrusted input: `parseUrlState` accepts only the known keys and values (`isDateKey` for `date`) and drops everything else. Nothing from the URL is rendered as HTML. The registry never reads key events inside editable fields beyond the `whileTyping` check, and it logs nothing. No compliance scope.

**Configuration required**: none. No new environment variables. The app keeps booting with no `.env.local`.

**Critical test scenarios** (each maps to an acceptance criterion in ## Requirements):
- Happy path: on a busy week fixture, press `P` (Plan opens, URL has `panel=plan`, the button is pressed), then `S` (Stats replaces Plan), `→` (label moves one week, URL `date` +7), `M` (label shows the month), then browser back (week view returns), verifies **AC-4**, **AC-6**, **AC-7**
- Label edge dates: unit tests for a week inside one month, across months, across years, a month view, and `stepDate` from 31 Jan in month view, verifies **AC-2**, **AC-6**
- Typing guard: focus a text field and type `cspkwmt`; nothing opens or moves. Then compose text with an IME event (`isComposing`), hold `⌘` and press `C`, and send a repeated `→`; none fire, verifies **AC-8**
- Overlay stack: open the date range popover, press `P` (nothing), press `W` (view switches), press `Escape` (only the popover closes, the Plan panel opened earlier stays), press `Escape` again (Plan closes), verifies **AC-9**, **AC-10**
- Layouts: `resolveBinding` unit tests with AZERTY records (`key: 'w', code: 'KeyZ'` matches `W`; `key: 'm', code: 'Semicolon'` matches `M`), `Mod+P` on Apple (`metaKey`) and elsewhere (`ctrlKey`), the chip labels `⌘P`, `Ctrl P`, `←`, `Esc`, and an `input type=checkbox` target that still lets `S` fire, verifies **AC-8**, **AC-11**
- Registry lifecycle: under StrictMode, mount and unmount the date range popover twice and two overlays out of order; the stack ends as `[app]`, no duplicate handler warning appears, and a handler that changes between renders runs its latest version, verifies **AC-9**
- Notes blocks keys: open `?panel=notes`, press `S` and `W` (nothing), press `Escape` (Notes closes, `panel` leaves the URL), verifies **AC-7**, **AC-9**
- Foreign params: in a story whose URL carries `id` and `viewMode`, press `→` then `P`; both keys survive and only `date` and `panel` change, through the in memory adapter, verifies **AC-7**
- Bad URL: boot with `?view=year&date=2026-13-40&panel=foo`; the shell shows week of today with no panel, and the URL is replaced with a clean one, with no new history entry, verifies **AC-7**
- Narrow window: at 800 px wide with Plan open, the panel lies over the calendar, there is no sideways scroll, and the date label is on one line, verifies **AC-12**
- Access: Tab through the shell from the top; every bar control gets the focus glow in visual order, and the avatar announces its name, verifies **AC-13**, **AC-5**
- Visual: the shell story at 1440 × 880 compared by eye with Figma `2614:13653`, verifies **AC-1**, **AC-3**

## Build plan

Ordered for **Facade**: the shell shows up on screen first with static fixture values, then the state behind it gets wired, then the keyboard. Each slice is visible in Storybook and in `npm run dev` before the next starts. Nothing here touches a schema.

1. **Frame and bar on screen.** Add the three tokens (and their `design.md` rows), `AppShell` with the canvas, calendar card slot (a placeholder that names the view and range) and bottom bar; `BottomBar` with its slot props, `StintBarStub`, the Stats and Plan buttons, and the avatar from `useUser()` with `initialsOf` (`FIXTURE_USER`, `User` type and `user` in the session store). Replace the `App.tsx` placeholder. Stories: default at 1440 × 880, satisfies **AC-1**, **AC-3** (visual part), **AC-5** (visual part), **AC-13**
2. **View store and URL.** `url-state.ts`, `range.ts` (`visibleRange`, `formatRangeLabel`, `stepDate`) with unit tests; `view-store.ts`, the actions, the hooks, `history-adapter.ts` (browser and in memory), `url-sync.ts` (boot, the store subscriber that pushes or replaces, popstate with writes suppressed, invalid cleanup, wrapped history calls); a story decorator that installs the in memory adapter; export through `src/app/index.ts`; extend the ESLint import rule. The date range button now shows the live label, satisfies **AC-2** (label), **AC-6** (actions and history), **AC-7**
3. **Panels and overlays as stubs.** Eager `SidePanel` frame (title, close, `aside`, focus return) with `PanelBoundary` and lazy `PlanBodyStub` and `StatsBodyStub` (`Coming soon`); Stats and Plan toggles bound to `togglePanel` with `pressed`; eager `NotesOverlay` (Radix Dialog) with a lazy `NotesBodyStub` for `panel=notes`; `DateRangeStub` (`PopupShell`, side top, align start) and `AccountMenuStub` (non modal `Menu` with one disabled `Settings` item and `Coming soon`), each with local `open` state and the one at a time rule in `BottomBar`. Stories: Plan open, Stats open, Notes open, popover open, menu open, satisfies **AC-2** (popover), **AC-4**, **AC-5**, **AC-7** (notes)
4. **Keyboard registry.** Extend `src/lib/keyshortcuts.ts` (`Mod`, `Ctrl`, `formatShortcut`, `isApplePlatform`) with tests; `bindings.ts`, `match.ts` (`resolveBinding`) with unit tests covering every matching rule; `registry.ts` (token keyed stack and handlers, latest refs, the one bubble phase `window` listener, mounted once in `App.tsx`), `useShortcut`, `useScope`, `useShortcutLabel`, `useOverlayOpen`, with the StrictMode lifecycle story. Every chip and `aria-keyshortcuts` in the bar now reads from the table, satisfies **AC-8**, **AC-11**
5. **Wire every binding.** Attach handlers for the whole Phase 1 table (`C`, `K` focus, `S`, `P`, `W`, `M`, `T`, arrows, `Escape` close panel); each overlay calls `useScope` while open; `DateRangeStub` binds its own `C`, `W`, `M`, `T`. Play functions for the happy path, the overlay stack and the typing guard, satisfies **AC-2**, **AC-3**, **AC-4**, **AC-6**, **AC-9**, **AC-10**
6. **Narrow widths.** The `lg` breakpoint switch for the side panel, Stint bar shrink between the two tokens, `whitespace-nowrap` on the label; stories at 800 and 1024 wide, satisfies **AC-12**
7. **Docs.** A `## Shell` section in `design.md` (frame spacing, bar zones, side panel rules), and a note in `AGENTS.md` handled by `/sync` that features import view and shortcut hooks from `@/app` and add bindings only to `bindings.ts`, satisfies **AC-11**, **AC-13**

## Consequences

**Positive**:
- Features 10 to 25 drop into slots that already work: the view, range, panel and keyboard plumbing is done once, tested, and shared.
- One bindings table means one place to read every shortcut, chips that can never disagree with the real key, and a cheat sheet later for little cost.
- URL state makes every Phase 1 screen reachable by link, which helps `/check verify` and Storybook alike.
- No new dependency: Zustand, Radix and `date-fns` cover everything.

**Negative / tradeoffs**:
- Testers on next.stint.now see `Coming soon` stubs until features 12, 17, 18, 22, 23 and 24 land.
- An in house registry means owning its edge cases (IME, layouts, Radix interplay). The matching rules above and their unit tests are the guard, but a new overlay that forgets `useScope` lets app keys leak through it. Every later overlay must call it.
- `event.key` matching means a few layouts that type a non Latin letter for the C key (Cyrillic, Greek) get no letter shortcuts. Accepted for now; a `code` fallback is a follow up.
- Midnight does not move the visible week, so a user who leaves the tab open over Sunday night sees last week until `T`.
- Moving the registry from a `shortcuts` feature folder (spec 0001) to `src/app/shortcuts/` changes the folder plan; spec 0001's App internals line about feature 9 still holds.

**Neutral**:
- The session store gains a `user` field, which feature 26 fills from Supabase.
- Three new size tokens and a `## Shell` section in `design.md`.
- Below 768 px the desktop shell still renders until feature 21 adds the phone day list.

## Follow-up

- [ ] Shortcut cheat sheet on `?`, built from the bindings table (deferred by choice).
- [ ] Revisit `event.code` as a fallback for non Latin keyboard layouts once real users report it.
- [ ] Figma has no v2 frames for the Plan and Stats panels or the side panel placement; features 22 and 23 should confirm the right side card with the design before restyling.
- [ ] Figma's week frames label Monday as the 12th of December 2026, which is a Saturday; fix the dates in Figma so later screens do not copy them (this spec uses `14-20 Dec 2026`).
- [ ] Figma's Monthly frame reuses the week label; confirm `December 2026` there when the month view is designed further.
- [ ] Feature 26 replaces `FIXTURE_USER` with the signed in user and shows the Google photo in the avatar when there is one.
- [ ] Every feature that opens an overlay (12, 13, 14, 15, 16, 18, 20, 24) calls `useScope` while open; worth a line in the `AGENTS.md` rules via `/sync`.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).
