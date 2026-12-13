# 0004. v2 item model and mock data fixtures

**Date**: 2026-12-13
**Status**: Accepted
**Amended by**: [0006](0006-week-time-grid/index.md): a time (`startMin`) is now required on every item placed on a day; `null` only in the Plan panel or inside a Stint.

## Summary

Every Phase 1 screen needs the same believable data, so this spec fixes the shape of a Stint item first: eight item types (event, Stint, task, note, routine, process, reminder, goal), where each one lives, how time and repeats are stored, and how a running Stint is split between the item and its clock. Then it defines a pure builder, `buildFixtures(now)`, that returns a week, a month, five projects and named scenarios (empty, busy, overlapping days) relative to today, so the screens look right on any day. A small in memory data store with read hooks serves them, so the wiring phases later swap the source without touching a screen.

## Context

Spec 0001 decides that screens read data only through hooks in `src/data/` and that Phase 1 loads fixtures behind them, but it does not say what an item looks like. The MVP's `prototype/types.ts` is the nearest model, but it was built for a day list: times are `'HH:mm'` strings, containers are loose strings (`day:2026-11-12`), a Stint stores ISO instants, and there is no Reminder type. The v2 design is a time grid, so items need a position on a day, and the heart on every popup is the project assignment, not a favorite.

Features 9 to 22 all render these items, and feature 27 later decides the saved format. If the shape is invented inside the first screen that needs it, each later feature either patches it or forks it. The shape has to be written down once, small enough to change when feature 27 lands, and exact enough that fixtures, hooks and screens agree.

Workspace: single repo, app code in `src/data/` and `src/lib/`. Platform: web. Build approach: Facade (mock data first, wiring later), set in `AGENTS.md`.

## Requirements

**User stories**:
- As the person building a Phase 1 screen, I want one typed item model and a store with read hooks, so I render real looking data without inventing fields.
- As the designer reviewing a screen, I want empty, busy and overlapping days on demand, so I can check the hard cases without hand editing data.
- As a developer on a later phase, I want screens to read only hooks, so swapping fixtures for saved data changes no screen.

