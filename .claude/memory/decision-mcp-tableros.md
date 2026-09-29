---
name: decision-mcp-tableros
description: El objetivo de fondo de la Pizarra (2026-09-28) — conectarla por MCP a Claude Code o Codex para montar tableros profesionales en minutos, con plantillas como INSPIRACIÓN; el criterio «lo que se VE como una pieza es UNA pieza»; y el MCP del Plan 14, hecho el 2026-09-29
metadata:
  type: project
---

**El objetivo de fondo (dicho por Alejandro el 2026-09-28).** La Pizarra nació al ver el vídeo
de Nico Acero «Miro ha muerto» (AUTOMIRO™: una skill de Claude escribe el encargo y Claude
Design dibuja un tablero tipo Miro a partir de un Loom de 3 min). Lo que quiere Alejandro:
- **Un MCP** para que el usuario, explicándolo en Claude Code o Codex, monte en minutos
  pizarras con diseño profesional en la Pizarra.
- **Plantillas predefinidas como INSPIRACIÓN VISUAL, no rígidas**: el tablero nace de cero
  siguiendo la plantilla elegida, pero con más o menos piezas según el contenido (textual:
  «no busco algo rígido»). Recomendé la vía intermedia: la IA decide qué piezas y cuántas;
  la Pizarra las coloca con la forma de la plantilla (a ojo, la IA descuadra).
- **Pieza a pieza**: el resultado es una pizarra de verdad, cada pieza se mueve después.

**El criterio de las piezas (pedido anotar explícitamente):** lo que se VE como una sola cosa
es UNA sola pieza; lo que se ve como cosas separadas, piezas separadas.
- Una barra rellena a medias (fondo gris + trozo de color) se ve como UNA barra → pieza
  propia («Barra», con valor y máximo, dibujada por dentro como las Notas). Dos rectángulos
  agrupados = «un puzle», rechazado.
- La «semana tipo» (7 cuadraditos de días) se ve como piezas sueltas → 7 rectángulos sueltos.

**El MCP (Plan 14), HECHO el 2026-09-29 en el worktree `.claude/worktrees/mcp` (rama
`worktree-mcp`, puerto 3200), SIN commit ni subir; pendiente de que Alejandro lo pruebe.**
- Arquitectura (plan aprobado): **quien dibuja es la PESTAÑA abierta** (el servidor no puede:
  Excalidraw no arranca sin `window`, medir texto necesita lienzo, y guardar desde el servidor con
  la pizarra abierta chocaría con un 409). MCP stdio (`mcp/servidor.mjs`, con su propio
  `mcp/package.json` y el SDK 1.31.0) → rutas `app/api/mcp/*` con la llave `PIZARRA_MCP_LLAVE`
  (.env.local, cabecera `x-pizarra-mcp`) → relevo en memoria → la pestaña por SSE
  (`components/mcp/CanalMcp.tsx`) monta con las funciones de siempre y guarda por el camino de
  siempre. Si no está abierta, el MCP la abre en el navegador.
- 11 herramientas (listar, crear, abrir, leer, página nueva, añadir en tanda, cambiar, borrar,
  Mermaid, ver = PNG, encajar) y una guía de estilo (`mcp/guia.md`) que lee la IA.
- Conectado: `.mcp.json` del proyecto (Claude Code; «pendiente de aprobar» la primera vez) y
  `[mcp_servers.pizarra]` en `~/.codex/config.toml` (Codex; apunta al worktree y al 3200).
- **Probado con Codex de verdad** (`codex exec`): montó «la fotosíntesis en 5 fases» solo (buscar →
  añadir → ver → corregir → encajar). `claude -p` desde una sesión NO: la terminal no tiene
  sesión (401).
- **Al juntar con main**: `.mcp.json` y el bloque de Codex, del 3200 al 3000 (y la ruta del
  worktree, a la carpeta principal); la llave también en el `.env.local` de la carpeta
  principal; `probar:mcp` a los scripts de la raíz. Esta nota y `decision-piezas-nuevas.md`
  están sin commit en la carpeta principal: al juntar, quedarse con esta versión.
- Plantillas (cerebro, fases…): NO hechas; siguiente plan, sobre maqueta con él.

**Why:** «no quiero que esto se convierta en un puzzle»; y al revés, no inventar piezas
compuestas donde el ojo ve cosas separadas.
**How to apply:** al diseñar las plantillas y lo que dibuja el MCP, antes de proponer una pieza
compuesta (o un grupo que la simula), preguntarse cómo lo ve el usuario. De los 5 tableros de
ejemplo de AUTOMIRO (A cerebro, B fases, C serpiente, D duelo, E cadena), casi todo son cajas,
textos, cifras, flechas y marcos que ya existen; faltan de verdad el **hueco para foto**, la
**Barra** y el **trapecio** (embudo). Su kit (skill + 5 ejemplos) es de otro: inspiración,
nunca copiarlo. Los enlaces están en su manual (`Downloads/MANUAL_ AUTOMIRO - AUTOSETTER™.pdf`).
