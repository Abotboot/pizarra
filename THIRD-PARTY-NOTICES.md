# Third-party notices

Pizarra is released under the MIT License (see `LICENSE`). It is built on, and ships,
software and assets made by others. This file keeps their copyright notices, which is
what their licenses require.

---

## Excalidraw (`@excalidraw/excalidraw` 0.18.1)

The canvas. **MIT**. https://github.com/excalidraw/excalidraw

Pizarra ships a **modified copy** of Excalidraw 0.18.1 in `vendor/excalidraw/` (source and
compiled `dist/`). Every change is marked `// PIZARRA:` in the code and listed in
`vendor/excalidraw/PIZARRA.md`. Its original license is kept in `vendor/excalidraw/LICENSE`:

```
MIT License

Copyright (c) 2020 Excalidraw

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### Excalidraw's fonts

The compiled copy includes the fonts that Excalidraw itself bundles (Excalifont, Virgil,
Assistant, Cascadia, Comic Shanns, Liberation, Lilita One, Nunito, Xiaolai). They are
distributed exactly as Excalidraw distributes them, under their own licenses; see
https://github.com/excalidraw/excalidraw/tree/master/packages/excalidraw/fonts.

---

## The 29 added fonts

Served by Pizarra itself (`public/fonts/Pizarra/`, copied on every `dev`/`build`). Each
one keeps its license next to it, in
`vendor/excalidraw/packages/excalidraw/fonts/Pizarra/<Font>/LICENSE`.

- **SIL Open Font License 1.1**: Roboto, Open Sans, Noto Sans, IBM Plex Sans, PT Sans,
  PT Sans Narrow, Roboto Condensed, Inter, Montserrat, PT Serif, Noto Serif, EB Garamond,
  IBM Plex Serif, Abril Fatface, Bangers, Titan One, Fredoka, Graduate, Gravitas One,
  Rammetto One, Nixie One, Caveat, Roboto Mono, IBM Plex Mono, Archivo, Archivo Black and
  Courier Prime.
- **Apache License 2.0**: Permanent Marker and Roboto Slab.

---

## Phosphor Icons (`@phosphor-icons/core` 2.1.1)

The icon library of the "More elements" panel, **without the brands category** (logos
owned by third parties). Generated into `public/iconos/` by `scripts/preparar-iconos.mjs`.
The notice is also shown in the app at `/creditos`. **MIT**.
https://github.com/phosphor-icons/core

```
MIT License

Copyright (c) 2023 Phosphor Icons

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## Other components

Installed by `npm install` (not copied into this repository). Their full license texts
are inside each package in `node_modules/`.

| Component | Used for | License |
|---|---|---|
| TipTap (`@tiptap/*` 3.31.3) | Rich text and the "Notes" panel | MIT |
| pdf.js (`pdfjs-dist` 6.3.289) | Reading attached PDFs (served locally from `public/pdfjs/`) | Apache-2.0 |
| Tabler Icons (`@tabler/icons-react`) | Some toolbar icons | MIT |
| Next.js, React, Zod, Supabase JS | Web app and server | MIT |
| MCP TypeScript SDK (`@modelcontextprotocol/sdk` 1.31.0) | The MCP server in `mcp/` | MIT |
| Excalidraw's runtime dependencies: roughjs, perfect-freehand, jotai, pica, nanoid, open-color, tunnel-rat, @radix-ui, @braintree/sanitize-url, @excalidraw/mermaid-to-excalidraw, @excalidraw/laser-pointer | Drawing, state, images, diagrams | MIT |
| pako | Compression (Excalidraw) | MIT AND Zlib |
| browser-fs-access | Opening and saving files (Excalidraw) | Apache-2.0 |
| fractional-indexing | Element ordering (Excalidraw) | CC0-1.0 |