**Acceptance criteria** (the contract, each independently checkable):
- **AC-1**: `src/data/types.ts` exports `Item`, a discriminated union (on `type`) of `event`, `stint`, `task`, `note`, `routine`, `process`, `reminder` and `goal`, plus `Placement`, `Project`, `RoutineRule`, `StintClock` and `RichText`, with the fields in *Data model* below. All fields are `readonly`. A `switch` over `Item['type']` or `Placement['kind']` that misses a case fails `tsc -b` through a `never` check.
- **AC-2**: `buildFixtures(now: Date, options?)` is pure: the same `now` and options give deeply equal output, and it reads no clock, no random number and no global. Ids are deterministic strings derived from position in the build, so two calls give identical ids.
- **AC-3**: For any `now`, the default fixture contains: five projects (colors from five different `colorKey`s, one with `deleted: true`); at least one item of every type; items for every project plus at least one item whose project is the deleted one; every day from the first day of the previous month to the last day of the next month either has items or is listed in the fixture's `emptyDays`; in the week of `now` one empty day (empty as judged on `selectItemsInRange` output, so the builder adds it to every daily rule's `skip` and starts open processes after it), one busy day (8 or more items on the day) and one overlap day (three or more events or Stints whose times overlap, plus an event and a reminder starting at the same minute); the empty, busy and overlap days never fall on `now`'s date, which holds the running Stint; in the month of `now` one day with 6 or more items (to show `+N items`); plan items for the week and month of `now` (goals, notes, backlog); and one Stint with tasks. A unit test runs these count checks over the same `now` values as AC-7.
- **AC-4**: `routineCopies(rule, items, from, to)` returns one copy per scheduled date in the range: `daily` every day, `weekly` on the weekday of `startDate`, `monthly` on the day of the month of `startDate` clamped to the month's last day. No copy falls before `startDate`, after `endDate` (inclusive) or on a `skip` date. A stored routine item with the same `ruleId` and `ruleDate` replaces the generated copy (this is how done, moved or edited copies persist). Generated copies get the id `<ruleId>:<ruleDate>` and `done: false`; `placement`, `projectId`, `startMin`, `repeat` and `text` come from the rule, and `order` is 1000 (ties broken by `ruleId`). A stored override keeps the same `<ruleId>:<ruleDate>` id and is filtered by its own placement date (so a moved copy shows on its new day), and a `skip` date wins over a stored override.
- **AC-5**: `isProcessShownOn(process, date, today)` is true on the start day (its placement date) always; on later days from the start day through `doneOn` (inclusive) when it is done, or through `today` when it is open; and false on a day inside a `pauses` range (`from` inclusive, `to` exclusive, `to: null` meaning until resumed), after `doneOn`, and on days after `today` other than its start day.
- **AC-6**: A Stint is one `stint` item plus at most one `StintClock`. The default fixture has exactly one `running` Stint placed on today with `endMin: null` and a clock; `options.stint` of `'paused'` gives the same Stint `paused` with `pausedAt` set, and `'none'` removes the running Stint and the clock. Every `finished` Stint has `endMin` set and `focusedMin` between 1 and `endMin - startMin`. `focusedMinutes(clock, now)` derives live focused minutes from the clock only (start, paused total, paused since), never from a stored value, does not count time while paused, rounds down and never returns less than 0. A running or paused Stint stores `focusedMin: 0` (the field only means something once `finished`). The fixture clock has `plannedMin: 50` and `timeUpAt: null`. A pure `liveEndMin(item, clock, now)` gives the minute a running or paused block is drawn to (the current minute of `now`, capped at 1440). In the fixture, `startedAt` is `now` minus 25 real minutes, and the paused variant has elapsed time of at least `pausedMs` plus 1 minute (`pausedMs` is 3 minutes), so focused time is never negative even at midnight.
- **AC-7**: `checkFixture(fixture)` returns a list of problems (empty when valid) and enforces the invariants in *Key invariants*. A unit test runs `buildFixtures` and `checkFixture` for these `now` values and expects no problems: 2026-12-13 12:00, 2026-01-01 00:00, 2026-12-31 23:59, 2028-02-29 09:30, 2026-03-29 02:30 and 2026-10-25 02:30 (European clock changes), and a Monday and a Sunday. The unit test project runs with `TZ=Europe/Paris`, so the clock change dates really test something.
- **AC-8**: `src/data/` provides a data store (items, rules, projects) and a session store (the clock and `today`), both loaded from `buildFixtures(new Date())` at start, a `loadFixture(fixture, now)` store action (for stories and tests), and these hooks: `useItemsInRange(from, to)`, `useItem(id)`, `useProjects()`, `useProject(id)`, `useStint()`, `usePlanItems(scope, key)`, `useStintTasks(stintId)` and `useNotes()`. `useItemsInRange` returns a map from each `DateKey` in the range to that day's items: stored day items, generated routine copies, and processes shown on that day (a carried over process appears on every day it shows). Each day sorts by `startMin` (untimed first), then processes by `rank` (missing ranks last, then start date), then `order`, then `id`. `useItem` also resolves `<ruleId>:<ruleDate>` ids through the rule. `today` lives in the session store, set from the fixture's `now` and advanced by a midnight timer at the app edge; hooks read it from there, and `loadFixture` sets it, so stories control it. Selection logic lives in pure functions (`selectItemsInRange(state, from, to, today)` and one per hook) that return new values and are unit tested. Each hook wraps its selector in `useMemo` over the stable store slices (never a selector that builds a new array inside Zustand), so a hook returns the same reference when the data it reads did not change (tested with `renderHook`). A clock change never re renders a component that only uses `useItemsInRange`. Screens import hooks, never a store.
- **AC-9**: `src/data/fixtures/scenarios.ts` exports named scenarios for stories, each a function `(now: Date) => Fixture` (stories pass a fixed date so they render the same every time): `emptyWeek`, `busyDay`, `overlapDay`, `fullMonth`, `runningStint`, `pausedStint`, `noProjects`. Each passes `checkFixture`.
- **AC-10**: `RichText` is a TipTap JSON document (`JSONContent`, imported as a type only, so no editor code loads). `richText(...paragraphs)` builds one, `richTextToPlain(doc)` returns its text with paragraphs joined by a space, and `firstSentence(doc)` returns the text up to and including the first `.`, `!` or `?` (or the whole text), for single line rows. `richTextToPlain` joins paragraphs and list items with a space and turns line breaks into spaces. A null or empty document gives an empty string.
- **AC-11**: No builder or selector mutates its input (a test freezes the inputs deeply and runs them). Updating the store replaces arrays and objects instead of changing them.
- **AC-12**: Fixture content is invented and generic (no real names, emails or links beyond `https://example.com/...`), and nothing in `src/data/` reads or writes the prototype's storage or any browser storage. The app boots on the fixtures with no `.env.local` (the screens that show them arrive from feature 9).

