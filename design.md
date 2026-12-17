---
name: Stint v2
source: figma
figma: file XdMqWjEsKmr3gcvzPFwuHX (Stint), section Stint Main (node 2614:13652)
tokens: src/index.css
components: src/ui/
spec: docs/specs/0002-visual-direction-design-system/index.md
---

# Stint design system (v2)

The written source of truth for how Stint looks. Token **values** live in `src/index.css` (the `@theme static` block). This file says what each token is for and which Figma value it comes from. If this file, the CSS and Figma disagree, Figma wins: update `src/index.css` and this file together, in one commit.

## Character

A quiet, light, neutral calendar. Near white surfaces on a light gray canvas, near black text, gray icons, soft hairlines and very light shadows. Color comes only from project tints on grid items and from the black (inverse) surface of a running Stint. Geist everywhere. Dense but calm: 12 to 14 px type, 36 to 40 px controls, rounded 12 to 16 corners.

## Build mandate

- Build every screen from `src/ui/` parts and v2 tokens. Never invent a value: if a value you need is missing, add a token here and in the CSS first.
- Components in `src/ui/` use **semantic tokens only**: no primitives (`neutral-*`), no raw hex, rgb, oklch or px values, no arbitrary `[...]` classes. This keeps a dark theme a values swap. Check (must find nothing):
  `find src/ui -name '*.ts*' ! -name '*.stories.tsx' -print0 | xargs -0 grep -En '#[0-9a-fA-F]{3,8}\b|rgb\(|oklch\(|[0-9]+px|\[[^]]*\]|neutral-'`
- Every control is a real `button`, input or Radix part, reachable by Tab, with the focus glow on `:focus-visible`.
- Icons come in as a `ReactNode` slot, filled with the Central icon components from `src/ui/icons/` (see Icons).
- Merge classes with `cn()` from `@/lib/utils`; it knows the v2 size, radius and shadow names.

## Units

The root font size is 14 px (`html { font-size: 87.5% }`), so the app still follows the browser's font setting. Every size token is **named by its px value** and written in rem (`px / 14`).

## Type

Geist variable only (`--font-sans`, also used for `kbd` and `code`). Three sizes, each with a normal line height:

| Token | Size | Utility |
|---|---|---|
| `--text-12` | 12 px | `text-12` |
| `--text-13` | 13 px | `text-13` |
| `--text-14` | 14 px | `text-14` |

House pairings (read from Figma; Figma has no named text styles yet):

| Use | Classes |
|---|---|
| Popup titles | `text-14 font-semibold` |
| Control labels and values (buttons, segments) | `text-13 font-medium` |
| Body, field text, placeholders | `text-13 font-normal` |
| Key chips, day labels, grid item text and meta chips | `text-12 font-medium` |
| Menu items | `text-12 font-normal` |

## Color

### Primitives

Feed the roles below and the Foundations page. Never used in components.

| Token | Value |
|---|---|
| `neutral-0` | #ffffff |
| `neutral-5` | #fcfcfc |
| `neutral-10` | #f6f6f6 |
| `neutral-20` | #ededed |
| `neutral-30` | #c6c6c6 |
| `neutral-40` | #a8a8a8 |
| `neutral-50` | #8d8d8d |
| `neutral-60` | #6f6f6f |
| `neutral-70` | #525252 |
| `neutral-80` | #393939 |
| `neutral-90` | #262626 |
| `neutral-100` | #161616 |
| `red` / `teal` / `amber` | #da2f35 / #0d8c7d / #ff990a |

### Semantic roles

