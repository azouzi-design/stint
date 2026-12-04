# Stint — MVP Prototype Spec

> **Naming:** a timed focus session is called a **Stint** everywhere in the product (UI, site, notifications). In code and data it stays `session` (item type, `active_sessions`). The tab title always shows the running timer (the "Timer in browser tab" setting was removed; its `tab_timer` column is unused).

## Build progress
Parts 1–5 were built on the `prototype` branch and merged into `main`. Later iterations go straight to `main`, which Cloudflare deploys as the public prototype (https://stint.now/prototype/). Each step is committed after review.

- [x] **Part 1: The calendar you can look at**
  - [x] 1. Calendar grid, navbar shell, month navigation
  - [x] 2. Item model, localStorage persistence, sample data, every item type rendered (read-only)
- [x] **Part 2: Writing in it**
  - [x] 3. Typing in rows (TipTap, placeholder hint, Enter / Backspace, checking off)
  - [x] 4. `/` type picker + event shortcut
  - [x] 5. Inline links
  - [x] 6. Weekly / monthly sections behavior
- [x] **Part 3: Organizing**
  - [x] 7. Projects
  - [x] 8. Right-click menu + keyboard copy / cut / paste
  - [x] 9. Drag & drop (~~time sorting~~: rows now stay where they're put)
  - [x] 10. Routines recurrence
- [x] **Part 4: Stints**
  - [x] 11. Session flow (start, navbar counter, pause / stop / extend, end alert)
  - [x] 12. ~~Pop-out timer~~ (removed)
- [x] **Part 5: Mobile**
  - [x] 13. Weekly view
- [x] **Part 6: Iteration**
  - [x] 14. ~~Calendar switcher in the menu: sample data / my calendar~~ (removed: one calendar, the user's own)
  - [x] 15. Start overlay (`⌘K` / `Ctrl+K`), typed duration with Min / Hr, no timecap
  - [x] 16. Custom extend at time's up, Discard during a session's first minute
  - [x] 17. ~~Minimal one-row pop-out timer~~ (removed)
- [x] **Part 7: Desktop + sync**
  - [x] 18. Full-screen time's-up overlay, desktop notification
  - [x] 19. ~~Desktop timer widget (Tauri)~~ (parked: see Parked below)
  - [x] 20. Database + email-code sign-in: "My calendar" syncs between web and desktop
  - [x] 21. Browser pop-out removed; ~~"Desktop app required" notice~~ (parked)
- [x] **Part 8: Settings**
  - [x] 22. Settings dialog: tab timer, 12h / 24h, week start, notifications, desktop timer status, delete account (synced to the account)
- [x] **Part 9: Accounts**
  - [x] 23. Sign-in required (web + desktop), Continue with Google, one-click desktop sign-in through the web app
- [x] **Part 10: Item details**
  - [x] 24. Details popup: notes (full text), events (all fields + notes), Stints (tasks + notes)
  - [x] 25. Routines grouped per day: one row per repeat (monthly, weekly, daily), finished when all its tasks are
  - [x] 26. Processes: progress 0–100%, carried over day to day until 100% or deleted
  - [x] 27. Drag a task into a Stint or a routine row
  - [x] 28. Click a project dot (rows + popups) to assign / change / remove / create projects
  - [x] 29. Easier events: `5pm Call Jon` / `5pm 1h Call Jon`, event popup with start list + length chips + link
  - [x] 30. Rows show start + duration (`5:00 30m`); processes take a typed `10%` and finish on the day they're set to 100%
  - [x] 31. Weeks named This / Last / Next week or by their dates, instead of week numbers
- [x] **Part 11: Web-only first version**
  - [x] 32. Desktop timer parked: removed from the app, the guide, Settings and the legal pages (see Parked below)
- [x] **Part 12: Stats**
  - [x] 33. Stats panel (`S`): the month's focus time, a bar per day, focus by project

## Purpose
An interactive front-end for testing, playing with, and defining what the product should eventually be.

**Backend:** the project's Supabase dev database, for sign-in and sync only (see Tech stack).

**Accounts: sign-in is required.** Signed out, the web app is only a sign-in screen: Stint logomark, "Sign in to Stint", a one-line pitch, **Continue with Google**, then "or with email" (email → 6-digit code, no password). Same email = same account, whichever way. Sign out → back to that screen, and this device's copy of "My calendar" is cleared. Someone who used Stint before sign-in was required keeps their calendar: signing in to an empty account uploads it. (No database configured, i.e. local dev without env: the app runs offline, signed out.)

**Data:** persisted in the browser (IndexedDB), so a refresh keeps it. There is one calendar, the user's own ("My calendar"), which starts empty. (An earlier sample calendar was removed; a browser that still had it open keeps only the user's own data.)

**Guiding principle:** simplicity. Every addition should keep the calendar feeling as light and fast as a spreadsheet.

## Baseline features

1. **Single-page calendar**: organize your life in one calendar view.
   - Desktop: monthly view
   - Mobile: weekly view
2. **Stint manager**: work in Stints (start, set the time, do the work).
   - Sessions live inside the calendar: looking back at the calendar is the history. A small **Stats** panel adds up the month's focus time (see Calendar).
3. **Projects**: color-coded labels that can be assigned to any item.

## Page structure

### Navbar
- **Left:** Stint logomark + a small, seamless "Start a Stint" button showing its shortcut (`⌘K` / `Ctrl K`). Once a session starts, a compact running counter (14px, 7-segment font) and its controls show in its place.
- **Month navigation:** previous / next month + a "Today" control in the navbar.
- **Right (desktop):** a **Stats** button (`S`) and a **Plan** button (`P`), each keeping its side panel open (see Calendar), before the menu.
- **Far right:** a small **Guide** button (book icon; icon only on mobile) that opens `/guide` in a new tab, then the menu icon. Holds anything that doesn't fit the calendar view (profile, advanced settings, etc.). It holds **Settings** (see Settings), the account's email and Sign out, and at the bottom small **Privacy Policy** · **Terms of Use** links (new tab).

### Calendar (desktop: month)
- **Columns:** Monday → Sunday. **Rows:** one row per week until the month ends.
- **Plan drawer:** the **Monthly** and **Weekly goals, notes, backlog** live in a side panel on the right, not in the grid. It lists the month (open), then each week of the month (named as below; **This week** open, the others folded, each with its item count).
  - **Peek:** a small vertical **Plan** tab sits centered on the right edge. Hovering it slides the drawer over the calendar (with a shadow); it closes when the pointer leaves, and stays while typing in it.
  - **Keep open:** the navbar's **Plan** button, `P`, a click on the tab or the drawer's **Keep open** pin it open; the calendar then narrows to make room. Remembered on this device. Its arrow (or `P` again) closes it.
- **Stats panel:** works like the Plan drawer (same place, same width), from its own **Stats** tab just below the Plan tab, the navbar's **Stats** button or `S`. **One panel at a time:** keeping one open closes the other, and both side tabs hide while one is kept open. It covers the month shown, from its Stints (the running one included, as it goes); a Stint counts on the day it sits in:
  - **Focus time:** the month's total focused time (`32h 15m`) and the number of Stints.
  - **Per day:** a bar for each day of the month, as tall as its focus time; today's is darker. Hovering a day reads it out (`Tue, Nov 10 · 1h 15m`); otherwise the line shows the daily average (days off included; so far this month, or the whole month once it's over).
  - **By project:** focus time per project, most first (`No project` last): name, time, % of the month, and a bar in the project's color.
  - A month without Stints says so (this month: "No Stints yet this month. Start one with ⌘K.").
- The month does **not** have to fit the viewport; the page scrolls vertically.
- **Each day scrolls on its own:** a day shows about 10 rows, empty ones included (like the spreadsheet), and scrolls inside its cell when there are more.
- **Today:** marked very subtly. It must not affect the overall simplicity.
- Days outside the current month are greyed out.

### Calendar (mobile: week)
- Below 768px wide. The user moves between weeks by swiping or with arrows.
- The weekly cell sits below the 7 days, and the monthly cell at the bottom.
- **Navbar (two rows):** logomark + start / session controls + menu on top; the week (`Nov 9 – 15`, `W46`), Today and the arrows below.
- **Days are stacked** top to bottom, Monday → Sunday. Each day shows all its items (no inner scroll; the page scrolls) and at least 3 rows.
- **Monthly cell:** the month the week belongs to: the one holding its Thursday (today's week always shows today's month).
- **Swipe:** native horizontal scroll-snap. While swiping, the previous / next week is visible (read-only) beside the current one.
- **Touch gestures:** tap a row to edit it. Press and hold lifts it: move to drag it, or release without moving to open the row menu (copy / cut / paste / clear / project / repeat).
- **Stints are computer-only.** Phones and tablets (by device, not window width; iPads included) can't start one: in place of "Start a Stint", a hint "Stints start on your computer" (no ⌘K, no start overlay). A session running on the computer shows as a counter only (dot + time, or "Time's up"), with no pause / stop / extend / Done and no time's-up overlay.

### Day layout (list view)
A day is a vertical list of rows, and any row can hold any item type.

Reference: the user's Google Sheets monthly planner (`Planner 2026`):
- Black header bar with weekday names (Monday → Sunday).
- Each day block shows its date number in the top-left, followed by a stack of thin, equal-height rows.
- Rows are free-form, one item per row. Filled rows have a light grey fill and empty rows stay white.
- Thick borders separate the weeks; thin lines separate the rows.
- In the sheet, item types are written by hand as text. The app should give each type a real structure:
  - time ranges: `(5 - 5:30) meet Dave`
  - durations: `(1h) Portfolio: projects section`
  - all-day items: `Breez (All day)`
  - ongoing items: `ongoing: invoice pc…`
  - progress counts: `daily repose 3/5`

The goal is to keep the speed and density of the spreadsheet while adding structure.

## Calendar item types

| Type | Fields / behavior |
|---|---|
| **Task** | Checkable. The default type. Unfinished tasks stay on their day (no carry-over). |
| **Stint** | States: `active` (running now) or `finished`. Cannot be scheduled ahead of time; sessions only exist once started. Can be paused, extended, stopped early, or run with no timecap (counts up until stopped). The row starts with the focused duration, then the Stint's name, or its start time when it has no name (never both): `1.5h Pitch deck` / `1.5h 5:00`. The full timeframe is in the row's tooltip and its popup. Holds its own tasks and notes (in its popup); the row shows `done/total tasks`. |
| **Note** | Free text, any length. The row shows the first sentence on one line (cut with `…`); the popup holds the whole text. |
| **Event** | Title, timeframe (`5:00–5:30`), link, notes. The row shows a clock icon, then the start time and duration, the way it's typed: `5:00 30m Meet Dave` (the full timeframe is in its popup and tooltip). The link opens in one click, so the user can join the meeting as it starts. |
| **Routine** | A task that repeats daily, weekly, or monthly. Each copy is checked off separately. In a day, routines show grouped: one row per repeat. See **Routines** below. |
| **Process** | Ongoing work tracked by progress (0–100%), carried over from day to day. See **Processes** below. |

### Details popup
Clicking a note, event, Stint, routine row, or processes row opens a small popup beside the row (top edges aligned; it flips to the other side near the screen edge). Everything in it saves as it's changed; `Escape` or clicking outside closes it. Text left in an "Add a task" / "Add a process" line is added when you leave the line or close the popup (as with `Enter`).
- **Note:** a text area with the whole note. Emptying it deletes the note.
- **Event:** title, time (start and end lists + length chips, see **Creating items**; the event stays in its row), link with a Join button, project, notes.
- **Stint:** focused time (and the planned time while running) and timeframe (both editable once finished, see **Stint flow**), its tasks (type to add, check off, clear to remove), the tentative "Finished during this Stint" list, notes.
- **Routine row:** that routine's tasks for the day (check off, edit, add, × removes it from this day on).
- **Processes row:** each process with its text and a 0–100% slider; add one; × deletes it from every day.
- **Reordering:** a Stint's tasks, a routine's tasks and the processes are dragged by the grip in their left margin (shown on hover; always on touch; 20px wide, so it's easy to grab). A routine's new order applies to that day and the following ones; the processes have one order on every day.
- Events and sessions with notes show a small notes mark on their row.

### Routines
- Created in a day with `/routine · daily|weekly|monthly`, from a routine row's popup ("Add a task"), or by dropping a task onto a routine row. That day is the first copy, and it sets the weekday (weekly) or day of the month (monthly; clamped in short months).
- Copies are generated for every month the user views.
- **Grouped in the day:** a day shows its routine copies as one row per repeat, at the top, in this order: `Monthly routine`, `Weekly routine`, `Daily routine`, each with its count (`3/5`). The row is marked finished (struck through) only when all its tasks are. Clicking it lists the tasks in a popup.
- Editing a copy's text or project applies to that copy and all later ones (earlier copies keep their history).
- Deleting a copy (Clear, Cut, Backspace) removes only that day; it isn't regenerated.
- Changing a copy's repeat restarts the routine from that day with the new repeat.
- **Stop repeating** (right-click): keeps this copy and earlier ones, removes later ones.
- Dragging a copy to another day keeps it linked to its original date.

### Processes
- Created in a day with `/process`, or from a processes row's popup. That day is its start. A percentage at the end sets its progress: `Move flat 10%` (placeholder: `Process 10%`).
- A day shows its processes as one `Processes` row (after the routines), with `done/total`. The popup has each process's text and a 0–100% slider.
- Shown on every day from its start until the day it's set to 100% on: it stays on that day (at 100%, counted as done) and stops carrying over to the next days. While open it shows up to today, not on future days (except its own start day). Moving it back below 100% reopens it.
- **Moving:** drag a process by its grip out of the popup (from any day) onto another day; the popup hides while dragging. History isn't rewritten: it stays active through today, is **paused from tomorrow**, and comes back on the target day with the same progress. Dropped on today, a paused or moved process resumes. A process that hasn't started yet just changes its start day. Finished processes and past days can't be targets. Days outside the viewed month aren't targets.
- **Pausing:** the pause button on a process sets it aside from today; play resumes it from today. Paused processes are listed under **Paused** below the active ones and don't count in `done/total` (a day with only paused ones reads `Processes · paused`). Like open processes, they show up to today, not on future days.
- Progress is one value (no per-day history). Deleting a process removes it from every day.

### Weekly / monthly cells
- **Week names:** a weekly cell is named by when it is, not by a week number: **This week**, **Last week**, **Next week**, otherwise its dates (`Nov 2 – 8`, `Oct 26 – Nov 1`). The ISO week number is in the tooltip. Same naming in the mobile week view and in popups (`This week · Notes`).

Each holds three small labeled sections, stacked:
- **Goals:** checkable, with a distinct visual design so they stand out from regular items.
- **Notes:** plain text.
- **Backlog:** tasks.

## Projects
- Projects are represented by **colors**, shown as a small **color dot** on the row.
- They can be assigned to anything: tasks, sessions, notes, goals, events, backlog items, routines, processes, and the tasks inside a Stint.
- **One project per item.**
- **Colors:** a fixed palette defined in OKLCH, with consistent lightness and chroma, so every color has the same visual weight.
- **Assigning:** three ways, all opening the same project list:
  - typing `#` while writing a row (like `/` for types)
  - right-click → "Project…" on an existing item
  - **clicking the color dot**, on a row or inside a details popup. Rows and popup lines without a project show an empty dot on hover; the event and Stint popups show a "Project" line (dot + name, or "Add project").
- They're created directly in the calendar, with no separate projects page:
  1. The user chooses to assign an item to a project.
  2. A small list of existing projects appears, with a **Create project** button.
  3. Create project: the user types the name in an input field and picks a color right there. The new project is assigned immediately.
- **Editing:** projects are renamed, recolored, and deleted straight from that same list, in a very minimal but clear way. There's no settings page for them.
- **Deleting:** the project's items stay. Each one keeps a **grey dot** labeled `~deleted-<projectname>`, which the user can remove from the item.
- **Details:**
  - `#` opens the list when typed at the start of a row or after a space; `Escape` closes it and puts the typed `#text` back as plain text.
  - The list has a search field. Hovering a project shows a pencil to rename / recolor / delete it.
  - "Remove project" appears when the item has one (including a deleted one).

## Interactions

### Creating items
- An empty row works like a spreadsheet cell: the **first click only selects it** (outlined). Then:
  - **typing** (or pasting) starts writing straight away: a **task**, or an event if it starts with a time;
  - a **second click** or `Enter` opens the row with the **type menu** under it: Task, Note, Event, Routine (daily / weekly / monthly), Process, each with an icon. Pick with a click, or `↑` `↓` + `Enter`;
  - `Escape` or clicking elsewhere deselects.
- On phones, the first tap selects and the second opens the row (and the keyboard).
- **Any row can be written in**, and what's written stays in that row, with empty rows around it. Nothing shifts up when something above is removed. Events and Stints are **not** re-sorted by time; a new Stint takes the day's first free row.
- `Enter` writes in the row below; if it's taken, it and the rows right under it move down.
- Dragging works the same way: drop on any row, empty or not.
- The rows opened by `Enter` while writing skip the menu; typing `/` opens the same menu.
- Weekly / monthly sections select the same way; their second click or `Enter` opens the row with no menu.
- Typing `#` opens the project list (see Projects).
- **Inline links:** in any row with text, the user can select part of the text and attach a link to it. This applies to every type, not only events.
  - Selecting text opens the text menu under it (see **Text menu**); its Link entry, or `⌘K`, opens a link field. An existing link can be edited or removed the same way.
  - Pasting a URL over selected text links it; typing a URL turns it into a link automatically.
  - Stored as markdown-style text (`Call [Jon](https://…)`).
- **Events: typed or picked.** Power users type everything in the row; everyone else picks the time in a popup.
  - **Typing:** a time at the start of a row turns it into an event:
    - a start time alone: `5pm Call Jon` = 17:00–17:30 (default length **30 min**);
    - a start time and a length: `5pm 1h Call Jon`, `17:00 45m Standup`, `9:30am 1.5h …`, `2pm 90min …`, `5pm 1h30 …`;
    - a range, as before: `5-6pm …`, `14:00-15:30 …`.
    - A start time needs am/pm or a colon (`5pm`, `17:00`), so `5 things to buy` stays a task.
  - **Event popup:** opens under the row as soon as `/event` is picked, or as soon as a typed time is recognized. It has a **title field** (focused first when Event was picked; it mirrors the row), a **start list** (15-minute steps, in the Settings time format), an **end list** (15-minute steps after the start, up to 23:59, for longer events) with the length beside it, **length chips** (15m, 30m, 45m, 1h, 1.5h, 2h) as shortcuts, and a **meeting link** field. Changing the start keeps the length. Picking a time rewrites the time at the start of the row (as start + length: `17:00 30m …`), so the row and the popup always match. Picking a length with no start uses the next quarter hour. When the time was **typed** in the row, the popup leaves out the time fields (title and link only); times picked in the popup keep them shown.
  - Keys: `Tab` moves from the row into the popup; `Enter` saves (in the row or the link field); `Escape` saves and closes.
  - A URL at the end of an event row also becomes its join link: `14:00-15:00 Call with Jon https://meet.google.com/abc` (it wins over the link field).
  - An event without a time is saved as a task.
  - An event is edited in its details popup (title, time, link, notes).
- **Weekly / monthly sections:** the type is fixed by the section (Goals → goal, Notes → note, Backlog → task). No `/` picker or event shortcut there.
- **Long text:** while a row is being edited it wraps and grows downward over the rows below (like a spreadsheet cell), as wide as its column; nothing shifts. Not editing, it's one line cut off with `…`.
- **In popups** (Stint tasks, routine tasks, processes, and their add line) long text always wraps, so it reads in full without clicking; a popup taller than the screen scrolls.
- **Text menu** (mouse / keyboard): our own short menu instead of the browser's: **Cut, Copy, Paste, Delete** (the selected text), **Select all, Link**. Opens on a right-click anywhere on the text being edited, and under selected text as soon as it's selected. In every text field; Link where text can hold links (rows, notes, popup task / routine / process lines, event titles), not in names, add lines or time / link fields. A popup line that has a row menu (Make a Stint, Clear) shows that one until its text is being edited. Touch keeps the system menu.
- **Links** in notes and popup fields work as in rows: select, then `⌘K` or right-click → Link.
- **Editing keys:** `Enter` saves and opens a new row below; `Escape` or clicking away saves and closes; `Backspace` on an empty row deletes it and moves to the row above. A row whose text is cleared is deleted.
- **Clicking:** a task or goal row opens it for editing; a note, event, Stint, routine row or processes row opens its details popup; a checkbox toggles it; a link opens in a new tab without editing the row.

### Ordering & moving
- **Time-bound items** (events, Stints) sort themselves by time by default. The user can still drag them elsewhere.
- **Drag & drop:** anything can be dragged anywhere on the visible calendar (within a day, between days, into the weekly or monthly cells).
  - **Into a row:** a task dropped onto a Stint joins the session's tasks; onto a routine row, it joins that routine from that day on; onto a processes row, it becomes a process at 0% starting that day. The target row is outlined while the task is over it. Routine and processes rows themselves aren't draggable.
  - **Grip:** item rows show the same grip as the popups' lines, in a 20px area at their left edge; on hover the row's content slides right to make room (always on touch). It signals the drag; the rest of the row still drags too. Routine and processes rows have none.
  - The row moves live while dragging, leaving a faded placeholder where it will land: above or below the row under the pointer, depending on which half the pointer is over.
  - A drop where the item can't go (a session onto a weekly cell) puts it back where it started.
- **Finished goes to the bottom:** in every list (days, weekly / monthly sections, popup lists), done tasks and goals, processes at 100% and finished routine / processes rows are shown below the rest. In days and sections they move among the rows in use (empty rows stay where they are). It's display only: unchecking puts one back where it was.
- **No time sorting:** events and Stints stay in the row they're in, whatever their time.
- **Right-click menu on any row:** copy, cut, paste, clear. Since a month fills the whole screen, cut/paste is how items move to places outside the current view (e.g. another month).
- **Right-click menu on popup lines** (a Stint's tasks, a routine's tasks, processes, computers only): **Make a Stint** (not on a Stint's own tasks), then **Clear**, which does what the line's × does: a Stint's task leaves it; a routine's task leaves the routine from that day on (earlier days keep it); a process is deleted from every day.

### Copy / cut / paste
- **Make a routine** (Daily / Weekly / Monthly) and **Make a process** (right-click, or long-press on touch) on a task: in a day, the same as dragging it onto those rows. A weekly / monthly **backlog** task leaves the backlog and starts today if that week / month is the current one, else on its first day.
- **Make a Stint** (right-click, computers only) on a task row, or on a routine task or process line in its popup:
  - **Nothing running:** the start overlay opens, named after it. A **task becomes the Stint** once started (it's removed; today's takes its row; the project carries over). Closing the overlay changes nothing. A routine task or process stays as it is. A Stint discarded (under a minute) brings its task back.
  - **A Stint running:** the entry reads **Add to current Stint**. A task moves into its tasks; a routine task or process stays, and a task with its name is added to the Stint.
- **Right-click menu:** Copy, Cut, Paste, Clear, Project…, and "Stop repeating" on routine copies. On an empty row: Paste.
- Cut removes the row right away; it can then be pasted anywhere, including another month.
- Pasted rows go below the row that was right-clicked, or at the end of the list when pasted into an empty row.
- **Types adapt to where they land** (paste and drag): a goal in a day becomes a task. In weekly / monthly sections, items become goals, notes, or tasks depending on the section. Stints can't go into weekly / monthly cells.
- Copying a routine copy pastes a plain task (only the rule creates routine copies). Cutting one moves it and keeps it a routine copy.

### Keyboard
- `Cmd+C` / `Cmd+X` on a row being edited, with no text selected: copy / cut the whole row. With text selected, they copy / cut the text as usual.
- `Cmd+V` in an empty row, right after copying a row: pastes the row itself. Any other clipboard content pastes as text.
- `Enter`: create a new row below.
- `Backspace` on an empty row: delete it.

### Stint flow
1. The user clicks the navbar "Start a Stint" button, or presses `⌘K` (Mac) / `Ctrl+K` (Windows). The button shows the shortcut. (Inside a row being edited, `⌘K` still adds a link.)
   - A soft light overlay covers the calendar, with one large field centered on screen: the Stint logomark, the duration input (7-segment font), a **Min / Hr** switch, a **No timecap** toggle, and Start.
   - The input is focused right away. Keyboard: type the number, `M` / `H` switch the unit (so `90m` or `1.5h` can be typed straight through), `N` toggles no timecap, `Enter` starts, `Esc` or a click outside closes.
   - Duration: 1 min to 10 hours; hours accept one decimal. Typing a number turns no timecap back off.
   - **Name (optional):** a line under the bar, "What's this Stint for? (optional)", up to 80 characters. `Tab` from the duration goes straight to it; `Enter` there starts too (or jumps back to the duration if none is typed yet). The fast path (`⌘K` → `25` → `Enter`) is unchanged.
   - The name can be added, changed or cleared later in the session's popup (a title field at the top, "Name this Stint"). It shows on the session's row after its duration (in place of the start time), in the time's-up overlay (its own line, between "Time's up" and "25 min focused") and in the time's-up notification title ("Time's up · Pitch deck"). Not in the navbar counter or the tab title: those stay a timer. Unnamed sessions look as before.
   - **No timecap:** the session has no limit. The counter counts up (focused time) instead of down, and there's no time's up: the user stops it when done.
2. The session starts:
   - An `active` session row appears in today's cell, placed by time.
   - The counter runs in the navbar and in the tab title (`24:13 · Stint`).
   - The session runs in the tab: keep Stint open in a tab while it runs. It's synced, so the user's other devices show it too.
   - **Closing the tab asks first.** The time's-up alarm only rings in an open tab, so closing the last Stint tab while a Stint with a timecap counts down shows the browser's own "Leave site?" dialog (its wording can't be changed). Browsers fire the same event for closing and reloading, so Stint skips it when it can tell nothing is lost: a **keyboard reload** (⌘R, ⇧⌘R, Ctrl+R, F5: the page comes straight back and still rings) or **another Stint tab open** in the same browser (that one rings). The browser's reload button (↻) can't be detected, so it still asks ("Reload site?"). Never while paused, after time's up, without a timecap, or on phones. Browsers only show it once the tab has been clicked at least once. Code: `lib/leaveWarning.ts`.
3. While it runs, the user can pause, resume, or stop early. A session stopped early is saved as `finished` with the time actually worked.
   - The duration shown on a session is focused time: pauses aren't counted.
   - A session stopped under 1 minute is discarded (no row is kept). During that first minute the stop button reads **Discard** (× icon) instead of Stop, so it's clear nothing will be saved.
   - A running session survives a page refresh.
4. **When the counter reaches zero** (sessions with a timecap only):
   - A soft notification sound plays.
   - A desktop notification ("Time's up · Your 25 min Stint is over.") fires every time, even when Stint is in front: this moment must not be missed, so it's fine to alert from several places at once. No buttons; clicking it brings Stint forward. It stays until dismissed where the OS allows, and closes itself once the user responds in the app. Each time's up is its own notification (one tag per time's up): an extended Stint alerts again when the extra time runs out (a reused tag made browsers / macOS treat it as a silent update).
   - **Never late, never lost to another device:** besides the exact-time timer, the app checks every second and whenever the page comes back (wake from sleep, refocus, unfrozen tab), since timers stop while a Mac sleeps and throttled tabs skip them. Time's up is worked out by each device from the session (start + pauses + duration) and is not saved: a device that was behind (asleep phone, frozen tab) can no longer write an old time's up over a newer extend. Only a closed or discarded tab can't alert (see the open question on push).
   - Permission is asked on the first Start click. If it's denied or the OS hides it (Do Not Disturb, Focus), the sound, tab title and favicon still alert the user.
   - The browser tab is highlighted and its title text changes.
   - The app waits for the user to respond. The user can **extend** the session or **confirm** it's finished (Done).
   - **Time's-up overlay:** the same full-screen overlay as the start, in amber: pulsing dot, `0:00`, "Time's up · 25 min focused", an extend field (focused) and Done. Enter = Done when the field is empty, or extends by what's typed. Clicking outside doesn't close it; `Esc` hides it, leaving Done + extend in the navbar, and `⌘K` / `Ctrl+K` brings it back.
   - Extend: type any duration and press Enter: `20` / `20m` = minutes, `1h` / `1.5h` = hours (up to 10 h). Also available next to Done in the navbar.
   - Time spent waiting after time's up isn't counted: extending continues from the moment the counter hit zero.
5. Only once the user confirms is the row marked `finished`. Its end time is the moment the counter hit zero, not when the user clicked Done.
6. **Correcting a finished Stint:** its popup lets the user change the **focused time** and the **start** / **end** times (a Stint often runs on after the work stopped). Type and press Enter: `45m`, `1h30`, `1.5h`, `90` (minutes) for the length; `17:00`, `5pm` for a time.
   - A new focused time moves the end; a new start or end changes the focused time. Pauses are kept.
   - An end before the start means past midnight. Edits that would end in the future or make an absurdly long Stint (over 16 h) are refused: the old value comes back.
   - The row doesn't move. A running Stint's times can't be edited.

## Settings
Opened from the navbar menu → **Settings**: one small dialog. Saved in the browser; signed in, they sync to the account (`user_settings`), so every device gets the same ones. Last write wins.

| Setting | Options | Behavior |
|---|---|---|
| **Time format** | 12h / **24h** (default) | Event and session times: `14:30` or `2:30pm`. 12h ranges are compact: `9–10:30am`, `11am–1pm`. Editing an event shows its time the same way. Typing accepts both in either mode: `14:00-15:00`, `2-3pm` (the start takes the end's am/pm when it fits: `11-1pm` = 11am–1pm), `11am-1pm`. A time without am/pm is read as 24h (`5-5:30` = 5am). |
| **Week starts on** | **Monday** (default) / Sunday | The month grid, the mobile week and its swipe. The weekly cell's goals / notes / backlog stay attached to the same week whichever day it starts on (they're keyed by the Monday inside the week). Week numbers (ISO) only show in tooltips. |
| **Notify me when time's up** | on (default) / off | The time's-up desktop notification. Turning it on asks the browser if it hasn't been asked yet. If the browser blocked it (the user refused before), the setting shows how to allow it in the site settings. **Reminder:** while it's on but the browser doesn't allow it, an amber dot shows on the navbar menu and "Notifications off" next to Settings, until it's allowed or turned off. |
| **Danger zone: Delete account** | signed in only | Deletes the account and everything synced to it (calendar, projects, routines, settings). Confirm by typing `DELETE`. Then back to the sign-in screen on this device (its copy of "My calendar" is cleared). Function: `supabase/functions/delete-account`. |

Below the settings: links to the **Privacy Policy** and **Terms of Use** (new tab).

## Public pages
`/guide`, `/privacy` and `/terms`: static pages, no sign-in needed (`prototype/site`, each built as its own page; the app's entry renders them too if a host sends those paths to it).

- **Homepage** (`site/Home.tsx`, `/homepage`): what Stint is, features, "Open Stint" (→ `/`), and Privacy / Terms / contact in the footer (Google reviews this page for sign-in). The sign-in screen's logo links to it. Link previews (title, description, `public/og-image.png`) are set in each page's `<head>`.
- **Guide** (`site/Guide.tsx`): 1. **The basics**: 8 short cards (typing in a day, `/`, events, projects, Stint, time's up, moving, sync). 2. **If something's not working**: collapsible answers (notifications, contact). Linked from the navbar (Guide). **Keep it true:** when a basic behavior changes, update its card.
- **Privacy / Terms** (`site/Legal.tsx`): linked from the sign-in screen ("By continuing, you agree to…"), the navbar menu and Settings. Run by Ahmed Amir Azouzi as an individual, Tunisian law, contact hello@azouzi.design, free for now. **Keep them true:** adding analytics, payments, a new provider or new data means updating these pages (and their date).

## Tech stack

| Concern | Choice | Notes |
|---|---|---|
| App | React + TypeScript + Vite | Single-page app; no SSR needed |
| Styling | Tailwind CSS v4, `@/index.css` tokens, `cn()` (clsx + tailwind-merge), cva | The project palette is defined in OKLCH |
| Fonts / icons | Geist, dseg (7-segment timer), pixelarticons via svgr | |
| State + persistence | Zustand + `persist` middleware → IndexedDB (`lib/storage.ts`; settings stay in localStorage) | localStorage holds only ~5 MB, which years of items would outgrow. |
| Row text editing | TipTap | Minimal: single line, text + links only. **Only the row being edited mounts an editor**; every other row renders static text. The Link extension handles inline links (non-inclusive, so typing after a link doesn't extend it). The `/` picker and link popover are small custom components anchored with radix Popover; TipTap's Suggestion utility is still an option for `#` (which, unlike `/`, can appear mid-text). |
| Drag & drop | dnd-kit (core + sortable) | Drag across days, the weekly and monthly cells, and within a day; auto-scrolls inside scrollable cells |
| Menus / popovers | radix-ui | Context menu (copy / cut / paste / clear), the start overlay (Dialog), the project popover, the navbar menu (with the calendar switcher) |
| Dates | date-fns | Month grid (weeks start Monday or Sunday, per Settings), mobile week navigation, timeframe math, routine repeats |
| Backend | Supabase (dev project): Postgres + row level security + realtime, email-code sign-in. Sign-in emails go through Resend's SMTP (sender `noreply@stint.now`, domain verified on Cloudflare DNS, Ireland region, no open/click tracking): Supabase's built-in sender is capped at ~2 emails/hour for the whole project. Resend's free plan allows 100 emails/day, 3,000/month; past that, switch provider or pay. | Schema in `/supabase/migrations`, shared with the real product. Signed-in users' "My calendar" and settings sync across their devices; last write wins per row. Kept cheap at scale: apps fetch only rows changed since they last synced (a bookmark saved with the calendar; everything again after 30 days away), removed rows become tombstones (`removed_at`, purged nightly after 90 days) so realtime only listens to this user's inserts/updates (DELETE events can't be filtered by user), and unsaved changes survive a reload. Edge function: `delete-account`. |

**No library needed:**
- **Timer:** calculated from the start timestamp, so it stays accurate while the tab is in the background.
- **End-of-session alert:** Web Audio / a short sound file, `document.title`, a favicon swap, and the Notifications API (`new Notification`, no service worker or server needed while the tab is open).
- **Mobile week swipe:** CSS scroll-snap.
- **Event shortcut (`5pm 1h …`, `5:00-5:30 …`):** a regex (`lib/parse.ts`).
- **Routine repeats:** computed with date-fns.

## Tentative: linking sessions to tasks
**Status:** placeholder idea. The real design is still open.

Any task checked off while a session is `active` gets attributed to that session automatically. The finished session row then shows it, e.g. `50 min · 3 tasks`, and expanding the row lists those tasks. This needs no extra setup from the user.

## Parked: desktop timer
The first version ships **web only**. A desktop timer for Mac and Windows (a small always-on-top window in a Tauri shell) was built and worked (desktop 0.2.3), then removed to focus on the web app. It may come back, rebuilt properly on the real product.

- Last working code: git tag `desktop-parked`. What was learned, and what to keep in place so it can plug back in: `docs/desktop-parked.md`.
- Still open for when it returns: code signing to remove the first-launch warnings (Apple $99/year, a Windows certificate).

## Open questions
- How should Stints and tasks be linked? (The tentative version above is a stand-in.)
- Server push for time's up? Today the alert needs an open, living tab: if the browser discards or freezes it (Chrome Memory / Energy Saver), or the last tab is closed, nothing fires. Web Push (a service worker + a scheduled Supabase job sending at the end time) would alert even then, at near-zero cost.
