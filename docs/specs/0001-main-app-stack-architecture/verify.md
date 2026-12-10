# Verify: main app stack & architecture · spec 0001 · updated 2026-12-10
_Spec 0001 is a decision spec with no numbered acceptance criteria, so these steps come from feature 4's **Done when** line (D1 to D3 below). `/check verify` runs these; `/test` locks the lasting ones._

- **D1**: the main app boots at `/` locally
- **D2**: the main app boots on a preview build
- **D3**: `/prototype/` keeps working untouched

## UI / manual
- [ ] Move `.env.local` aside (or blank `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`), run `npm run dev`, open `http://localhost:5173/` → the Stint placeholder renders (logomark, "Stint", one line of text in Geist), no console errors → D1
- [ ] Open `http://localhost:5173/?view=week&date=2026-12-07` and a made up path like `/nope` with `npm run preview` → the app still loads (SPA fallback is the Worker's job in production; locally just confirm no crash) → D1
- [ ] Run `npm run proto`, open `http://localhost:5174/prototype/` → the prototype looks exactly as before: pixel font headings, the 7 segment timer, the calendar → D3
- [ ] Once the `stint-app` Worker build exists in Cloudflare: push a branch, open its preview URL → the placeholder renders; open `https://next.stint.now/` after a `main` deploy → same page, and the response has `X-Robots-Tag: noindex` → D2

## Commands
- [ ] `npm run build` → passes; `dist/` holds `index.html`, `_headers`, the three favicons and assets, and no `og-image.png` → D1, D2
- [ ] `grep -l memo_cache_sentinel dist/assets/*.js` → finds the main bundle (React Compiler ran) → D1
- [ ] `npm run proto:typecheck` → passes → D3
- [ ] Build the prototype on the last commit before this change and on this change, then compare `dist-prototype/` with file hashes in names ignored → every file identical → D3
- [ ] `npm test` and `npm run test:unit` → pass (unit project runs in Node) → D1
- [ ] `grep -rn "@/" prototype --include=*.ts --include=*.tsx | grep -v shared` resolves only into `prototype/shared/` (the `@` alias in `vite.prototype.config.ts` and `prototype/tsconfig.json`) → D3

## Acceptance-criteria coverage
- D1: steps 1, 2, build, compiler, tests
- D2: step 4, build (needs the Cloudflare dashboard setup from the spec's checklist first)
- D3: step 3, proto typecheck, proto build compare, alias check