## Options considered

### Option 1: Typed model with placement union, rule plus copies, clock split (chosen)

One `Item` union with a typed `placement`, local date plus minutes for time, routines as a rule with generated copies, a Stint as an item plus a separate clock, fixtures built from `now` by a pure function.

**Pros**:
- Matches the v2 grid (items at a time, tasks as start only rows) and the MVP behavior already specified.
- No timezone or clock change bugs for planned items, because planned time is wall clock.
- A ticking timer cannot redraw the grid.
- Fixtures stay fresh and testable.

**Cons**:
- Routine copies need a merge step (stored override over generated copy).
- A Stint that runs past midnight needs a rule later (see Follow up).

### Option 2: Keep the prototype's types and string containers

Copy `prototype/types.ts` and add `reminder`.

**Pros**:
- Fastest to start, and proven in the MVP.

**Cons**:
- `'HH:mm'` strings and untyped container strings are the parts that hurt in a time grid.
- Feature 27 would still have to redesign them.
- The main app would import prototype shapes it is meant to leave behind.

### Option 3: ISO instants and stored occurrences

Every item has `startsAt` and `endsAt` instants, and every routine copy is a real stored item.

**Pros**:
- One time format and no generation step.

**Cons**:
- Planned events shift with clock changes and travel.
- Editing "all later copies" and "stop repeating" need bookkeeping the rule model gives for free.

## Decision

**Chosen option**: Option 1: Typed model with placement union, rule plus copies, clock split.

Build the v2 item model in `src/data/types.ts`, a pure `buildFixtures(now, options)` with named scenarios, and an in memory data store plus session store behind read hooks.

**Implementation skills**: `vitest` (`antfu/skills`, `.claude/skills/vitest/`) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.claude/skills/vercel-react-best-practices/`)

## Rationale

Spec 0001 requires that screens survive the swap from fixtures to saved data, so the item shape must be the contract, not an accident of the first screen. Wall clock time is what a planning calendar needs: you plan "5pm" and it stays 5pm, which local date plus minutes gives with no timezone math, and it is what the prototype already did in text form. Keeping the clock out of the item follows spec 0001's rule that a ticking timer must not redraw the grid. The rule plus copies model keeps the MVP's routine behavior (edit all later, stop repeating, skip a day) without a copy per day.

You chose the heart as project assignment, so there is deliberately no favorite field. Goals stay a separate type because the Plan panel (feature 22) uses them and they never sit on the grid.

## Feature design

**Data model**:

```ts
type DateKey = string          // 'yyyy-MM-dd', local date
type Minutes = number          // minutes since local midnight, 0..1439
type RichText = JSONContent    // TipTap JSON, type import only

type Placement =
  | { kind: 'day'; date: DateKey }
  | { kind: 'plan'; scope: 'week' | 'month'; key: string; section: 'goals' | 'notes' | 'backlog' }
      // week key = that week's Monday 'yyyy-MM-dd'; month key = 'yyyy-MM'
  | { kind: 'stint'; stintId: string }

interface BaseItem { id: string; order: number; projectId: string | null }
  // each type adds a `placement` narrowed to what its row below allows (day, plan goals, stint, ...),
  // so `tsc` checks the type table; `checkFixture` checks only what types cannot.
