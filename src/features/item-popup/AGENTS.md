# Item popup

The popup that opens beside a grid item. Only events have a body so far. Spec: [0010](../../../docs/specs/0010-popup-shell-event-popup/index.md).

## Files

- `ItemPopup.tsx`: the one host. It switches on the item type (with a `never` check), pushes the `item-popup` shortcut scope, and closes or retargets when the opened item stops existing.
- `ProjectHeart.tsx`: the project picker behind the heart.
- `event/EventPopup.tsx`: the event body. `event/times.ts`: pure start, end and length options.
- The wiring (which item is open, close reasons, focus return, the click away flag) is `useItemPopup` in `src/app/useItemPopup.ts`. The shared parts are `PopupShell`, `LinkField`, `RichTextField` and `TimeSelect` in `src/ui/`.

## Rules

- A new item type adds its body to the switch in `ItemPopup`. The host and `useItemPopup` handle only events today (`findEvent`, and `eventSeriesId` on any id with a `:`), so widen both: a routine copy id is `<ruleId>:<date>` too.
- Every control saves as it changes (`updateEvent`); there is no save button.
- The position comes from an `AnchorGetter` (`src/lib/item-anchor.ts`) that looks the element up at call time. Never keep a DOM element.
- Every close has a reason, and the reason decides where focus goes. A new reason goes in the `returnFocus` switch.
- A click outside only closes the popup: the empty grid click that follows is swallowed.

_Drafted by /sync from the introducing change, worth a quick human pass._
