# Verify: popup shell & event popup · spec 0010 · updated 2026-12-16
_Steps derived from spec 0010 acceptance criteria and its Value sourcing table. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual
- [x] Week view: click an event → popup opens to its right, tops aligned, 8 apart; click one at the right edge and one low on screen → it flips or shifts and stays fully visible → AC-1
- [x] Month view: click a card row → popup beside it; open `+N items`, click a row → day popover closes, popup sits by the card → AC-1
- [x] With one event open, click another → the other opens with its title focused. Click the open item again → stays open; `Enter` → focus back in the title. Click a task → popup closes → AC-1
- [x] Scroll the grid until the event leaves the view → popup hides; scroll back → it returns → AC-1
- [x] Compare with Figma `overlay-event` (`2618:2660`) → width, header, link row, notes, four bottom controls → AC-2
- [x] Type in the title → the grid item follows each key; clear it or type only spaces → grid shows `untitled` → AC-3
- [x] Paste `  https://example.com/a  ` in the link → `Open link` appears and opens a new tab; type `javascript:alert(1)` or `example.com` → no open button; clear → field empty on reopen → AC-4
- [x] Type notes with an http URL → it becomes a link that does not open on click; `ftp://x` stays text; add many lines → notes scroll, popup stays on screen; close and reopen → notes kept → AC-5
- [x] Pick a new start → the event moves and keeps its length; start 23:45 → end stops at 24:00; an event at 11:10 lists 11:10 in order → AC-6
- [x] Open the end list → first option is 15 minutes after the start, last is 24:00, each shows its length, closed control shows only the time → AC-7
- [x] Length menu: pick `1.5h`; on a 23:00 event `1.5h` and `2h` are disabled; a `1h10m` event checks nothing → AC-8
- [x] Set Daily, Weekly, Monthly (on a 31st, check 30 April) → copies in both views; rename from a copy → all change; Does not repeat → copies gone, popup stays on the event → AC-9
- [x] Heart: pick a project → heart filled in its color and the event takes the tint; No project → back; an event on a deleted project shows a disabled `~deleted-` row → AC-10
- [x] `⋯` → Delete event on a copy → every copy gone, focus on the opened day → AC-11
- [x] `Escape`, close button, outside click each close it; `Escape` in an open list closes only the list; click an empty slot → closes, no create menu; second click → menu; switch week or view, browser back → closes; check where focus lands each time → AC-12
- [x] `Tab` order: title, heart, `⋯`, close, link, open link, notes, length, repeat, start, end; `W` `M` `T` `C` `K` `S` `P` and arrows do nothing while open; arrows on a grid item still move and close the popup → AC-13
- [x] Create an event from an empty slot (both views, also on a full month card) → popup opens with empty title focused → AC-14
- [x] Edit, then reload → fixtures are back; nothing in local storage or IndexedDB → AC-15
- [x] With a touch emulated viewport, tap an empty slot while the popup is open → only closes → AC-12

## Commands
- [x] `npm test` → unit and story tests pass, a11y checks included → AC-16
- [x] `npm run build` → passes, the editor is its own chunk (`RichTextEditor-*.js`) → AC-5

## Acceptance-criteria coverage
AC-1 to AC-16 are each covered by the steps above.
