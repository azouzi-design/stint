# 0013. The Stint bar: start, pause, stop and time's up

**Date**: 2026-12-17
**Status**: In Progress

## Summary

The middle of the bottom bar becomes a working Stint bar. When nothing runs it is a small text field: press `K`, type a length and a name if you like (`25 Pitch deck`, `1.5h`, or nothing at all), press `Enter`, and a Stint starts now on today's grid. While it runs the bar is black with a live countdown (or a count up when there is no timecap), a pause button (`⌘P`) and a stop button (`⌘esc`); paused, it turns gray. When the countdown reaches zero the bar turns amber and the MVP's time's up screen comes back in the new style, where you add more time or say you are done. Like all of Phase 1 it runs on mock data and nothing is saved past a reload; sound, notifications, the tab title and the close tab warning wait for feature 30.

## Requirements

**User stories**:
- As someone about to focus, I want to press `K`, type `25` and press `Enter`, so that a Stint starts now in two seconds without leaving the keyboard.
- As someone who does not know how long a task takes, I want to start a Stint with no timecap, so that it simply counts up until I stop it.
- As someone in a Stint, I want to see the time left in the bar and pause or stop it from the bar or with `⌘P` and `⌘esc`, even while I type in a popup, so that the timer never gets in the way.
- As someone who started a Stint by mistake, I want stopping in the first minute to throw it away, so that no empty block is left behind.
- As someone whose time ran out, I want a clear time's up moment where I can add more time or finish, so that the Stint ends where my focus ended.
- As a keyboard or screen reader user, I want every bar control reachable by `Tab`, named, and its state changes announced, so that nothing depends on seeing the colors.
- As the builder of feature 30, I want the clock rules (pause, resume, stop, extend, finish) as pure functions on the clock, so that the real timer only adds persistence, sound and alerts.

**Acceptance criteria** (the contract, each criterion is IDed and independently checkable):

