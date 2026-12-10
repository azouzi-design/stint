# 0002. Visual direction and design system v2

**Date**: 2026-12-10
**Status**: In Progress

## Summary

This spec turns the Figma v2 look (file `Stint`, section `Stint Main`) into code. It covers the tokens in `src/index.css` (the named colors, sizes and shadows every screen uses), a written style guide in a root `design.md`, and the base components every v2 screen is built from: buttons, key chips, segmented control, chips, fields, progress bar, popup shell and menu. The look stays the light neutral one you already have, with Geist only and soft project tints. It is built so a dark theme can be added later without touching components. Two accessibility gaps (light gray text and a soft focus glow) are kept on purpose to match Figma, and they are written down as known exceptions.

## Requirements

**User stories**:
- As the builder of every v2 screen, I want one set of tokens and base components that match Figma, so each screen is assembled from parts instead of restyled by hand.
- As a keyboard user, I want every control reachable with Tab and operable with Enter, Space or arrows, with a focus mark I can see.
- As you (the designer), I want one written guide that says which Figma value maps to which token, so code and Figma do not drift.

**Acceptance criteria**:
- **AC-1**: A root `design.md` documents type, color (neutrals, semantic roles, inverse surface, project colors and tints), spacing, radius, shadow, sizes, icon, focus, motion and state rules. Each token names its Figma variable or source value, and the doc ends with a "Known accessibility exceptions" section and a "Syncing from Figma" step.
- **AC-2**: `src/index.css` holds exactly the v2 token set in *Feature design* below: primitives, semantic roles (including `subtle` and the inverse trio), the 8 project colors with their tints, `shadow-sm` and `shadow-overlay`, radii, the spacing scale including `10`, type sizes `12`/`13`/`14`, and popup widths. The v1 leftovers listed below are gone.
- **AC-3**: Components in `src/ui/` use only token utilities. No raw hex, rgb, oklch or px values appear in their class names or styles (the one exception: `1px` hairlines via Tailwind's `border`).
- **AC-4**: `Button` renders variants `outline` (default), `muted`, `ghost` and `inverse` at sizes `md` (36) and `lg` (40), with optional leading icon and trailing `KeyChip`. `IconButton` is the square variant and requires an `aria-label` (a required prop in its type). Both are reachable by Tab, activate on Enter and Space, show the focus glow on `:focus-visible` only, and have the hover, press, toggled on (`pressed`) and disabled states in the variant table. A disabled button is skipped by Tab and never fires.
- **AC-5**: `KeyChip` renders a shortcut (`C`, `⌘+P`) in `light` and `dark` tones, 16px tall, square for one character and padded for longer ones. It is hidden from screen readers, and the control it labels exposes the shortcut through `aria-keyshortcuts`.
- **AC-6**: `SegmentedControl` (Radix RadioGroup) shows joined segments, the selected one white with foreground text and the others muted. Arrow keys move to and select the next segment, and exactly one value is selected at all times.
- **AC-7**: `MetaChip` (the small grid chips like `1.33h`, `W`, `2/8`, `12%`), `TextField`, `TextArea`, `LinkField` (subtle background, leading link icon, trailing open icon) and `ProgressBar` (`role="progressbar"` with `aria-valuenow` and a required label) render to the Figma values. Long text truncates with an ellipsis instead of wrapping where Figma truncates. `LinkField` only turns `http:`, `https:` and `mailto:` URLs into links.
- **AC-8**: `PopupShell` (Radix Popover) renders the Figma popup: 6 padding and gap, radius 16, `shadow-overlay`, a header with an 18px type icon, a 14 semibold title, and optional heart, `⋯` and close icon buttons. It is a non modal dialog named by its title, stays on screen near its trigger or anchor (collision handling), closes on Esc and outside click, and returns focus to the trigger (or the anchor when opened from a grid item). `Menu` and `MenuItem` (Radix DropdownMenu) render the create menu surface with arrow key navigation and a highlighted item.
- **AC-9**: Every component has Storybook stories for each variant and state, with play functions covering keyboard use. The a11y addon runs in `error` mode with only the axe `color-contrast` rule disabled, and all stories pass.
- **AC-10**: A Storybook "Foundations" page shows every color, tint, type size, radius, shadow and spacing token by name, rendered from the real tokens.
- **AC-11**: Under `prefers-reduced-motion: reduce`, popups and menus appear with no animation.

## Decision

**Chosen option**: Option 1: Figma faithful tokens in two layers, plus a small Radix based kit.

Tokens are read once from Figma through the MCP into `src/index.css` as primitives, then semantic roles. Figma's raw sizes become size tokens. Components are written by hand in `src/ui/` directly on the installed `radix-ui` package (not through `shadcn add`, which would rewrite `src/index.css` with its own variables and bring 4px based classes), styled only with tokens. `design.md` at the repo root is the written source of truth that maps every token to its Figma value.

**Implementation skills**: `shadcn` (`shadcn-ui/ui`, `.claude/skills/shadcn/`) · `vercel-composition-patterns` (`vercel-labs/agent-skills`, `.claude/skills/vercel-composition-patterns/`) · `write-stories` (`storybookjs/skills`, `.claude/skills/write-stories/`) · `test-stories` (`storybookjs/skills`, `.claude/skills/test-stories/`)

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Feature design

**Design source**: Figma file `XdMqWjEsKmr3gcvzPFwuHX` (`Stint`), section `Stint Main` (node `2614:13652`), read through the Figma MCP. The frames that define the system: `overlays` (`2615:14320`, popups, fields, segmented control, progress), `Calendar Items by type` (`2617:670`, grid items and meta chips), `navigation` (`2617:731`, bottom bar buttons and key chips), `Stint-bar states` (`2616:506`, the inverse surface), `Element creation 1/2` (`2617:1697`, create menu), `Interaction Calendar` (`2615:14322`, the segmented View switcher). If a value below disagrees with Figma at build time, Figma wins: update the token and `design.md` together.

**Data model sketch** (the token model; no stored data):

*Base unit*: keep `html { font-size: 87.5% }` (14px root). Every size token is named by its px value and written in rem (`px / 14`), so `p-12` is 12px and still follows the browser's font setting.

*Primitives* (unchanged from v1, they match Figma): `neutral-0` #ffffff · `neutral-5` #fcfcfc · `neutral-10` #f6f6f6 · `neutral-20` #ededed · `neutral-30` #c6c6c6 · `neutral-40` #a8a8a8 · `neutral-50` #8d8d8d · `neutral-60` #6f6f6f · `neutral-70` #525252 · `neutral-80` #393939 · `neutral-90` #262626 · `neutral-100` #161616 · `red` · `teal` · `amber` (status hues, unchanged).

*Semantic roles* (components use only these, which is what makes dark mode a values swap later):

| Token | Value | Figma variable | Used for |
|---|---|---|---|
| `background` | neutral-0 | `backgorund` (typo in Figma) | popups, controls, grid |
| `subtle` | neutral-5 | `subtle` | link field |
| `card` | neutral-5 | `card` | paused Stint bar |
| `muted` | neutral-10 | `muted` | app canvas, unselected segment, pressed or on button, grid item fill |
| `foreground` | neutral-100 | `foreground` | main text |
| `foreground-secondary` | neutral-80 | `foreground-secondary` | progress fill |
| `foreground-tertiary` | neutral-60 | `foreground-tertiary` | link text, reminder time |
| `icon` | neutral-50 | `icon` | icons, key chip text, unselected segment text, placeholders |
| `muted-foreground` | neutral-30 | `muted-foreground` | disabled, strikethrough done items |
| `border` / `input` | neutral-20 | `border` / `input` | hairlines, key chip fill, progress track |
| `ring` | neutral-30 | `ring` | focus glow |
| `inverse` | neutral-100 | (`foreground` on Stint bar) | running Stint bar, running Stint block, today pill |
| `inverse-border` | neutral-80 | (`foreground-secondary`) | inverse border, dark key chip fill |
| `inverse-foreground` | neutral-0 | (`backgorund`) | text and icons on inverse; dark key chip text is `input` |
| `inverse-hover` | neutral-90 | n/a (not in Figma) | hover and pressed fill on inverse |
| `destructive` / `success` / `warning` | red / teal / amber | n/a | unchanged |

`card` and `subtle` share a value on purpose (Figma keeps both names). v1's `popover` role is removed; popups use `background`.

*Project colors and tints* (8 pairs, each a base dot color and a soft fill). Bases keep the MVP rule: `oklch(0.7 0.13 <hue>)`. Tints: the three Figma ones are used exactly as given, and the other five are set at `oklch(0.95 0.03 <hue>)`, matching Figma's measured tints (blue L 0.948 C 0.026, red L 0.943 C 0.029).

| Project | Hue | Base token | Tint token | Tint value |
|---|---|---|---|---|
| red | 25 | `project-red` | `project-red-tint` | #ffe5e5 (Figma `ds/red/300`) |
| orange | 60 | `project-orange` | `project-orange-tint` | oklch(0.95 0.03 60) |
| yellow | 95 | `project-yellow` | `project-yellow-tint` | #fef0cd (Figma `ds/amber/300`) |
| green | 145 | `project-green` | `project-green-tint` | oklch(0.95 0.03 145) |
| teal | 190 | `project-teal` | `project-teal-tint` | oklch(0.95 0.03 190) |
| blue | 250 | `project-blue` | `project-blue-tint` | #e0f0ff (Figma `ds/blue/300`) |
| violet | 295 | `project-violet` | `project-violet-tint` | oklch(0.95 0.03 295) |
| pink | 345 | `project-pink` | `project-pink-tint` | oklch(0.95 0.03 345) |

Text on a tint is always `foreground` (15.6:1 or better). The set of project keys, the mapping from a stored project to a key, and the deleted or no project gray (MVP `DELETED_PROJECT_COLOR`) belong to the data model (feature 25); this spec only defines the 8 pairs.

*Type*: Geist variable only. Set `--font-sans: 'Geist', sans-serif` so Geist is the default everywhere, and drop `--font-geist` and every `font-geist` use. Size tokens: `--text-12` (12px), `--text-13` (13px), `--text-14` (14px), each with its `--text-N--line-height: normal` so the utility sets both, combined with `font-normal` / `font-medium` / `font-semibold`. Usage seen in Figma: 14 semibold for popup titles · 13 medium for control labels and values · 13 regular for body, field text and placeholders · 12 medium for key chips, day labels and grid item text and meta. `design.md` lists these four pairings as the house rules.

*Spacing*: replace the listed `--spacing-N` keys with one base, `--spacing: calc(1rem / 14)`. Tailwind v4 multiplies it by any number, so every spacing and sizing utility means N px in rem: `p-10`, `h-26`, `size-18` all work with no list to maintain. (Today, any missing key such as `10` falls back to Tailwind's 4px step, so `p-10` is 40px.) Figma uses 2, 4, 6, 8, 10, 12 and 16 for gaps and padding.

*Theme resets*: inside `@theme`, reset Tailwind's default namespaces before defining ours, `--color-*: initial`, `--text-*: initial`, `--radius-*: initial`, `--shadow-*: initial`, `--container-*: initial`, so defaults like `text-sm`, `rounded-md`, `shadow-md` or `bg-red-500` stop existing and only the v2 set is usable (AC-2).

*Radius*: `4` (key chips, meta chips, today pill, progress) · `8` (menu items) · `12` (buttons, fields, Stint bar, grid items) · `16` (popups, menus, the mini calendar surface) · `full` (avatar).

*Shadows*: `shadow-sm` = `0 1px 2px 1px rgb(0 0 0 / 0.03)` (Figma `shadow/sm`, used on controls and fields) · `shadow-overlay` = `0 2px 4px 1px rgb(0 0 0 / 0.06), 0 3px 8px 0 rgb(0 0 0 / 0.08)` (Figma `overlay`, popups and menus) · `shadow-focus` kept as v1 (`0 0 3px 1px` ring at 80%).

*Sizes*: control heights `36` (`md`, inside popups) and `40` (`lg`, bottom bar); both keep radius 12, px 10, gap 8 and `text-13`. Key chip 16 tall. Popup widths as container tokens, `--container-popup-sm: 20rem` (280px) and `--container-popup-md: 25.714rem` (360px); Tailwind v4 width utilities read `--container-*`, so `w-popup-sm` and `w-popup-md` work.

*Icon rules* (the icons themselves come with feature 7): icons color with `currentColor` and default to `text-icon` (`inverse-foreground` on inverse); sizes are 12 (meta chips), 14 (grid item type), 16 (controls), 18 (popup title), 20 (Stint bar logomark). Until feature 7 lands, components take the icon as a `ReactNode` slot, and stories use simple placeholder SVGs kept in a stories only helper (`src/ui/stories/placeholder-icons.tsx`), never shipped icons.

*Removed from v1*: `text-body`, `text-interactive`, `text-group-title`, `bg-button-shade`, `inset-shadow-button`, `shadow-md`, the `popover` color, `--font-geist`, the listed `--spacing-N` keys, and the radii `2`, `6`, `20`, `24`. Fix their uses in `src/app/App.tsx` and `src/lib/utils.ts` in the same change.

*Class merging*: `cn()` in `src/lib/utils.ts` uses tailwind-merge, which does not know custom tokens and would read `text-12` as a color and drop it next to `text-icon`. Replace the v1 `font-text-style` group with `extendTailwindMerge({ extend: { theme: { text: ['12','13','14'], radius: ['4','8','12','16','full'], shadow: ['sm','overlay','focus'] } } })` so sizes, radii and shadows merge correctly. Unit tested in `src/lib/utils.test.ts`.

**State transitions** (component states, not data):
Button and IconButton, per variant (rest · hover · active press · toggled on, via `pressed`):

| Variant | Rest | Hover | `:active` | `pressed` (toggle on) | Text and icon |
|---|---|---|---|---|---|
| `outline` | `background`, `border` hairline, `shadow-sm` | `border` fill | `border` fill, no shadow | `muted` fill, no border (the Figma heart) | `foreground`, icon `icon` |
| `muted` | `muted`, no border, no shadow | `border` fill | `border` fill | same as rest | `foreground`, icon `icon` |
| `ghost` | transparent, no border | `border` fill | `border` fill | `muted` fill | `foreground`, icon `icon` |
| `inverse` | `inverse`, `inverse-border` hairline | `inverse-hover` | `inverse-hover` | `inverse-hover` | `inverse-foreground` |

Hover uses `border` (not `muted`) because `muted` is also the app canvas color, so a `muted` hover would be invisible there. Color changes transition over 100ms. Disabled: native `disabled` attribute (leaves the Tab order, never fires clicks), `opacity-50`, `cursor-not-allowed`. Focus visible: `outline-hidden` plus `shadow-focus` (`outline-hidden` keeps an outline in Windows High Contrast mode, where shadows are not drawn).

- SegmentedControl item: unselected (`muted` fill, `icon` text) ↔ selected (`background` fill, `foreground` text, no extra shadow). The focused item gets `relative z-10` so neighbors do not clip its glow.
- PopupShell / Menu: closed → open → closed (Esc, outside click, close button, or a menu item chosen). Motion is plain CSS on Radix's `data-state` attribute: keyframes defined as `--animate-popup-in` and `--animate-popup-out` in `@theme` (opacity 0 to 1 and scale 0.98 to 1, 120ms ease-out in, 80ms ease-in out), with `transform-origin: var(--radix-popover-content-transform-origin)` (the menu's own variable for menus). No new package. Under `prefers-reduced-motion: reduce` both animations are `none`.

**API surface** (component props in `src/ui/`; named exports, Radix underneath):

| Component | Key props | Renders | Accessibility | Key failure to handle |
|---|---|---|---|---|
| `Button` | `variant: 'outline' \| 'muted' \| 'ghost' \| 'inverse'` (default `outline`), `size: 'md' \| 'lg'` (default `md`), `icon?: ReactNode`, `shortcut?: string`, `pressed?: boolean`, `asChild?` | 12 radius, px 10, gap 8, `text-13 font-medium`; per variant table above; `shortcut` renders a trailing `KeyChip` (`dark` tone on `inverse`) | native `button`; `shortcut` sets `aria-keyshortcuts` through `toAriaKeyshortcuts`; `pressed` sets `aria-pressed` | long label truncates; disabled never fires |
| `IconButton` | same variants, sizes and `pressed`, `icon: ReactNode`, `aria-label: string` (required), `shortcut?` (sets `aria-keyshortcuts` only, no chip) | square (36 or 40), 16px icon | required label in the type | missing label is a type error |
| `KeyChip` | `keys: string`, `tone: 'light' \| 'dark'` (default `light`) | 16 tall, min width 16, px 4 when more than one character, radius 4, `text-12 font-medium`; light: `input` fill, `icon` text; dark: `inverse-border` fill, `input` text | `aria-hidden` | none |
| `SegmentedControl` | `value`, `onValueChange`, `items: { value, label, shortcut? }[]`, `size: 'md' \| 'lg'`, `aria-label` (required) | joined segments (36 or 40 tall), outer radius 12, each with a hairline border overlapping its neighbor by 1px, `text-13 font-medium`, optional trailing `KeyChip` | Radix RadioGroup: arrow keys move and select, Tab enters and leaves the group | RadioGroup cannot be emptied, so one value always stays selected |
| `MetaChip` | `icon?: ReactNode`, `children` (text), `tone: 'default' \| 'inverse'` | 18 tall, px 4, gap 2, radius 4, 12px icon, `text-12 font-medium`; default: `background` fill, `border` hairline, `foreground` text; inverse (on a running Stint block): `inverse-border` fill, `inverse-foreground` text. Confirm height against frame `2617:670` at build time | plain text | content never wraps |
| `TextField` / `TextArea` | native input or textarea props, `icon?` (field only, leading) | field 36 tall, px 10, gap 8; area padding 10, minimum 64 tall (the reminder box), grows with content up to `max-h` from the caller, no resize handle; both radius 12, `border` hairline, `background`, `shadow-sm`, `text-13 font-normal`, placeholder `icon`. Focus: `shadow-focus` added, border unchanged. Disabled: `opacity-50`. `aria-invalid`: `destructive` border. Read only: no shadow, `subtle` fill | label through `aria-label` or a linked `label` (one is required) | overflow scrolls in the area, ellipsis in the field |
| `LinkField` | `href: string` (display only, editing the link is the calling popup's job) | 36 tall, `subtle` fill, `border`, `shadow-sm`, 16px link icon, `foreground-tertiary` `text-13` ellipsis text, trailing open icon | the open icon is an `<a target="_blank" rel="noopener noreferrer">` labelled "Open link", rendered only when `safeHref(href)` passes | long URLs truncate; an unsafe URL shows as plain text with no link |
| `ProgressBar` | `value: number` (0 to 100), `aria-label: string` (required), `showLabel?` | 4 tall track `input`, fill `foreground-secondary`, radius 4, gap 2, optional 40 wide right aligned `text-13 font-medium` percent | `role="progressbar"`, `aria-valuenow/min/max`, required label | clamps outside 0 to 100, rounds the shown percent |
| `PopupShell` | `open`, `onOpenChange` (the only close callback), `trigger?: ReactNode` or `anchor?: ReactNode` (an element to position against, for grid items), `icon`, `title`, `actions?: ReactNode` (heart and `⋯` buttons from the caller; close is always built in), `width: 'sm' \| 'md'`, `children` | the Figma popup (AC-8): `background`, `border` hairline, radius 16, `shadow-overlay`, p 6, gap 6; header 36 tall with 18px icon, gap 8, `text-14 font-semibold` title that truncates. Defaults: `side="right"`, `align="start"`, `sideOffset` 8, `collisionPadding` 8, max height `var(--radix-popover-content-available-height)` with the body scrolling | non modal Radix Popover; content is `role="dialog"` with `aria-labelledby` set to the title (`useId`); on open, focus moves to the first field if any, else the close button; on close, focus returns to the trigger, or to the anchor element when there is no trigger | collision keeps it on screen |
| `Menu`, `MenuItem`, `MenuSeparator` | Radix DropdownMenu parts; `MenuItem` has `icon`, `children`, `onSelect`, `shortcut?`, `disabled?` | surface `background`, `border` hairline, radius 16, `shadow-overlay`, p 4, width fits content (minimum 112); item 26 tall, px 6, gap 8, radius 8, 14px icon, `text-12 font-normal`, trailing `KeyChip` when `shortcut`; highlighted (hover or keyboard) item `muted`, no glow; disabled item `opacity-50`. Confirm sizes against frame `2617:1697` at build time | arrow keys, typeahead, Esc; `shortcut` sets `aria-keyshortcuts` | none |

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Any token | color, size, shadow value | Figma variable or measured frame value, listed in this spec and `design.md` |
| Five derived tints | tint color | derived: `oklch(0.95 0.03 <MVP hue>)` |
| Project base colors | dot color | MVP `prototype/lib/projects.ts` rule, `oklch(0.7 0.13 <hue>)` |
| Button / Menu | label, icon, shortcut text | props from the calling screen |
| `aria-keyshortcuts` | shortcut | derived: `toAriaKeyshortcuts(shortcut)` in `src/lib/keyshortcuts.ts`, a pure function mapping `⌘` to `Meta`, `⌥` to `Alt`, `⇧` to `Shift`, `⌃` to `Control`, `esc` to `Escape`, and `+` joins (`⌘+P` to `Meta+P`). The chip shows the Mac symbols everywhere for now; showing Ctrl off Mac belongs to the shortcuts feature |
| LinkField link | safe URL or none | derived: `safeHref(href)` in `src/lib/safe-href.ts`, a pure function returning the URL only for `http:`, `https:` or `mailto:`, else `undefined` |
| ProgressBar | percent | `value` prop, clamped and rounded |
| PopupShell | title, icon, actions | props from the calling screen (feature 14 onwards) |
| Foundations page | token names and values | derived: names parsed from `import css from '@/index.css?raw'` (a pure regex over the `@theme` block, unit tested), values read with `getComputedStyle` at render, so the page cannot drift from the CSS |

**Key invariants**:
- Components reference semantic tokens only, never primitives or raw values (AC-3). Primitives exist only to feed semantic tokens and the Foundations page, which lives in `src/app/foundations/` (outside `src/ui`) because it prints raw values.
- Every interactive part is a real `button`, input or Radix part, so keyboard support comes from the platform.
- Focus is shown on `:focus-visible` only, with `outline-hidden` plus `shadow-focus`. Menu items show the `muted` highlight instead.
- Exactly one segment is always selected.
- `design.md` and `src/index.css` change together in the same commit.

**Security model**: no data and no network, with one exception. `LinkField` renders a link users typed, so a stored `javascript:` or `data:` URL would run script on click. Only `safeHref` approved URLs (`http:`, `https:`, `mailto:`) become links, opened with `rel="noopener noreferrer"`.

**Accessibility exceptions** (chosen by you to match Figma, recorded in `design.md`):
- Text in `icon` gray (#8d8d8d) has 2.8 to 3.3:1 contrast on its backgrounds (key chips, unselected segments, placeholders), below WCAG AA's 4.5:1.
- The `shadow-focus` glow (`ring` #c6c6c6) is below WCAG's 3:1 contrast for non text. It is still drawn on every focusable part.
- Storybook disables only the axe `color-contrast` rule, in `.storybook/preview.tsx`, with a comment linking `design.md`. All other a11y rules fail the test run.

**Critical test scenarios**:
- Happy path: Tab through a story with a Button, a SegmentedControl and a PopupShell. Each shows the glow, Enter opens the popup, arrows move and select the segment, and Esc closes the popup with focus back on its trigger. Verifies **AC-4**, **AC-6**, **AC-8**.
- Failure case: an `IconButton` without `aria-label` fails `tsc`, and a disabled Button's click handler never fires. Verifies **AC-4**.
- Edge: a popup opened at the screen's right edge flips or shifts to stay visible, and a very long link truncates. Verifies **AC-7**, **AC-8**.
- Tokens: the Foundations story renders every token. Over `src/ui/**/*.tsx` minus `*.stories.tsx`, the pattern `#[0-9a-fA-F]{3,8}\b|rgb\(|oklch\(|\d+px|\[[^\]]*\]|neutral-` finds nothing (no raw values, no arbitrary values, no primitives). `cn('text-12', 'text-icon')` keeps both classes. Verifies **AC-2**, **AC-3**, **AC-10**.
- Pure helpers: `toAriaKeyshortcuts('⌘+esc')` is `Meta+Escape`; `safeHref('javascript:alert(1)')` is `undefined` and `safeHref('https://luma.com/x')` returns it. Verifies **AC-5**, **AC-7**.
- a11y run: `npm test` passes the story project with the a11y addon in `error` mode. Verifies **AC-9**.

## Build plan

Facade: this is the foundation every Phase 1 screen sits on, so tokens and parts come first on no data. Each step ends in something visible in Storybook.

1. Rewrite the token block in `src/index.css` to the v2 set: namespace resets, `--spacing: calc(1rem / 14)`, `--font-sans`, semantic roles plus the inverse set and `subtle`, the 8 project base and tint pairs, `shadow-overlay`, text sizes with line heights, popup containers, popup keyframes with reduced motion. Remove the v1 leftovers, update `src/app/App.tsx`, and replace the tailwind-merge config in `src/lib/utils.ts` with a unit test. Satisfies **AC-2**, **AC-11**.
2. Write the root `design.md` from the same values: each token with its Figma source, the four type pairings, icon sizes, the variant table and states, motion, the accessibility exceptions, and the "Syncing from Figma" step (read variables with the MCP, update `index.css` and `design.md` in one commit). Satisfies **AC-1**.
3. Add the Foundations story in `src/app/foundations/`, with its `@theme` parser unit tested. Satisfies **AC-10**.
4. Set Storybook's a11y `test` to `'error'` and disable only `color-contrast`, with a comment. Satisfies **AC-9**.
5. Add the pure helpers `toAriaKeyshortcuts` and `safeHref` in `src/lib/` with unit tests, and the stories only placeholder icons. Satisfies **AC-5**, **AC-7**.
6. Build `KeyChip`, then `Button` and `IconButton` (cva variants), with stories and keyboard play functions. Satisfies **AC-3**, **AC-4**, **AC-5**, **AC-9**.
7. Build `SegmentedControl` on Radix RadioGroup, with stories. Satisfies **AC-6**, **AC-9**.
8. Build `MetaChip`, `TextField`, `TextArea`, `LinkField` and `ProgressBar`, with stories, including long text and an unsafe link. Satisfies **AC-7**, **AC-9**.
9. Build `PopupShell` on Radix Popover and `Menu`, `MenuItem` and `MenuSeparator` on Radix DropdownMenu, with motion and reduced motion. Add stories for the event popup header (with trigger and with anchor) and the create menu from Figma. Satisfies **AC-8**, **AC-9**, **AC-11**.
10. Run `npm run lint`, `npm run build` and `npm test`, and the raw value pattern over `src/ui`. Satisfies **AC-3**, **AC-9**.

## Consequences

**Positive**:
- Every Phase 1 screen (features 9 to 21) builds from parts that already match Figma, so screen work is about layout and behavior, not styling.
- Dark mode becomes a values swap on semantic tokens, with no component changes, as long as `src/ui` keeps using no primitives (the grep checks this).
- `design.md` gives agents and you one place to check a value before inventing one.

**Negative / tradeoffs**:
- The app knowingly ships text and focus contrast below WCAG AA, which conflicts with the AA rule in `AGENTS.md`. Low vision users will find gray hints and the focus glow hard to see, and the disabled axe rule means a new low contrast color elsewhere will not be caught automatically.
- Five project tints are derived, not designed. They may look slightly off next to Figma's three until you add them to Figma.
- Size tokens without named text styles make it easier for a screen to pick an off scale pairing (say 14 medium). `design.md`'s four pairings are guidance only, not enforced.
- Popup shell work moves from feature 14 into this feature, so feature 14 shrinks to the event popup's contents.
- A few sizes (MetaChip height, menu item sizes) were read from screenshots, not exact Figma values, and are marked to confirm at build time.
- Primitives stay available as utilities (`bg-neutral-50`). Only the grep, not the type system, keeps them out of components.

**Neutral**:
- The 14px root and px named scale stay, so the prototype and main app share the same unit habits.
- Figma's buttons draw a slightly lighter shadow (`0 1px 1px` at 3%) than `shadow/sm`. Code uses `shadow-sm` for both, a difference too small to see.

## Follow-up

- [ ] Fix the `backgorund` variable name in Figma, and add Figma text styles for the four type pairings and variables for the five derived tints, so the file and `design.md` match.
- [ ] `AGENTS.md` should link `design.md` and note the two accessibility exceptions (a `/sync` step after this feature).
- [ ] Feature 14 ("Popup shell & event popup") now builds only the event popup on `PopupShell`. Its scope row text should say so.
- [ ] Revisit the contrast exceptions before public cutover (feature 33): darkening `icon` text to `foreground-tertiary` and using a dark 2px ring would pass AA and only needs a token change.
- [ ] Figma annotations seen while reading, for their own features: routines lack custom repeat cases (feature 16), and a reminder inherits its task's time (feature 16).
