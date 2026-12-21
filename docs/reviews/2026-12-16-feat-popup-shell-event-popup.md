# Review, feat/popup-shell-event-popup, 2026-12-16

**Reviewed by**: claude-opus-5-5 (author on Claude Sonnet 5.5)
**Scope**: 54 files, branch vs main (merge base 5a2a37d)
**Verdict**: Approve with nits

## Summary
The branch adds the item popup host and the event popup (spec 0010): an event opens beside its grid item, every field saves as you type, events can repeat daily, weekly or monthly through derived copies, and close reasons decide where focus goes. The data side is small, pure and well tested, and the tricky wiring (live anchor getter, swallow flag, retarget of a copy, switch by `key`) is careful and matches the spec closely. Typecheck passes, 701 unit tests and 191 story tests pass (a11y included). The issues found are small: a shared close button style change that leaks into the month day popover, a hidden but still open popup that keeps shortcuts off, a host that will trip over routine copy ids in feature 16, and a closed host that never unmounts.

## Minor

### 🟡 Close button style changed for every popup, against the spec, `src/ui/PopupShell.tsx:223`
**Problem**: The shared close button lost `variant="ghost"` and now uses the default `outline`. Spec 0010 Feature design says "`⋯` and close (ghost)". `design.md` was updated to say outline, but the spec was not, and the change also reaches the month day popover (`src/features/month-view/DayCard.tsx:130`, which shows a close button), which this feature did not mean to restyle.
**Why it matters**: The spec and design doc now disagree, and a different screen changed look as a side effect with no story or Figma check for it.
**Suggested fix**: Confirm against Figma whether the day popover close should also be outline. If only the event popup wants it, pass the variant from the caller (a prop on `PopupShell`) and keep ghost as the shared default; either way, update the Layout line in spec 0010 to match.

### 🟡 A popup hidden by scrolling still blocks shortcuts and eats the next click, `src/ui/PopupShell.tsx:190`
**Problem**: With `hideWhenDetached`, scrolling the event out of the grid hides the popup but keeps it open, so `ItemPopup` keeps the `item-popup` scope pushed (`src/features/item-popup/ItemPopup.tsx:38`). While nothing is visible, `W` `M` `T` `C` `K` `S` `P` and the arrows do nothing, and a press on an empty slot only closes the invisible popup instead of opening the create menu. If the hidden title had focus, the browser may also drop focus to the body.
**Why it matters**: The spec accepts "hides rather than closing", but not that the keyboard and the create click silently stop working with nothing on screen to explain why.
**Suggested fix**: Either release the scope (and skip the swallow) while the anchor is detached, or close with reason `gone` once the anchor is clipped. If the current behavior is kept on purpose, record it under Negative tradeoffs in spec 0010.

### 🟡 The host resolves copies the event way only, a trap for routine popups, `src/features/item-popup/ItemPopup.tsx:36`
**Problem**: `useItem(eventSeriesId(target.id))` strips everything after the last `:` for any id. A routine copy id is `<ruleId>:<date>` and the rule id is not an item, so once feature 16 lets routines open, `series` is undefined and the effect closes the popup at once with reason `gone`. Spec 0010 says the host resolves with `useItem` first and falls back to `findEventSeries` only for an event copy id.
**Why it matters**: The host is the seam features 15 and 16 build on; this would show up as "the routine popup flashes and closes".
**Suggested fix**: Resolve the opened item with `useItem(target.id)` and only use the event series when that item (or the id) is an event copy, as the spec describes; leave a one line note beside it for feature 16.

### 🟡 A closed popup host never unmounts, `src/app/useItemPopup.ts:76`
**Problem**: `onClose` only sets `open: false`; nothing ever sets the popup state back to `null`, so after the first open `ItemPopup` stays mounted for the rest of the session. It keeps two store subscriptions, re renders on every data change (with a `setKept` render on top), and runs its effect on each change.
**Why it matters**: Cheap today, but it is wasted work on every edit anywhere in the app, and stale `kept` data lingers past its use.
**Suggested fix**: Clear the target once the exit has finished (for example after `returnFocus` runs in close autofocus, or on the next open), keeping the delete exit animation that `kept` exists for.

