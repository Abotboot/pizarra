# Changelog

All notable changes to Pizarra. Dates are when the work landed on `main`.

## [0.1.0] - 2026-11-30

First public release. Everything below was built between September and November 2026.

### Open source

- MIT license, third-party notices, `INSTALL.md` (install with your own Supabase),
  `CONTRIBUTING.md`, `SECURITY.md`, Code of Conduct, issue and pull request templates.
- CI on every pull request: types, lint, unit tests and production build.
- `npm run db:sql` prints the full database setup for an empty Supabase project.
- `npm run dev` now listens on `127.0.0.1` by default (`PIZARRA_HOST` or `PIZARRA_RED` to open
  it to your network).
- The MCP server reads its address from `.env.local`, so `.mcp.json` works for anyone.

### MCP server (Claude Code, Codex and other MCP clients)

- 2026-09-29: the MCP server. AI clients build boards piece by piece in the open browser tab:
  shapes with text, rich text, notes, arrows bound to shapes, groups, pages and Mermaid
  diagrams, one undo step per batch.
- 2026-09-30: icons, charts, tables, images (from a file or a URL) and themes through the MCP;
  arrows that route around other pieces; 5 board templates and reusable blocks that place
  every piece automatically; board styles (colors and fonts).
- 2026-11-02: the MCP also works on boards opened over plain http (e.g. through Tailscale).

### Boards, pages and panel

- 2026-09-26: boards saved automatically to Supabase; the "My boards" panel (home,
  favorites, folders, trash).
- 2026-09-28: pages per board like Canva, with thumbnails, reordering and a "⋯" menu; minimap
  and "fit everything"; notes panel ("Apuntes").
- 2026-09-30: template gallery, "New board" from a template, styles in the main menu.
- 2026-10-06: collapsible "Folders" with nested folders (up to 5 levels).

### Canvas and editing

- 2026-09-26: a modified copy of Excalidraw 0.18.1 in `vendor/excalidraw/` (frozen version).
- 2026-09-27: Miro-style rich text (29 fonts, sizes, per-word formatting); a new toolbar with
  a pen case (3 pens), perfect shapes and handwriting-to-text; Miro-style shapes with a bar
  above the selection; arrow panel; attachments (images, video, audio, documents).
- 2026-09-28: connecting shapes like Miro and Canva; groups that collapse into folders; dot
  grid and alignment guides; zoom from 1 % to 500 %; laser pointer; text tool like Miro;
  social posts (YouTube, Instagram, TikTok, X) as cards with their official player; Miro and
  Canva mouse gestures; snapping rotation; a single toolbar, also on mobile.
- 2026-09-29: silhouette shapes, align and distribute, photos inside shapes, per-word sizes,
  Phosphor icons, 6 chart types, themes, tables with a data mode; no more Excalidraw style
  panel; consistent controls everywhere.
- 2026-09-30: shapes shrink their text instead of growing, partial eraser, mobile shape bar,
  paste from Excel or Google Sheets, straight lines by default.
- 2026-10-01: read PDFs page by page inside the board (over the card or in a side panel);
  Loom videos.
- 2026-10-02: a highlighter that marks exactly the letters it crosses, also in tables, charts
  and group names; black-and-white styles.
- 2026-10-06: new items always appear at their 100 % size; straight-line snapping; tool
  panels that fold away; a new color palette (pinned and recent colors) used everywhere.
- 2026-11-10: paste from the right-click menu, groups inside groups, "Join", magnetic guides,
  per-word formatting in tables, large video view, https access.

### Fixes and hardening

- 2026-09-30: a full audit with 60 fixes (host checks against DNS rebinding, body size limits,
  per-tab keys for the MCP channel, offline saving, conflicts between tabs).

[0.1.0]: https://github.com/alejoo93/pizarra/releases/tag/v0.1.0
