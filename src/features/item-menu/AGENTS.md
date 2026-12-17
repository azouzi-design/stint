# Item menu

The right click menu on the week grid and the month view: Copy, Cut, Paste and Clear on an item, Paste alone on empty space. It also owns the clipboard keys. Spec: [0015](../../../docs/specs/0015-move-resize-grid/index.md).

## Files

- `ItemContextMenu.tsx`: wraps the grid (`data-calendar`), opens the menu on a right click, and registers the shortcuts `item.copy`, `item.cut`, `item.paste`, `item.clear`, `item.delete` and `item.menu`.
- `target.ts`: pure `menuTarget(input)`, where the item and the paste land (AC-13). By pointer in the week a paste goes to the day at the minute under the pointer; in the month and by keyboard it goes to the day at the pasted item's own time.
- `read-input.ts`: reads a click or the focused element into a `MenuInput` from the grid's `data-item`, `data-column`, `data-day` and `data-popover-day` attributes; `anchorElement` finds the element focus returns to.
- `index.ts`: exports `ItemContextMenu` only.

## Rules

- The menu never touches the store itself beyond the actions in `src/data/clipboard.ts` and `src/data/move.ts` (`copyItem`, `cutItem`, `pasteItem`, `clearItem`, `itemMenuState`). Rules for what can move or paste live there, not here.
- Keys act on the focused item or day only, and return `false` (decline) anywhere else, so the page keeps its own keys. Never act when focus is in a row checkbox (`data-row-check`).
- A right click on an item selects and focuses it with no popup. On empty space with nothing to act on, no menu opens and the browser's menu is blocked too.
- Focus goes back to the item (or its day) after Copy, and to the day after Cut and Clear; after Paste the grid's `onReveal` selects, focuses and scrolls to the new item.
- Every result is spoken through `announce` (`src/ui/announce.ts`) with the texts in `src/lib/announcements.ts`; a refused move says why with `moveErrorMessage`.
- Pure files get `*.test.ts`; the menu gets stories with play functions (`ItemContextMenu.stories.tsx`).

_Drafted by /sync from the introducing change, worth a quick human pass._
