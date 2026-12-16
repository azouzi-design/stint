# Create menu

A click on an empty slot of the week or month grid opens a small menu at the pointer (create Stint, Task, Note, Event, Reminder). Spec: [0009](../../../docs/specs/0009-create-menu-grid/index.md).

## Files

- `CreateMenu.tsx`: the modal Radix menu, anchored to a zero size trigger at the pointer.
- `entries.ts`: pure rows and the menu's accessible name.
- The wiring (open state, focus return, `reveal`) is `useCreateMenu` in `src/app/App.tsx`. Items are built by `createItem` from `@/data`.

## Rules

- `create Stint` is left out, not disabled, while a Stint is running or paused.
- Row keys `S` `T` `N` `E` `R` are bindings in the `create-menu` scope (`src/app/shortcuts/bindings.ts`), so app shortcuts stay off while it is open.
- A click away only closes the menu: the click that ends that press is swallowed.
- `PopupShell` does not take focus back from an open menu, so a day popover closed by the same press leaves focus on the menu's first row.
- A story that ends with the menu open over the whole app fails the a11y check (`aria-hidden-focus`) and can leak into the next story: close the menu at the end.

_Drafted by /sync from the introducing change, worth a quick human pass._
