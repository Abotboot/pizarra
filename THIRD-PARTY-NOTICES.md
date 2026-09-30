# Avisos de terceros

Este proyecto usa software de terceros. La licencia MIT permite usarlo, modificarlo y
venderlo, **con una única obligación: conservar el aviso de copyright.** Este archivo la
cumple.

---

## Excalidraw (`@excalidraw/excalidraw`)

El lienzo. Licencia **MIT**. https://github.com/excalidraw/excalidraw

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

### Las fuentes

Excalidraw incluye fuentes con sus propias licencias (Excalifont, Assistant, Cascadia,
Comic Shanns, Liberation, Lilita One, Nunito, Virgil…). Se copian a `public/fonts` en cada
`npm run dev` / `npm run build`. Sus licencias vienen dentro del paquete, en
`node_modules/@excalidraw/excalidraw/dist/prod/fonts/`.

Desde el 2026-09-27 el lienzo es una **copia propia** de Excalidraw 0.18.1 con cambios
(`vendor/excalidraw/`, lista en su `PIZARRA.md`). Sigue siendo MIT: su licencia, en
`vendor/excalidraw/LICENSE`.

---

## Las 29 fuentes añadidas (Plan 4; Archivo, Archivo Black y Courier Prime, Plan 19)

Se sirven desde la propia Pizarra (`public/fonts/Pizarra/`), cada una con su licencia al
lado, en `vendor/excalidraw/packages/excalidraw/fonts/Pizarra/<Fuente>/LICENSE`.

- **SIL Open Font License 1.1**: Roboto, Open Sans, Noto Sans, IBM Plex Sans, PT Sans,
  PT Sans Narrow, Roboto Condensed, Inter, Montserrat, PT Serif, Noto Serif, EB Garamond,
  IBM Plex Serif, Abril Fatface, Bangers, Titan One, Fredoka, Graduate, Gravitas One,
  Rammetto One, Nixie One, Caveat, Roboto Mono, IBM Plex Mono, Archivo, Archivo Black y
  Courier Prime.
- **Apache 2.0**: Permanent Marker y Roboto Slab.

---

## Otras piezas

| Pieza | Para qué | Licencia | Su texto completo |
|---|---|---|---|
| TipTap (`@tiptap/*` 3.31.3) | El texto con formato y los «Apuntes» | MIT | `node_modules/@tiptap/core/LICENSE.md` |
| Tabler Icons (`@tabler/icons-react`) | Algunos iconos de los botones | MIT | `node_modules/@tabler/icons-react/LICENSE` |
| pdf.js (`pdfjs-dist` 6.3.289) | La portada de los PDF adjuntos | Apache 2.0 | `node_modules/pdfjs-dist/LICENSE` |
| React, Next.js, Zod, Supabase JS | La web y el servidor | MIT | cada paquete, en `node_modules/` |

---

## Phosphor Icons (`@phosphor-icons/core` 2.1.1, Plan 13)

Los iconos de «Más elementos», **sin la categoría de marcas** (logos con dueño). Se sirven
desde la propia Pizarra (`public/iconos/`, generado por `scripts/preparar-iconos.mjs`). El
aviso también sale en la página `/creditos`, enlazada desde el panel de iconos. Licencia
**MIT**. https://github.com/phosphor-icons/core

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
