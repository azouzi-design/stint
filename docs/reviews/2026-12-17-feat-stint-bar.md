# Review, feat/stint-bar, 2026-12-17

**Reviewed by**: Claude Opus 5.5 (all code commits are by Claude Sonnet 5.5; Opus 5.5 only wrote the spec commit `db60eea`)
**Scope**: 41 files, feat/stint-bar vs main (merge base `53b6ddf`), Stint bar feature only (spec 0013)
**Verdict**: Approve with nits (after recheck; was Changes requested)

## Recheck
Rechecked by Claude Opus 5.5 on 2026-12-17, after the fix in `9209f8e` (by Claude Sonnet 5.5). Scope was only the Major below: `git diff 4f4eaf4 HEAD` (`src/app/clock-context.browser.test.tsx` new, `vite.config.ts`, `AGENTS.md`) and the code it tests, `src/app/clock-context.ts`. The Major is resolved. The fix adds no new blocker or major. The Minor findings and nits were not rechecked and stand as written.

What was checked: the 16 new tests run in a new `hooks` browser project (Chromium, React Compiler on, as in the app) on fake timers, and each fails if the branch it names breaks. The second tick test starts off the boundary at `.400`, so a tick that is not aligned to the second would miss `at(600)`. The disabled test counts timers, so a subscription left on when disabled fails. The `visibilitychange` and `focus` tests move the clock with no timer run, so only the listener can produce the new value. The key change test sits 300 ms into a second, so dropping `Math.max(second, changed)` returns the whole second and fails. The `at` test asserts nothing at 10 049 ms and a read at 10 050 ms, so a missing or different margin fails; moving `at` proves the old timer is cleared; past, present and missing `at` and a fixed clock each assert the timer count. The hooks tests passed 5 runs out of 5 with no flake; `npm run test:unit` still runs 848 tests; `vitest list` shows the new file only in `hooks`, not in `unit` or `storybook`, and `npm test` (`vitest run`) runs all three projects. `npx tsc -b` and `npx eslint` on the changed files pass, and the test file is inside `tsconfig.app.json`. The `AGENTS.md` command line matches the config. A small note, not a finding: the Rules `Tests.` line still names only `*.test.ts` and stories, so the new `*.browser.test.tsx` convention for hooks could be added there by `/sync`.

## Summary
The change turns the bottom bar's middle slot into a working Stint bar: a start field with a small length grammar, running and paused bars with a per second clock, a derived time's up phase with a Radix modal to extend or finish, the `anyScope` shortcut flag with a capture phase listener, and pure clock rules in `src/data/stint.ts` behind `now` taking store actions. The pure core is clean, immutable and well tested (deep frozen inputs, midnight, cap, discard rule, `checkFixture` after a mixed action sequence), and typecheck, ESLint and the 848 unit tests pass. The main gap is that the new real clock hooks (`useSecondNow`, `useNowFor`) are covered by nothing automated, because every story pins a fixed clock that skips all their timer branches; a handful of smaller UI issues follow (an invalid `aria-keyshortcuts` on the screen's Done button, announcements not tied to what the action did, an always on second tick in time's up).

## Major

### 🟠 The real clock paths of `useSecondNow` and `useNowFor` are untested, `src/app/clock-context.ts:43` (resolved in `9209f8e`)
**Resolved**: `src/app/clock-context.browser.test.tsx` covers every case asked for below, on fake timers in the new `hooks` project; see Recheck.
**Problem**: Spec 0013 build step 2 asks for `useSecondNow` and the exact `useReadNow` "with tests on fake timers". `src/app/clock.test.ts` is unchanged, and every story and flow story runs under `FixedNowContext`, which returns early from each timer branch: `useNowFor` skips its `at` timer when `fixed !== undefined` (line 49) and returns `fixed` (line 57); `useSecondNow` subscribes to `subscribeNothing` and returns `fixed` (lines 95-96). So nothing exercises the second boundary tick, the `visibilitychange` and `focus` re-read (AC-7), the `at` timer with its 50 ms margin that makes the grid block stop growing and the popup chip read `50m/50m` at the moment time runs out (AC-12), or the `Math.max(second, changed)` rule that keeps the countdown from showing an extra second after start or extend.
**Why it matters**: This is the only code in the feature that runs on the real clock in production, and it is branching timing logic: a wrong boundary means time's up opening a second late or never after a sleeping tab, or the block drawing past the time's up minute. The fake clock stories prove the pure rules, not these hooks.
**Suggested fix**: Add Vitest tests with `vi.useFakeTimers()` and `renderHook` for `useSecondNow` (ticks on each second boundary while enabled, stops when disabled, re-reads on `visibilitychange` and `focus`, is never older than the last `key` change) and for `useNowFor` (renders again just after `at`, no timer for a past `at` or under a fixed clock).

