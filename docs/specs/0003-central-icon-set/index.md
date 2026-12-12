# 0003. Central icon set

**Date**: 2026-12-12
**Status**: In Progress

## Summary

Stint has no real icons in the new app yet (only placeholders), and the only copy of the Central icon set is a Figma file. This spec makes a small script that reads that file and writes one React component per icon you choose, each with an outline and a filled version. The icons take the text color, come in a fixed set of sizes, and keep their stroke in proportion to their size (2px at 24px, 1.33px at 16px). Only the icons listed in a manifest file are pulled, so the AI never reads the 5.8 MB Figma page: it searches a small committed name index and runs one command.

## Requirements

**User stories**:
- As the builder of v2 screens, I want each icon as a typed component with `filled` and `size`, so I import it like any other part and never touch SVG by hand.
- As you (the designer), I want the icons to come straight from the Central Figma file, with the same settings every time (stroke 2, radius 1, round joins), so code and Figma match.
- As the AI doing the work, I want to find an icon by meaning without reading Figma, so a new icon costs a few hundred tokens, not tens of thousands.
- As a screen reader user, I want icons that carry meaning to have a name, and decorative ones to stay silent.

**Acceptance criteria** (the contract, each independently checkable):
- **AC-1**: `npm run icons:sync` reads `FIGMA_TOKEN`, finds each manifest entry in the Central file by its primary name (the text before the first comma in the Figma frame name), takes the one variant that matches `filled=off` and the one that matches `filled=on`, both with `stroke=2, radius=1, join=round`, and writes one `src/ui/icons/<Name>Icon.tsx` per entry plus `src/ui/icons/index.ts`. A second run with no Figma change produces no git diff. Generated files for entries removed from the manifest are deleted in the same run.
- **AC-2**: Sync writes and deletes nothing, and exits non zero with a plain message, when: the token is missing or rejected, Figma answers 429 with a wait longer than 60 seconds, a render comes back null or a download is not a 200, a manifest name is not in the file, a variant is missing or matches more than once, two entries give the same component name (compared ignoring case), a name gives an invalid component name (a leading digit with no `componentName` override, or an override not matching `^[A-Z][A-Za-z0-9]*Icon$`), or a shape uses something the icon style does not allow (a stroke width other than 2 in an outline, any opacity, a gradient, a mask, or a `transform` that could not be applied). All generation happens in memory first; files change only after everything succeeded.
- **AC-3**: Every icon component accepts `filled?: boolean` (default `false`) and `size?: 12 | 14 | 16 | 18 | 20 | 24` (default `16`; any other number is a type error), renders `<svg viewBox="0 0 24 24" width={size} height={size}>`, colors with `currentColor`, contains no hard coded color, and passes other SVG props (such as `className`) through. A caller cannot override `width`, `height`, `viewBox`, `fill`, `stroke`, `strokeWidth` or `children` (they are omitted from the props type and applied last). A parent that sets the size with CSS (the existing `*:size-full` slots) wins over the attributes.
- **AC-4**: Stroke follows size. Outline icons draw with `strokeWidth` 2 in the 24 unit box, `strokeLinecap` and `strokeLinejoin` `round`, and never set `vector-effect`, so the drawn stroke is `size / 12` px (24 gives 2, 20 gives 1.67, 16 gives 1.33, 12 gives 1). Filled icons are solid shapes with no stroke and scale the same way. Parts that are solid inside an outline icon (such as the dots in a more menu) keep their solid fill.
- **AC-5**: An icon with no `aria-label` and no `aria-labelledby` renders `aria-hidden="true"` and `focusable="false"`. An icon given `aria-label` renders `role="img"` and no `aria-hidden`. `IconButton` still requires its own `aria-label`.
- **AC-6**: Sync also writes `src/ui/icons/central-index.txt`: one line per icon in the whole Central file, `name | aliases | category`, sorted by name, aliases joined with `, `. `grep -i clock src/ui/icons/central-index.txt` returns lines for the clock family, each with its category. Names are unique, and a `|` inside an alias is replaced with a space.
- **AC-7**: Each of the 31 icons the prototype uses has a manifest entry with a confirmed Central `name` (the engineer confirms the pairs), or, when Central has no match, an entry with `name: null` and a `note`. Icons the v2 Figma design frames show (the frames to scan are listed in the manifest `designFrames` field, filled in at build task 7) are added too. `src/ui/stories/placeholder-icons.tsx` is deleted and every story and typecheck file that used a placeholder uses a real icon.
- **AC-8**: `design.md` is updated: icon sizes now include 24, the stroke rule (`size / 12`), the filled and outline use, the "Adding an icon" steps (search the index, add the name to the manifest, run sync, add nothing else), and the AI rule: never call Figma metadata tools on the icon page, search the index with grep, never read it whole.
- **AC-9**: A unit test over the generated output fails if any icon file contains a hex color, `black`, `white` or `rgb(`; if a manifest entry (with a non null name) has no file or a file has no manifest entry; or if an icon does not have both an `outline={` and a `solid={` with at least one shape element each.

