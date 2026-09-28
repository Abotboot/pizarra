---
name: decision-apuntes
description: «Apuntes» (Plan 10, 2026-09-28) — las notas de la pizarra como las «Notas» de Canva; qué eligió Alejandro, por qué se guardan aparte y cómo se amplían por página
metadata:
  type: project
---

**«Apuntes» = las «Notas» de Canva en la Pizarra** (Plan 10, aprobado el 2026-09-28; hecho y
probado desde aquí el mismo día, SIN commit hasta que él lo pida). Se llaman «Apuntes» porque
«Notas» ya son las adhesivas ([[decision-notas]]).

Lo que eligió él:
- **Generales de la pizarra ahora, por página después.** Preguntó qué era mejor y si se podía
  planear así; dijo «actualmente quiero notas generales». El JSON ya trae el hueco:
  `{ version: 1, general, paginas? }` en `wb_pizarras.notas`.
- **El botón abajo**, junto al zoom y deshacer, «cerca de páginas» (las páginas las planea la
  otra sesión con una fila abajo). Icono **A** (rayas con lápiz), en pregunta con opciones.
- **Con formato** (lo pidió él, con captura de una casilla de tareas): títulos, B I U S,
  color, listas y **tareas que se tachan**. La barra, **fija arriba (opción A)**: preguntó
  cuál recomendaba y aceptó la A.
- **5.000 caracteres**, como Canva.
- **La migración 0003, aplicada** (la eligió en la pregunta: «Sí, aplícala»). AI Studio
  idéntico antes y después.

Por qué se guardan APARTE del dibujo (columna y ruta propias): las páginas van a cambiar cómo se
guarda el documento; así no chocan. Y guardar apuntes no mueve «Editada» (no es el dibujo).

**Why:** que quede claro qué decidió él y qué fue mío, para no volver a preguntárselo.
**How to apply:** al llegar las páginas, sus apuntes van en `paginas[idPagina]` y la fila de
abajo (`components/pie/FilaPie.tsx`) se mueve entera a la franja de páginas. ⚠️ La migración de
las páginas es la **0004** (la 0003 ya está aplicada). Detalle y pruebas AP- en `CLAUDE.md`.
