# Verify: Stint bar · spec 0013 · updated 2026-12-17
_Steps derived from spec 0013 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

Run `npm run dev`. In dev, `?stint=none|paused|noTimecap|firstMinute|timeUp|almostUp` picks the live Stint the app starts with (no parameter: a running one). `Mod` is `⌘` on Apple, `Ctrl` elsewhere.

## UI / manual
- [x] `?stint=none`: the bar is a 40 tall white field with the mark, `Start a Stint…` and a `K` chip → AC-1
- [x] Press `K`: the field has focus; type `25 Pitch`, `1.5h`, `1h45m`, nothing, `601`, `1.55h` → chip reads `25m`, `1.5h`, `1h45m`, `No timecap`, `1m to 10h`, `1m to 10h`; `Enter` on the last two starts nothing → AC-2, AC-3
- [x] `3 meetings`, `2nd draft`, `1,5 h deck` then `Enter` → 3 minutes named `meetings`; no timecap named `2nd draft`; 90 minutes named `deck` → AC-3
- [x] `25 Write brief`, `Enter`: a black block on today at the current minute, start time equal to now, the bar counts from `25:00`, focus on pause, `Create Stint` gone from the grid; check the month view too → AC-4
- [x] With the Plan panel open, press `K`, type, `Escape` → field cleared, focus back where it was, the panel stays open → AC-5
- [x] Running, `noTimecap` and a Stint over an hour → countdown, count up, `h:mm:ss`; hide the tab for a while and return → the time is right at once → AC-6, AC-7
- [x] `Mod+P` twice, then the buttons → paused gray with `(paused)` and play, block gray with a still chip; no print dialog; with no live Stint `Mod+P` opens the print dialog; holding `Mod+P` in time's up opens none → AC-8
- [x] `Mod+Escape` on a Stint older than a minute → finished block in its project tint, empty field focused → AC-9
- [x] Start and stop within a minute → `Discard` button, block gone; add a task first (popup) → `Stop`, kept with 0 minutes → AC-10
- [x] `K` while running or paused → focus on pause or play, no second Stint → AC-11
- [x] `?stint=almostUp`, wait 10 seconds → amber bar, `0:00`, the block chip reads `50m/50m` at once and stops growing → AC-12, AC-13
- [x] The time's up screen: name, `50m focused`, extend field focused; a click outside keeps it; `W`, `M`, `C`, `K` do nothing → AC-14
- [x] In the screen: `601` `Enter` → `1m to 10h`; `Escape` → amber bar with focus on `Extend`; `K` opens it again → AC-15
- [x] Type `20`, `Enter` → `20:00` left, focus on pause, block grown to now → AC-16
- [x] Done by button, by `Enter` on the empty field, and by `Mod+Escape` → the block ends at the minute time ran out → AC-17
- [x] With the live Stint popup open: pause, resume, stop (popup turns into the finished one), discard (popup closes); `Delete Stint` disabled while live; with a popup open when time runs out, extend → the popup is still there → AC-15, AC-18
- [x] With the create menu, then the date range panel open: `Mod+P` and `Mod+Escape` work, the layer stays open, `K` does nothing → AC-8, AC-9, AC-11
- [x] `Tab` order date range, bar, Stats, Plan, avatar; focus glow on black, amber and gray; a screen reader hears each change once → AC-19
- [x] Window at 768 wide: nothing wraps or overlaps in any state; also check the chips off Apple (`Ctrl P`, `Ctrl Esc`) → AC-20
- [x] Reload after any of the above → the fixtures again → AC-21

## Value sourcing
- [x] Start at 10:05:40 → `startMin` 10:05, countdown opens at the full length
- [x] Pause 2 minutes, resume → the time continues where it stopped
- [x] Stop after a long pause → the block spans the wall time, the chip shows focused time only
- [x] Set the machine clock near midnight: start at 23:50, look at 00:05, stop at 00:10 → drawn to 24:00, ends at 24:00, 10 minutes focused
- [x] Wait some minutes in time's up, then extend → the wait is not counted; Done instead → ends at the first time's up minute
- [x] Untitled Stint in time's up → no name line

## Commands
- [x] `npm test` → all pass → AC-22
- [x] `npm run lint && npm run build` → clean

## Acceptance-criteria coverage
- Every one of AC-1 to AC-22 is named in a step above.
