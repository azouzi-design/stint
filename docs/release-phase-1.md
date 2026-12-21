# Phase 1 release: what to close before pushing to next.stint.now

Branch `release/phase-1` = tip of the stacked feature branches (features 14 to 20) plus `main`. Do all work here, commit per item, never touch `prototype/`. No `.env.local` (offline, fixtures only).

## 1. Fix the three major points from the Move and resize review

Source: `docs/reviews/2026-12-17-feat-move-resize-grid.md`. Check first which are already fixed (commit `161d0c6` added tests for the spoken result).

- [x] Escape cancel, then release: no popup or create menu may open. `src/lib/use-drag-controller.ts:98-105`. Add the dialog/create-menu check to the `DragEscapeRestores` story.
- [x] `Shift+F10` then Paste: the item keeps its own time. `src/features/item-menu/ItemContextMenu.tsx:136-142`, `read-input.ts`. Add a story.
- [x] Announcements say what happened, not what was asked (clamps, snaps, same-slot drops say nothing or "No change"). `src/ui/drag/apply-drop.ts`, `WeekGrid.tsx`, `ItemContextMenu.tsx`. Add a unit test at a clamp.

Minor ones worth taking in the same pass: refused Cut/Clear message and focus loss, Paste offered on a live Stint, focus after Cut/Clear from the menu.

## 2. Finish verify for feature 20 (9 of 14 steps never ran)

Drive the real app in Chrome: Escape mid-drag, month drag, process move, keyboard moves, clipboard keys, screen reader announcements. Follow `docs/specs/0015-move-resize-grid/verify.md`. Tick only what passed.

## 3. Finish verify for feature 19 (Projects)

Esc inside the create/edit form steps back to the list: passed in Chrome (2026-12-21). The `#` shortcut and right click "Project..." are not built in v2, so they are dropped from this verify and kept in the scope backlog.

## 4. Close the bookkeeping

- [ ] Scope rows 19 and 20 to `done` once verify passes; tick their Verify boxes.
- [ ] Empty `.autopilot/needs-you.md` (it only exists in the original checkout).
- [ ] `npm run lint && npm run build && npm test` pass; `npm run proto:typecheck && npm run proto:build` pass.

## Out of scope

Feature 21 (phone day list) and later: not started, not part of this release.
