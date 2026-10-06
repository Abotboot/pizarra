---
name: decision-sin-contexto
description: 2026-10-06 — Alejandro eliminó el «Contexto» (Plan 23) por completo, código y columna, porque no le gustó; no volver a proponer guardar cómo y por qué se montó cada pizarra
metadata:
  type: project
---

**Quitado del todo el 2026-10-06** el «Contexto» de cada pizarra (el botón junto a «Apuntes», su panel, las
herramientas `contexto_leer` y `contexto_escribir` del MCP, las rutas del servidor, la columna
`wb_pizarras.contexto`). Textual: «no me gusta y querría borrarlo… quiero eliminar todo lo de contexto, no me
voy a arrepentir», «no quiero que queden restos». Eligió la opción B (código + base de datos).

- **Why:** no le gustó. No era un fallo: se había hecho a petición suya (2026-10-02) y funcionaba, pero no lo quiere.
- **How to apply:** NO volver a proponer guardar «de dónde salió / qué se pidió / qué se decidió» por pizarra, ni un
  panel ni herramientas del MCP para eso. La guía del MCP ya no manda escribirlo. Los Apuntes y el subrayador (que
  llegaron en el mismo plan) se quedan.
- **Qué se hizo:** 0 pizarras tenían Contexto guardado (no se perdió nada). La migración `0007_wb_quitar_contexto` quita
  la columna (aplicada el 2026-10-06 con AI Studio idéntico antes y después); la `0006` queda como historia.
- Relacionado: [[decision-apuntes]] (las notas de la persona, que siguen).