```

| Type | Own fields | Allowed placement |
|---|---|---|
| `event` | `title`, `startMin`, `endMin`, `link: string \| null`, `notes: RichText \| null` (repeat is owned by feature 14) | day |
| `stint` | `title: string \| null`, `startMin`, `endMin: Minutes \| null`, `focusedMin: number`, `status: 'running' \| 'paused' \| 'finished'`, `notes: RichText \| null` | day |
| `task` | `text`, `done`, `startMin: Minutes \| null` | day, plan (backlog), stint |
| `note` | `title`, `body: RichText`, `startMin: Minutes \| null` (null in plan) | day, plan (notes) |
| `routine` | `text`, `done`, `repeat: 'daily' \| 'weekly' \| 'monthly'`, `startMin: Minutes \| null`, `ruleId`, `ruleDate: DateKey` | day |
| `process` | `text`, `progress: 0..100`, `doneOn: DateKey \| null`, `pauses: readonly { from: DateKey; to: DateKey \| null }[]`, `rank: number \| null`, `startMin: Minutes \| null` | day (its start day) |
| `reminder` | `text`, `startMin` (required) | day |
| `goal` | `text`, `done` | plan (goals) |

```ts
interface Project { id: string; name: string; colorKey: ProjectColorKey; deleted: boolean }
  // ProjectColorKey = 'red'|'orange'|'yellow'|'green'|'teal'|'blue'|'violet'|'pink' (the tokens in src/index.css)

interface RoutineRule {
  id: string; text: string; repeat: 'daily' | 'weekly' | 'monthly'
  projectId: string | null; startDate: DateKey; endDate: DateKey | null
  startMin: Minutes | null; skip: readonly DateKey[]
}

interface StintClock {   // session store, at most one
  stintId: string; plannedMin: number | null     // null = no timecap
  startedAt: string                              // ISO instant
  pausedAt: string | null; pausedMs: number      // paused since, total paused so far
  timeUpAt: string | null                        // set when the countdown reached zero
}

