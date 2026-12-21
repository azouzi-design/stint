# Item popup

The popup that opens beside a grid item. Every day item but a goal has a body. Specs: [0010](../../../docs/specs/0010-popup-shell-event-popup/index.md) (shell and event), [0011](../../../docs/specs/0011-stint-block-stint-popup/index.md) (Stint), [0012](../../../docs/specs/0012-tasks-routines-processes-reminders/index.md) (task, routine, process, reminder, note).

## Files

- `ItemPopup.tsx`: the one host. It switches on the item type (with a `never` check), pushes the `item-popup` shortcut scope, and closes or retargets when the opened item stops existing.
- `ProjectHeart.tsx`: the project picker behind the heart, with `ProjectList.tsx` (search, pencil per row) and `ProjectForm.tsx` (create and edit, delete). Esc steps back from the form to the list before it closes the picker. Project rules are pure, in `src/data/projects.ts`.
- `event/EventPopup.tsx`: the event body. `event/times.ts`: pure start, end and length options.
- `stint/StintPopup.tsx`: the Stint body, with `StintTaskList.tsx` and the read only `StintFactsRow.tsx`. `stint/labels.ts`: pure popup labels.
- `task/`, `routine/`, `process/`, `reminder/`, `note/`: one body per type. Shared by bodies: `popup-props.ts`, `TitleInput.tsx`, `useFollowAnchor.ts` (scrolls to an item that a new time moved), `useRefocusTitle.ts`, and `shared.ts` (`TEXT_MAX`, `ROW_CHECK`).
- The wiring (which item is open, close reasons, focus return, the click away flag) is `useItemPopup` in `src/app/useItemPopup.ts`. The shared parts are `PopupShell`, `LinkField`, `RichTextField`, `TimeSelect`, `TaskCheckbox`, `Slider` and `MoreMenu` (the `⋯` menu) in `src/ui/`.

## Rules

- A new item type adds its body to the switch in `ItemPopup` and to `findPopupItem` (`src/data/actions.ts`), which `useItemPopup` asks before opening. A routine copy id and an event copy id both look like `<id>:<date>`: look for the item (a routine copy included) before reading the id as an event series (`eventSeriesId`).
- Every control saves as it changes (the `update*` and routine actions in `src/data/actions.ts`); there is no save button.
- Stint block, row and popup labels come from `stintFacts` (`src/lib/calendar-item.ts`). Only `LiveStintFacts` reads the minute clock.
- The position comes from an `AnchorGetter` (`src/lib/item-anchor.ts`) that looks the element up at call time. Never keep a DOM element.
- Every close has a reason, and the reason decides where focus goes. A new reason goes in the `returnFocus` switch.
- A click outside only closes the popup: the empty grid click that follows is swallowed. A press on a modal screen over it (`[data-modal-screen]`, the time's up screen) does not close it.
- A press on a grid checkbox (`[data-row-check]`) is the exception: it neither closes the popup nor moves its focus. `PopupShell` and `useItemPopup` both skip it.

_Drafted by /sync from the introducing change, worth a quick human pass._