## Decision

**Chosen option**: Option 1: Generate typed components from Figma with a script.

A sync script (Figma REST API, a personal access token, run by Node's built in TypeScript support, SVGO plus pure helpers) writes one committed React component per manifest entry, and a committed name index lets anyone search the full set without Figma.

**Implementation skills**: `vitest` (`antfu/skills`, `.claude/skills/vitest/`) · `write-stories` (`storybookjs/skills`, `.claude/skills/write-stories/`) · `test-stories` (`storybookjs/skills`, `.claude/skills/test-stories/`) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.claude/skills/vercel-react-best-practices/`)

## Rationale

The reasoning, the options and the measurements are in [rationale.md](rationale.md).

## Feature design

**Files and shapes** (there is no database; the "data" is a manifest and generated files):

| File | Written by | Content |
|---|---|---|
| `src/ui/icons/icons.manifest.json` | people (or the AI) | `source`: `fileKey` `facryGE2Xiq81vS46Jptbt`, `canvasId` `7:118`, `version` `1.25` (informational, not checked), `variant` `{ stroke: 2, radius: 1, join: "round" }`. `designFrames`: Figma node ids of the v2 frames to scan for icons. `icons`: list of `{ name: string or null, componentName?, was?, note? }` (`name` = Central primary name, `null` when Central has no match; `was` = the pixelarticons name it replaces) |
| `src/ui/icons/sizes.ts` | hand written | `ICON_SIZES` and the `IconSize` type (kept out of the component file so the react refresh lint rule passes) |
| `src/ui/icons/Icon.tsx` | hand written | `IconProps`, the shared `IconSvg` wrapper (AC-3, AC-4, AC-5) |
| `src/ui/icons/Icon.typecheck.tsx` | hand written | `@ts-expect-error` lines proving an invalid size fails `tsc`, like `IconButton.typecheck.tsx` |
| `src/ui/icons/<Name>Icon.tsx` | sync | one named component, `filled` picks the solid or outline shapes; starts with a "Generated by `npm run icons:sync`, do not edit" header |
| `src/ui/icons/index.ts` | sync | named re exports, sorted |
| `src/ui/icons/central-index.txt` | sync | the name index (AC-6) |
| `scripts/icons/*.ts` | hand written | pure helpers and the Figma edge (below); relative `.ts` imports only, no `@/` alias |

**Generated component shape** (sync writes exactly this text, no formatter runs after it):

```tsx
import { IconSvg, type IconProps } from './Icon'

export function ClockIcon({ filled = false, ...props }: IconProps) {
  return (
    <IconSvg
      filled={filled}
      outline={<><path d="M12 3C16.97…" /><path d="M12 7V12L15 14" /></>}
      solid={<path d="M22 12C22…" fillRule="evenodd" clipRule="evenodd" />}
      {...props}
    />
  )
}
```

`IconProps` is `Omit<SVGProps<SVGSVGElement>, 'width' | 'height' | 'viewBox' | 'fill' | 'stroke' | 'strokeWidth' | 'children'> & { readonly size?: IconSize; readonly filled?: boolean }`. `IconSvg` draws `<svg viewBox="0 0 24 24" fill="none" width height {...caller props first}>` and wraps the chosen shapes in `<g stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">` (outline) or `<g fill="currentColor">` (filled). A shape whose paint differs from its group's default carries explicit `fill="currentColor" stroke="none"` (or the reverse), so solid dots inside an outline icon stay solid.

**Pure helpers** (`scripts/icons/`, each returns a result `{ ok, value | error }` and is unit tested; no network, no disk):
- `parseFrameName(frameName)` returns `{ name, aliases }` (split on the first comma and trim; aliases split on commas; Figma writes both `chain-link-1,url` and `clock, time, timer`).
- `toComponentName(name, override?)` splits on `[^A-Za-z0-9]+`, capitalizes each part and adds `Icon` (`dot-grid-1x3-vertical` gives `DotGrid1x3VerticalIcon`); a leading digit without an override, or an override outside `^[A-Z][A-Za-z0-9]*Icon$`, is an error.
- `pickVariant(variantNames, filled)` parses each variant name as a set of `key=value` pairs (trimmed, order does not matter) and requires exactly one match on `{ filled, stroke: 2, radius: 1, join: round }`; zero or several is an error.
- `cleanFigmaSvg(svg, filled)` treats the whole REST export as the one variant (`filled` says which, because an outline may stroke and a filled icon may not). It runs SVGO (exact pinned version, `floatPrecision` 3, `convertPathData` applying transforms) and returns shape data `{ tag, attrs, paint }`, never markup. It drops `defs`, `clipPath`, `mask` wrappers and groups that only belong to the export frame, and any background `rect`. Allowed tags: `path`, `circle`, `ellipse`, `rect`, `line`, `polyline`, `polygon`; allowed attributes: `d`, `cx`, `cy`, `r`, `rx`, `ry`, `x`, `y`, `width`, `height`, `x1`, `y1`, `x2`, `y2`, `points`, `fill-rule`, `clip-rule`. Each shape is classified `stroke`, `fill` or `both`. It fails on a stroke width other than 2 in an outline, an explicit line join other than round (Figma leaves the join out on shapes with no corner, which is accepted), a stroke in a filled icon, any `opacity` or `fill-opacity`, a gradient or `url(` paint, or a `transform` left after SVGO. Colors are never copied. A line cap other than round is accepted and drawn round (an open end hidden under another stroke, as in `clipboard`); sync prints a note naming the icon so it is checked by eye.
- `renderIconSource(componentName, outlineShapes, solidShapes)` and `renderIndex(entries)` emit the final file text themselves (shapes in Figma's order, one trailing newline, entries sorted by code point with `a < b`, not `localeCompare`), so a second run cannot differ.
- `validateManifest(manifest)` checks names, duplicates (case insensitive), overrides and that `null` names carry a note; `planWrites(current files, new files)` returns what to write and what to delete (only files that start with the generated header; never `Icon.tsx` or `sizes.ts`).

**Figma edge** (`scripts/icons/figma.ts`, the only code that touches the network):
1. `GET /v1/files/:fileKey/nodes?ids=7:118&depth=2` lists the category frames and icon rows (names and ids only, enough for the index). Depth 2 is confirmed against the real file (about 1.5 MB, 1,400 rows) and written in a code comment; a trimmed copy of the response is a test fixture.
2. `GET /v1/files/:fileKey/nodes?ids=<row ids>&depth=1`, in batches of 50, fetches the variants of the manifest rows only. A row is a `COMPONENT_SET` node that sits directly inside a category `FRAME` (the frame's other children, such as its title text, are not rows). The variants are the set's `COMPONENT` children, named `filled=off, stroke=2, radius=1, join=round` and so on. A category frame may also hold a nested frame of plain components without `filled` variants (the brand logos under Social Media & Brands); those are not rows and are not indexed. The category is the name of the frame that holds the row.
3. `GET /v1/images/:fileKey?ids=<variant ids>&format=svg&svg_include_id=false&svg_simplify_stroke=true&use_absolute_bounds=true`, in batches of 50, then downloads the returned URLs, at most 8 at a time.
4. A 429 reads `Retry-After`: it waits and retries once when the wait is 60 seconds or less, otherwise stops with the wait time and `X-Figma-Rate-Limit-Type` in the message. A null render or a non 200 download is a failure. The token goes only in the `X-Figma-Token` header, temporary asset URLs are never logged, and nothing from Figma is cached in git. HTML entities in names (`&amp;`) are decoded; the REST JSON already carries plain text, so this is a harmless no op.

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Sync | which icons to pull | `icons.manifest.json` `icons[].name` (null names are skipped) |
| Sync | outline shapes, solid shapes | the Figma variants found by `pickVariant`, exported through the REST images endpoint with the pinned parameters |
| Sync | component name | `toComponentName(name, componentName)` |
| Sync | the index lines (name, aliases, category) | the Figma row name (aliases) and the row's ancestor directly under the canvas (category) |
| Sync | which file and canvas to read | manifest `source.fileKey` and `source.canvasId` |
| Sync | the token | `FIGMA_TOKEN` environment variable, loaded from `.env.local` |
| Sync | which generated files to delete | files in `src/ui/icons/` that start with the generated header and are not in the new set |
| Icon component | drawn size | `size` prop, default 16, checked against `ICON_SIZES` |
| Icon component | stroke width on screen | fixed 2 in a 24 unit box, scaled by the browser from `size` |
| Icon component | color | `currentColor`, inherited from the parent (usually `text-icon`) |
| Icon component | accessible name | the caller's `aria-label` or `aria-labelledby`; none means decorative |

**Key invariants**:
- Generated files are never edited by hand; a sync run overwrites them and a second run is a no op.
- No color is ever stored in an icon file; color always comes from `currentColor`.
- A manifest entry (with a non null name) and its generated file always exist together (AC-9 test).
- Only the variant set `stroke=2, radius=1, join=round`, `filled` on and off, is used. A different style is a new spec.

**Security model**: no users, no data. The Figma token is a secret: read from the environment only, never written to a file, never given a `VITE_` prefix (so it cannot reach the browser bundle), never printed. SVG text from Figma is untrusted input: it is parsed, reduced to the allowlist above and rebuilt as JSX from shape data, never pasted in as raw markup. The engineer confirmed holding a Central license that covers shipping the icons in the app and committing them to the repo.

**Configuration required**:
- `FIGMA_TOKEN`: a Figma personal access token with the read only "File content" scope, kept in `.env.local` (already gitignored by `*.local`). Needed only to run sync; `npm run dev`, `build` and `test` never need it. Tokens expire, so a 403 from sync means make a new one.
- Script command: `"icons:sync": "node --env-file-if-exists=.env.local scripts/icons/sync.ts"`. Node 22.18 or newer runs TypeScript directly, so there is no `tsx`; `.node-version` is set to at least `22.18`, and `scripts` is added to `tsconfig.node.json`.

**Critical test scenarios**:
- Happy path: with the manifest holding `clock`, sync writes `ClockIcon.tsx`, `index.ts` and the index, and the story renders the outline and the filled clock at all six sizes, verifies **AC-1**, **AC-3**, **AC-6**.
- Cleaning: `cleanFigmaSvg` on the two captured REST exports (outline and filled `arrow-up-circle`) returns only the real shapes with the right paint class, no `rect`, no `black`; a fixture with a solid dot inside an outline icon keeps its fill, verifies **AC-1**, **AC-4**, **AC-9**.
- Variant picking: a variant list with the style pair present picks it, with it missing or doubled returns an error, verifies **AC-1**, **AC-2**.
- Stroke (story play functions, browser project): for each size the svg has `viewBox` `0 0 24 24`, `strokeWidth` 2 and no `vector-effect`, so drawn stroke is `size / 12`; a parent `size-full` wins over `width`, verifies **AC-3**, **AC-4**.
- Type check: `Icon.typecheck.tsx` shows `size={13}` and an overriding `strokeWidth` fail `tsc`, verifies **AC-3**.
- Failure: a manifest name not in the file, a missing variant, a duplicate component name, a leading digit name, a missing token, a 429 over 60 seconds, a null render and a gradient each stop sync with a message and change no file, verifies **AC-2**.
- Stale file: removing an entry and running sync deletes its file and nothing else, verifies **AC-1**.
- Accessibility: a story with `aria-label` finds `role="img"`; a story without it finds `aria-hidden="true"`; the a11y addon is clean, verifies **AC-5**.
- Guard: the generated output test catches a planted `#000`, an orphan file and an icon missing its solid shapes, verifies **AC-9**.
- Docs: `design.md` contains the size 24, the `size / 12` rule and the Adding an icon steps, verifies **AC-8**.

## Build plan

Build approach is the project default, Facade, adapted: the "shell" here is one real icon end to end (a Tracer Bullet thread through Figma, script, component and story), then the batch.

1. Tooling and token: create the Figma token first and put it in `.env.local`. Add `svgo` (exact version) as the only new dev dependency, the `icons:sync` script, a `scripts/icons/` folder, add `scripts/**/*.test.ts` to the unit Vitest project and `scripts` to `tsconfig.node.json`, and set `.node-version` to at least `22.18`. Satisfies **AC-1**.
2. Capture test fixtures from the real REST endpoints (outline and filled `arrow-up-circle`, a trimmed `/nodes` response, and one outline icon with a solid part such as `dot-grid-1x3-vertical`), then write the pure helpers with unit tests. Satisfies **AC-1**, **AC-2**, **AC-6**, **AC-9**.
3. Write `sizes.ts`, `Icon.tsx` and `Icon.typecheck.tsx`; narrow the arbitrary value check in `src/design-system.test.ts` to Tailwind arbitrary classes (`/[\w:-]+-\[[^\]]*\]/`); test stroke, size and accessibility in story play functions. Satisfies **AC-3**, **AC-4**, **AC-5**.
4. Write the Figma edge and the sync entry point (in memory first, then one write and delete pass; clear errors; 429 and null render handling). Satisfies **AC-1**, **AC-2**.
5. Tracer: manifest with `clock` only, run sync, confirm the tree depth and the real rate limit for your seat and record both, check the diff and the second run is empty, add the story. Satisfies **AC-1**, **AC-3**, **AC-4**, **AC-5**.
6. Write the index in the same sync run and commit `central-index.txt`. Satisfies **AC-6**.
7. First batch: the engineer confirms the 31 pairs (candidates are in [rationale.md](rationale.md)) and names the v2 frames to scan for extra icons (`designFrames`), the manifest grows, sync runs, one gallery story shows every icon, both variants, all sizes. Satisfies **AC-7**.
8. Replace the placeholders: delete `src/ui/stories/placeholder-icons.tsx` and switch every file that imports it to real icons (the stories for Button, IconButton, fields, Keyboard, LinkField, Menu, MetaChip, PopupShell, and `IconButton.typecheck.tsx`), then check the slots at their sizes. Satisfies **AC-7**.
9. Update `design.md` (sizes, stroke rule, Adding an icon, AI rule) and add the output guard test. Satisfies **AC-8**, **AC-9**.

## Consequences

**Positive**:
- Adding an icon is one name in a manifest and one command; no hand edited SVG.
- A new icon costs a grep of the index and one sync run: no model tokens for the SVG itself, and the 5.8 MB Figma page is never read.
- Only icons in use ship in the bundle, each typed and greppable.
- Stroke scaling, color and accessibility come from one wrapper, so every icon behaves the same.

**Negative / tradeoffs**:
- Someone needs a Figma token to add icons (free, read only, expires), and Figma's file endpoints are rate limited, with small allowances on some seat types.
- One new dev dependency (`svgo`) and a `scripts/` folder with its own test setup; Node 22.18 or newer is required for the script.
- At 16px the stroke is 1.33px and at 14px 1.17px, which can look slightly soft on 1x screens. This is accepted to keep the proportional rule.
- If Figma changes its export shape or the variant names, sync fails (loudly, by design) until the helpers are updated.
- `pixelarticons` stays in `package.json` and the prototype keeps using it, because the prototype stays untouched until feature 33.

**Neutral**:
- Icon size 24 joins the design.md scale (12, 14, 16, 18, 20) because it is Figma's native size.
- Generated files are committed so builds, tests and CI never need Figma or a token.
- Generated files are written in final form by the script, so a formatter added later must skip them.

## Follow-up

- [ ] Run `/sync` after the build so `AGENTS.md` points to the Adding an icon steps and mentions `icons:sync` and `FIGMA_TOKEN` (`AGENTS.md` is not edited by this skill).
- [ ] When Prettier and the pre commit hook land (`AGENTS.md` Tooling), add `src/ui/icons/*Icon.tsx`, `src/ui/icons/index.ts` and `central-index.txt` to `.prettierignore`, or a sync run will show a diff.
- [ ] Look at 12, 14 and 16px icons at 1x pixel density; if strokes look soft, decide whether to round the stroke to half pixels in a follow up spec.
- [ ] Keep the Central license terms or receipt somewhere findable (the engineer confirmed holding a license).
- [ ] When feature 33 removes the prototype, remove `pixelarticons` from `package.json`.
- [x] Decided: the Stint logomark is not a Central icon. `StintMark` (`src/ui/StintMark.tsx`) is a hand written component from the Figma frame `logomark-stint`, with the same `size`, color and accessibility props as an icon, and sync never touches it.
- [x] The Figma REST details were confirmed against the real file in the build: depth 2 for the canvas, a row is a `COMPONENT_SET`, the REST export has no wrapper groups and no background `rect`, and no rate limit was hit (Figma sent no limit headers). The wrapper and `rect` text in `rationale.md` describes the Figma tool export, not the REST export.
