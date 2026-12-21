# Stint

A calendar you plan your week in and do focused work from. `src/` is the main app (v2, served at next.stint.now until cutover); `prototype/` is the live MVP at stint.now/prototype/ and stays untouched until feature 33 removes it.

## Stack

- **Language / Runtime**: TypeScript 6 (strict by default), Node 22 (`.node-version`); a static single page app, no server code of its own
- **Framework**: React 19 + React Compiler, Vite 8, Tailwind CSS v4, Radix via shadcn (`src/ui/`)
- **Key dependencies**: Zustand 5 (split stores behind hooks), TipTap v3, `@dnd-kit/core`, `date-fns` v4, Supabase (auth + data, from Phase 2), Sentry (EU, errors only)
- **Hosting**: Cloudflare Workers static assets: `stint-app` (`wrangler.app.jsonc`, `dist/`) and the prototype's `stint` (`wrangler.jsonc`, `dist-prototype/`)
- **Package manager**: npm
- Full decision: [spec 0001](docs/specs/0001-main-app-stack-architecture/index.md)

## Build approach

**Facade**: build every key screen on mock data first, then wire real data screen by screen. Phase 1 is a validated shell; nothing persists until the wiring phases.

## Commands

```bash
npm install
npm run dev              # main app, http://localhost:5173/ (runs on fixtures with no .env.local)
npm run build            # tsc -b + vite build → dist/
npm run lint
npm test                 # vitest: unit (Node) + hooks and storybook (browser) projects
npm run test:unit        # pure logic only, fast
npm run storybook        # http://localhost:6006
npm run proto            # prototype, http://localhost:5174/prototype/
npm run proto:typecheck && npm run proto:build   # prove the prototype still builds
npm run icons:sync        # pull the icons listed in src/ui/icons/icons.manifest.json from Figma (needs FIGMA_TOKEN in .env.local)
```

## Specs

Stored in `docs/specs/NNNN-title/index.md` (plus `rationale.md`, `verify.md`). Scope: `docs/scope/scope.md`. MVP behavior baseline: `prototype/MVP-SPECS.md`.

## Rules

- **Functional style.** Logic (overlap layout, dates, shortcuts, URL state) lives in pure functions: same input, same output, no side effects, tested with plain input/output asserts. Side effects (stores, Supabase, storage, DOM, timers) stay at the edges and are explicit. No classes where a function works; module level values are constants only.
- **Immutable data.** Never mutate in place, store updates included; prefer `readonly` types and `map`/`filter`/`reduce` where they read clearer.
- **Errors.** Pure functions return a result (`{ ok: true, value } | { ok: false, error }`) or `undefined` for expected failures instead of throwing. Network and storage calls catch at the store edge and report to Sentry; the UI shows a plain message. The root `Sentry.ErrorBoundary` is the last resort.
- **Strict types.** No `any` (use `unknown` and narrow). Exhaustive `switch` over unions (item types, views) ends in a `never` check. No non null `!` except at known safe edges like `getElementById('root')`.
- **Design system**: build all UI to `design.md` (art direction and the maximalist product bar); token values live in CSS. Icons are generated, never hand written (see `design.md`, Adding an icon).
- **Structure** (spec 0001): `src/app/` wiring and view store, `src/features/<feature>/` one folder per scope feature, `src/ui/` design system parts, `src/data/` stores and fixtures, `src/lib/` shared helpers. A feature never imports another feature's internals; shared pieces move to `src/ui` or `src/lib`.
- **Data access.** Screens never import a store; they call hooks from `src/data` or `src/app`. A TipTap editor mounts only on the item being edited.
- **Named exports only**, except where a tool needs a default (Storybook meta, `React.lazy` targets). One line `/** */` doc comment on exported hooks, store actions and pure helpers; not on every component.
- **Accessibility (WCAG AA).** Visible focus, every control reachable by keyboard, labels on icon only buttons, contrast checked; stories run the a11y addon.
- **Tests.** Pure logic gets Vitest unit tests (`src/**/*.test.ts`); components get stories with play functions; hooks that need a real DOM get `*.browser.test.tsx`; `/check verify` drives real flows. Workflow default is Beta: `/check verify`, then `/test`.
- **Never touch `prototype/` from main app work** (it has its own frozen styles in `prototype/shared/`), and never read or write the prototype's device storage.
- **Commits**: plain sentence saying what the user gets, optional `Area:` prefix (`Event popup: pick the end time from a list`). Not conventional commits.

