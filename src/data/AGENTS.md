# src/data

The data layer for the main app: the v2 item model, mock fixtures, two small stores and the read hooks screens use. Governing spec: [0004](../../docs/specs/0004-v2-item-model-fixtures.md). Phase 1 runs on fixtures and nothing persists.

## Rules

- Screens and `src/ui/` import only from `@/data` (hooks, types, pure helpers). Never `data-store` or `session-store`; ESLint blocks it in `src/features/` and `src/ui/`.
- `types.ts` is the item model: a discriminated union on `type`, all fields `readonly`. Switches over `Item['type']` or `Placement['kind']` end in a `never` check.
- Selection logic is pure (`selectors.ts`, `routines.ts`, `processes.ts`, `stint.ts`, `events.ts`, `repeat.ts`, `tasks.ts`, `reminders.ts`, `notes.ts`, `projects.ts`). Each hook wraps its selector in `useMemo` over stable store slices; never build a new array inside a Zustand selector.
- Store updates replace arrays and objects, never mutate. Builders and selectors never mutate their input.
- Writes are actions in `actions.ts`. `createItem` adds one item in memory (builder and order rule are pure, in `create.ts`, spec [0009](../../docs/specs/0009-create-menu-grid/index.md)); `updateEvent`, `updateStint`, `addStintTask`, `updateTask`, `updateProcess`, `updateReminder` and `updateNote` change and add; `createProject`, `updateProject` and `deleteProject` write projects (names are cleaned and cut to `PROJECT_NAME_MAX` in `projects.ts`); `startStint`, `pauseStint`, `resumeStint`, `extendStint`, `stopStint` and `finishTimeUp` run the live Stint; `setRoutineDone`, `updateRoutine`, `stopRoutineAfter` and `removeRoutineDay` write routines; `deleteItem` removes (a Stint takes its tasks with it, and a running or paused one stays). A finished Stint with 0 focused minutes is valid: planned or not yet logged.
- Moving is pure rules in `move.ts` (`applyMove`, types and `moveErrorMessage` in `move-types.ts`) and the clipboard in `clipboard.ts` (copy, cut, paste, clear, `itemMenuState`); both return a `Result` and the actions in `actions.ts` apply it. Routine copies, repeating series and processes move by their own rules (spec [0015](../../docs/specs/0015-move-resize-grid/index.md)).
- A Stint is one `stint` item plus at most one clock in the session store; live focused time is derived with `focusedMinutes`, never stored. Time's up is derived too (`stintPhase`), focused time stops at the timecap, and a Stint never crosses midnight (spec [0013](../../docs/specs/0013-stint-bar/index.md)).
- A repeating event is one stored item with `repeat`; its copies (id `<eventId>:<date>`, so a stored event id never holds a `:`) are derived when reading (`events.ts`, spec [0010](../../docs/specs/0010-popup-shell-event-popup/index.md)). Writes go to the series. Events and routines share `isRepeatDay` (`repeat.ts`).
- A routine is a rule; its copies (id `<ruleId>:<date>`) are generated when reading, and one is stored once it is checked off (`routines.ts`). An edit applies from the opened copy on: from a later copy the rule splits, and the earlier part takes the id `<ruleId>~<startDate>` (spec [0012](../../docs/specs/0012-tasks-routines-processes-reminders/index.md)).
- The session store also holds the signed in `user` (the fixture user in Phase 1); screens read it with `useUser`.

## Fixtures

- `fixtures/build-fixtures.ts`: `buildFixtures(now, options)` is pure (no clock, no random); ids are deterministic. `boot.ts` is the one place the real clock is read.
- `fixtures/scenarios.ts`: named scenarios (empty, busy, overlap, `notesArchive` and more) for stories. In a story use `loaders: [fixtureLoader(scenario)]` from `story-fixture.ts` (fixed `STORY_NOW`).
- `fixtures/check-fixture.ts`: `checkFixture` returns a list of invariant problems; the unit tests run it over edge dates.
- Unit tests run with `TZ=Europe/Paris` (set in `vite.config.ts`) so clock change dates really test something.

_Drafted by /sync from the introducing change, worth a quick human pass._