| Token | Value | Figma variable | Used for |
|---|---|---|---|
| `background` | neutral-0 | `backgorund` (typo in Figma) | popups, controls, grid |
| `subtle` | neutral-5 | `subtle` | link field, read only field |
| `card` | neutral-5 | `card` | paused Stint bar |
| `muted` | neutral-10 | `muted` | app canvas, unselected segment, toggled on button, grid item fill, highlighted menu item |
| `foreground` | neutral-100 | `foreground` | main text |
| `foreground-secondary` | neutral-80 | `foreground-secondary` | progress fill |
| `foreground-tertiary` | neutral-60 | `foreground-tertiary` | link text, reminder time |
| `icon` | neutral-50 | `icon` | icons, key chip text, unselected segment text, placeholders |
| `muted-foreground` | neutral-30 | `muted-foreground` | disabled, strikethrough done items |
| `border` / `input` | neutral-20 | `border` / `input` | hairlines, hover fill, key chip fill, progress track |
| `ring` | neutral-30 | `ring` | focus glow |
| `inverse` | neutral-100 | `foreground` on the Stint bar | running Stint bar and block, today pill |
| `inverse-border` | neutral-80 | `foreground-secondary` | inverse hairline, dark key chip, inverse meta chip |
| `inverse-foreground` | neutral-0 | `backgorund` | text and icons on inverse |
| `inverse-hover` | neutral-90 | not in Figma | hover and press on inverse |
| `destructive` / `success` / `warning` | red / teal / amber | not in Figma | invalid fields, status |

`card` and `subtle` share a value on purpose (Figma keeps both names).

### Project colors and tints

Each project has a base dot color and a soft tint fill. Bases follow the MVP rule `oklch(0.7 0.13 <hue>)`. Three tints come from Figma, and five are derived at `oklch(0.95 0.03 <hue>)` to match them. Text on a tint is always `foreground`.

| Project | Hue | Base | Tint | Tint source |
|---|---|---|---|---|
| red | 25 | `project-red` | `project-red-tint` #ffe5e5 | Figma `ds/red/300` |
| orange | 60 | `project-orange` | `project-orange-tint` | derived |
| yellow | 95 | `project-yellow` | `project-yellow-tint` #fef0cd | Figma `ds/amber/300` |
| green | 145 | `project-green` | `project-green-tint` | derived |
| teal | 190 | `project-teal` | `project-teal-tint` | derived |
| blue | 250 | `project-blue` | `project-blue-tint` #e0f0ff | Figma `ds/blue/300` |
| violet | 295 | `project-violet` | `project-violet-tint` | derived |
| pink | 345 | `project-pink` | `project-pink-tint` | derived |

Which project maps to which key belongs to the data model, not here.

## Spacing and sizes

One base, `--spacing: calc(1rem / 14)`: any number N in a spacing or size class means N px (`p-10`, `h-36`, `size-18`, `gap-6`). Figma uses 2, 4, 6, 8, 10, 12 and 16 for gaps and padding.

| Size | Where |
|---|---|
| 40 tall (`lg`) | bottom bar buttons and Stint bar |
| 36 tall (`md`) | controls, fields and popup header inside popups |
| 24 tall | menu items |
| 20 tall | meta chips |
| 16 tall | key chips |
| `w-popup-sm` 280 px | process, routine and reminder popups |
| `w-popup-md` 360 px | event and Stint popups |
| `w-popup-calendar` 298 px | date range panel (Figma `2615:14324`) |
| `w-panel` 360 px | side panel (Plan, Stats) |
| `w-stint-bar` 440 px, `min-w-stint-bar-min` 240 px | Stint bar slot, widest and narrowest |

## Radius

| Token | Value | Where |
|---|---|---|
| `rounded-4` | 4 | key chips, meta chips, today pill, progress |
| `rounded-8` | 8 | menu items |
| `rounded-12` | 12 | buttons, fields, segmented control, Stint bar, grid items |
| `rounded-16` | 16 | popups, menus, mini calendar surface |
| `rounded-full` | full | avatar |

## Shadow

| Token | Value | Figma | Where |
|---|---|---|---|
| `shadow-sm` | `0 1px 2px 1px` black 3% | `shadow/sm` | outline buttons, fields |
| `shadow-overlay` | `0 2px 4px 1px` black 6%, `0 3px 8px 0` black 8% | `overlay` | popups, menus |
| `shadow-focus` | `0 0 3px 1px` `ring` at 80% | v1 | focus glow |