## Tooling

Chosen here, installed by `/develop tooling`: keep ESLint and add type aware `typescript-eslint` rules for `src/`; add Prettier (no semicolons, single quotes, Tailwind class sorting plugin); a pre-commit hook running ESLint and Prettier on staged files plus `tsc -b`; a GitHub Actions check on push and PRs running lint, typecheck (`src` and `prototype`), unit and story tests.

## Git

- integration: on
- branch prefix: feat/
- one branch per scope feature, `feat/<feature-slug>` (e.g. `feat/view-switcher`), created from the latest finished work before `/develop` writes code; if the current branch is named for another feature or that feature is `done`, stop and ask before building; merge after `/check` and `/test`
- commit: per-milestone

## Agent skills

- [wrangler](.claude/skills/wrangler/): `cloudflare/skills`, Wrangler CLI, both Workers configs, deploys and previews
- [workers-best-practices](.claude/skills/workers-best-practices/): `cloudflare/skills`, Workers config and static assets
- [shadcn](.claude/skills/shadcn/): `shadcn-ui/ui`, adding and styling Radix parts in `src/ui/`
- [tiptap](.claude/skills/tiptap/): `ueberdosis/tiptap`, the rich text editor
- [sentry-react-sdk](.claude/skills/sentry-react-sdk/): `getsentry/sentry-agent-skills`, error monitoring setup
- [vercel-react-best-practices](.claude/skills/vercel-react-best-practices/): `vercel-labs/agent-skills`, React performance patterns
- [vercel-composition-patterns](.claude/skills/vercel-composition-patterns/): `vercel-labs/agent-skills`, component APIs and composition
- [vitest](.claude/skills/vitest/): `antfu/skills`, unit tests
- [write-stories](.claude/skills/write-stories/): `storybookjs/skills`, which states get a story, play functions, mocks
- [test-stories](.claude/skills/test-stories/): `storybookjs/skills`, running story tests with a11y checks
- [supabase](.claude/skills/supabase/): `supabase/agent-skills`, auth and client work (from Phase 2: sign in, data, sync)
- [supabase-postgres-best-practices](.claude/skills/supabase-postgres-best-practices/): `supabase/agent-skills`, schema, migrations, RLS (from Phase 3)

MCP servers: Supabase (recommended, read only), Sentry (recommended), Cloudflare (recommended), shadcn (recommended), Storybook (addon installed)

## Context files

- [src/data/AGENTS.md](src/data/AGENTS.md): the v2 item model, fixtures, stores and read hooks (spec 0004)
- [src/features/week-grid/AGENTS.md](src/features/week-grid/AGENTS.md): the week time grid, its pure helpers and keyboard rules (spec 0006)
- [src/features/month-view/AGENTS.md](src/features/month-view/AGENTS.md): the month grid of day cards, slot fitting, day popover and keyboard rules (spec 0007)
- [src/features/date-range/AGENTS.md](src/features/date-range/AGENTS.md): the date range panel, mini calendar, its pure helpers and keyboard rules (spec 0008)
- [src/features/create-menu/AGENTS.md](src/features/create-menu/AGENTS.md): the create menu on an empty grid click, its focus and click away rules (spec 0009)
- [src/features/item-popup/AGENTS.md](src/features/item-popup/AGENTS.md): the popup beside a grid item, one body per item type, close reasons and focus rules (specs 0010, 0011, 0012)
- [src/features/item-menu/AGENTS.md](src/features/item-menu/AGENTS.md): the right click menu and clipboard keys on both grids (spec 0015)
- [src/features/stint-bar/AGENTS.md](src/features/stint-bar/AGENTS.md): the Stint bar, its states, shortcuts, clock and time's up screen (spec 0013)
- [src/features/notes-view/AGENTS.md](src/features/notes-view/AGENTS.md): the Notes view, its month list, note editor, selection and focus rules (spec 0014)
- [scripts/icons/AGENTS.md](scripts/icons/AGENTS.md): the Figma to React icon sync script, its rules and tests
- [prototype/AGENTS.md](prototype/AGENTS.md): the live MVP sandbox; its own run, data and icon rules, throwaway code bar

_Drafted by /audit from the repo, worth a quick human pass. Edit freely: once a line stops matching this draft, later runs treat it as curated and will flag rather than overwrite it._
