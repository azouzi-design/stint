# 0002. Visual direction and design system v2: rationale

## Context

The main app (spec 0001) is scaffolded, but its tokens in `src/index.css` are still the v1 set. Spec 0001 explicitly hands their rewrite to this feature. Every Phase 1 screen (app shell, week grid, month view, popups, Stint bar) needs the same buttons, chips, fields and popup surface. Without one shared kit, each screen would restyle these by hand and drift from Figma, and from each other, within weeks.

The v2 look lives only in Figma (`Stint`, section `Stint Main`). Reading it through the MCP showed a small, consistent system: the neutral variables match v1 exactly, and Figma adds a `subtle` surface, an `overlay` shadow and three soft tints. Type has no named styles, only four repeated size and weight pairings. Radii are 4, 12 and 16. Controls are 36 or 40 tall with 10px side padding, a value the v1 spacing scale lacks. The file also has gaps: no focus state, no hover or disabled states, tints for only 3 of the MVP's 8 project colors, and gray text that falls below WCAG AA contrast.

Forces: it's a solo builder on a near zero budget, so no paid tooling or token pipelines. `AGENTS.md` requires WCAG AA and Storybook a11y checks. The prototype keeps its own frozen styles, so nothing here may touch it. Light mode ships first, but a dark mode should not need a rewrite. And the Facade approach means this kit must be done and visible in Storybook before screens start.

## Options considered

### Option 1: Figma faithful tokens in two layers plus a small Radix kit (chosen)

Read values once from Figma into primitives and then semantic roles, add size tokens for Figma's raw values, and build about ten components on shadcn's Radix wrappers. A root `design.md` maps every token to its Figma source.

**Pros**:
- Matches Figma one to one, with no build step and no paid plan.
- Semantic roles make dark mode a values swap later.
- Radix gives keyboard and focus behavior for free on the hard parts (popover, menu, toggle group).

**Cons**:
- Syncing is manual: a Figma change needs a person to rerun the read and edit two files.
- Accepted contrast exceptions need a disabled axe rule, which also hides new contrast mistakes.

### Option 2: shadcn defaults, restyled

Run shadcn's standard theme (primary, secondary, accent with foreground pairs) and restyle its stock components toward Figma.

**Pros**:
- The least setup, and generated components drop in unchanged.

**Cons**:
- shadcn's role names fit Stint's almost all neutral UI poorly (there is no "primary" color), so every component overrides them anyway.
- It drifts from Figma's variable names, so the Figma to code mapping gets harder to follow.

### Option 3: An automated token pipeline from Figma

Export Figma variables as JSON (a plugin, or Code Connect for components) and generate the CSS.

**Pros**:
- Figma stays the source of truth automatically.

**Cons**:
- Adds a plugin and a build step, and Code Connect needs a paid Dev Mode plan.
- Figma itself has gaps (no text styles, 3 of 8 tints, a misspelled variable), so the pipeline would faithfully export an incomplete system.

### Option 4: Tokens and design.md only, no components

Ship the tokens and guide, and let each screen feature build its own parts.

**Pros**:
- The fastest to finish.

**Cons**:
- The first two screens would each build a button and a popup, and the second would duplicate or fork the first.

## Rationale

Option 1 fits a solo, zero budget build: the Figma system is small enough that a one time MCP read plus a written map is cheaper and clearer than any pipeline (Option 3), and Figma's own gaps mean a person has to fill holes anyway. Two layer tokens keep the names you already use in Figma while making dark mode a later swap, which shadcn's generic roles (Option 2) would not. Building the kit here rather than per screen (Option 4) is what makes the Facade approach work: screens become assembly, not styling.

Your choices that shaped it: keep the 14px root and px named scale (utility names read like Figma values), hand set tints from Figma with the five missing ones derived at matching lightness, size tokens rather than named text styles, and the popup shell pulled into this feature.

**Where I'd push back**: you chose to keep the gray text (#8d8d8d, 2.8 to 3.3:1) and the soft focus glow (1.7:1 ring) exactly as in Figma. That conflicts with the WCAG AA rule in your `AGENTS.md`. Darkening gray text to `foreground-tertiary` (4.3 to 5:1) and using a 2px dark ring would pass, change the look very little, and cost one token edit each. The spec records your choice as named exceptions and turns off only the axe contrast rule, so every other a11y check still guards the build. A follow up asks to revisit this before public cutover, when real users arrive.

Smaller calls I made: hover and press use the `border` gray (a `muted` hover would vanish on the `muted` canvas), with an `inverse-hover` token for the black bar; disabled is native `disabled` at 50% opacity; popups fade and scale in 120ms with plain CSS on Radix state, with nothing under reduced motion; one `shadow-sm` serves both buttons and fields, since Figma's slightly lighter button shadow is not visibly different. Spacing becomes one base (`1rem / 14`) instead of a list, because Tailwind v4 multiplies the base for any number, which also fixes `p-10` (today it falls back to 40px). Components are written on `radix-ui` directly rather than through `shadcn add`, which would rewrite the token file and bring 4px classes. SegmentedControl uses RadioGroup, whose arrows select, rather than ToggleGroup, whose arrows only move focus.

An independent cross check (a different model) found these mechanics gaps, plus a real security issue (`LinkField` rendering stored `javascript:` URLs), and you chose to apply all recommended fixes on 2026-12-10.

## Evidence: Figma read (2026-12-10)

Variables found on `Stint Main` (`2614:13652`): `backgorund` #ffffff · `subtle` #fcfcfc · `card` #fcfcfc · `muted` #f6f6f6 · `border` #ededed · `input` #ededed · `muted-foreground` #c6c6c6 · `ring` #c6c6c6 · `icon` #8d8d8d · `foreground-tertiary` #6f6f6f · `foreground-secondary` #393939 · `foreground` / `neutral/100` #161616 · `ds/blue/300` #e0f0ff · `ds/amber/300` #fef0cd · `ds/red/300` #ffe5e5 · `shadow/sm` (0 1 2 1, #00000008) · `overlay` (0 2 4 1, #0000000F; 0 3 8 0, #00000014) · spacing variables 4, 8, 12, 16.

Measured from frames: popup radius 16, padding and gap 6, widths 360 (event) and 280 (process, routine, reminder); control height 36 in popups and 40 in the bottom bar, radius 12, side padding 10, icon gap 8; key chip 16 tall, radius 4, 12 medium; today pill radius 4, 12 medium, white on #161616; text 14 semibold (popup title), 13 medium (controls), 13 regular (body, fields), 12 medium (chips, grid items); progress 4 tall, radius 4.

Contrast measured: #8d8d8d on #ffffff 3.32, on #f6f6f6 3.07, on #ededed 2.84 · #6f6f6f on #ffffff 5.02, on #ededed 4.29 · #c6c6c6 on #ffffff 1.71 · #161616 on the tints 15.6 or more · #ededed on #393939 9.86.

Tints in OKLCH: #e0f0ff = L 0.948 C 0.026 H 246 · #fef0cd = L 0.957 C 0.048 H 89 · #ffe5e5 = L 0.943 C 0.029 H 18.

Annotations in the file (for other features): "Routine UI is missing side cases where user wants to select some days off, or do something bi-weekly, or every x amount of day, weeks, months" · "Reminder inherits the time of the task".