Figma's buttons draw a slightly lighter shadow (`0 1px 1px` at 3%); code uses `shadow-sm` for both, a difference too small to see.

## Icons

Icons are the Central set (Figma file `facryGE2Xiq81vS46Jptbt`, canvas `7:118`), generated into `src/ui/icons/` as one typed component per icon, for example `<Calendar1Icon size={16} />` (import from `@/ui/icons`). Never draw an SVG by hand and never edit a generated file.

Icons color with `currentColor`, default `text-icon` (`inverse-foreground` on inverse). Allowed sizes (any other number is a type error), default 16:

| Size | Where |
|---|---|
| 12 | meta chips |
| 14 | grid item type, menu items |
| 16 | controls, fields |
| 18 | popup title |
| 20 | Stint bar logomark |
| 24 | Central's native size, large empty states |

**Stroke.** Every icon is drawn in a 24 unit box with a 2 unit stroke, so the stroke scales with the size: `size / 12` px (24 gives 2, 20 gives 1.67, 16 gives 1.33, 12 gives 1). Joins are round. Only the Central style `stroke=2, radius=1, join=round` is used.

**Outline and filled.** Outline is the default. Use `filled` for an on or done state (a pressed heart, a checked box, a done mark), the way the Figma design does. Filled icons are solid shapes with no stroke.

