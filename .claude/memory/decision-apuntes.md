---
name: decision-apuntes
description: «Apuntes» (Plan 10, 2026-09-28) — las notas de la pizarra como las «Notas» de Canva; qué eligió Alejandro, por qué se guardan aparte y cómo se amplían por página
metadata:
  type: project
---

**«Apuntes» = las «Notas» de Canva en la Pizarra** (Plan 10, aprobado el 2026-09-28; hecho el
mismo día, probado por él («me gustan») y SUBIDO en `68f64e1`). Se llaman «Apuntes» porque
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
**How to apply:** con las páginas (2026-09-28), la fila de abajo ya se movió: «Apuntes» y
«Grupos» van en la fila 2 de la franja (prop `pie` de `components/paginas/FranjaPaginas.tsx`;
`FilaPie` ya no existe) y siguen a la vista con una página bloqueada. Los apuntes POR PÁGINA
(`paginas[idPagina]` en el JSON) siguen pendientes: aún son solo los generales. La migración de
las páginas es la **0004**. Detalle y pruebas AP- en `CLAUDE.md`.
