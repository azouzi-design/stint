# Verify: Central icon set · spec 0003 · updated 2026-12-12
_Steps derived from spec 0003 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual
- [x] `npm run storybook`, open UI/Icons/Gallery → every icon shows outline and filled at 12, 14, 16, 18, 20, 24, in the gray `icon` color → AC-3, AC-7
- [x] Look at `clipboard`, `settings-gear-1` and `bell-2` in the gallery (Figma has a square cap, sync draws it round) → no visible difference from the Figma icon → AC-4
- [x] Open UI/Icons/IconSvg, "ParentSizeWins" → the 12 sized icon fills its 40 box → AC-3
- [x] Open the Button, IconButton, Menu, MetaChip, PopupShell and LinkField stories → real Central icons show, no pixel icons, pressed heart is filled → AC-7
- [x] UI/StintMark → the pixel mark matches the Figma frame `logomark-stint` at 14 and 20 → (brand mark, follow up of spec)
- [x] Turn on a screen reader or inspect the DOM: an icon with no label has `aria-hidden="true"`; with `aria-label` it is `role="img"` → AC-5

## Commands
- [x] `npm run icons:sync` twice → second run prints "0 written, 0 deleted"; `git status` shows no new change → AC-1
- [x] Remove an entry from `icons.manifest.json`, run sync → only that icon's file is deleted and the barrel updates; put it back and run sync → file returns → AC-1
- [x] Run sync with `FIGMA_TOKEN=` empty, then with `FIGMA_TOKEN=bad`, then with a manifest name that does not exist → each exits 1 with a plain message and changes no file → AC-2
- [x] `grep -i clock src/ui/icons/central-index.txt` → the clock family with categories; `wc -l` gives 1400 → AC-6
- [x] `npx tsc -b` → clean; `Icon.typecheck.tsx` proves `size={13}` and an overriding `strokeWidth` fail → AC-3
- [x] `npm test` → all unit and story tests pass → AC-1 to AC-9
- [x] `grep -rn "placeholder-icons" src` → no match; `src/ui/stories/` is gone → AC-7
- [x] `grep -n "size / 12\|Adding an icon\|^| 24 " design.md` → all three present → AC-8

## Not exercised in the verify run
- A live 429 from Figma, a null render and a failed download (AC-2): covered by code reading and unit tests only, because they cannot be triggered on demand against the real service.

## Acceptance-criteria coverage
- AC-1 sync steps 1, 2 · AC-2 failure step · AC-3 gallery, ParentSizeWins, typecheck · AC-4 gallery and cap check, wrapper stories · AC-5 DOM check, wrapper stories · AC-6 index step · AC-7 gallery, stories, placeholder grep · AC-8 design.md grep · AC-9 `scripts/icons/output.test.ts` in `npm test`