**Accessibility.** An icon with no `aria-label` is hidden from screen readers (`aria-hidden`). Give it an `aria-label` only when it carries meaning on its own. An icon only button always has an `aria-label` (required in `IconButton`'s type).

**The Stint logomark** is not a Central icon. `StintMark` (`src/ui/StintMark.tsx`) is written by hand from the Figma frame `logomark-stint`, takes the same `size`, color and accessibility props as an icon, and is never touched by sync.

### Adding an icon

1. Search the name index, never open it whole: `grep -i clock src/ui/icons/central-index.txt` (lines are `name | aliases | category`).
2. Add `{ "name": "<name>" }` to `src/ui/icons/icons.manifest.json` (`componentName` only if the name starts with a digit; `was` for the old pixel icon it replaces).
3. Run `npm run icons:sync`. It needs `FIGMA_TOKEN` (a read only "File content" token) in `.env.local`. Tokens expire; a 403 means make a new one.
4. Commit the generated files. Add nothing else: no manual edits, no SVG.

A sync run prints a note for any icon whose Figma shape has a square or butt cap; it is drawn round, so look at it once.

**Rule for the AI:** never call Figma metadata or design tools on the Central icon page (it is 5.8 MB). Find icons with `grep` on `central-index.txt` and add them through the manifest and sync only.

## Components (`src/ui/`)

| Part | Notes |
|---|---|
| `Button` | variants `outline` (default), `muted`, `ghost`, `inverse`; sizes `md` 36, `lg` 40; radius 12, px 10, gap 8, `text-13 font-medium`; optional leading `icon`, trailing `shortcut` chip, `pressed` toggle, `asChild` |
| `IconButton` | square 36 or 40, same variants, required `aria-label` |
| `KeyChip` | 16 tall, min 16 wide, px 4 when longer than one character, radius 4; `light` (`input` fill, `icon` text) or `dark` (`inverse-border` fill, `input` text); hidden from screen readers |
| `SegmentedControl` | Radix RadioGroup; joined segments overlapping by 1, outer radius 12; selected `background` + `foreground`, others `muted` + `icon` |
| `MetaChip` | 20 tall, px 4, gap 2, radius 4, 12 icon; `default` or `inverse` |
| `TaskCheckbox` | `role="checkbox"`, a 14 `square-placeholder` or filled `square-check` in a 24 target; Space and click toggle |
| `Ratio` | `done/total` with the first number softer |
| `TextField` / `TextArea` | 36 tall field (px 10, gap 8) and a 64 minimum area (p 10) that grows with its content; radius 12, `border`, `shadow-sm`; invalid uses a `destructive` border, read only uses `subtle` and no shadow |
| `LinkField` | 36 tall, `subtle` fill, an editable input in `foreground-tertiary` text, trailing "Open link" only for http, https and mailto |
| `TimeSelect` | Radix Select; an outline button (`clock`, the time, `chevron-bottom`) over a list in the menu surface, 240 tall at most, rows 24 tall, the selected one checked and in view |
| `RichTextField` | TipTap, loaded lazily; the text area surface, 64 to 160 tall then scrolls; web links only, no toolbar |
| `ProgressBar` | 4 tall `input` track, `foreground-secondary` fill, optional 40 wide percent |
| `PopupShell` | Radix Popover, non modal dialog; p 6, gap 6, radius 16, `shadow-overlay`; header 36 tall, title starts at 10, 18 icon, `text-14 font-semibold`, actions gap 4, close present; the header icon, `⋯` and close are `foreground-secondary`, and `⋯` and close are `outline` buttons; `header="hidden"` drops the row (title for screen readers only, no close) for panels Figma draws without one, like the date range panel |
| `Menu`, `MenuItem`, `MenuRadioItem`, `MenuSeparator` | Radix DropdownMenu, non modal; surface p 4, items gap 2, radius 16, minimum 112 wide; item 24 tall, px 6, gap 4, radius 8, 14 icon, `text-12 font-normal`; highlighted item `muted` |

The create menu (spec 0009, `src/features/create-menu/`) is the one modal `Menu`: it opens at the pointer on an empty grid click (its top left corner on the pointer, `sideOffset` 0), at least 120 wide (it grows so every label shows in full), rows `create Stint`, `create Task`, `create Note`, `create Event` with the Stint logomark, `square-check`, `text-edit` and `calendar-1`. Each row carries a trailing key chip (`S`, `T`, `N`, `E`) through `MenuItem`'s `shortcut` prop, an addition to Figma `Element creation 1/2`. Being modal, a click away only closes it, and the page behind does not scroll.

Figma values that differ from spec 0002 (Figma wins, read at build time): meta chips are 20 tall, not 18 (frame `2617:670`). Menu items are 24 tall with a 4 gap and a 2 gap between rows, not 26 and 8 (frame `2617:1697`).

## States

Per button variant:

| Variant | Rest | Hover and press | Toggled on (`pressed`) | Text and icon |
|---|---|---|---|---|
| `outline` | `background`, `border` hairline, `shadow-sm` | `border` fill (press drops the shadow) | `muted` fill, no border, no shadow | `foreground`, icon `icon` |
| `muted` | `muted`, no border, no shadow | `border` fill | same as rest | `foreground`, icon `icon` |
| `ghost` | transparent | `border` fill | `muted` fill | `foreground`, icon `icon` |
| `inverse` | `inverse`, `inverse-border` hairline | `inverse-hover` | `inverse-hover` | `inverse-foreground` |

- Hover uses `border`, not `muted`, because `muted` is also the canvas color and would be invisible there.
- Color changes transition over 100 ms.
- Disabled: the native `disabled` attribute (leaves the Tab order, never fires), `opacity-50`, `cursor-not-allowed`.
- Focus: `outline-hidden` plus `shadow-focus` on `:focus-visible` only. `outline-hidden` keeps an outline in Windows High Contrast mode. A focused segment gets `z-10` so neighbors do not clip its glow. Menu items show the `muted` highlight instead of a glow.
- Radix open and checked states use the `state-open:` and `state-closed:` variants from `src/index.css`, or `aria-checked:` and `data-highlighted:`, never arbitrary selectors.

## Motion

Popups and menus fade and scale from 0.98 to 1 (`animate-popup-in`, 120 ms ease out) and back (`animate-popup-out`, 80 ms ease in), from Radix's transform origin. Under `prefers-reduced-motion: reduce`, both are `none`. No motion package.

## Shell

The page frame (spec 0005, Figma `Weekly View` `2614:13653`). Code in `src/app/shell/`.

- **Canvas**: `muted`, `h-dvh`, never scrolls. Padding 16 on top, left and right, 12 below; gap 12 between the content row and the bottom bar.
- **Calendar card** (`main`): `background`, radius 12, no border and no shadow (Figma `2614:13654`). Content scrolls inside it.
- **Bottom bar** (`nav`, 40 tall): three zones with gap 12. The left and right zones are equal width (`flex-1 basis-0`), so the middle zone sits on the window's center. Left: date range button. Middle: Stint bar slot, `w-stint-bar-fit` (440 wide, shrinking to 240 while the two side zones keep 224 each). Right: Stats, Plan (gap 8) and the 36 round avatar.
- **Stint bar** (`src/features/stint-bar/`, 40 tall, `rounded-12`, spec 0013): empty is a `background` text field with `border` and `shadow-sm`; running is `inverse` with `ring` icons and dark key chips; paused is `card` with `foreground-tertiary` text and icons; time's up is `warning` with `foreground` text and a pulsing dot (still under reduced motion).
- **Time's up screen**: a modal dialog over `background/70`, `w-popup-sm`, the `PopupShell` surface. Escape hides it, a click outside does not. It carries `data-modal-screen`, so popups behind it stay open.
- **Side panel** (`aside`): same look as the calendar card, `w-panel`. From 1024 px (`lg`) it sits beside the card and narrows it; below that it lies over the right of the card with `shadow-overlay`.
- **Notes overlay**: a modal dialog on a `inverse` 20% veil, `animate-popup-in`.
- Below 768 px the desktop shell still renders until the phone day list (feature 21).

## Week grid

The week view (spec 0006) lives in `src/features/week-grid/`; the base item look is `CalendarBlock` and `CalendarRow` in `src/ui/calendar-item/`.

- Sizes in design px at the 14 px root: 88 per hour, 60 gutter, 48 header, rows 20, notes 40, 4 between stacked items, 16 per overlap level (at most 3). Tokens `--grid-hour`, `--grid-gutter`, `--grid-header`, `--grid-row` in `src/index.css`; the same numbers live in `src/lib/time-grid.ts` and a test keeps them equal.
- An item is a block (events, Stints: as tall as their length, 20 at least), a 20 tall row (tasks, routines, processes, reminders) or a 40 tall note. Fill is the project's `-tint`, `muted` without a project. The top 20 px of a block, and all of a row or note, is its title line, and no later item ever covers it.
- The now line is a `border` hairline across the week with a `foreground` segment and tick over today's column, drawn under the items. The gutter shows the exact time in bold.


## Month view

The month view (spec 0007) lives in `src/features/month-view/`; items are the same `CalendarRow` as the week grid.

- Sizes in design px: 8 between cards, a 40 tall card header, a 86 minimum card (header, two 20 rows 2 apart, 4 below). Tokens `--month-gap`, `--month-card-header`, `--month-card-min` in `src/index.css`; `geometry.ts` holds the same numbers and a test keeps them equal.
- The grid sits on a `muted` fill with no padding, so white cards read like Figma's canvas. Cards of the shown month are `background`, cards of other months `subtle` with a `muted-foreground` number and `opacity-60` on their rows. Today's number is an `inverse` chip with `rounded-4`.
- Rows are 20 tall, 2 apart, 3 in from each side. A card shows `max(2, floor((height - 44 + 2) / 22))` rows; a longer day shows one fewer and `+N items` in the last slot (`muted` fill, `foreground-tertiary` text).
- Figma draws month rows with a 6 radius and 12 text; the shared `CalendarRow` keeps its 4 radius and 13 text, because the radius scale has no 6.

## Moving, stretching and the item menu

Spec 0015. The look comes from the item itself; nothing here has its own Figma frame yet.

- While dragging, the pressed item stays in place at `opacity-50`. A preview of it (its own `CalendarBlock` or `CalendarRow`, with `shadow-overlay`) sits at the drop slot, full column width, and shows its new time at the right of the title line (`text-12`, `foreground-secondary`). In the month view a `CalendarRow` follows the pointer and the card under it takes the `shadow-focus` ring.
- Events and finished Stints have a 6 tall stretch zone along the bottom edge (`cursor-ns-resize`); on hover a 16 by 2 bar in `foreground-tertiary` shows in it. While stretching, the block shows its range the same way as the preview.
- The right click menu is the `Menu` look (`src/ui/ContextMenu.tsx`): Copy, Cut, Paste, a separator, Clear, each with a `KeyChip`. Rows that do not apply are left out (a running Stint offers Copy only); Paste is dimmed while the clipboard is empty.
- Spoken status messages go through the one `LiveAnnouncer` region in the app shell (`announce(text)` from `src/ui/announce.ts`).

## Date range panel

The date range button's panel (spec 0008, Assumed, Figma `Interaction Calendar` `2615:14322`) lives in `src/features/date-range/`.

- A header less `PopupShell`, `w-popup-calendar`, above the button, aligned to its start. Inside: the calendar card, then the Weekly / Monthly `SegmentedControl` (192 wide) and an outline `Today` button, 8 apart at least.
- Calendar card: `background`, `border`, radius 12, `shadow-sm`, p 6. A 36 tall header (month name `text-13 font-medium` from 6 in, two ghost chevron `IconButton`s), a 24 tall weekday row, then always six weeks of 28 tall day buttons, 2 apart, so the height never changes.
- Days are `text-12 font-medium`, radius 8, `border` on hover. Other months use `foreground-tertiary` (not `muted-foreground`, since they stay clickable). Today is an `inverse` chip. The days the view shows sit on a `muted` band, rounded 8 where it starts and ends on each row.
- Weekday letters are `foreground-tertiary`; their full names are read by screen readers.

## Event popup

The popup of an event (spec 0010, Figma `overlay-event` `2618:2660`) lives in `src/features/item-popup/`.

- `PopupShell` at `w-popup-md`, beside its grid item (`side="right"`, tops aligned). The title is edited in the header; then the heart, `⋯` and close. The header icon (`calendar-1`) and `hourglass` are filled, and the bottom row's icons are `foreground-secondary`. A new start or end scrolls the grid to the event, so the popup stays beside it.
- The heart picks the project: a `muted` button with the outline heart without one, the filled heart in the project's base color with one, `muted-foreground` on a deleted project.
- Body: `LinkField`, `RichTextField`, then one row with length, repeat (`D` `W` `M`, the icon alone when off), start and end. The two time controls share the space left.

## Stint blocks

The three looks of a Stint (spec 0011, Figma `2617:1226`, `2617:1450`, `2617:1250`). The look is in `src/ui/calendar-item/`, the labels come from `stintFacts` in `src/lib/calendar-item.ts`.

- **Finished**: the project tint (`muted` without one), the Stint logomark in `foreground-secondary`, up to two `MetaChip`s 4 in from the bottom left, 2 apart: focused time (`hourglass`, filled) and tasks (`square-check`). No chips under 48 px.
- **Running**: `inverse` fill, `inverse-foreground` text, `inverse` chips, and an `inverse-foreground` ring when selected. The focused chip reads `focused/planned`.
- **Paused**: `muted` fill, `foreground-tertiary` text with `(paused) ` before the name, the logomark in `icon`. Figma draws its own gray mark here; the logomark is used instead.
- In a ratio (`1/3`, `22m/50m`) the first number is softer: `foreground-tertiary` on light fills, `ring` on black (`src/ui/Ratio.tsx`).
- An `untitled` block on a project tint is `foreground-secondary`, because `foreground-tertiary` falls below 4.5:1 there.
- Month rows take the running and paused fills, with no chips.
- Durations read `1h20m` (`formatLength`); Figma draws decimal hours.

## Stint popup

The popup of a Stint (spec 0011, Figma `overlay-stint` `2618:2362`) lives in `src/features/item-popup/stint/`.

- `PopupShell` at `w-popup-md`; the 20 logomark, the title field, then the heart, `⋯` and close.
- Tasks box: `background`, `border`, radius 12, `shadow-sm`, p 10. Lines are 28 tall, 2 apart, `muted`, radius 8, a 14 `TaskCheckbox` 6 in and `text-12`; a done task is struck through in `foreground-tertiary`. The add line has no fill. Eight task lines and the add line show, then it scrolls.
- Notes: `RichTextField`.
- Bottom row: three read only cells, 36 tall, 6 apart: focused time, tasks, time range. The range takes what it needs and the other two share the rest.

## Task, routine, process and reminder rows

The compact rows (spec 0012, Figma `2617:670`). The parts are `CalendarRow`, `RowCheckbox` and `RowTrailing` in `src/ui/calendar-item/`; the facts come from `rowFacts` in `src/lib/calendar-item.ts`.

- A task or routine has a `TaskCheckbox` over the icon slot: pointer only, and a press moves no focus. Keyboard users check off in the popup.
- Chips are `MetaChip`s flush right: routine repeat (`repeat`, `D` `W` `M`), process percentage, then `bell-2` when it reminds. A reminder shows its time in `text-12` instead. All hide under a 112 px row (`@row-chips`).
- Done (a checked task or routine, a process at 100) is struck through.
- Quiet text (done, the time, `untitled`) is `foreground-tertiary` on `muted` and `foreground-secondary` on a project tint, where the lighter gray falls below 4.5:1.

## Compact item popups

The popups of a task, routine, process, reminder and note (spec 0012, Figma `2618:2652` and `2615:14320`) live in `src/features/item-popup/<type>/`.

- **Task** (`md`): no header, one 38 tall `muted` line with its checkbox and text.
- **Routine** (`sm`): an 18 checkbox where the icon goes, the title, `⋯` (remind, stop repeating, remove this day), close, then the repeat `SegmentedControl`.
- **Process** (`sm`): `loader` or `circle-check`, title, `⋯` (remind, delete), close, then `Slider` and the percentage.
- **Reminder** (`sm`): the word `Reminder`, `⋯`, close, a 64 tall message and a `TimeSelect` with no chevron.
- **Note** (`md`): the event popup's header (with the heart) over a `RichTextField`.

## Notes view

A modal dialog on the `bg-inverse/20` veil (spec 0014, Figma `Notes`): at most 1108 by 660, else the window minus 16 on each side, padding 6 and gap 6. The 36 header holds the 18 `text-edit` icon, `Notes`, then ghost `⋯` and close, 38 wide. The list card is 240 wide, outlined with radius 12, only as tall as its rows, and scrolls on its own: month headers 38 tall in `foreground-tertiary`, note rows 57 tall with a hairline between them, both lines cut with an ellipsis. The selected row has the `muted` fill and a `foreground` label, others `foreground-secondary`; a focused row draws an inset `ring` so the card does not clip it. The detail card fills the rest: a 14 semibold title and a borderless rich text body, text starting 33 from the left and 25 from the top.

## Known accessibility exceptions

Chosen on purpose to match Figma (spec 0002), and revisited before public cutover (feature 33):

1. Text in `icon` gray (#8d8d8d) has 2.8 to 3.3:1 contrast on its backgrounds (key chips, unselected segments, placeholders), below WCAG AA's 4.5:1.
2. The `shadow-focus` glow (`ring` #c6c6c6) is below WCAG's 3:1 for non text. It is still drawn on every focusable part.

Because of these, Storybook's a11y check runs in `error` mode with only the axe `color-contrast` rule disabled (`.storybook/preview.tsx`). All other rules fail the test run, and a new low contrast color elsewhere will not be caught automatically, so check contrast by hand when you add one. The fix, when you choose it, is a token change only: `icon` text to `foreground-tertiary` and a dark 2 px ring.

## Syncing from Figma

1. Read the variables and the frame you changed with the Figma MCP (`get_variable_defs`, `get_metadata` on the node).
2. Update the token in `src/index.css` and its row here, in the **same commit**.
3. Run `npm test`: the Foundations story and the unit tests read the real CSS, so a typo or a lost token shows up there.
4. Open the Foundations story (`Foundations/Tokens` in Storybook) and compare it with Figma by eye.
