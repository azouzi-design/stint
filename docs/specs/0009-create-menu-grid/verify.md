# Verify: Create menu on the grid · spec 0009 · updated 2026-12-15
_Steps derived from spec 0009 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

Run `npm run dev` (fixtures, no `.env.local`). Today is the real today. The default fixture holds a running Stint, so the menu has three rows; with no live Stint it has four.

## UI / manual
- [x] Week view: click empty space in a day column at about 11:20 → a menu opens with its top left corner at the pointer, named `Create on <Weekday> <d> <Month> at 11:15`, rows `create Stint` `S`, `create Task` `T`, `create Note` `N`, `create Event` `E` (Figma `2618:2045`) → AC-1
- [x] Right click an empty spot → no create menu → AC-1
- [x] Month view: click empty space in a card of the shown month → the same menu, time is now rounded down to 15; on a past or future day the time is still now's time of day → AC-2
- [x] Month view: click a greyed card (other month) → nothing opens → AC-2
- [x] Month view: open a day popover (`+N items`), then click an empty card → the popover closes and the menu opens → AC-2
- [x] Start a Stint (or load the running or paused fixture), open the menu → three rows, no `create Stint`; press `S` → nothing happens, Stats does not open → AC-3
- [x] Pick `create Task`, `create Note`, `create Event` in turn → an `untitled` item at the clicked time, no project; the event runs one hour → AC-4
- [x] Click at 23:45 and pick `create Event` → it runs 23:45 to 24:00 → AC-4
- [x] Month card that is full → the new item is counted in `+N items` → AC-4, AC-6
- [x] With no live Stint, pick `create Stint` on a future slot → a finished one hour block with no title; the Stint bar still says Start a Stint → AC-5
- [x] After any pick → the menu closes, the new item is selected (`aria-current="true"`), focused and scrolled clear of the sticky header; in month view its day becomes the focused card → AC-6
- [x] Menu open → focus on the first row; `↑` `↓` move; `Enter` and `Space` pick; `S` `T` `N` `E` pick directly → AC-7
- [x] Menu open → `Escape` closes it, nothing created, focus back where it was; `W` `M` `T` `C` `K` `S` `P` and arrows do nothing while it is open → AC-7
- [x] Menu open → click another empty slot, an item, or a bottom bar button → the menu only closes: nothing created, no second menu, nothing selected, no panel opens; the page does not scroll while open → AC-8
- [ ] Turn on reduced motion in the OS and repeat the click away → same result → AC-8
- [x] Menu open → browser back → the menu closes, nothing created → AC-8
- [x] Create a few items, reload → the fixtures again, nothing kept → AC-9

## Value sourcing
- [x] Day (week): click two different columns → each menu names its own column's day → value: day (week)
- [x] Minute (week): click at :07 and :59 past an hour → the menu says :00 and :45 → value: minute (week)
- [x] Day and minute (month): click a card at 10:52 → the menu says that card's day at 10:45 → value: day and minute (month)
- [x] Position: click near the right and bottom edges → the menu flips or shifts to stay on screen, 8 px from the edge → value: menu position
- [x] Order: create two tasks at the same minute as an existing item → they sort after it and before processes (a routine copy, `order` 1000, can come first) → value: `order`
- [x] `endMin`: an event or Stint at 23:30 ends at 24:00, not 00:30 → value: `endMin`
- [x] Focus after close: a pick focuses the new item; Escape or a click away focuses the element focused before → value: where focus goes

## Commands
- [x] `npm run test:unit -- src/data/create.test.ts src/features/create-menu/entries.test.ts` → all pass (builder per type, midnight cap, order rule, no mutation) → AC-4, AC-5, AC-9
- [x] `npx vitest run --project storybook src/features/create-menu src/app/CreateMenuFlow src/features/week-grid src/features/month-view` → all pass with the a11y check → AC-10
- [x] `npm run build` → green

## Acceptance-criteria coverage
- AC-1 week open, name, rows, right click · AC-2 month open, greyed, popover, time · AC-3 live Stint rows and `S` · AC-4 shapes, midnight cap, `+N` · AC-5 grid Stint · AC-6 select, focus, scroll, view date, onOpenItem once (grid stories) · AC-7 keys and Escape · AC-8 click away, reduced motion, back · AC-9 reload and unit tests · AC-10 story commands
