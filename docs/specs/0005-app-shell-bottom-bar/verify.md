# Verify: App shell & bottom bar · spec 0005 · updated 2026-12-13
_Steps derived from spec 0005 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual (`npm run dev`, window 1440 × 880 unless said)
- [x] Open `/` → gray canvas, white calendar card inset 16, 40 tall bar 12 below it and 12 above the bottom, date range left, Stint bar centered, Stats, Plan and the 36 avatar right; the page never scrolls → AC-1
- [x] Compare with Figma `Weekly View` `2614:13653` (card radius 12, no border or shadow) → AC-1
- [x] Press `C` → popover opens; `C` again closes and focuses the button; `Escape` does the same; click elsewhere closes and keeps focus where you clicked; inside it `W` `M` `T` act and keep it open → AC-2
- [x] Press `K` → focus ring on the Stint bar slot; `Enter` or a click only focuses it → AC-3
- [x] Press `P` then `S` → `panel=plan` then `panel=stats` in the URL, one panel at a time, buttons show pressed; focus inside the panel then `Escape` → focus lands on its bar button → AC-4, AC-10
- [x] Click the avatar → menu with a disabled Settings; `Escape` or a click outside closes it; the button's name is `Account menu, Alex Martin` → AC-5
- [x] Press `→`, `M`, `←`, `T`, `W`; then the browser back button → label and view follow, one history entry per change, none for a repeated value → AC-6
- [x] Load `/?view=month&date=2026-03-04&panel=stats` and reload → same view, day and panel → AC-7
- [x] Load `/?view=year&date=2026-13-40&panel=foo` → week of today, no panel, URL cleaned, back does not return to the bad URL → AC-7
- [x] Load `/?utm_source=x&panel=plan`, press `→` → `utm_source` survives → AC-7
- [x] Load `/?panel=notes` → Notes dialog; `S` and `W` do nothing; `Escape` closes it and `panel` leaves the URL → AC-7, AC-9
- [x] Focus a text field and type `cspkwmt` → nothing happens; `⌘C` copies; hold `→` → one step only → AC-8
- [x] Open the date range popover, press `P` (nothing), `W` (view switches), `Escape` (only the popover closes), `Escape` (the panel closes) → AC-9, AC-10
- [x] With a popover or menu open, click Stats or Plan → the overlay closes and the panel toggles in one click → AC-9
- [x] Narrow the window to 800 px with Plan open → the panel lies over the calendar, no sideways scroll, the label stays on one line, the Stint bar stays centered and clear of the buttons → AC-12
- [x] Press Tab from the top → date range, Stint bar, Stats, Plan, avatar, each with the focus glow → AC-13

## Commands
- [x] `npm run test:unit` → all pass (view, shortcuts, initials, keyshortcuts, design system) → AC-2, AC-6, AC-7, AC-8, AC-11
- [x] `npm test` → shell stories pass with the a11y check → AC-1 to AC-13
- [x] `npm run build` and `npm run proto:typecheck` → clean → none

## Value sourcing (one step per row of the spec's table)
- [ ] Label: week across months (`2026-12-02` gives `30 Nov-6 Dec 2026`) and across years (`2026-12-30` gives `28 Dec 2026-3 Jan 2027`) → AC-2
- [ ] `T`: change the session `today` and press `T` → jumps to that day → AC-6
- [ ] Arrows: week view steps 7 days; month view from 31 Jan steps to 28 Feb → AC-6
- [ ] Boot: no params, with params, with bad params → AC-7
- [ ] Chips and `aria-keyshortcuts` come from `bindings.ts`: change a key there and both follow; on a non Apple platform `Mod+P` shows `Ctrl P` → AC-11
- [x] Avatar initials and name come from `FIXTURE_USER` → AC-5

## Acceptance-criteria coverage
- AC-1 … steps 1, 2 · AC-2 … 3, label step · AC-3 … 4 · AC-4 … 5 · AC-5 … 6 · AC-6 … 7 · AC-7 … 8 to 11 · AC-8 … 12 · AC-9 … 10, 13, 14 · AC-10 … 5, 13 · AC-11 … value sourcing · AC-12 … 15 · AC-13 … 16
