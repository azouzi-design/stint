# Verify: Visual direction & design system v2 · spec 0002 · updated 2026-12-10
_Steps derived from spec 0002 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual (Storybook, `npm run storybook`)
- [ ] Open `Foundations/Tokens` → every color (primitives, roles, inverse trio, 8 project bases and tints), the 3 type sizes, 5 radii, 3 shadows, spacing, popup widths and motion tokens show by name and live value → AC-10
- [ ] Compare `Foundations/Tokens` with Figma `Stint Main` variables by eye: the three Figma tints read #ffe5e5, #fef0cd, #e0f0ff; the five derived tints sit next to them without looking off → AC-2, Value sourcing (tints)
- [ ] Project bases read `oklch(0.7 0.13 <hue>)` with the MVP hues 25, 60, 95, 145, 190, 250, 295, 345 → Value sourcing (project base colors)
- [ ] `UI/Button/All Variants` → outline, muted, ghost, inverse, pressed and disabled at 36 and 40 tall; hover shows the `border` fill (the inverse hover is darker gray) → AC-4
- [ ] `UI/Button/Disabled` → Tab skips the disabled button; clicking it does nothing → AC-4
- [ ] Tab onto any button: the soft glow shows; clicking with the mouse shows no glow → AC-4
- [ ] `UI/KeyChip` → `C` is a 16 square, `⌘+P` is padded, both in Geist (not monospace); the dark tone sits on black → AC-5
- [ ] `UI/Button/Command Shortcut` → the button has `aria-keyshortcuts="Meta+P"`; the chip itself is `aria-hidden` → AC-5, Value sourcing (aria-keyshortcuts)
- [ ] `UI/SegmentedControl/Default` → Tab in, ArrowRight moves to and selects Month, ArrowLeft from Week wraps to Notes; exactly one segment selected at all times → AC-6
- [ ] `UI/MetaChip/Row` → chips 20 tall on a blue tint, 12 px icons, text never wraps → AC-7
- [ ] `UI/Fields` → field 36 tall, long text ends in an ellipsis, invalid shows a red border, read only has the subtle fill with no shadow, the text area grows as you type → AC-7
- [ ] `UI/LinkField/Long Url` → URL truncates; `Unsafe Url` (`javascript:alert(1)`) shows as text with no link → AC-7, Value sourcing (LinkField link)
- [ ] `UI/ProgressBar/Clamps And Rounds` → value 140.6 shows 100% and `aria-valuenow="100"` → AC-7, Value sourcing (ProgressBar)
- [ ] `UI/PopupShell/Event Header With Trigger` → Enter opens it beside the trigger, focus lands in the Notes field, Esc closes it and focus returns to the trigger → AC-8
- [ ] `UI/PopupShell/Routine With Anchor` → clicking the grid item opens the popup, focus lands on Close, Esc returns focus to the grid item → AC-8
- [ ] `UI/PopupShell/Stays On Screen At The Edge` → the popup flips or shifts so it stays inside the window → AC-8
- [ ] `UI/Menu/Create Menu From Keyboard` → Enter opens, ArrowDown highlights with a `muted` fill, Enter picks and closes, focus back on the trigger → AC-8
- [ ] Turn on reduce motion in the OS (or emulate `prefers-reduced-motion: reduce` in DevTools) → popups and menus appear with no fade or scale → AC-11
- [ ] `npm run dev` → the placeholder page renders in Geist with no missing styles (v1 classes are gone) → AC-2

## Commands
- [ ] `npm test` → unit and story projects pass, a11y in `error` mode with only `color-contrast` disabled → AC-9
- [ ] `find src/ui -name '*.ts*' ! -name '*.stories.tsx' -print0 | xargs -0 grep -En '#[0-9a-fA-F]{3,8}\b|rgb\(|oklch\(|[0-9]+px|\[[^]]*\]|neutral-'` → no output → AC-3
- [ ] `grep -rnE 'text-body|text-interactive|text-group-title|bg-button-shade|inset-shadow-button|shadow-md|color-popover|font-geist|--spacing-[0-9]' src` → no output → AC-2
- [ ] `npx tsc -b` → passes, which proves `IconButton` without `aria-label` is a type error (`src/ui/IconButton.typecheck.tsx`) → AC-4
- [ ] `npm run test:unit` → `cn('text-12', 'text-icon')` keeps both; `toAriaKeyshortcuts('⌘+esc')` is `Meta+Escape`; `safeHref('javascript:alert(1)')` is undefined; the `@theme` parser reads the real CSS → AC-2, AC-5, AC-7, AC-10
- [ ] Open `design.md` → type, color, spacing, radius, shadow, sizes, icon, focus, motion and state rules, each with its Figma source; ends with "Known accessibility exceptions" and "Syncing from Figma" → AC-1
- [ ] `npm run lint && npm run build && npm run proto:typecheck` → all pass

## Acceptance-criteria coverage
- AC-1 design.md step · AC-2 Foundations, dev page, v1 leftovers grep · AC-3 raw value grep · AC-4 Button stories, tsc · AC-5 KeyChip, shortcut steps · AC-6 SegmentedControl · AC-7 MetaChip, fields, LinkField, ProgressBar · AC-8 PopupShell and Menu · AC-9 `npm test` · AC-10 Foundations · AC-11 reduced motion
