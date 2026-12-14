# 0003. Central icon set: rationale

## Context

Feature 7 of the scope asks for the Central icons the v2 design uses to become components, taking the current text color, with a documented, repeatable way to add more. Spec 0002 left icons as a `ReactNode` slot and put placeholder SVGs in stories only, so the v2 app (`src/`) has no real icons today. The prototype uses 31 `pixelarticons` and must stay untouched until feature 33.

The forces:
- The Central set (v1.25) is only reachable as a Figma file. There is no npm package, so every icon has to be exported from Figma.
- The set is large: 1,399 icons, each drawn in many styles (stroke 1 to 3, radius 0 to 3, square and round joins, filled on and off). Stint wants exactly one style: stroke 2, radius 1, round joins, with both the outline and the filled version.
- Stroke has to follow icon size, and icons have to take the current text color.
- The AI does much of the work here. Reading the Figma page costs far more than the icons are worth, so how icons are found and fetched matters as much as how they render.
- Free tier and near zero infrastructure: no paid icon service, no runtime fetching.

## Options considered

### Option 1: Generate typed components from Figma with a script (chosen)

A script reads the file through Figma's REST API with a read only token, pulls only the icons in a manifest, cleans the SVG and writes one component per icon. A committed index lets people search the whole set.

**Pros**:
- Zero model tokens per icon, repeatable by anyone with a token.
- Typed, tree shakable, only used icons ship.
- One wrapper owns stroke, color and accessibility.

**Cons**:
- Needs a token, one dev dependency (`svgo`) and a script with tests.
- Breaks loudly if Figma changes its export or variant names.

### Option 2: Claude pulls each icon through the Figma tool, no script

Each icon is exported through the Figma connection and saved by hand or by Claude.

**Pros**:
- No token, no script, works today.

**Cons**:
- About 1 to 2k tokens per icon (the call, the response and the download), paid again for every icon, and cleaning is repeated by hand each time.
- Nothing enforces the variant or the cleaning, so icons drift.

### Option 3: Export everything once and commit it

Export all 1,399 icons in both versions as SVG files, 1 to 2 MB in the repo.

**Pros**:
- Nothing to sync later.

**Cons**:
- Ships or stores icons nobody uses and widens the licensing exposure.
- Still needs the cleaning and component work, plus a way to pick icons.

### Option 4: One `Icon` component with a name prop, or an SVG sprite

`<Icon name="clock" />` backed by a lookup table, or a sprite file referenced with `<use>`.

**Pros**:
- Fewer imports, one cached file for a sprite.

**Cons**:
- A lookup table bundles every icon in it, and the name type needs its own upkeep.
- A sprite is harder to type, style per variant and test in stories.

## Rationale

Option 1 fits the forces. The cost that matters most is not code, it is repeated lookup cost in the AI loop, and a script moves that cost to zero for the SVG and a few hundred tokens for finding the name. A committed manifest records exactly which style and which icons Stint uses, so the "one style" rule is enforced by the script and not by memory. Components were chosen over a name prop because the project rule is named exports with strict types, and because only used icons ship.

Stroke scaling needs no code of its own. The outline icons are drawn with live strokes of width 2 in a 24 unit box; if the SVG keeps `viewBox="0 0 24 24"` and does not set `vector-effect`, the browser scales the stroke with the width and height. Checking the export confirmed this (see evidence). The filled versions are plain filled shapes and scale the same way.

You chose the token (REST) route; the runner up was the Figma tool route (Option 2), which stays as the fallback for a one off icon when no token is at hand. You also chose the grep index over live Figma search, the fixed size scale over free sizes, and SVGO plus one small custom step over a hand parser.

## Evidence

**Token cost, measured**:
- `get_metadata` on the icon page (node `7:118`) returned **5,858,375 characters** (about 5.3 MB of XML, roughly 1.5 million tokens), over the tool limit. It lists 1,399 icon rows and 42,075 variant symbols. Never call it on this page.
- A single `download_assets` call on one variant returns a few hundred characters of JSON and a short lived URL; the SVG bytes download with `curl` outside the model context. In practice about 1 to 2k tokens per icon including the call.
- The index file is about 1,400 lines (estimated 60 KB, about 15k tokens if read whole), so the rule is grep it, never read it whole. A grep returns a few lines.
- The script route uses no model tokens for the SVG at all.

**What the file looks like**:
- Page `❖ Icons`, 32 category frames (Arrows, Time & Date, Edit, Layout, and so on), 1,399 icon rows, all with unique primary names. Each row is a component set named `primary, alias, alias` (some aliases written without a space, like `chain-link-1,url`).
- Every row has all 8 variants of `filled` (on, off) by `radius` (0 to 3) and `join`; the Stint choice is the radius 1, round join pair, which is columns 5 (`filled=off`) and 6 (`filled=on`), as you said. All 1,399 rows have both variants.
- Outline export: live paths with `stroke-width="2"`, `stroke-linecap="round"`, `stroke-linejoin="round"`, `stroke="black"`, `fill="none"`. Filled export: one `fill="black"` path with `fill-rule="evenodd"`, no stroke.
- A raw export (from the Figma tool; the REST export turned out to have none of this, confirmed in the build) also contains a black 24 by 24 background `rect`, a large white page `rect` and two or three wrapper groups. The cleaning step removes all of them; the two probed exports (arrow up circle, outline 793 bytes and filled 914 bytes) become the test fixtures.

**Prototype icons and likely Central matches** (candidates from searching names and aliases; the engineer confirms in build task 7):

| Prototype (`pixelarticons`) | Central candidate |
|---|---|
| calendar | `calendar-1` |
| cancel | `circle-x` |
| check | `checkmark-1` (or `checkmark-1-small`, `checkmark-2`) |
| checkbox | `square-check` |
| chevron-left, chevron-right | `chevron-left`, `chevron-right` (also `-small`) |
| clipboard | `clipboard` |
| clock | `clock` |
| close | `cross-large` (or `cross-small`) |
| copy | `square-behind-square-1` |
| cut | `scissors-1` |
| external-link | `square-arrow-top-right` |
| file-text | `file-text` |
| folder | `folder-1` |
| link | `chain-link-1` |
| loader | `loader` |
| lock | `lock` |
| logout | `arrow-box-left` |
| menu | `bars-three` |
| more-vertical | `dot-grid-1x3-vertical` |
| notes | `notes` (or `note-text`) |
| pencil | `pencil` |
| play | `play` |
| plus | `plus-large` (or `plus-small`) |
| repeat | `arrows-repeat` (or `repeat`) |
| settings-cog | `settings-gear-1` |
| trash | `trash-can` |
| warning-diamond | `warning-sign` |
| zap | `zap` |
| book-open, map-pin | no clear match found by name; search the index |

**Why a script and not just MCP**: the Figma MCP tools are built for reading a design, not for bulk export, and each call spends model tokens. REST needs a token but keeps the model out of the loop.
