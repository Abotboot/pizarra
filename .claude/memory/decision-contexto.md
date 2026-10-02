---
name: decision-contexto
description: «Contexto» de cada pizarra (Plan 23, 2026-10-02) — cómo y por qué se montó (fuentes, petición, decisiones, lo que se dejó fuera y lo añadido); qué eligió Alejandro, por qué va en su propia columna y lo que quedó sin probar
metadata:
  type: project
---

**«Contexto» = la memoria de cómo y por qué se montó una pizarra** (Plan 23, aprobado el
2026-10-02). Problema real: con el MCP, `pizarra_leer` leía las piezas pero no decía de dónde
salió el contenido, qué pidió la persona ni qué añadió quien la montó. Así, meses después, una
persona o una IA puede preguntar por la pizarra sin la conversación original.

Lo que eligió él:
- **Su propio espacio** (`wb_pizarras.contexto`, migración 0006): «en notas van las notas».
  Reutilizar la columna `notas` se descartó también por un riesgo real: `comoNotas` tira las
  claves que no conoce, y guardar los Apuntes habría borrado el Contexto en silencio.
- **Apartados fijos de texto sencillo** (De dónde salió, Qué se pidió, Decisiones, Lo que se dejó
  fuera, Lo que se añadió), no un documento libre: así se separa lo de la fuente de lo añadido.
- **Texto ENTERO de la fuente**, hasta 200.000 caracteres por fuente (una estimación: ~3 h de
  vídeo hablado, no medida), plegado; la IA solo lo carga con `completo: true`.
- **Botón «Contexto» junto a «Apuntes»** (opción A), mismo sitio, uno cierra el otro.
- **«Cambió después»**: fecha + aviso automático, con `max(wb_paginas.actualizada_en)`.
- **Directo a `main`** (sin PR): lo dijo él; el entorno de la sesión podía rechazarlo.

Lo que decidí yo (y puede cambiarlo): por pizarra y no por página; privado por defecto (regla de
oro #9: no sale al abrir ni al listar, no se copia con las páginas, no se exporta; si se comparte
una pizarra, no va con ella salvo que lo active); la IA lo escribe sola al terminar de montar y lo
lee antes de cambiar (regla en `mcp/guia.md`); escribirlo a mano también cuenta como «actualizado»
y quita el aviso.

**Why:** que quede claro qué decidió él y qué fue mío.
**How to apply:** detalle y pruebas CX-… en `CLAUDE.md`. La migración **0006 está APLICADA desde el
2026-10-02** (a petición de Alejandro, con AI Studio idéntico antes y después: solo `wb_pizarras` ganó la
columna `contexto`). Tras tocar `mcp/`, reiniciar el programa del MCP. Probado: el MCP de verdad desde
Claude Code (firma «IA (Claude Code)»). Sin probar: guardar un Contexto con la clave de servidor REAL y Codex.
