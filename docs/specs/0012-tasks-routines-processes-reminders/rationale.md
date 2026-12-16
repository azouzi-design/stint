# 0012. Rationale: task, routine, process and reminder rows, and their popups

Decision record for [index.md](index.md). `/develop` builds from `index.md`; this file says why.

## Context

The week grid (spec 0006) and the month view (spec 0007) already draw tasks, routines, processes, reminders and notes as 20 tall rows (notes 40 tall in the week), each with a type icon and its text. But nothing about them can be changed: clicking one does nothing (the item popup host from spec 0010 returns `null` for these types), a task cannot be checked off, a routine does not say how often it repeats, a process does not show its percentage, and the create menu (spec 0009) already makes tasks and notes that can never be named. The scope (feature 16) asks for each type to render and check off like Figma, and for the process, routine and reminder popups to edit their values on fixtures.

Figma draws the pieces but not the rules that connect them. `Calendar Items by type` (`2617:670`) shows the rows: a checkbox on tasks and routines, a repeat chip (`D` `W` `M`) on routines, a percentage chip on processes, and a bell chip on some routines and processes. `overlays` (`2615:14320`) shows three 280 wide popups: `overlay-process` with a progress bar, `overlay-routine` with a three way repeat switch, and `Reminder` with an optional message and a time. `Edit element` (`2618:2165`) shows a 360 wide popup with nothing but a text line, opened over a process row. There is no frame for a task or note popup with a header, and no rule for which popup a click opens. A note read during spec 0002 says a reminder inherits its task's time.

The MVP (`prototype/MVP-SPECS.md`) is the behavior baseline. It checks tasks and routine copies off one by one, applies a routine edit to that copy and every later one while earlier copies keep their history, restarts a routine from a copy when its repeat changes, removes a single day with Clear, and stops a routine with Stop repeating. A process has one progress value, finishes on the day it reaches 100% and reopens below it, and can be paused and moved by drag. The MVP groups routines and processes into one row per kind; v2 shows each as its own row.

Spec 0004 fixed the model: a routine is a rule plus generated copies (`<ruleId>:<ruleDate>`), stored once changed; a process is one item shown on every day it carries over; a reminder is its own item with text and a time. Spec 0011 added `TaskCheckbox`, `updateTask` and the dirty flag rule for removing a blank task, all meant for reuse here.

The forces: a grid row is 20 px tall and often under 200 px wide, so it fits at most one control beside its button; the grid gives each item exactly one Tab stop (spec 0006); a minute tick must not re render rows; `src/ui` takes display props only; accessibility is WCAG AA; and Phase 1 stays in memory, without deciding when reminders ring (feature 31), how processes move (feature 20) or how projects are picked for small items (feature 19).

## Options considered

### Option 1: Row slots on the shared part, one popup per item, typed actions with a pure rule split (chosen)

`CalendarRow` gains a checkbox slot, a trailing chips slot and a done look; `rowFacts` maps an item to them. Each type gets one popup body in the existing host, combining Figma's pieces (the routine and process popups carry the text as their header title). Routine edits go through `splitRoutineRule`, which keeps the opened copy's id.

**Pros**:
- One click per row, one popup per item: the same model as events and Stints, so the host, close reasons and focus rules from spec 0010 apply unchanged.
- The grid keeps one Tab stop per item; the checkbox is a pointer shortcut, and the popup is the full keyboard path.
- The MVP's routine history rule holds, in one tested pure function, and the popup never loses its item mid edit.
- The week and month rows read the same facts, so they cannot drift.

**Cons**:
- Keyboard users take two steps to check off.
- The routine popup's header shows a checkbox where Figma draws the repeat icon.
- A routine edited from many dates becomes many rules.

### Option 2: Separate popups for text and for each chip, as Figma draws them side by side

The row text opens the 360 text popup; the repeat chip opens the routine popup; the percentage chip opens the process popup; the bell chip opens the reminder popup.

**Pros**:
- Matches each Figma frame exactly, including the type word in the value popups' headers.
- Each popup stays tiny.

**Cons**:
- Each 20 px row would hold three or four separate buttons, which the grid's one Tab stop per item cannot reach without a second navigation layer.
- Chips this small (about 22 by 20) sit at the edge of the 24 px target size rule.
- Two popups for one routine (text and repeat) with no way to see both.

### Option 3: Inline editing in the row, MVP style, and a popup only for values

Clicking a task row turns it into a text field in place; the popups only hold repeat, progress and reminder values.

**Pros**:
- Closest to the MVP's spreadsheet feel; fastest to rename.

**Cons**:
- A 20 px row in a time grid, often overlapped, is too small to edit in; the MVP's grow downward trick covers the items below.
- A second editing model beside the popups of specs 0010 and 0011.
- Figma draws an editing popup, not an inline field.

### Smaller choices

- **Routine edits**: split the rule (chosen) vs change the whole rule vs store every edited copy separately (copies would stop following the rule, so the next edit misses them) vs one rule with a map of changes by date (no rule growth, but a second override model beside spec 0004's stored copies, and every reader would have to apply it).
- **Keeping a routine's day through a split**: an `anchorDate` on the rule (chosen) vs accepting that a text fix on a clamped monthly copy moves the routine's day.
- **Attached reminders**: a `remind` flag that inherits the item's time (chosen) vs a reminder item linked to its task (a relation, a second popup, and two times that can disagree).
- **Process finish date**: the later of today and the start day (chosen) vs the opened row's date.
- **Progress control**: Radix `Slider` (chosen, already installed through `radix-ui`) vs a number field.

## Rationale

Option 1 is chosen because it fits the constraints the earlier specs already fixed. The grid's one Tab stop per item (spec 0006) and the single popup host with its close and focus rules (spec 0010) only work if each row has one action, and every row already has one: open. The checkbox is the single exception, added as a sibling so it never nests inside the row button, and kept out of the Tab order so the grid's keyboard model holds. Option 2 would need a second keyboard layer inside a 20 px row; Option 3 would add a second editing model the rest of the app does not use.

Putting the text in the routine and process popup headers follows the pattern of the event and Stint popups, where the header holds the item's own title. Read that way, Figma's `Process` and `Routine` header labels are placeholder titles; the reminder is the exception, because its message has its own optional field, so its header keeps the fixed word `Reminder`. The task popup stays headerless because Figma draws it that way and a task has nothing else to edit in Phase 1.

The rule split keeps the MVP's history promise (earlier copies keep their text and repeat) without a copy per day, which is the reason spec 0004 chose rules plus copies. Keeping the id on the later part matters because the popup is open on that copy: if the opened copy's id changed on the first keystroke, the host would see its item vanish and close (spec 0010's `gone` rule).

The `remind` flag answers Figma's bell chip and the "inherits its time" note with the smallest change: no new relation, no second time to keep in step, and feature 31 can read exactly which items ring. Standalone reminders cover the rest. Adding Reminder to the create menu follows from it being the one new item type in v2; without it the type exists only in fixtures.

What is left out is left out on purpose: project picking for small items is feature 19's job, and pausing and moving a process belongs with feature 20's drag work, because both change which days a process shows on.