*Empty bar and starting*
- **AC-1**: With no live Stint the bar matches Figma `Stint-bar - Empty State` (`2616:507`): a 40 tall `background` field, radius 12, `border` hairline, `shadow-sm`, the 20 Stint mark, the placeholder `Start a Stint…` in `icon` color and a trailing `K` chip. It is a real text input named `Start a Stint`, with `aria-keyshortcuts` from the `stint.start` binding, `maxLength` 100.
- **AC-2**: Pressing `K` anywhere outside a text field (binding `stint.start`, scope `app`) puts focus and the caret in the field, with the focus glow. Clicking the field does the same. While the field has focus and holds text, the `K` chip is replaced by a preview chip of what `Enter` would start: `25m`, `1.5h`, `1h45m` (`formatLength`), `No timecap`, or, when the text cannot start a Stint, `1m to 10h` in the `destructive` tone with `aria-invalid` on the field. With focus and no text, the chip reads `No timecap`.
- **AC-3**: The field reads its text with `parseStintStart` (pure): trim it; if it starts with a length token, that is the length and the rest (trimmed) is the name; otherwise the whole text is the name and there is no timecap; empty text means no timecap and no name. A length token is digits with at most one decimal part (`.` or `,`), then optionally a unit, and it ends at whitespace or the end of the text (a unit only counts when nothing but whitespace or the end follows it). Units: none, `m` or `min` mean minutes (whole numbers only); `h`, `hr` or `hrs` mean hours with at most one decimal; the compact `1h45m` form is also a length; the number and unit may be separated by one space. Hours become minutes with `Math.round(hours × 60)`. The length must be 1 to 600 minutes. Examples: `25` → 25 min, no name; `90m Write brief` → 90 min, `Write brief`; `1.5h` → 90 min; `1,5 h deck` → 90 min, `deck`; `1h45m` → 105 min; `3 meetings` → 3 min, `meetings`; `2nd draft` and `Inbox zero` → no timecap, the whole text as the name; `0`, `601`, `2024 plan`, `11h`, `1.55h`, `2.5` (decimal minutes) → invalid. The name keeps its inner spaces and is cut to 80 characters at start without a warning (the title limit of spec 0011; the field allows 100 so a length fits before a full name).
- **AC-4**: `Enter` in the field with valid text starts a Stint now: one new `stint` item on today (`toDateKey(now)`), `startMin` the current minute, `endMin` null, `focusedMin` 0, `status` `running`, `title` the parsed name or null, `projectId` null, `notes` null, `order` from `nextOrderOn`; and a clock `{ stintId, plannedMin, startedAt: now, pausedAt: null, pausedMs: 0, timeUpAt: null }` in the session store. The field clears, the bar becomes the running bar, and focus moves to its pause button. `Enter` with invalid text does nothing. The new block shows on the week grid and the month view at once (when today is in view), black with its live chip (spec 0011 AC-2), and the grid's `Create Stint` disappears (spec 0009).
- **AC-5**: `Escape` in the field clears it and moves focus back to the element that had it before `K` (or leaves the page body focused when there was none). It never starts anything, and it does not also close an open side panel (the field's own key handler stops the event, so `shell.closePanel` never sees it). Starting never navigates, scrolls or opens anything: when today is not in view, the Stint shows only in the bar until you go to today.

*Running and paused*
- **AC-6**: The running bar matches Figma `Stint-bar - Active State` (`2616:514`): `inverse` fill, the Stint mark in `inverse-foreground`, the live time in `inverse-foreground` with tabular figures, and on the right a pause button (`pause` icon plus `⌘P` chip) and a stop button (`stop` icon plus `⌘esc` chip), each 16 icon with its chip in the `inverse` tone. The bar shows the time only, never the Stint's name (MVP rule; the name is on the block, the popup and the time's up screen).
- **AC-7**: The live time comes from `stintTime(clock, now)` (pure). `useSecondNow` also reads the time again on `visibilitychange` and window `focus`, so a tab that slept or was throttled shows the right time, and opens the time's up screen (AC-14), as soon as it is seen again. With a timecap it counts down the time left, `planned − focused`, rounded up to the whole second (so it starts at `50:00` and reads `0:01` until the exact zero); with no timecap it counts up the focused time, rounded down (`0:00` at the start). Format `m:ss` under one hour, `h:mm:ss` from one hour (`1:05:09`). It changes every second while running and holds still while paused. Only the bar's time and the time's up screen render each second; the grid keeps its minute tick (spec 0006 AC-13).
- **AC-8**: `⌘P` (`Ctrl+P` off Apple; binding `stint.pause`, `Mod+P`, `whileTyping`, `anyScope`) or a click on pause pauses: the clock gets `pausedAt: now`, the item's `status` becomes `paused`. The bar then matches Figma `Stint-bar - Paused State` (`2616:528`): `card` fill, the Stint mark in `icon` gray (the same paused mark as spec 0011), `12:48 (paused)` in `foreground-tertiary`, a `play` button with the `⌘P` chip, and the stop button. `⌘P` or play resumes: `pausedMs` grows by `now − pausedAt`, `pausedAt` becomes null, `status` `running`. The block turns gray or black at once (spec 0011 AC-2, AC-3) and its focused chip holds still while paused. The browser's print dialog never opens from `⌘P` while a Stint is live; with no live Stint the binding is not registered and `⌘P` does what the browser does.
- **AC-9**: `⌘esc` (`Ctrl+Esc` off Apple; binding `stint.stop`, `Mod+Escape`, `whileTyping`, `anyScope`) or a click on stop ends a running or paused Stint with `finishStint` (pure): `endMin` is the current minute when the Stint started today, or 1440 when the day changed since (a Stint never crosses midnight), and never less than `startMin + 1`; `focusedMin` is the focused minutes, rounded down, at most `endMin − startMin`; `status` `finished`; the clock becomes null. A paused Stint ends at the stop minute too (its block already grows while paused), so a Stint paused for two hours keeps the wall time span and only its focused minutes. The block becomes a finished block in its project tint with its chips (spec 0011 AC-1), the bar goes back to the empty field, and focus moves to the field.
- **AC-10**: A Stint with less than one focused minute and no tasks and no notes is thrown away instead: during that time the stop button is a discard button (`cross-large` icon, named `Discard`, same `⌘esc` chip), and pressing it removes the item and clears the clock in one update; the bar goes back to the empty field. A Stint under one minute that holds tasks or notes shows the normal stop button and is kept as a finished Stint with `focusedMin` 0 (`endMin` at least `startMin + 1`), so nothing typed is lost.
- **AC-11**: `K` while a Stint is running or paused focuses the bar's first button (pause or play); it never starts a second Stint. `startStint` refuses while a clock exists (nothing changes), so there is never more than one live Stint. `K` stays an `app` scope key: while the date range panel, the create menu or an item popup holds the top scope, `K` does nothing (as today). `⌘P` and `⌘esc` are different: they work whatever scope is on top (see AC-8, AC-9), so they work inside an open popup or menu too.

