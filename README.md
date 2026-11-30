# Pizarra

**An open-source infinite whiteboard, like Miro or Canva, built on Excalidraw and designed to
work with AI: Claude Code can build boards on it piece by piece through an MCP server.**

![An MCP client building a board in Pizarra, batch by batch](docs/mcp-demo.gif)

*Above: an MCP client adding a title, four boxes with icons, arrows and a sticky note to an
open board, batch by batch. Every piece is a real, editable shape.*

> **Status: early stage, single maintainer.** Pizarra runs locally (no login yet) and its
> interface is currently **in Spanish**. Expect rough edges.

## Why

Most "AI whiteboards" generate a picture you cannot edit. Pizarra goes the other way: you
bring the material you already have (a summary, a process, a comparison) and an AI client
lays it out on the board as **real pieces** (shapes, text, arrows, groups, tables, charts)
that you then move and edit by hand like anything else.

## Features

- **Boards and pages.** A board list with nested folders (up to 5 levels), favorites,
  templates and trash. Each board has pages like Canva, each with its own drawing, zoom and
  undo history, plus a minimap and "fit everything".
- **Rich text, Miro-style.** 29 extra fonts, bold, italic, underline, strikethrough, colors,
  highlight, lists and links, also applied to a single word, and per-word sizes.
- **Shapes and arrows like Miro.** 18 shapes (including pill, cylinder, document and process
  arrow), `+` handles that create the next shape, drag a `+` onto another shape to connect
  them, straight, curved and elbow arrows bound to shape outlines, alignment guides and
  snapping rotation.
- **Drawing.** Three pens (ballpoint, marker, highlighter), "perfect shapes" (hold a scribble
  and it becomes a clean shape), a highlighter that marks exactly the letters it crosses, a
  partial eraser, a laser pointer and optional handwriting-to-text.
- **Building blocks for real boards.** Named, colored, collapsible groups; tables with a data
  mode (types, sort, filter); 6 chart types; ~1,400 Phosphor icons; photos inside shapes;
  paste from Excel or Google Sheets as a table or chart; themes and saved color palettes.
- **Templates.** 5 board layouts (mind map, phases, step-by-step process, before/after, swim
  lanes) that place every piece automatically.
- **Attachments.** Images, videos, audio, PDFs (read page by page inside the board) and
  documents, uploaded in chunks. Posts from YouTube, Instagram, TikTok, X and Loom shown as
  cards that play their official player on click.
- **Mobile.** A bottom toolbar and bottom sheets on phones and tablets.
- **Private by default.** The browser only talks to Pizarra's own server, never to Supabase or
  a CDN: fonts, icons and pdf.js are served locally (a fresh install opening a board makes
  **0 requests to other domains**). Two opt-in exceptions: playing an embedded social post
  connects to that network, and handwriting-to-text sends the image to Google Gemini.

## The MCP server: let Claude Code build your boards

`mcp/` is a stdio [Model Context Protocol](https://modelcontextprotocol.io) server. Claude
Code (or any MCP client) sends pieces, and **your open browser tab draws them**, using the
same code as the editor, so you watch the board being built and can undo each batch with a
single Ctrl+Z.

| Tool | What it does |
|---|---|
| `pizarras_listar`, `pizarra_crear`, `pizarra_abrir` | List, create and open boards (opens them in your browser) |
| `pagina_crear` | Add a page |
| `piezas_anadir` | Add up to 400 pieces in one batch: shapes with text or photos, rich text, sticky notes, arrows bound to shapes, groups (also nested), icons, charts, tables and images |
| `piezas_cambiar`, `piezas_borrar` | Move, resize, restyle, rewrite or delete existing pieces |
| `pizarra_leer` | Read every piece of a page (type, box, text, colors, what each arrow connects) |
| `pizarra_ver` | Get a PNG of the page, so the AI can check its own layout |
| `diagrama_mermaid` | Draw a Mermaid diagram (flowchart, sequence, class, ER…) laid out automatically |
| `pizarra_plantilla`, `plantillas_ver` | Build a whole board from one of the 5 templates: the AI gives the content, Pizarra places it |
| `iconos_buscar` | Search the ~1,400 icons by word (English or Spanish) |
| `pizarra_estilo`, `pizarra_tema` | Restyle every page (colors and fonts) |
| `pizarra_encajar` | Fit the view to everything on the page |

The server reports the real box of every piece and warnings (overlaps, text that did not
fit), so the AI can correct its own work.

**Connect it:** the repository includes `.mcp.json`, so starting Claude Code in the repository
folder offers the `pizarra` server (run `cd mcp && npm install` once). Other clients can run
`node --experimental-strip-types --no-warnings mcp/servidor.mjs` from the repository root.
Details in [INSTALL.md](INSTALL.md#5-connect-claude-code-mcp-server).

**Example request:**

> Create a board called "Onboarding": a title, the 4 steps of our signup flow as boxes joined
> by arrows, an icon above each step, and a sticky note with the open questions.

## Quick start

You need Node.js 22.6+ and a free [Supabase](https://supabase.com) project.

```bash
git clone https://github.com/alejoo93/pizarra.git
cd pizarra
npm install
npm run db:sql > pizarra.sql   # paste it into Supabase > SQL Editor and run it
cp .env.example .env.local     # fill in SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
npm run dev                    # then open http://localhost:3000
```

The full guide, with the MCP setup and troubleshooting, is in **[INSTALL.md](INSTALL.md)**.

> Pizarra has no login yet: run it on your own computer and do not expose it to the internet.
> See [SECURITY.md](SECURITY.md).

## How it is built

Next.js 16 (App Router) + React 19 + TypeScript, Supabase (Postgres and Storage) through the
server only, and a **modified copy of Excalidraw 0.18.1** in `vendor/excalidraw/`. Every
change to Excalidraw is marked `// PIZARRA:` and listed in
[`vendor/excalidraw/PIZARRA.md`](vendor/excalidraw/PIZARRA.md). Pure logic has unit tests
(`npm run probar`, about 380 tests) that run in CI on every pull request.

## Roadmap

- English interface (today the UI is in Spanish).
- Login and multiple users.
- More of the board available through the MCP server (video, audio and document
  attachments, collapsing groups, locking).
- Offer the generic Excalidraw fixes found while building Pizarra back to Excalidraw.

## Contributing

Issues and pull requests are welcome, in English or Spanish. Start with
[CONTRIBUTING.md](CONTRIBUTING.md) and the
[`good first issue`](https://github.com/alejoo93/pizarra/labels/good%20first%20issue) label.
Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## License and credits

[MIT](LICENSE) © 2026 Alejandro Zlatin Gritco.

Pizarra stands on [Excalidraw](https://github.com/excalidraw/excalidraw) (MIT),
[TipTap](https://tiptap.dev) (MIT), [Phosphor Icons](https://phosphoricons.com) (MIT) and
[pdf.js](https://mozilla.github.io/pdf.js/) (Apache-2.0), among others. Full notices in
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
