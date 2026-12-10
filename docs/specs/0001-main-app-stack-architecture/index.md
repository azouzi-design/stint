# 0001. Main app stack and architecture

**Date**: 2026-12-10
**Status**: In Progress

## Summary

The new main app is a static single page app (one web page that runs everything in the browser) in `src/`. It is built with React, Vite and Tailwind, and it reuses most of the prototype's libraries. While it is built, it runs as its own Cloudflare Worker (a separate small deploy) on next.stint.now, so the live prototype at stint.now/prototype/ is never touched. Screens read data only through a few small stores, so the Phase 1 mock data can later be replaced by real saved and synced data without rewriting screens. Sentry (crash reports) and Cloudflare Web Analytics (cookieless page counts) are on from the first shell.

## Decision

**Chosen option**: Option 1: one package, its own Worker on next.stint.now, calendar UI built in house on a trimmed MVP library set, split stores.

The main app lives in `src/` of the same package, deploys as a second Cloudflare Worker (`stint-app`) on next.stint.now until cutover, and is decoupled from `prototype/` by freezing the prototype's shared styles into `prototype/shared/`.

**Implementation skills**: `wrangler` (`cloudflare/skills`, `.claude/skills/wrangler/`) · `workers-best-practices` (`cloudflare/skills`, `.claude/skills/workers-best-practices/`) · `shadcn` (`shadcn-ui/ui`, `.claude/skills/shadcn/`) · `tiptap` (`ueberdosis/tiptap`, `.claude/skills/tiptap/`) · `sentry-react-sdk` (`getsentry/sentry-agent-skills`, `.claude/skills/sentry-react-sdk/`) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.claude/skills/vercel-react-best-practices/`) · `vercel-composition-patterns` (`vercel-labs/agent-skills`, `.claude/skills/vercel-composition-patterns/`) · `vitest` (`antfu/skills`, `.claude/skills/vitest/`) · `write-stories` (`storybookjs/skills`, `.claude/skills/write-stories/`) · `test-stories` (`storybookjs/skills`, `.claude/skills/test-stories/`) · `supabase` (`supabase/agent-skills`, `.claude/skills/supabase/`, from Phase 2) · `supabase-postgres-best-practices` (`supabase/agent-skills`, `.claude/skills/supabase-postgres-best-practices/`, from Phase 3)

## Proposed stack

| Layer | Choice | Reason |
|---|---|---|
| App shape | Static single page app, no server code of its own | Near zero hosting cost at any user count, and the prototype proved the model (basis: product direction, static SPA plus Supabase). |
| Language | TypeScript 6 with the settings in `tsconfig.app.json` | Already set up and typechecked by `npm run build`. |
| UI framework | React 19 with React Compiler (automatic memoization, so components skip renders they do not need) | The engineer chose the compiler from day one to keep a busy time grid cheap to draw again. |
| Build and dev server | Vite 8, `@vitejs/plugin-react` v6, `vite-plugin-svgr`; compiler via `@rolldown/plugin-babel` + `babel-plugin-react-compiler` (the stable Babel route, not the experimental Rust one) | Plugin React v6 dropped its own `babel` option, so the compiler goes through the separate Babel plugin (basis: plugin React README). |
| Styling | Tailwind CSS v4; tokens in `src/index.css`, rewritten to v2 by feature 6 | Already in use; the prototype gets its own frozen copy (see Repo layout). |
| UI primitives | Radix via shadcn (`radix-ui`, `components.json`), generated into `src/ui/` | Installed already; Popover collision handling, Context Menu, Dropdown and Dialog cover popups, the create menu and the `⋯` menu (basis: installed `shadcn` skill). |
| Fonts and icons | Geist variable only; Central icons (feature 7) | Scope visuals: no pixel or 7 segment fonts. `pixelarticons` and `dseg` stay in `package.json` only for the prototype until cutover. |
| State | Zustand 5, three split stores behind query hooks (see App internals) | Fixtures in Phase 1 and the saved, synced store later sit behind the same hooks, so screens never change at the swap. |
| URL state | A small in house `useUrlState`, query params only, no router | `/?view=week&date=2026-12-07&panel=notes` survives reload and back, with no host fallback rules or router dependency. |
| Week grid and month view | Built in house: CSS grid plus absolute positioning, a pure overlap layout function | The design and item types are custom; a calendar library would be restyled against its own markup. |
| Rich text | TipTap v3 everywhere, as in the MVP | The engineer chose MVP parity (inline links in titles). See the editor rule in App internals. |
| Drag and resize | `@dnd-kit/core` 6 for moving; plain pointer events for resizing, snapping to steps | Stable and known from the MVP; `@dnd-kit/react` is still 0.x. Feature 20 confirms the details. |
| Keyboard shortcuts | In house registry (one listener, a scope stack, one bindings table) | About 100 lines; the hotkey libraries checked are either beta without element scoping or add a dependency for little gain. |
| Dates | `date-fns` v4 | The MVP's date logic carries over; Temporal (the new built in date API) is not on iOS Safari yet (basis: caniuse, checked 2026-12-10). |
| Auth and data | Supabase, the same project and accounts as the prototype | Feature 26 wires sign in; features 27 to 29 decide the data model, device storage and sync. |
| Hosting | Cloudflare Workers static assets: a second Worker `stint-app` on next.stint.now | The prototype's Worker and build stay as they are; branch builds give preview URLs. |
| Error monitoring | Sentry (`@sentry/react`), EU region, errors only | Crash reports from day one without calendar text leaving the device (see Observability rules). |
| Analytics | Cloudflare Web Analytics beacon | Free, cookieless, no consent banner, page views only. |
| Tests | Vitest unit project for pure logic + Storybook 10 stories run by the existing browser test project | Logic (overlaps, dates, shortcuts, URL state) tests fast in Node; components test as stories; `/check verify` drives real flows. |
| Offline | No service worker for now | An open tab keeps working offline and saved data survives (feature 28); loading the app offline is deferred. |
| Lint and format | Decided in feature 5 (`/audit`) | Out of this spec's scope. |

## Repo layout

- One package, one `package.json`, one lockfile. `src/` is the main app; `prototype/` stays beside it, unchanged in behavior, until feature 33 removes it.
- **The style freeze (do this first, before any v2 change in `src/`).** The prototype imports `@/index.css` (2 places), `@/lib/utils` (21), `@/assets/brand/logomark-stint.svg` (5) and `@/assets/icons/custom-pause.svg` (2) from `src/`. Copy exactly these into `prototype/shared/`, keeping the same relative paths, and nothing else: `index.css`, `lib/utils.ts`, the two SVGs, and all of `src/assets/fonts/` (Geist, both Geist Pixel files, `LICENSE-Geist.txt`). Then point the prototype's `@` alias at `prototype/shared` in `vite.prototype.config.ts` and in `prototype/tsconfig.json` (`paths` becomes `@/*` → `./shared/*`, `include` becomes `["."]`). No prototype import line changes. Fix the DSEG font URLs inside the copied CSS for their new depth (`../../node_modules/dseg/...`).
- **Tailwind scanning.** Tailwind v4 scans class names from the project root by default, so each app would pull in the other's classes. Limit each stylesheet to its own app: `src/index.css` scans `src/` (plus root `index.html`); `prototype/shared/index.css` scans `prototype/` only (the `source(...)` option on the Tailwind import, or `@source not`).
- **Proof the prototype is untouched.** Add `"proto:typecheck": "tsc -p prototype --noEmit"` (nothing typechecks the prototype today; `tsc -b` covers only `src/`). Right after the freeze, `npm run proto:typecheck` and `npm run proto:build` must pass and `npm run proto` must look identical.
- **Public files split.** Move today's `public/` (favicons, `og-image.png`, `_headers`) to `prototype/public/` and set `publicDir` in `vite.prototype.config.ts` to it. Root `public/` then belongs to the main app: copy `favicon.svg`, `favicon.ico` and `apple-touch-icon.png` into it (root `index.html` references them), and write its own `_headers`. Feature 6 replaces the favicons if v2 changes them.
- After the freeze, `src/` may drop the Geist Pixel and DSEG fonts and the pixel font utilities from `src/index.css`; feature 6 rewrites the rest.
- Folders inside `src/`:
  - `src/app/`: entry wiring (`main.tsx`, root component, error boundary, Sentry and analytics setup), the view store and `useUrlState`.
  - `src/features/<feature>/`: one folder per scope feature (`week-grid`, `month`, `create-menu`, `popups`, `stint`, `stint-bar`, `items`, `notes`, `projects`, `plan`, `stats`, `settings`, `sign-in`, `shortcuts`, `day-list`), each holding its components, hooks, logic and tests.
  - `src/ui/`: design system parts (shadcn generated Radix wrappers, buttons, chips, key hint chips). Update `components.json` aliases so `ui` points at `@/ui`. Storybook keeps `src/index.css` as its one CSS entry and its `src/**` story globs.
  - `src/data/`: the data and session stores, their query hooks, and `fixtures/` (feature 8).
  - `src/lib/`: shared helpers (`cn`, date helpers, the Supabase client).
- A feature folder imports from `src/ui`, `src/lib`, `src/data` and `src/app`, never from another feature's internals; shared pieces move to `src/ui` or `src/lib`.

## Deploy topology

- **Prototype Worker (`stint`, `wrangler.jsonc`)**: unchanged. It keeps building `npm run proto:build` → `dist-prototype` from `main` and serving stint.now.
- **Main app Worker (`stint-app`, new `wrangler.app.jsonc` at the repo root)**: assets directory `./dist`, `not_found_handling: "single-page-application"` (unknown paths get the app), `preview_urls: true`, and the custom domain declared in the file (`routes: [{ "pattern": "next.stint.now", "custom_domain": true }]`) on the existing Cloudflare zone. Build command `npm run build`. Production branch `main` deploys with `npx wrangler deploy -c wrangler.app.jsonc`; other branches upload a preview version with `npx wrangler versions upload -c wrangler.app.jsonc`. The two builds never collide: the main app writes `dist`, the prototype `dist-prototype`.
- **Unknown paths.** The SPA fallback means a mistyped URL (or a missing asset) opens the app instead of a 404. Accepted, since all state lives in query params.
- **Build watch paths**, so each Worker rebuilds only for its own changes. Prototype: `prototype/**`, `vite.prototype.config.ts`, `wrangler.jsonc`, `package.json`, `package-lock.json`. Main app: `src/**`, `public/**`, `index.html`, `vite.config.ts`, `tsconfig*.json`, `wrangler.app.jsonc`, `package.json`, `package-lock.json`.
- **Headers (`public/_headers` for the main app)**: the same security headers as the prototype, plus `X-Robots-Tag: noindex` on `/*` until cutover. No Content Security Policy for now (none exists today); one joins launch hardening before cutover, allowing the Sentry EU ingest, the Cloudflare beacon and Supabase. Nothing on stint.now links to next.stint.now.
- **Sign in on previews.** Sign in works only on next.stint.now and localhost; branch preview URLs are random, so they run on fixtures only. Feature 26 adds next.stint.now to Supabase's redirect URLs and the `delete-account` allowed origins.
- **Local dev**: `npm run dev` serves the main app at `http://localhost:5173/`; `npm run proto` keeps serving the prototype at `http://localhost:5174/prototype/`. Without `.env.local`, the main app runs on fixtures with Sentry, analytics and Supabase all off.
- Node 22 (`.node-version`) for both builds.

## App internals

- **Three stores, read through hooks only.** Screens never import a store directly; they call hooks in `src/data` or `src/app`.
  - Data store (`src/data/`): items and projects. Exposes hooks such as `useItemsInRange(from, to)`, `useItem(id)`, `useProjects()` and action functions (`createItem`, `updateItem`, `moveItem`, `removeItem`). Phase 1 loads fixtures into it; features 28 and 29 add saving and sync behind the same hooks and actions.
  - Session store (`src/data/`): the running or paused Stint and its clock state, separate so a ticking timer never redraws the grid.
  - View store (`src/app/`): current view (`week` | `month`), the anchor date, the open panel, the open popup. Only view, date and panel are in the URL.
- **URL state rule.** Query keys: `view`, `date` (ISO `yyyy-MM-dd`), `panel` (`notes` | `plan` | `stats`). Changing view or date pushes a history entry (back works); opening or closing a panel replaces it. Popups and menus never touch the URL. A missing or invalid value falls back to the week of today.
- **Editor rule (TipTap everywhere).** Saved rich text renders as static markup on the grid and in lists; a TipTap editor mounts only on the item being edited and unmounts when editing ends. The editor code loads as a separate chunk on first edit. The rich text storage format is decided by feature 27.
- **Keyboard registry.** One `keydown` listener on `window`; a table of bindings (key, scope, action, label) that also feeds the key hint chips; a scope stack so the top open popup or menu gets keys first; single key bindings never fire while the target is an input, textarea or content editable, or during text composition. Feature 9 builds it.
- **Phone.** The same app; a width breakpoint swaps the week grid for the phone day list (feature 21). Same stores and hooks.
- **Lazy loading.** The Notes view, Plan, Stats and Settings panels and the editor load on demand.
- **Supabase client.** `src/lib/supabase.ts` returns `null` when the env values are missing (today it throws), and nothing calls it in Phase 1. This is part of the scaffold's boot check: the app must boot with no `.env.local`.
- **React Compiler scope.** The same compiler transform runs in dev, the production build and Storybook (they share `vite.config.ts`), so stories see what users see. It is off only in the Node unit test project.

## Dependencies

- **Add** (current stable at install time): `@sentry/react`, `@sentry/vite-plugin`, `@rolldown/plugin-babel`, `@babel/core`, `babel-plugin-react-compiler`.
- **Keep and use**: `react`, `react-dom`, `zustand`, `@tiptap/*`, `@dnd-kit/core`, `@dnd-kit/sortable` (reordering lists in popups), `@dnd-kit/utilities`, `radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`, `tailwindcss`, `date-fns`, `@supabase/supabase-js`, `vite-plugin-svgr`, Storybook and Vitest packages.
- **Prototype only until cutover** (the main app does not import them): `pixelarticons`, `dseg`.
- **Decided later**: `idb-keyval` stays installed for the prototype; whether the main app uses it is feature 28's call.

## Tests setup

- Add a second Vitest project next to `storybook` in `vite.config.ts`: `name: "unit"`, `environment: "node"`, `include: ["src/**/*.test.ts"]`, no browser mode. It does not use `extends: true`; it declares only the `@` alias, so React Compiler and svgr don't run in unit tests.
- Scripts: `"test": "vitest run"` (both projects) and `"test:unit": "vitest run --project unit"`.

