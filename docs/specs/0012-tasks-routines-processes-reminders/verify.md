# Verify: tasks, routines, processes & reminders · spec 0012 · updated 2026-12-16
_Steps derived from spec 0012 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._
_The app runs on fixtures and nothing is saved past a reload._

## UI / manual
- [ ] Click a task's checkbox on the week grid → checked and struck through; nothing is selected, no popup or create menu opens → AC-1
- [ ] Click today's `Morning stretch` checkbox → only today's copy is checked; uncheck it → only that copy opens again → AC-2
- [ ] Look for `Weekly review` (Friday) → `W` chip then a bell; a daily routine shows `D` and no bell; `Pay the rent` shows `M` → AC-2, AC-4
- [ ] Find a process → percentage chip and `loader`; `Set up the home office` (100) → `circle-check`, struck text, `100%` → AC-3, row struck through source
- [ ] Find a reminder → bell, message, time such as `16:00`; clear its message → `Reminder` in gray → AC-5
- [ ] Narrow the window until a row is under 112 px → chips and time hide, the title stays; check done and gray text on each project tint → AC-6
- [ ] With a screen reader (or the accessibility tree) read a row of each type → `Type, text, time, state, project`; check one and hear `done` at once → AC-7
- [ ] Click each row type in week, month card and day popover; `Enter` on a focused one → its popup opens beside it, one at a time; a process opens beside the clicked day → AC-8
- [ ] Task popup: type, row updates; `Enter` closes with focus on the row; clear and `Escape` → task gone, focus on the day; clear and click outside → gone; open and close untouched → stays → AC-9
- [ ] Routine popup: rename from today → earlier days keep the old name, later days show the new one, popup stays open → AC-10, AC-11
- [ ] Change `Repeats` from today → copies restart from today; earlier days are unchanged → AC-11 (split date is the opened copy's date)
- [ ] `⋯` → `Remind me` (bell appears from today on), `Stop repeating` (later days gone, then disabled), `Remove this day` (popup closes, that day stays empty) → AC-12
- [ ] Process popup: drag the slider → chip follows; arrows 1, Page keys 10, Home and End → AC-13
- [ ] Drag to 100 → `circle-check`, stays visible today; back to 99 → reopens; set 100 on a process starting in the future → done on its start day; `Delete process` removes every day → AC-14
- [ ] Reminder popup: message focused; pick another time → row moves and the popup follows; an off grid time is in the list; `Delete reminder` → AC-15
- [ ] Note popup: rename, write, pick a project → grid shows title, first line and tint; `Delete note` → AC-16
- [ ] Empty slot, then `R` → `create Reminder` makes a reminder at the clicked day and time with the message focused → AC-17
- [ ] `Tab` through each popup → the order in AC-18; `W`, `M`, `C` with focus in a popup do nothing → AC-18
- [ ] With a note popup open, click a task's checkbox → checked, popup stays open with focus inside → AC-1
- [ ] Reload → the fixtures are back → AC-19

## Commands
- [ ] `npm test` → all unit and story tests pass, a11y checks included → AC-19, AC-20
- [ ] `npx tsc -b && npm run lint && npm run build` → clean

## Acceptance-criteria coverage
- AC-1 to AC-20 are each covered above.
