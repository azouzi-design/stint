# 0001. Main app stack and architecture: rationale

Decision record for [index.md](index.md). Not needed to build.

## Context

Stint's prototype (`prototype/`, about 8,000 lines) is live at stint.now/prototype/ and real people use it. The main product is a rebuild from the Figma v2 design in `src/`, which today holds only a blank `App.tsx`, the v1 tokens in `index.css`, fonts and brand assets. Until cutover (feature 33), stint.now/ must keep sending visitors to the prototype, and the prototype must keep working untouched.

Forces:
- **Cost.** Stint is free to the public and must run on a near zero infra budget from hundreds to thousands of users. That already settled a static single page app plus Supabase, with no server of its own.
- **Coupling.** The prototype is not self contained: it imports `src/index.css`, `cn()` and two SVGs from `src/` through the `@` alias, and its build copies the shared `public/`. Rewriting `src/` for v2 (Geist only, a new type scale) would silently restyle the live prototype.
- **Facade build approach.** Phase 1 builds every screen on mock data; Phases 2 to 5 wire auth, data, sync and behavior screen by screen. The architecture must let real data replace fixtures without screens changing.
- **What v2 adds.** A week time grid (positioned, overlapping blocks), month day cards, a Notes view, many single key shortcuts with popups that take keys first, drag and resize on a grid, and a phone day list.
- **Hosting.** Cloudflare Workers static assets serve stint.now from `main` (`wrangler.jsonc`, `dist-prototype`). One developer, working mostly with AI agents.

Not deciding leaves every Phase 1 feature guessing where code goes, how screens get data, and how the app is served without disturbing the prototype.

## Options considered

### Option 1: One package, own Worker on next.stint.now, in house calendar UI, split stores (chosen)

`src/` becomes the main app in the same package; a second Worker serves it at next.stint.now; the prototype's shared styles are frozen into `prototype/shared/`. The calendar UI is built in house on the MVP's libraries (Zustand, TipTap, dnd-kit, Radix, date-fns), with data reached only through split stores and hooks.

**Pros**:
- Full isolation of the live prototype (separate build, deploy, styles, public files) at no cost.
- The smallest change from today's repo; nothing to learn.
- Hooks over stores give the Facade swap a clean seam.

**Cons**:
- Two build setups until cutover; cutover has to merge the static site pages into the main build.
- A separate origin means separate sign in and device storage while testing.

### Option 2: One combined deploy at stint.now/next/, MVP architecture carried over

Extend the prototype's Vite build with a main app entry under `/next/`, reuse the prototype's single 682 line store pattern and folder style.

**Pros**:
- One deploy, one domain; the Supabase session is shared with the prototype.
- The quickest start: copy patterns that already work.

**Cons**:
- A broken main app build blocks prototype deploys.
- The base path changes at cutover.
- A single store mixes UI and data, which is exactly what makes the Phase 3 and 4 wiring painful.

### Option 3: npm workspaces, a router and a calendar library

`apps/main`, `apps/prototype` and `packages/ui`; path routes with a router and an SPA fallback; a calendar library (Schedule X or FullCalendar) for the time grid.

**Pros**:
- Hard package borders, nicer URLs, and a time grid with drag out of the box.

**Cons**:
- Heavy restructuring for a prototype that is deleted at cutover.
- Restyling a calendar library to the Figma frames and custom item types fights its markup.
- Two more dependencies and routing rules on a static host.

## Rationale

Option 1 is the only one where main app work cannot reach the live prototype: a separate Worker and the style freeze remove both the deploy coupling and the CSS coupling, which is the force that matters while real users depend on stint.now/prototype/. It keeps the zero cost static model and the libraries the MVP already proved, and adds only what the engineer chose: React Compiler, Sentry and Web Analytics. The split stores answer the Facade approach directly. Fixtures and, later, the saved and synced store sit behind the same hooks, so Phase 3 and 4 change `src/data`, not screens (basis: the repository seam behind hooks, a strangler pattern for the cutover).

Query param URL state instead of a router keeps reload and back working without host rewrite rules (basis: Cloudflare SPA fallback docs; the app has no deep page tree). Building the grid in house follows from the design being bespoke. date-fns stays because Temporal is not on iOS Safari (basis: caniuse, 2026-12-10).

Two engineer choices differ from my recommendation, and both are workable with care. **TipTap everywhere**: MVP parity (links in titles) at the cost of editor weight, kept in check by the mount on edit rule. **React Compiler now**: cheaper renders on a busy grid, paid for with slower Babel transforms in every build; drop it if builds hurt and profiling shows no gain. **Sentry and analytics from the app shell** mean the privacy page must change first, which is recorded as a rule rather than left to chance.

## Evidence

### Prototype → `src/` coupling inventory (2026-12-10)

| Import in `prototype/` | Count |
|---|---|
| `@/lib/utils` (`cn`) | 21 |
| `@/assets/brand/logomark-stint.svg?react` | 5 |
| `@/assets/icons/custom-pause.svg?react` | 2 |
| `@/index.css` | 2 |

`src/index.css` loads `src/assets/fonts/*` and `node_modules/dseg` fonts; `vite.prototype.config.ts` uses the root `public/` (`_headers`, favicons, `og-image.png`).

### Landscape check (web, 2026-12-10)

- Workers Builds: per Worker root directory and build command documented; non production branch builds produce preview URLs; watch path fields exist (`path_includes`, `path_excludes`) but their page was not opened. Static assets `not_found_handling: "single-page-application"` serves `index.html` with 200 for unmatched paths.
- Temporal: Chrome 144, Firefox 139, Safari desktop 27.3; no iOS Safari version.
- React Compiler with plugin React v6: the Babel route is via `@rolldown/plugin-babel` with the compiler preset; the Rust (oxc) route is experimental; v6 removed the inline `babel` option.
- Hotkeys: TanStack Hotkeys exists but is beta, with element scoping still planned. `react-hotkeys-hook` and `tinykeys` versions could not be confirmed.
- dnd-kit: `@dnd-kit/core` 6.3.1 is the stable line; `@dnd-kit/react` is 0.x.

## References

**Project sources**:
- `docs/scope/scope.md`, feature 4 and the Facade build approach
- `prototype/MVP-SPECS.md`, the behavior baseline
- `wrangler.jsonc`, `vite.prototype.config.ts`, `prototype/lib/sync.ts` (the existing deploy and sync model)
- Installed skills: `wrangler`, `workers-best-practices`, `shadcn`, `tiptap`, `sentry-react-sdk`, `vitest`, `write-stories`, `test-stories`

**Practices & standards**:
- Strangler pattern: build the new app beside the old, cut over when proven
- A repository seam (data reached through hooks) so the storage behind it can change
- Boring technology: reuse the proven MVP libraries

**Links** (web checked 2026-12-10):
- Cloudflare Workers Builds configuration: https://developers.cloudflare.com/workers/ci-cd/builds/configuration/
- Cloudflare static assets, single page application routing: https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/
- Temporal browser support: https://caniuse.com/temporal
- `@vitejs/plugin-react` v6 README (React Compiler setup): https://unpkg.com/@vitejs/plugin-react@6.1.1/README.md
- Supabase MCP server: https://github.com/supabase-community/mcp-server-supabase
- Cloudflare MCP servers: https://github.com/cloudflare/mcp-server-cloudflare
- Sentry MCP server: https://github.com/getsentry/sentry-mcp
- shadcn MCP: https://ui.shadcn.com/docs/mcp