## Observability rules

- Sentry is initialised only when `VITE_SENTRY_DSN` is set. Errors only: no performance tracing, no session replay, `sendDefaultPii: false`. Drop console breadcrumbs (they can carry item text). `environment` comes from the Workers Builds variable `WORKERS_CI_BRANCH` (`production` on `main`, `preview` on any other branch or when unset); `release` comes from `WORKERS_CI_COMMIT_SHA` (`local` when unset). Both are read in `vite.config.ts` and passed in with `define`.
- A root `Sentry.ErrorBoundary` shows a plain "Something went wrong, reload" screen.
- Source maps: only when `SENTRY_AUTH_TOKEN` is set, `build.sourcemap` is `'hidden'` and `@sentry/vite-plugin` uploads them, then deletes `dist/**/*.map` (`filesToDeleteAfterUpload`), so they are never served. Without the token, no maps are built.
- The Sentry organization is created in the EU (Frankfurt) region.
- The Cloudflare Web Analytics beacon is added to `index.html` at build time only when `VITE_CF_BEACON_TOKEN` is set (one Web Analytics site for next.stint.now).
- Both switch on with the app shell, in the same change that adds Sentry (EU) and Cloudflare Web Analytics to the privacy page.

## Configuration

Set on the `stint-app` Worker's build variables (never in the repo); all optional locally.
- `VITE_SENTRY_DSN`: Sentry project DSN (public by design); unset means Sentry off.
- `SENTRY_ORG`, `SENTRY_PROJECT`: plain build variables for the source map upload.
- `SENTRY_AUTH_TOKEN`: build secret for the source map upload.
- `VITE_CF_BEACON_TOKEN`: the Web Analytics site token; unset means no beacon.
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`: from Phase 2 (feature 26), the same project as the prototype (the full anon key).
- `WORKERS_CI_BRANCH`, `WORKERS_CI_COMMIT_SHA`: set by Workers Builds itself (confirm the names when creating the build).
- Add `VITE_SENTRY_DSN` and `VITE_CF_BEACON_TOKEN` (empty) to `.env.example`.

**Setup checklist (dashboard steps, done by you):** create the Sentry organization in the EU region and a React project (gives the DSN), and a Sentry auth token with project release rights. Create a Cloudflare Web Analytics site for next.stint.now (gives the beacon token). Create the `stint-app` Worker build in Cloudflare from this repo with the commands, watch paths and variables above.

## Consequences

**Positive**:
- The live prototype cannot be broken by main app work: separate Worker, separate build, separate styles and public files.
- Screens built on fixtures in Phase 1 survive the wiring phases unchanged, because all data flows through the store hooks.
- No new paid service: two Workers on static assets, Sentry and Web Analytics free tiers.
- Few new dependencies: React Compiler, its Babel plugin, Sentry and its Vite plugin. Everything else carries over.

**Negative / tradeoffs**:
- Two Cloudflare build setups to keep in step (watch paths, variables) until cutover.
- next.stint.now is a separate origin: the user signs in again there and its device storage is separate from the prototype's, so testers see no prototype data until feature 32.
- Cutover (feature 33) must move the homepage, Guide, Privacy, Terms and the 404 page into the main build and point stint.now at `stint-app`.
- React Compiler through Babel makes every main app build and dev transform slower, and it is one more moving part with Vite 8.
- TipTap everywhere keeps a heavy editor in the app; the mount on edit rule must hold, or the grid slows down.
- Sentry from the first shell needs a privacy policy change and build secrets before any user sees next.stint.now.
- The prototype keeps a frozen copy of the old tokens, so a style fix in one app no longer reaches the other (intended, but easy to forget).

**Neutral**:
- `pixelarticons`, `dseg` and the Geist Pixel fonts stay installed only for the prototype until cutover.
- Storybook stays scoped to `src/`; the prototype has no stories.
- No service worker: opening the app with no connection fails, as in the MVP.

## Follow-up

- [ ] Wire Sentry (EU, errors only) and Cloudflare Web Analytics with the app shell, and add both to the privacy page in the same change (enrolled on the scope as its own feature, `from spec 0001`).
- [ ] Root `AGENTS.md` does not exist yet: feature 5 (`/audit`) should record this stack in `## Rules` and list the 12 newly installed skills under `## Agent skills` (Supabase ones scoped to the data and sign in areas).
- [ ] Connect the chosen MCP servers (a user config step): Supabase (read only), Sentry, Cloudflare, shadcn.
- [ ] When creating `stint-app` in Cloudflare, confirm the build watch path fields and the `WORKERS_CI_*` variable names; the web check could not open those pages.
- [ ] Feature 33: move the static site pages into the main build, point stint.now at `stint-app`, remove `X-Robots-Tag: noindex`, and decide how `/prototype/` links are served after the switch (the old Worker keeps serving them until then).
- [ ] Before cutover (launch hardening): add a Content Security Policy to the main app's `_headers`.
- [ ] Later: revisit Temporal once iOS Safari ships it; revisit a service worker (offline load, install) after cutover.

## Rationale

Reasoning, options weighed and evidence: see [rationale.md](rationale.md).
