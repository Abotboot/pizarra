# Contributing to Pizarra

Thanks for wanting to help! Pizarra is an early-stage project with a single maintainer, so
small, focused contributions are the easiest to review and merge.

## Before you start

- **Issues and pull requests in English or Spanish are both welcome.**
- The codebase, comments and internal docs (`CLAUDE.md`, `docs/`, `.claude/memory/`) are
  written **in Spanish**, and identifiers are Spanish words (`pizarra` = whiteboard,
  `pagina` = page, `forma` = shape, `flecha` = arrow, `grupo` = group). Keep new code
  consistent with that.
- For anything bigger than a small fix, open an issue first so we can agree on the approach.
- Look for issues labeled [`good first issue`](https://github.com/alejoo93/pizarra/labels/good%20first%20issue).

## Run it locally

Follow [INSTALL.md](INSTALL.md). In short: Node 22.6+, `npm install`, a Supabase project
with the SQL from `npm run db:sql`, `.env.local`, then `npm run dev`.

## Checks (the same ones CI runs on every pull request)

```bash
npx next typegen     # generates Next's route types (needed by tsc)
npx tsc --noEmit
npm run lint
npm run probar       # all unit tests in scripts/probar-*.mjs (node --test)
npm run build
```

Tests are plain `node --test` files in `scripts/probar-*.mjs`; each one also has its own
script (`npm run probar:formas`, `npm run probar:mcp`…). If you change a pure module, add or
update its test first.

## Project layout

| Folder | What lives there |
|---|---|
| `app/` | Next.js App Router: the board list (`(panel)/`), a board (`p/[id]`) and the API routes (`api/`) |
| `components/` | Everything around the canvas: toolbar, shape bar, pages, MCP bridge, panels… `components/Pizarra.tsx` mounts Excalidraw |
| `components/comunes/` | Shared controls. **Reuse them** instead of creating new look-alikes |
| `lib/` | Server and pure logic. `lib/pizarras.ts` is the **only** file that talks to Supabase |
| `mcp/` | The MCP server (stdio) used by Claude Code and other clients |
| `vendor/excalidraw/` | Pizarra's modified copy of Excalidraw 0.18.1 (see below) |
| `db/migrations/` | SQL migrations, each with its `.deshacer.sql` (undo) |
| `scripts/` | Build helpers and the `probar-*.mjs` tests |

Rules worth knowing:

- Every table starts with `wb_`, and all storage goes to the `wb-archivos` bucket.
- The browser never talks to Supabase or any external service: only to Pizarra's own server.
  New features must keep **zero external requests** by default.
- When saving a board, unknown fields must survive (the JSON is re-emitted as is).

## Changing Excalidraw (`vendor/excalidraw/`)

Pizarra is frozen on Excalidraw **0.18.1** and carries its own modified copy. Prefer solving
things from outside (props, components, CSS, code around the canvas). If you really need to
change Excalidraw itself:

1. Edit the source in `vendor/excalidraw/packages/…`, never `node_modules` (lost silently)
   and never `dist/` by hand (overwritten by the next build).
2. Mark every change with a `// PIZARRA:` comment explaining why.
3. Add a row to `vendor/excalidraw/PIZARRA.md`, the list of every change.
4. Build it and commit the resulting `dist/`:

   ```bash
   npm --prefix vendor/excalidraw install   # first time only
   npm run excalidraw:construir
   ```

   Stop `npm run dev` before building and start it again afterwards.

Do not upgrade the `@excalidraw/excalidraw` version in `package.json`: it would drop all of
Pizarra's changes.

## Pull requests

- One topic per pull request, with a short description of what changes for the user.
- Say how you tested it (which checks, and what you clicked in the browser).
- UI changes: include a screenshot or a short GIF.
- By contributing you agree that your contribution is licensed under the [MIT License](LICENSE)
  and that you follow the [Code of Conduct](CODE_OF_CONDUCT.md).
