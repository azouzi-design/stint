# Review, feat/projects-in-the-new-style, 2026-12-17

**Reviewed by**: Claude Opus 5.5 (author on Claude Sonnet 5.5)
**Scope**: 15 files (14 code plus `docs/scope/scope.md`), feature commit `670aeca` vs its parent
**Verdict**: Approve with nits

## Summary
The commit replaces the project radio menu behind the popup heart with a non modal popover holding a searchable list (pencil per row, `No project`, `Create project`) and a create or edit form (name, 8 color swatches, Delete). Project rules (`cleanProjectName`, `buildProject`, `applyProjectPatch`, `searchProjects`) are pure and unit tested, and the three store actions are small immutable updates. Deleting is soft, so items keep a grey `~deleted-<name>` dot as the MVP says. The code is clean, and the unit tests, lint and the ItemPopup and StintPopup story tests pass. No blockers or majors. The points below are a missing MVP keyboard path, a faint selected swatch, and some test gaps.

## Minor

### 🟡 Enter in the search field does nothing (MVP picks the top match), `src/features/item-popup/ProjectList.tsx:34`
**Problem**: In the MVP picker (`prototype/components/ProjectPicker.tsx:75`), Enter in the search field picks the highlighted option: the first match, or `Create project` with the typed name when nothing matches. Here the search field has no Enter handler. The user has to press ArrowDown and then Enter, or Tab to the row.
**Why it matters**: Scope feature 19 says projects "keep their MVP behavior". Typing part of a name and pressing Enter is the fast keyboard path, and it is gone.
**Suggested fix**: On Enter in the search field, pick the first shown project. If no project is shown and the query is not empty, open the create form with the query (the same as `onCreate(query)`).

### 🟡 Selected color swatch is barely visible, `src/features/item-popup/ProjectForm.tsx:51-54`
**Problem**: The only sign of the selected color is a `bg-muted` halo: #f6f6f6 on #ffffff, about 1.07:1. WCAG 1.4.11 needs 3:1 for a state indicator. This is not one of the known exceptions in `design.md`, which also asks you to check by hand any new low contrast color, because the axe `color-contrast` rule is off.
**Why it matters**: When recoloring, the user can hardly tell which color is chosen. That falls short of the project's WCAG AA rule.
**Suggested fix**: Draw a visible ring on the selected swatch (the MVP used `ring-1 ring-foreground-tertiary`), or a checkmark in the dot, and keep `focus-visible:shadow-focus` for focus.

### 🟡 Color swatches don't follow the radio group keyboard pattern, `src/features/item-popup/ProjectForm.tsx:41-58` and `ProjectHeart.tsx:23-31`
**Problem**: The swatches are `role="radio"` inside a `role="radiogroup"`, but all 8 are separate Tab stops. Left and Right do nothing, and Up and Down (`moveFocus`) move focus without selecting. Screen reader users who hear "radio group" expect one Tab stop where the arrow keys change the selection.
**Why it matters**: The roles promise a keyboard pattern the widget doesn't have. It is still usable, just inconsistent with the roles.
**Suggested fix**: Either use the shared Radix RadioGroup pattern (one Tab stop, arrows select), or drop the radio roles and use `aria-pressed` toggle buttons, as the list rows already do.

### 🟡 Test gaps for the new write paths and the keyboard moves, `src/data/actions.ts:270-290`, `src/features/item-popup/ProjectHeart.tsx:23`, `ItemPopup.stories.tsx:277`
**Problem**: `createProject`, `updateProject` and `deleteProject` have no action level unit test. Other actions do: `compact-actions.test.ts` covers the update actions, unknown ids and not mutating. `CreateEditDeleteProject` renames and recolors but never checks the stored name or `colorKey` (it only checks the label after delete), so a broken recolor would pass. `moveFocus` (Up and Down across `data-nav`, skipping disabled controls, clamped at the ends) has no story.
**Why it matters**: This is new branching logic with a keyboard and accessibility effect. A regression in recolor or in arrow navigation would go unnoticed.
**Suggested fix**: Add action tests: create returns an id and appends, an empty name adds nothing, update and delete with an unknown id change nothing, and nothing is mutated. In the story, check the renamed label and the stored `colorKey`, or the trigger's color. Add a play step that presses ArrowDown from the search field to the first row and ArrowUp back.

## Nits
- ⚪ `src/features/item-popup/ProjectHeart.tsx:26`, `document.activeElement as HTMLElement` is a cast. Narrowing with `instanceof HTMLElement` fits the strict types rule better.
- ⚪ `src/features/item-popup/ProjectHeart.tsx:39,103`, if the edited id is not found, the popover renders empty with focus inside nothing. Phase 1 can't reach this (deletion is soft), but sync later could. Fall back to the list.
- ⚪ `src/features/item-popup/ProjectHeart.tsx:92`, `onDelete={() => undefined}` in create mode. Making `onDelete` optional in `ProjectFormProps` would say what is meant.
- ⚪ `src/features/item-popup/ProjectForm.tsx:22`, a new project always starts `blue`. The MVP preselects the first color no live project uses, which spreads colors without extra clicks.
- ⚪ `src/features/item-popup/ProjectForm.tsx:47`, swatch labels are the raw keys (`teal`). Capitalized names (`Teal`) read better to screen readers and match other labels.
- ⚪ `src/features/item-popup/ProjectHeart.tsx:48-51`, going back from the form remounts `ProjectList`, so the search query is lost. Keep the query in `ProjectHeart` if it should survive.
- ⚪ `src/data/projects.ts:4`, `PROJECT_COLORS` is a hand listed array, so adding a `ProjectColorKey` won't fail the build. The palette is also repeated in `week-grid` and `month-view` `Rows.stories.tsx`. A `satisfies Record<ProjectColorKey, …>` source, or reusing `PROJECT_COLORS` in those stories, would keep them in step.
- ⚪ `src/features/item-popup/ProjectList.tsx:74-81`, the pencil is `opacity-0` until hover or focus, so it is invisible on touch screens. That's fine for now, but phone work (feature 21) will need it.
- ⚪ `src/data/AGENTS.md` and `src/features/item-popup/AGENTS.md` don't list the new actions or the `ProjectList`, `ProjectForm` and `project-color` files yet. Leave it for `/sync`.

## Strengths
- Clean split. The pure rules in `src/data/projects.ts` (trim and cut, an empty name refused, a no-op patch returns the same object) are tested with frozen inputs. Actions only `map` and spread, and `crypto.randomUUID` stays at the action edge.
- `ProjectHeart` uses a small discriminated `Mode` union. Esc steps back from the form to the list before it closes, and because the popover is a nested Radix layer, Esc and outside presses don't close the item popup. Soft delete keeps the item's `~deleted-` row (disabled, `aria-pressed`) as the MVP says.
- The existing flow stories were updated to the new roles rather than dropped, and two new stories cover create, edit, delete, search and Esc stepping.

## Test coverage
Unit: `projects.test.ts` covers all four pure helpers (9 tests, passing). Stories: `CreateEditDeleteProject` and `SearchAndEscape` are new. `DeletedProject` (ItemPopup and StintPopup) and the three app flow stories were updated. The ItemPopup and StintPopup story files pass (28 tests). ESLint is clean on the changed source. Not covered: the store actions at unit level (create, unknown id, immutability), the stored result of rename and recolor, and the Up and Down keyboard moves.