### 🟡 A few wiring paths have no automated check, `src/app/useItemPopup.ts:94`
**Problem**: The touch path of a click away (Radix fires the outside handler on `click`, after the grid's own click, so only the `openId.current !== null` branch of `takeEmptyClick` saves it), the hidden on scroll behavior, focus left alone after an outside click, and the `gone` focus target are checked only by hand in `verify.md`. The rest of the flow has good play functions.
**Why it matters**: The touch branch exists only to handle an event order detail of Radix; a refactor of `takeEmptyClick` would remove it with every test still green.
**Suggested fix**: Add a play function that taps an empty slot with a touch pointer while the popup is open and expects no create menu, and one that clicks the side panel and expects focus to stay there.

## Nits
- ⚪ `src/ui/PopupShell.tsx:73`, `null as unknown as Measurable` is a double cast; create the anchor object first and pass it to `useRef` directly, which also drops the second layout effect.
- ⚪ `src/app/useItemPopup.ts:113`, `{ id: '' }` as a sentinel for "the opened day" relies on no element having `data-item=""`; an explicit `day` option on `AnchorGetter` would say what it means.
- ⚪ `src/app/useItemPopup.ts:75`, `viewKey` is read through a ref updated in a passive effect; a grid effect runs before it in the same commit, so an `onOpenItem` from a grid effect during a view change would stamp the old key and close at once. Not reachable today; passing `viewKey` in from the caller at call time would remove the doubt.
- ⚪ `src/features/item-popup/event/EventPopup.tsx:193`, `value as RepeatKind` cast; looking the value up in `REPEATS` narrows it without a cast.
- ⚪ `src/data/fixtures/check-fixture.ts:24`, the message "a stored id holds no ':'" states the rule, not the problem ("stored id contains ':'").
- ⚪ `src/lib/dates.test.ts:15`, `weekdayOf, formatLength` on one line, out of order and unformatted.
- ⚪ `src/features/item-popup/ItemPopup.stories.tsx:142`, non null `!` in a story; a `toBeInstanceOf` check or optional chain fits the rule better.
- ⚪ `src/features/week-grid/AGENTS.md:22` and `src/features/month-view/AGENTS.md:22` still say `onOpenItem` does nothing until feature 14 (for `/sync`).
- ⚪ `docs/specs/0010-popup-shell-event-popup/index.md:111`, the interface table lists `onRetarget(id)` and a plain `() => HTMLElement | null` anchor; the code has `onRetarget(id, date)`, `onPressOutside`, and `AnchorGetter` with an optional `other`. Update the table.

## Strengths
- The data layer is exactly the pure core the project asks for: `isRepeatDay` pulled out of routines with its `never` check kept, `eventCopies`, `findEventSeries` with strict copy id checks (malformed ids, unscheduled dates and the own date all rejected and tested), and `applyEventPatch` that keeps the time invariants and returns the same object when nothing changes.
- `updateEvent` and `deleteItem` resolve a copy id to its series, so no later caller can write to a derived copy; the test asserts the untouched item keeps its identity.
- The live anchor getter, looked up at every position update with fallbacks from item to column or card, avoids stale or detached elements, and the retarget after `Does not repeat` on a copy is handled and covered by a play function.
- Close reasons drive focus with an exhaustive switch, and the `from` key guard stops a replaced popup's late outside report from closing the new one.
- `LinkField` keeps what was typed while saving the trimmed value, and only `safeHref` links get an open action; the TipTap editor is lazy, uncontrolled, keyed per item, and limited to http and https links.
- Stories cover every named state in AC-16, the tab order, Escape inside a list, switching events, delete from a copy and the month day popover path.

## Test coverage
Configured and strong. Unit tests cover `isRepeatDay` (31st, 29 February, clock change), `eventCopies`, `findEventSeries` with malformed ids, `applyEventPatch` per field, the store actions, `formatLength` and the time option lists. Story play functions cover AC-1, AC-3, AC-4, AC-6 to AC-14 and AC-16, and all 191 story tests pass with a11y checks. Not automated: the touch click away branch, the hidden on scroll behavior, focus after an outside click, and the `gone` focus target (all marked checked by hand in `verify.md`).
