# Icon sync (`scripts/icons/`)

Reads the Central icon set from Figma and writes one React component per icon into `src/ui/icons/`. Governing spec: [0003](../../docs/specs/0003-central-icon-set/index.md). How to add an icon: `design.md`, "Adding an icon".

## Run

- `npm run icons:sync` (Node runs the `.ts` files directly, with `.env.local` loaded). Needs `FIGMA_TOKEN`, a read only "File content" token. Never prefix it with `VITE_`.
- Input is `src/ui/icons/icons.manifest.json`. Output is `src/ui/icons/<Name>Icon.tsx`, `index.ts` and `central-index.txt`. Do not edit the output by hand; the next sync overwrites it.
- Tests run with `npm run test:unit` (this folder is part of the `unit` project).

## Rules

- **Nothing is written until everything succeeded.** `sync.ts` builds all files in memory, then writes and deletes in one step. A failure leaves the folder untouched and exits non zero with a plain message.
- **Pure helpers return a result** (`result.ts`: `{ ok: true, value } | { ok: false, error }`), they do not throw. Only `figma.ts` and `sync.ts` touch the network or disk.
- **A second run with no Figma change makes no git diff.** Keep output deterministic.
- **Only the manifest icons are pulled.** Never call Figma tools on the whole icon page (5.8 MB); search `central-index.txt` with `grep` instead.
- Test fixtures live in `fixtures/`; the guard test `output.test.ts` checks the generated files (no hard coded colors, manifest and files match).

_Drafted by /sync from the introducing change, worth a quick human pass._