## Minor

### 🟡 Done in the time's up screen gets an invalid `aria-keyshortcuts`, `src/features/stint-bar/TimeUpDialog.tsx:71`
**Problem**: `Button` turns its `shortcut` prop into `aria-keyshortcuts` with `toAriaKeyshortcuts(shortcut)`, which expects `+` separated keys (`Mod+Escape`). It is passed `stop.shown`, the chip text (`⌘Esc` on Apple, `Ctrl Esc` elsewhere), so the attribute comes out as `⌘Esc` or `Ctrl Esc`, not `Meta+Escape` or `Control+Escape`. This is the first `Button` given a modifier shortcut; the single key ones (`C`, `T`, `S`, `P`) happened to work.
**Why it matters**: AC-19 asks for `aria-keyshortcuts` on every bar control; assistive tech gets a meaningless value for the screen's main button.
**Suggested fix**: Pass `aria-keyshortcuts={stop.aria}` explicitly (it is spread after the computed one in `Button`), or change `Button` to take the `{ shown, aria }` pair from `useShortcutLabel` as `LiveBar`'s `BarButton` does. Add an assertion on the attribute to the `ScreenNamed` story.

### 🟡 Announcements and results do not follow what the action really did, `src/features/stint-bar/StintBar.tsx:74`
**Problem**: `toggle` decides pause or resume from the render time `phase` and announces `Stint paused` without knowing whether `pauseStint` changed anything; the render's `now` can be up to a second old, so a `⌘P` pressed in the second time runs out is refused by `pauseClock` but still announced as paused. `end` returns `'saved'` after `finishTimeUp` whatever it did, and `extend` announces `20 minutes added` before calling `extendStint`, which may also refuse. In addition, the time's up branch in `end` duplicates what `stopStint` already does (it calls `endStint(now, 'timeUp')` in time's up).
**Why it matters**: The live region is the only way a screen reader user learns the state changed (AC-19); a false `Stint paused` leaves them believing the timer stopped while it is in time's up.
**Suggested fix**: Have `pauseStint`, `resumeStint`, `extendStint` and `finishTimeUp` return whether they changed the clock (as `stopStint` returns `'saved' | 'discarded' | undefined`), announce only on a change, and let `end` call `stopStint(at)` alone.

### 🟡 The second tick keeps running through all of time's up, `src/features/stint-bar/StintBar.tsx:40`
**Problem**: `useSecondNow` is enabled whenever a live clock is not paused, which includes time's up. Nothing on screen changes then (the bar is a fixed `0:00`, the screen shows no clock), yet `StintBar`, `TimeUpBar` and the open `TimeUpDialog` with its form render every second for as long as time's up lasts, often a long time when the person stepped away.
**Why it matters**: Wasted work and battery for an unbounded time; it also goes against the spec's intent that only what shows a changing time renders each second.
**Suggested fix**: Turn the tick off once in time's up (for example enable it only while `timeUpInstant(clock)` is undefined or still ahead of the read time, and pass that instant to `useNowFor` as `at` so the flip is still caught on time).

### 🟡 `useNowFor` relies on React Compiler memoizing an impure call, `src/app/clock-context.ts:32`
**Problem**: `readAfter(read, tick, key, reached)` exists only so the compiler memoizes `read()` on those arguments; the comment says so, and it needs an `eslint-disable`. Memoization by the compiler is an optimization, not a semantic guarantee (it bails out silently on components it cannot compile), so the hook's behavior differs with and without it: memoized, an unrelated render shows the time of the last change; not memoized, every render reads afresh.
**Why it matters**: Both behaviors happen to be safe today, but the hook's contract is obscure and depends on a build tool detail, which the next person changing it will not see. It is also the least tested code in the change (see Major).
**Suggested fix**: Make the contract explicit: hold the read time in state set from an effect keyed on `tick`, `key` and `reached`, or call `read()` directly and document that every render reads the current time. Either way, drop the compiler reliance and the lint suppression.

### 🟡 The capture phase `anyScope` listener has no unit test, and its filter is looser than the rule, `src/app/shortcuts/registry.ts:73`
**Problem**: `onAnyScopeKeyDown` stops propagation, swallows key repeats without running the handler again, and runs ahead of Radix; `registry.test.ts` is unchanged, so only the flow stories touch it, on the happy path. Also `ANY_SCOPE` keeps any binding where `'anyScope' in binding`, so an explicit `anyScope: false` would route a binding through the capture listener ahead of Radix's Escape handling; the type is `anyScope?: boolean` where the spec says `anyScope?: true`.
**Why it matters**: A regression here either breaks `⌘P` / `⌘esc` inside popups or lets the print dialog open; the stories would not show a repeat or stopped propagation problem.
**Suggested fix**: Filter with `binding.anyScope === true` (or type it `anyScope?: true`), and add registry tests: a matching `anyScope` keydown calls the handler once, calls `preventDefault` and `stopPropagation`, a repeat is swallowed without a second call, and nothing happens with no live handler.

### 🟡 Two spec test scenarios are only half covered, `src/data/stint-clock.test.ts:106`
**Problem**: The spec's midnight scenario includes "a Stint extended past midnight then finished also ends at 24:00"; no test finishes a time's up whose instant falls on a later day (the `minuteOnDay` 1440 branch in `finishStint` `timeUp` mode). The `TimeUpExtendDone` flow story checks `focusedMin: 70` but not the `endMin` the spec scenario names (first time's up minute plus 20). `stopStint` acting as Done in time's up is only covered through the flow story.
**Why it matters**: The midnight branch is exactly the kind of edge that regresses unnoticed.
**Suggested fix**: Add a `finishStint(..., 'timeUp')` case with the instant after midnight (expect `endMin` 1440, focused capped), a `stopStint` case in time's up, and assert `endMin` in the flow story.

## Nits
- ⚪ `src/features/stint-bar/LiveBar.tsx:81`, the Discard / Stop label uses the floored second from `useSecondNow` while `stopStint` reads the exact time, so a click in the last fraction of the first minute can show Discard yet save; harmless (it keeps data), but worth a comment.
- ⚪ `src/features/stint-bar/parse.ts:10`, `25mins` and `1h5` read as no timecap Stints named `25mins` / `1h5`, and `1h90m` is accepted as 150; within the spec grammar, but worth a parse test so the behavior is a choice, not an accident.
- ⚪ `src/app/clock-context.ts:95`, `getSnapshot` returns a time based value with no store change; React's dev check can warn when two calls straddle a second boundary.
- ⚪ `src/app/clock-context.ts:59`, a stray double blank line.
- ⚪ `src/features/stint-bar/StintBar.tsx:30` and `TimeUpDialog.tsx:92`, the `[role="dialog"], [role="menu"]` selector is written twice; `MS_PER_MINUTE` is now defined in three files.
- ⚪ `src/app/shell/FakeClockFrame.tsx:1`, a story only helper lives in the app's shell folder and imports `@/data/story-fixture` directly; a `*.stories` helper location (or a comment) would make its scope clear.
- ⚪ `src/app/shortcuts/bindings.ts:22`, the stop chip reads `⌘Esc` while the spec and Figma say `⌘esc`; confirm against Figma.

## Strengths
- The clock rules are genuinely pure and small (`focusedMs`, `timeUpInstant`, `stintPhase`, `extendClock`, `finishStint`), return the same object on refusal, and are tested on deep frozen inputs including midnight, the cap, the long pause wall span, the discard guard and `checkFixture` after a mixed action sequence.
- Time's up is derived, never stored, and the "never crosses midnight" rule is centralised in `minuteOnDay` / `endAfter`, so the block, Done and stop agree.
- The `anyScope` design is minimal (one flag, one resolver condition) and the capture phase listener correctly gets `⌘esc` ahead of Radix so it means Done inside the modal.
- The flow stories on `FakeClockFrame` drive real keyboard flows (start, pause, stop, discard with popup open, hide and reopen, shortcuts while typing) and check focus and the live region, not just state.

## Test coverage
Covered: parsing and formatting (table tests for every AC-3 example and the AC-7 formats), the pure clock functions and the store actions (`src/data/stint-clock.test.ts`), the `anyScope` match rule (`match.test.ts`), state stories at 440 and 240 wide with a11y, and six App flow stories. Since the recheck, also the real clock hooks `useSecondNow`, `useNowFor` and `useReadNow` (`src/app/clock-context.browser.test.tsx`, 16 tests in the `hooks` browser project: the second boundary tick, no tick when disabled, the `visibilitychange` and `focus` re-read, never older than the last key change, the `at` timer with its 50 ms margin, no timer for a past or present `at` or a fixed clock). Not covered: the registry's capture listener behavior, the time's up finish across midnight, and `stopStint` in time's up at unit level. Typecheck, ESLint and `npm run test:unit` (848 tests) pass, and the `hooks` project passes (16 tests); story tests were not run in this review.