*Time's up*
- **AC-12**: A Stint with a timecap is in time's up when its focused time reaches `plannedMin` (`stintPhase(clock, now)` returns `timeUp`; derived, never stored, `timeUpAt` stays null in Phase 1). The bar notices within one second. From then on the focused time stops at `plannedMin`: the bar reads `0:00`, and the block's chip and the popup's focused cell read `50m/50m` and stop changing (`focusedMinutes` is capped at `plannedMin`). The block stops growing at the minute time ran out (`liveEndMin` uses the clock), while the item's `status` stays `running`. In every live phase, once `now` is on a later date than the Stint's placement, `liveEndMin` returns 1440 (today it would fall back to `startMin + 1` after midnight).
- **AC-13**: The time's up bar uses the `warning` fill with `foreground` text: a dot that pulses (and holds still under `prefers-reduced-motion`), `0:00`, then `Time's up`; on the right an `Extend` text button with the `K` chip and a `Done` text button with the `⌘esc` chip. There is no pause in time's up, and `⌘P` does nothing.
- **AC-14**: When time's up begins while the app is open, and on load when the live Stint is already in time's up, the time's up screen opens: a modal dialog over a soft light scrim, centered, in the `PopupShell` surface, holding the pulsing `warning` dot, `0:00`, `Time's up`, the Stint's name on its own line when it has one, `50m focused` (`formatLength(plannedMin)` plus ` focused`), an extend field labelled `Add more time` with placeholder `20m, 1h…` (focused on open), and a `Done` button. It is named `Time's up`. A click outside does not close it. While it is open the app shortcuts beneath it (`W`, `M`, `C`, `K` and the rest) do not fire.
- **AC-15**: In the time's up screen, `Enter` with an empty extend field is Done; `Enter` with a valid length extends; `Enter` with an invalid length does nothing and shows `1m to 10h` under the field (`aria-invalid`). The extend field reads its text with `parseDuration` (pure, the length rule of AC-3 with no name part). `Escape` hides the screen and leaves the time's up bar, with focus on the bar's `Extend` button; `K` or `Extend` opens it again with the field focused; it does not open again on its own for the same time's up. Radix's own Escape handling ignores an Escape pressed with `⌘` or `Ctrl` (`onEscapeKeyDown` calls `preventDefault` then), so `⌘esc` in the screen is Done, never a hide. An item popup open when the screen appears stays open behind it, inert, and does not close from clicks in the screen; it works again once the screen closes.
- **AC-16**: Extending by `n` minutes (`extendStint`, pure on the clock) adds `n` to `plannedMin` and adds the time waited since time ran out to `pausedMs`, so the focused time continues from `plannedMin` and the wait is not counted. The screen closes, the bar goes back to running with `n:00` left, focus moves to its pause button, and the block grows again to the current minute: like a pause, the block spans wall time (start to now, the wait included) while its chip shows focused time only. A later time's up opens the screen again. `n` is 1 to 600 each time; the total `plannedMin` has no cap (a Stint extended past midnight still ends at 1440, AC-9).
- **AC-17**: Done (the button, `Enter` on an empty field, `⌘esc` anywhere while in time's up) finishes the Stint at the moment time ran out: `endMin` is the minute of that moment (1440 when it fell on a later day), `focusedMin` is `plannedMin` capped at `endMin − startMin`, `status` `finished`, the clock null. The screen closes, the bar goes back to the empty field and focus moves to it.

*Everywhere*
- **AC-18**: An open popup of the live Stint follows every change: pause and resume change its focused cell, stop turns it into the finished popup (focused, tasks and `09:00 - 09:50` cells), and a discard closes it like a delete (spec 0010 close reason `delete`). Spec 0011 AC-15 still holds: `Delete Stint` stays disabled on a live Stint.
- **AC-19**: Every bar control is reachable by `Tab` in the bar's place in the order (date range, Stint bar, Stats, Plan, avatar), has the focus glow (visible on black, amber and gray), an accessible name (`Pause`, `Resume`, `Stop`, `Discard`, `Extend`, `Done`) and `aria-keyshortcuts`. The live time is a `role="timer"` element whose accessible name reads `12 minutes 48 seconds left` (`focused` in place of `left` with no timecap), and it is not a live region. One polite live region at the `StintBar` root (outside the parts that swap per state, so it survives every change) announces only the changes, each once (`Time's up` once per time ran out instant; while the time's up screen is open its own name covers it, and announcements made from the screen are set after it closes so the modal's hidden outside does not swallow them): `Stint started`, `Stint paused`, `Stint resumed`, `Stint saved, 47 minutes focused`, `Stint discarded`, `Time's up`, `20 minutes added`. Text on every bar state meets WCAG AA contrast, checked by the Storybook a11y addon.
- **AC-20**: Between 240 and 440 wide (spec 0005 AC-12) the bar never wraps or overlaps: the time and the buttons keep their size, the placeholder or `Time's up` text truncates first, and at 240 wide every button and chip is still shown.
- **AC-21**: Every action replaces the items array and the clock with new values (an added Stint is one new item at the end; stop replaces only the Stint; discard leaves out the Stint and its tasks); nothing is mutated and nothing is written to any storage (a reload shows the fixtures again). After any sequence of start, pause, resume, extend, stop and discard, `checkFixture` over the store's data reports no problem, and the clock is null exactly when no item has `status` `running` or `paused`.
- **AC-22**: Stories cover the bar states (`Empty`, `EmptyFocused`, `TypingValid`, `TypingInvalid`, `Running`, `RunningNoTimecap`, `RunningOverAnHour`, `FirstMinuteDiscard`, `FirstMinuteWithTasks`, `Paused`, `TimeUp`, each also at 240 wide) and the time's up screen (`Named`, `Untitled`, `InvalidExtend`), plus App flow stories on a fake clock that start with `K`, pause and resume with `⌘P`, stop with `⌘esc`, discard in the first minute, and let time run out then extend and finish. Play functions check AC-2 to AC-5, AC-7 to AC-12, AC-14 to AC-19, and every story passes the Storybook a11y check.

## Decision

**Chosen option**: Option 2: an inline start field in the bar, a live bar with its own second tick, and the MVP time's up screen in the new style.

The empty bar is the start field, clock rules are pure functions in `src/data/stint.ts` behind store actions that take `now`, the bar lives in `src/features/stint-bar/` and reads a second clock that only it subscribes to, and time's up is derived from the clock.

Settled calls (each with its runner up):
- **Design source is Figma**, file `XdMqWjEsKmr3gcvzPFwuHX`, frame `Stint-bar states` (`2616:506`: empty `2616:507`, running `2616:514`, paused `2616:528`). Read exact values with the Figma MCP at build time; Figma wins on sizes and colors, this spec wins on behavior. Time's up has no frame: build it from `design.md` (`warning` fill, `PopupShell` surface) and this spec. Runner up: `design.md` alone (it has no bar layout).
- **Start in the bar, not an overlay.** The Figma empty state is a field (`Start a Stint…`), and the scope says a Stint from the bar starts now; one field with a small grammar keeps the MVP fast path (`K`, `25`, `Enter`). Runner up: the MVP centered start overlay with a Min / Hr switch and a no timecap toggle (an undesigned screen, more keys).
- **An empty `Enter` starts with no timecap.** So `K`, `Enter` is the shortest way to start, and a name with no number is a no timecap Stint. Runner up: refuse an empty start (adds a dead end to the fastest path).
- **A leading number is always the length.** `3 emails` starts 3 minutes named `emails`; rename it in the popup. Runner up: guess from context (unpredictable).
- **The bar shows the time only.** MVP rule and both Figma states. This corrects spec 0011's note that the bar shows the name. Runner up: time plus name (crowds 240 wide).
- **Countdown rounds up, count up rounds down**, so a 50 minute Stint opens at `50:00` and hits `0:00` exactly at time's up. Runner up: round down both ways (shows `49:59` the moment you start).
- **Discard keeps typed work.** Under one minute it is thrown away only when it has no tasks and no notes (MVP rule plus a guard, because the popup can hold tasks before the first minute ends). Runner up: always discard under one minute (silently loses tasks).
- **Time's up is derived, not stored**, from `startedAt + pausedMs + plannedMin` (MVP: "worked out by each device, not saved"). `timeUpAt` stays null in Phase 1; feature 30 decides whether it survives. Focused time is capped at `plannedMin` so the waiting is never counted. Runner up: write `timeUpAt` on a tick (a stored derived value that a sleeping tab writes late).
- **Extend counts the wait as paused**, so focused time continues from `plannedMin` (MVP: "extending continues from the moment the counter hit zero"). Runner up: move `startedAt` forward (breaks the block's start).
- **Done ends at the moment time ran out**, not the click (MVP rule). Runner up: end at the click (counts the wait).
- **A Stint never crosses midnight.** Stopping or finishing on a later day ends it at 1440 on its start day, with focused time capped to fit (v2 rule, spec 0011). Runner up: split across days (a feature 30 decision if ever).
- **`⌘P` and `⌘esc` exist only while a Stint is live**, registered with `useShortcut(id, run, enabled)`, so print works the rest of the time. `stint.stop` handles stop, discard and Done (in time's up, including inside the time's up screen). Runner up: always registered and swallowed (blocks print for no reason).
- **A new `anyScope` flag on bindings.** Today only the top scope's bindings fire, so `⌘P` would be dead inside an open popup. `BindingDef` gains `anyScope?: true`, and `resolveBinding` matches a binding when `binding.scope === top || binding.anyScope === true`; only `stint.pause` and `stint.stop` set it. Runner up: copy the two bindings into every scope (five copies to keep in step).
- **One second clock, read only by the bar.** `useSecondNow(enabled)` in `src/app/clock.tsx` ticks on each second boundary while enabled (the live bar, not paused, not idle) and returns the fixed `now` in stories. Only `LiveTime` and the time's up screen call it. Runner up: make the whole `NowProvider` tick each second (renders every live grid column 60 times a minute).
- **`useReadNow` returns the exact time.** With no fixed `now` it returns `new Date()`, not the last minute tick, so a Stint started at 10:05:40 records `10:05:40`. With a fixed `now` (stories, fake clock) it returns that. The one other caller (month grid) only gains precision. Runner up: a second reader just for Stints (two ways to read the time).
- **Actions take `now`.** `startStint(input, now)`, `pauseStint(now)`, `resumeStint(now)`, `stopStint(now)`, `extendStint(minutes, now)`, `finishTimeUp(now)` in `src/data/actions.ts`, with all math in pure functions in `src/data/stint.ts`. The component passes `useReadNow()()`. Runner up: actions read `Date.now()` (untestable on a fake clock).
- **The time's up screen is a Radix Dialog** (from the installed `radix-ui` package), modal, opened by component state in `StintBar`, with a new `time-up` shortcut scope pushed while open so app keys stop (`stint.stop`, being `anyScope`, still fires there and means Done). Which time's up was dismissed is held as the time ran out instant (ms) in that state, so a later time's up opens it again. Runner up: a store field (UI state, not data).
- **Fixtures and a dev switch.** `buildFixtures` options `stint` gains `'noTimecap'`, `'firstMinute'` (started 20 s before `now`, no tasks), `'timeUp'` (planned 50, started 52 min before `now`) and `'almostUp'` (started 49 min 50 s before `now`, so time runs out 10 s after load); matching scenarios in `fixtures/scenarios.ts`. In dev only (`import.meta.env.DEV`), `boot.ts` reads `?stint=none|paused|noTimecap|firstMinute|timeUp|almostUp` so `/check verify` can see every state in the running app. Runner up: stories only (verify could not watch time run out).
- **A fake clock for flow stories.** A `FakeClockFrame` story helper holds `now` in state, passes it to `NowProvider`, and shows story only buttons `Advance 1 second`, `Advance 1 minute`, `Advance to time's up` outside the app frame; play functions click them. Runner up: `vi.useFakeTimers` in the browser project (fights Storybook's own timers).

**Implementation skills**: `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.claude/skills/vercel-react-best-practices/`) · `shadcn` (`shadcn-ui/ui`, `.claude/skills/shadcn/`) · `write-stories` (`storybookjs/skills`, `.claude/skills/write-stories/`) · `vitest` (`antfu/skills`, `.claude/skills/vitest/`)

## Rationale

See [rationale.md](rationale.md) for the context, the options weighed and why this one.

## Feature design

**Data model sketch** (no new entity, no migration; Phase 1 stores nothing):

| Entity | Fields used | Rule |
|---|---|---|
| `StintItem` (data store) | `id`, `order`, `projectId: null` at start, `placement: { kind: 'day', date }`, `title: string \| null`, `startMin`, `endMin: number \| null`, `focusedMin`, `status: 'running' \| 'paused' \| 'finished'`, `notes` | live: `endMin` null, `focusedMin` 0; finished: both set |
| `StintClock` (session store) | `stintId` → `StintItem.id` (1:1, at most one clock), `plannedMin: number \| null` (1 to 600 at start, grows by extend), `startedAt` (ISO), `pausedAt` (ISO or null), `pausedMs`, `timeUpAt` (stays null) | exists exactly while one Stint is live |
| `TaskItem` with `placement.kind: 'stint'` | `placement.stintId` | decides discard vs keep (AC-10); removed with a discarded Stint |

UI only state (not data): the start field text and the focus to return to (`StartField`), the dismissed time's up instant and the dialog's open state (`StintBar`), the extend field text (`TimeUpDialog`).

**State transitions**:

```
idle (no clock) ──start──▶ running ──pause──▶ paused ──resume──▶ running
running ──focused reaches plannedMin (derived)──▶ timeUp
timeUp ──extend n──▶ running (plannedMin + n, wait added to pausedMs)
running | paused ──stop──▶ finished (or removed when under 1 min with no tasks or notes)
timeUp ──done──▶ finished (ends at the moment time ran out)
```

`timeUp` is a phase read from `stintPhase(clock, now)`, not a stored `status`; the item stays `running`. No pause from `timeUp`. A no timecap Stint never reaches `timeUp`.

**API surface** (store actions and pure functions; no network):

| Name | Kind | Key inputs | Key outputs | Used by | Key errors / refusals |
|---|---|---|---|---|---|
| `parseDuration` | pure (`src/features/stint-bar/parse.ts`) | `text: string` | `{ ok: true, value: minutes } \| { ok: false, error: 'range' \| 'format' }` | `parseStintStart`, `TimeUpDialog` | empty text is `{ ok: false, error: 'format' }` (the dialog treats empty as Done before calling) |
| `parseStintStart` | pure (same file) | `text: string` | `{ ok: true, value: { plannedMin: number \| null, title: string \| null } } \| { ok: false, error: 'range' \| 'format' }` | `StartField` | AC-3 invalid cases |
| `formatStintTime` | pure (same folder, `format.ts`) | `ms: number` | `{ shown: '12:48', spoken: '12 minutes 48 seconds' }` | `LiveTime`, dialog, announcements | negative input shows `0:00`; `spoken` leaves out zero parts (`1 hour 5 minutes`, `20 minutes`, `48 seconds`, `0 seconds`) |
| `stintPhase` | pure (`src/data/stint.ts`) | `clock`, `now` | `'running' \| 'paused' \| 'timeUp'` | bar, `liveEndMin` | |
| `stintTime` | pure (same) | `clock`, `now` | `{ mode: 'left' \| 'focused', ms }` | `LiveTime` | AC-7 rounding is done by the formatter |
| `focusedMs` / `focusedMinutes` (changed) | pure (same) | `clock`, `now` | ms / whole minutes, capped at `plannedMin` | block, popup, bar | never below 0 |
| `timeUpInstant` | pure (same) | `clock` | ms since epoch, or undefined with no timecap or while paused | phase, extend, finish, dialog dismissal | |
| `liveEndMin` (changed) | pure (same) | `item`, `clock`, `now` | minute the block is drawn to | grids | 1440 whenever `now` is on a later date than the placement; in time's up, the minute of `timeUpInstant` (1440 when that is on a later day) |
| `buildLiveStint` | pure (same) | `date`, `minute`, `now`, `{ plannedMin, title }`, `id`, `order` | `{ item, clock }` | `startStint` | |
| `pauseClock` / `resumeClock` | pure (same) | `clock`, `now` | new clock | actions | same clock back when already paused or running |
| `extendClock` | pure (same) | `clock`, `minutes`, `now` | new clock | `extendStint` | same clock back when not in time's up |
| `finishStint` | pure (same) | `item`, `clock`, `now`, `hasContent: boolean`, `mode: 'stop' \| 'timeUp'` | `{ kind: 'save', item } \| { kind: 'discard' }` | `stopStint`, `finishTimeUp` | |
| `startStint` | store action (new, `src/data/actions.ts`) | `{ plannedMin, title }`, `now` | the new id, or undefined | `StartField` | refused when a clock exists |
| `pauseStint` / `resumeStint` | store actions (new) | `now` | `void` | bar, `stint.pause` | no live Stint, or in time's up: nothing changes |
| `stopStint` | store action (new) | `now` | `'saved' \| 'discarded' \| undefined` | bar, `stint.stop` | no live Stint: undefined; in time's up it acts as `finishTimeUp` |
| `extendStint` | store action (new) | `minutes`, `now` | `void` | `TimeUpDialog` | not in time's up: nothing changes |
| `finishTimeUp` | store action (new) | `now` | `void` | dialog, bar | not in time's up: nothing changes |
| `useSecondNow` | hook (new, `src/app/clock.tsx`) | `enabled: boolean` | `Date` | `LiveTime`, `StintBar` phase check, dialog | also reads the time again on `visibilitychange` and window `focus` |
| `useReadNow` (changed) | hook | | `() => Date`, exact time | actions' callers | |
| `stint.pause`, `stint.stop` | bindings (new, `app` scope, `whileTyping`, `anyScope`) | `Mod+P`, `Mod+Escape` | | `StintBar` | enabled only while live; pause disabled in time's up |
| `BindingDef.anyScope`, `resolveBinding` (changed) | registry (`src/app/shortcuts/`) | `anyScope?: true` | | the two bindings above | a binding with `anyScope` matches under any top scope; tests in `match.test.ts` |
| `stint.start` (changed handler) | binding | `K` | | `StintBar` | idle: focus field; live: focus first button; time's up: open the dialog |
| `StintBar` | component (new, `src/features/stint-bar/`) | none (reads `useStint`) | | `App.tsx` `stintSlot` | replaces `StintBarStub` |
| `StartField`, `LiveBar`, `LiveTime`, `TimeUpBar`, `TimeUpDialog` | components (same folder) | | | `StintBar` | |

**Value sourcing**:

| Action | Value produced / displayed | Source |
|---|---|---|
| start | Stint id | `crypto.randomUUID()` in `startStint` (as `createItem`) |
| start | date | `toDateKey(now)`, `now` from `useReadNow()` |
| start | `startMin` | `minutesOfDay(now)` |
| start | `order` | `nextOrderOn(items, date)` (spec 0009) |
| start | `plannedMin`, `title` | `parseStintStart(field text)` |
| start | `projectId` | null (pick one later in the popup heart, spec 0011 AC-14) |
| start | `startedAt` | `now.toISOString()` |
| preview chip | `25m`, `1.5h`, `No timecap`, `1m to 10h` | `parseStintStart` result through `formatLength` (spec 0011) or the literal text |
| bar time | `12:48`, `1:05:09` | `stintTime(clock, now)` with `now` from `useSecondNow` |
| bar time spoken | `12 minutes 48 seconds left` / `focused` | `formatStintTime(ms).spoken` plus the mode word |
| bar state | empty, running, paused, time's up | no live Stint → empty; else `stintPhase(clock, now)` |
| paused label | `(paused)` | literal, after the time |
| discard vs stop | which button | `focusedMs(clock, now) < 60000` and no task with `placement.stintId` equal to the id and `notes` null |
| pause | `pausedAt` | `now` |
| resume | `pausedMs` | old `pausedMs + (now − pausedAt)` |
| stop | `endMin` | `minutesOfDay(now)` when `toDateKey(now)` equals the placement date, else 1440; at least `startMin + 1` |
| stop | `focusedMin` | `focusedMinutes(clock, now)`, at most `endMin − startMin`; 0 when kept under a minute |
| time's up | moment time ran out | `timeUpInstant(clock)` = `startedAt + pausedMs + plannedMin × 60000` (running only) |
| time's up screen | name line | `item.title`, line left out when null |
| time's up screen | `50m focused` | `formatLength(plannedMin)` plus ` focused` |
| extend | new `plannedMin` | old `plannedMin + parseDuration(text)` |
| extend | new `pausedMs` | old `pausedMs + (now − timeUpInstant)` |
| done | `endMin` | minute of `timeUpInstant` on the placement date, 1440 when on a later day; at least `startMin + 1` |
| done | `focusedMin` | `plannedMin`, at most `endMin − startMin` |
| block during time's up | drawn end | `liveEndMin` from `timeUpInstant` |
| block and popup chip | live focused | `focusedMinutes(clock, now)`, capped at `plannedMin` (spec 0011 plumbing unchanged) |
| announcement | message text | the action that ran, plus `formatStintTime(focusedMin × 60000).spoken` for a save and `formatStintTime(n × 60000).spoken` for an extend (`20 minutes added`) |
| dialog dismissal | which time's up was hidden | `timeUpInstant(clock)` stored in `StintBar` state |

**Key invariants**:
- At most one live Stint: the clock is non null exactly when one item has `status` `running` or `paused`, and `clock.stintId` names it. `startStint` refuses while a clock exists.
- Focused time never exceeds `plannedMin` and never counts paused or waited time.
- A finished Stint has `endMin` set, `startMin < endMin ≤ 1440`, `0 ≤ focusedMin ≤ endMin − startMin`.
- A discarded Stint leaves no task pointing at it (it had none by the discard rule).
- The bar never writes the clock on a tick: only user actions change data.
- Only `LiveTime`, the time's up screen and `StintBar`'s phase check render each second; the grid renders on the minute.

**Security model**: no new data or access. The bar acts only on the signed in user's own items in memory (the fixture user in Phase 1). The dev only `?stint=` switch is read under `import.meta.env.DEV` and stripped from production builds.

**Configuration required**: none.

**Critical test scenarios**:
- Happy path: on a fake clock with no Stint, `K`, type `25 Write brief`, `Enter`: a black block appears on today at the current minute, the bar reads `25:00` then `24:59` after one advanced second; `⌘P` turns bar and block gray, `⌘P` again resumes; advance 10 minutes, `⌘esc`: the block is finished with `10m` and the bar is empty with focus in it, verifies **AC-2**, **AC-4**, **AC-7**, **AC-8**, **AC-9**, **AC-19**
- Time's up: on `almostUp`, advance 10 seconds: the bar turns amber, the screen opens with the extend field focused; type `20`, `Enter`: the bar reads `20:00`; advance to time's up again, press `Enter` on the empty field: the Stint ends at the first time's up minute plus 20 and shows `70m`, verifies **AC-12** to **AC-17**
- Failure case: stop in the first minute with no tasks removes the Stint and its open popup closes; with one task it is kept with `0m`; `Enter` on `601` and on `1.55h` starts nothing; `K` while running starts nothing, verifies **AC-3**, **AC-10**, **AC-11**, **AC-18**
- Midnight: a running Stint started at 23:50 is drawn to 24:00 at 00:05 the next day (not collapsed); stopped at 00:10 it ends at 24:00 with focused time capped to 10 minutes; a Stint extended past midnight then finished also ends at 24:00, verifies **AC-9**, **AC-12**, **AC-16**, **AC-21**
- Shortcuts while typing and under other scopes: with the Stint popup's title focused (scope `item-popup` on top), `⌘P` pauses and `⌘esc` stops; with the create menu open, `K` does nothing and `⌘P` still pauses; with no live Stint `⌘P` is not handled by the app, verifies **AC-8**, **AC-9**, **AC-11**
- Auth/permission: not applicable in Phase 1 (one fixture user, no server); the only refusal is a second start while one is live, verifies **AC-11**

## Build plan

Facade: everything runs on fixtures in memory. The order goes from the pure core outward, so each step has stories or tests before the next screen uses it, and the bar is usable end to end after step 4.

1. **Clock math and actions.** In `src/data/stint.ts`: `focusedMs`, the `plannedMin` cap in `focusedMinutes`, `timeUpInstant`, `stintPhase`, `stintTime`, `liveEndMin` using the clock, `buildLiveStint`, `pauseClock`, `resumeClock`, `extendClock`, `finishStint`. In `actions.ts`: `startStint`, `pauseStint`, `resumeStint`, `stopStint`, `extendStint`, `finishTimeUp`, exported from `@/data`. Unit tests for each, including midnight, the discard rule, the cap, refusals, and `checkFixture` clean after a random action sequence. Satisfies **AC-4**, **AC-8** (data), **AC-9**, **AC-10**, **AC-11**, **AC-12** (data), **AC-16**, **AC-17**, **AC-21**
2. **Fixtures, dev switch, clocks.** The four new `stint` options and scenarios; the dev only `?stint=` read in `boot.ts`; `useSecondNow` and the exact `useReadNow` in `src/app/clock.tsx` with tests on fake timers; the `FakeClockFrame` story helper. Satisfies **AC-7** (tick), **AC-22** (setup)
3. **Parsing and formatting.** `parseDuration`, `parseStintStart`, `formatStintTime` with table tests for every AC-3 example and the AC-7 formats. Satisfies **AC-3**, **AC-7**
4. **The bar.** `src/features/stint-bar/`: `StintBar`, `StartField`, `LiveBar`, `LiveTime`, `TimeUpBar`; the `anyScope` flag in the registry with its match tests, the `stint.pause` and `stint.stop` bindings and the new `K` handler; the live region; swap `StintBarStub` for `StintBar` in `App.tsx` and delete the stub; state stories at 440 and 240 wide with a11y checks. Satisfies **AC-1**, **AC-2**, **AC-4** to **AC-11**, **AC-13**, **AC-19**, **AC-20**
5. **The time's up screen.** `TimeUpDialog` on Radix Dialog with the `time-up` scope, the `⌘`/`Ctrl` Escape guard, focus to `Extend` on hide, auto open and dismissal by instant, extend and Done wired; its stories. Satisfies **AC-12** to **AC-17**, **AC-19**
6. **Flows and the rest of the app.** App flow stories on `FakeClockFrame` (start, pause and resume, stop, discard with an open popup, time runs out then extend then Done, shortcuts while typing in a popup); confirm the grid render count still touches only the live column; the time's up row and `stint-bar` notes in `design.md`. Satisfies **AC-18**, **AC-21**, **AC-22**

## Consequences

**Positive**:
- The calendar can finally start and end focus sessions, so the Phase 1 shell shows the product's main loop end to end.
- All clock rules are pure and tested, so feature 30 adds persistence, sync, sound and alerts without touching the math.
- Only the bar renders every second, so the grid stays as cheap as before.

**Negative / tradeoffs**:
- The start grammar has to be learned (a leading number is a length); there is no visible unit switch or no timecap toggle as in the MVP. The preview chip is the only teaching aid.
- The time's up screen has no Figma frame, so it may change when it is designed.
- In Phase 1 a reload drops the live Stint back to the fixture one, and time's up only shows in an open tab with no sound or notification.
- A Stint running past midnight loses the focused time after 24:00.

**Neutral**:
- `focusedMinutes` gains a cap and `liveEndMin` starts using its clock argument; spec 0004's clock rules gain the time's up phase.
- `useReadNow` returns the exact time instead of the last minute tick.
- A new shortcut scope, `time-up`, an `anyScope` flag, and two bindings join the shortcut registry in `src/app/shortcuts/`.
- `StintBarStub` is removed.

## Follow-up

- [ ] Feature 30 takes over: persisting the live Stint across reloads and devices, deciding whether `timeUpAt` is stored, sound, the desktop notification and its permission (asked on the first start), the tab title (`24:13 · Stint`) and favicon, wake and refocus checks, the close tab warning, and correcting a finished Stint's times. Discard in the first minute and extend now ship here, so the feature 30 row can drop them.
- [ ] Spec 0011's note that "the Stint bar shows the name in feature 17" is superseded by this spec's time only bar; `/sync` can flag it.
- [ ] `design.md`: add the `warning` fill for the time's up bar and the `time-up` dialog to the component notes when step 6 lands.
- [ ] Off Apple, `Ctrl+Esc` opens the Windows Start menu before the page sees it; the stop button still works. Revisit the binding when Windows testers report it.
- [ ] When the phone day list (feature 21) lands, decide where the bar and the time's up screen live on phones.