interface Fixture { projects: readonly Project[]; items: readonly Item[]; rules: readonly RoutineRule[]; clock: StintClock | null }
```

Relationships: a Project has many Items (`projectId`, 1:N, a deleted project keeps its items and they show the grey `~deleted-<name>` dot); a RoutineRule has many routine Items (`ruleId`, 1:N, generated or stored); a Stint has many task Items (`placement.stintId`, 1:N); a Stint has zero or one StintClock (`stintId`, 1:0..1). Names and `colorKey` of projects are plain data; tint and dot colors come from the tokens by `colorKey`.

**State transitions**:
- Stint: `running` → `paused` → `running` (pause and resume) and `running` or `paused` → `finished` (stop). Only `finished` has `endMin`. No transition out of `finished`. Phase 1 only reads these states; feature 17 writes them.
- Process: open → done (`doneOn` set at 100%) → open (moved back below 100%); pauses are appended and closed by resume. Read only in Phase 1.

**Interface surface** (`src/data/`, read only in Phase 1; write actions arrive with the features that need them, in the `createItem`, `updateItem`, `moveItem`, `removeItem` shape from spec 0001):

| Function or hook | Inputs | Output | Notes |
|---|---|---|---|
| `buildFixtures` | `now: Date`, `options?: { stint?: 'running' \| 'paused' \| 'none' }` | `Fixture` | pure, deterministic |
| `checkFixture` | `Fixture` | `readonly string[]` | problems, empty when valid |
| `routineCopies` | `rule`, stored `items`, `from`, `to` (DateKey) | `readonly RoutineItem[]` | merges stored overrides |
| `isProcessShownOn` | `process`, `date`, `today` (DateKey) | `boolean` | |
| `focusedMinutes` | `clock`, `now: Date` | `number` | derived, never stored |
| `selectItemsInRange` | `state`, `from`, `to`, `today` | `ReadonlyMap<DateKey, readonly Item[]>` | day items, copies, shown processes; sorted per AC-8 |
| `useItemsInRange` | `from`, `to` | `ReadonlyMap<DateKey, readonly Item[]>` | `today` from the session store |
| `usePlanItems` | `scope`, `key` | `readonly Item[]` | goals, notes and backlog of one week or month |
| `useStintTasks` | `stintId` | `readonly TaskItem[]` | the Stint's own tasks |
| `useNotes` | none | `readonly NoteItem[]` | every note, newest first by date (feature 18) |
| `loadFixture` | `fixture`, `now` | void | store action for stories and tests |
| `liveEndMin` | `item`, `clock`, `now` | `Minutes` | draw end of a running or paused Stint |
| `useItem` / `useProject` | `id` | `Item \| undefined` / `Project \| undefined` | `useItem` resolves copy ids through the rule |
| `useProjects` | none | `readonly Project[]` | includes deleted ones, flagged |
| `useStint` | none | `{ item: StintItem; clock: StintClock } \| undefined` | reads both stores |
| `richText`, `richTextToPlain`, `firstSentence` | see AC-10 | | `src/lib/rich-text.ts` |

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| `buildFixtures` | the week and month it fills | `now` (the argument); month bounds and Monday of week from `date-fns` on `now`, week starts Monday until the Settings feature decides otherwise |
| `buildFixtures` | all dates, minutes, ids, texts | a fixed template table in the builder, offset from `now`'s date; no random values |
| `buildFixtures` | running Stint `startMin` | `max(0, minutes of now − 25)`; its clock `startedAt` is `now` minus 25 real minutes |
| `buildFixtures` | empty days | `emptyDays` chosen from `now`'s week, never today |
| `buildFixtures` | clock `plannedMin`, `timeUpAt` | 50 and null |
| `liveEndMin` | running block end | the current minute of `now`, capped at 1440 |
| `buildFixtures` | paused Stint `pausedAt` | `now`; `pausedMs` is 3 minutes in the fixture, and elapsed time is at least `pausedMs` plus 1 minute |
| `routineCopies` | scheduled dates | `rule.startDate`, `repeat`, `endDate`, `skip`, and the `from` and `to` arguments |
| `routineCopies` | copy `done`, edited text, moved day | the stored item with the same `ruleId` and `ruleDate`, else `done: false` and the rule's text |
| `isProcessShownOn` | whether a process shows | process placement date, `doneOn`, `pauses`, and `today` |
| `focusedMinutes` | live focused time | `clock.startedAt`, `clock.pausedMs`, `clock.pausedAt`, and `now` |
| `useItemsInRange` | `today` for process carry over | the session store's `today`, set from the fixture's `now` by `loadFixture` and advanced by a midnight timer at the app edge |
| `useProjects` | project color and name | the stored `Project`, color token by `colorKey` |
| Note rows | one line preview | `firstSentence(note.body)` |
| Stint row | `done/total tasks` | task items with `placement.stintId` equal to the Stint's id |
| Item time label | start, end, length | `startMin`, `endMin` formatted by a pure `formatMinutes` in `src/lib`, 12 or 24 hour per the Settings feature (24 hour until then) |

**Key invariants** (all enforced by `checkFixture`):
- `id` unique across items, rules and projects.
- `startMin` in 0 to 1439; `endMin` in 1 to 1440 and greater than `startMin`; events and Stints do not cross midnight in Phase 1.
- Placement matches the type table above (mostly checked by `tsc`; `checkFixture` checks plan sections: goals only in goals, tasks in backlog, notes in notes).
- `startMin` is null unless the placement is a day.
- A clock's `pausedMs` is no more than its elapsed time.
- `order` is unique within one placement among stored items.
- `projectId` is null or names an existing project (deleted projects still exist).
- At most one Stint is `running` or `paused`, it has exactly one clock whose `stintId` matches, and a clock without such a Stint is invalid.
- A `finished` Stint has `endMin`; a `running` or `paused` one has `endMin: null`.
- A `routine` item's `ruleId` names an existing rule and `ruleDate` is a date that rule schedules.
- `process.progress` is 0 to 100, and `doneOn` is set exactly when `progress` is 100.
- Plan keys are well formed (`yyyy-MM-dd` Monday for week, `yyyy-MM` for month).

**Security model**: none in Phase 1. Fixtures are invented, local and read only; nothing is sent anywhere. Real data and access rules arrive with features 26 to 29.

**Configuration required**: none. The app must run on fixtures with no `.env.local`.

**Critical test scenarios** (each maps to an acceptance criterion):
- Happy path: default fixture for 2026-12-13 passes `checkFixture` and has every type, five projects, one running Stint, verifies **AC-2**, **AC-3**, **AC-6**, **AC-7**.
- Edge: month ends, a leap day and both European clock changes still pass, verifies **AC-7**.
- Routines: monthly on the 31st clamps to 30, 28 and 29 days; `skip` and `endDate` honored; a stored copy overrides a generated one, verifies **AC-4**.
- Process: open, done, paused and future day cases of `isProcessShownOn`, verifies **AC-5**.
- Stint: paused time is not counted, `none` removes the clock, verifies **AC-6**.
- Hooks: `selectItemsInRange` is sorted and returns the same reference for unchanged state; a clock update leaves item selection untouched, verifies **AC-8**.
- Purity: frozen inputs do not throw, same input twice gives equal output, verifies **AC-2**, **AC-11**.
- Rich text: empty, one paragraph, two paragraphs, a first sentence ending in `?`, verifies **AC-10**.

## Build plan

Approach: **Facade**. The model and fixtures are the facade every Phase 1 screen stands on, so build them as pure, tested pieces first and wire the stores last. There is no schema or migration.

1. Types and helpers: `src/data/types.ts` (Item union, Placement, Project, RoutineRule, StintClock, Fixture), `src/lib/rich-text.ts`, and the date and minute helpers the builders need in `src/lib` (`formatMinutes`, date key helpers), `TZ=Europe/Paris` for the unit project, with unit tests, satisfies **AC-1**, **AC-10**
2. Fixture builder: `src/data/fixtures/build-fixtures.ts` with the template table, projects, week and month content, plan items, and `checkFixture` with the clock change and month end tests, satisfies **AC-2**, **AC-3**, **AC-7**, **AC-11**, **AC-12**
3. Routine and process logic: `routineCopies` and `isProcessShownOn` as pure functions with tests, satisfies **AC-4**, **AC-5**
4. Stint and clock: the `running`, `paused` and `none` options, `focusedMinutes`, and the Stint invariants, satisfies **AC-6**
5. Scenarios: `src/data/fixtures/scenarios.ts` with the seven named scenarios, each checked, satisfies **AC-9**
6. Stores and hooks: `src/data/data-store.ts`, `src/data/session-store.ts`, `loadFixture`, the pure selectors and the eight hooks, and a Storybook decorator that loads a scenario, loaded at start from `buildFixtures(new Date())`, satisfies **AC-8**, **AC-11**, **AC-12**

## Consequences

**Positive**:
- Every later screen reads one typed model and a few hooks, so the wiring phases change no screen.
- Hard cases (empty, busy, overlap, running and paused Stint) are one call away for stories.
- Planned times never shift with clock changes.

**Negative / tradeoffs**:
- Routine copies need a merge step, and `selectItemsInRange` does more than a plain filter.
- The model is a Phase 1 shape. Feature 27 may reshape the saved format, so the mapping is its job.
- Wall clock time means a Stint or event cannot cross midnight yet.

**Neutral**:
- The prototype's `types.ts` stays untouched; the new types are separate and similar by design.
- A `RichText` type import from TipTap adds no runtime code to the first bundle.

## Follow-up

- [ ] Decide how a Stint that runs past midnight is stored (feature 15 or 17); Phase 1 clamps it.
- [ ] Time format (12 or 24 hour) and week start come from Settings (feature 24 or later); fixtures use 24 hour and Monday until then.
- [ ] Feature 27 maps this model to the saved format and may add an `updatedAt`.
- [ ] Update the scope line for feature 8: the running and the paused Stint are two fixture options, not both at once.
- [ ] Feature 14 decides whether and how an event repeats.
- [ ] Features 13 to 20 add the write actions (`createItem`, `updateItem`, `moveItem`, `removeItem`) to the data store as they need them.
