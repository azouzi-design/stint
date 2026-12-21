# Stint bar

The middle of the bottom bar: the start field, the running and paused bars, and time's up with its screen. Spec: [0013](../../../docs/specs/0013-stint-bar/index.md).

## Files

- `StintBar.tsx`: the one host. It picks the state, owns the `K`, `⌘P` and `⌘esc` handlers, places focus and announces each change once.
- `StartField.tsx`, `LiveBar.tsx` (running and paused), `TimeUpBar.tsx`, `TimeUpDialog.tsx`: one part per state. `LiveTime.tsx` is the timer, `TimeUpDot.tsx` the pulsing dot.
- `parse.ts`: pure reading of what you type (`25 Pitch deck`, `1.5h`), 1 minute to 10 hours. `format.ts`: pure shown and spoken times.
- The clock rules (phase, pause, extend, finish, discard) are pure in `src/data/stint.ts`; the writes are in `src/data/actions.ts`.

## Rules

- Time's up is read from the clock (`stintPhase`), never stored.
- The second clock (`useSecondNow`, `src/app/clock-context.ts`) is read here only, so the grid stays on its minute tick. Actions take the exact time from `useReadNow`.
- `stint.pause` and `stint.stop` carry `anyScope` (`src/app/shortcuts/bindings.ts`), so they work inside a popup or menu and while you type.
- The time's up screen carries `data-modal-screen`, which `PopupShell` skips, so a popup behind it stays open.
- A state change must not move focus out of an open popup or menu.
- To see each state in dev, add `?stint=none|paused|noTimecap|firstMinute|timeUp|almostUp` to the URL. Stories where time passes use `FakeClockFrame` (`src/app/shell/`).

_Drafted by /sync from the introducing change, worth a quick human pass._
