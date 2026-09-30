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

**El MCP (Plan 14), HECHO el 2026-09-29 en el worktree `.claude/worktrees/mcp` y JUNTADO en
main ese mismo día (después del Plan 13 y 15); pendiente de que Alejandro lo pruebe. Las piezas
del Plan 13 (iconos, gráficos, tabla…) el MCP todavía NO las sabe poner («todavía no
disponible»): es lo siguiente.**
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
  `[mcp_servers.pizarra]` en `~/.codex/config.toml` (Codex; desde el 2026-09-29 apunta a la
  carpeta principal y al 3000).
- **Probado con Codex de verdad** (`codex exec`): montó «la fotosíntesis en 5 fases» solo (buscar →
  añadir → ver → corregir → encajar). `claude -p` desde una sesión NO: la terminal no tiene
  sesión (401).
- **Juntado con main** (`2de074e`, traído a la carpeta principal con `--ff-only` y SUBIDO el
  2026-09-29): `.mcp.json` al 3000, `npm run probar:mcp` en la raíz (9 de 9). Lo de fuera de git,
  HECHO en la carpeta principal: `PIZARRA_MCP_LLAVE` en su `.env.local` y el 3000 reiniciado por
  el puerto (la ruta del MCP: sin llave 401, con ella 200), `cd mcp && npm install` y el bloque de
  Codex apuntando a la carpeta principal y al 3000. El worktree `mcp` y su rama, ya borrados.
- **Probado en SU pizarra** (2026-09-29, a petición suya, con el cliente oficial y con Codex):
  todo funciona (11 cosas en 2,9 s, cambiar, Mermaid, ver; 0 choques). Dos fallos, ARREGLADOS,
  medidos y SUBIDOS: la negrita en la propia pieza se perdía sin aviso (ahora vale, y
  todo campo que no existe vuelve en los `avisos`) y Mermaid partía palabras («MC / P»; ahora la
  caja crece y lo de los lados se aparta). Pruebas MCP-13 y MCP-14 de `CLAUDE.md`. Él borra lo de
  la prueba de su pizarra.
- **Plan 18 (2026-09-30), HECHO y SUBIDO, decidido por él punto a punto:** el MCP pone también
  gráficos, iconos, tablas, las 6 siluetas, el hueco para foto / foto dentro de una forma, una
  palabra de otro tamaño, imágenes (archivo o dirección; las metió él: «mete lo de imágenes») y el
  TEMA de colores (lo metió él: «incluye… el tema de colores»). Quedan fuera, para más adelante:
  vídeos, audios, documentos, redes, plegar grupos, bloquear, «Apuntes».
- Plantillas (cerebro, fases…): NO hechas; siguiente plan, sobre maqueta con él. Son los 5
  diseños del kit de Nico: cómo volver a enseñárselos, abajo.
- **DECIDIDO el 2026-09-30 (plantillas y estilos, en dos tandas):**
  - **Las 5 plantillas de Nico son PÚBLICAS y también de Alejandro** («son mías también»): se
    CONVIERTEN en plantillas de la Pizarra (no solo inspiración; corrige lo que decía abajo).
  - **Tanda 1 (la base):** las 5 convertidas, cada una con su ESTRUCTURA y su ESTILO por separado
    (cualquier estilo con cualquier estructura); la Pizarra coloca sola las piezas (4 pasos o 9,
    alineadas); bloques hechos (cifra grande, tarjeta con icono, veredicto, franja de
    conclusión…); repaso automático al terminar (nada pisado, nada ilegible).
  - **Tanda 2:** apartado «Plantillas» en la barra lateral del panel; crear una pizarra desde una
    plantilla; el cliente crea SU estilo (desde cero o «guardar el estilo de esta pizarra»); y en
    el MCP «monta esta pizarra con mi estilo X».
  - **Tanda 1 HECHA el 2026-09-30 (Plan 19, sin commit)**: elegidas sobre dibujo las etiquetas
    amarillas RECTAS (1 A) y el remate rosa en RECTÁNGULO (2 A), como en sus tableros (su guía
    decía torcidas y paralelogramo). Lo de los reels (pruebas, tarjeta de cierre, testimonio),
    solo si viene en el contenido. Estado y pruebas: [[project_status]], tabla P19- de CLAUDE.md.
  - **Tanda 2, elegido sobre dibujo el 2026-09-30 (1 A, 2 A, 3 A):** (1) el apartado
    «Plantillas» de la barra lateral es UNA página en dos filas: «De ejemplo» (las 5) y «Mis
    estilos» con «+ Crear estilo»; (2) «Nueva pizarra» PREGUNTA: «En blanco» o una de las
    plantillas (como Miro y Canva); (3) el editor de un estilo: controles a la izquierda (fondo,
    tinta, acento, etiqueta, remate, letra, tamaño de títulos) y a la derecha un tablero de
    ejemplo que cambia al momento. Y en las dos formas, «Guardar el estilo de esta pizarra» desde
    el ☰ de una pizarra. Aún SIN planear (falta que diga «planea la tanda 2»).
  - **Las 5 de Nico, de ejemplo para todo usuario nuevo, INTOCABLES** (las mismas para todos: una
    mejora nuestra les llega a todos); para cambiarlas, «Duplicar» → la copia es suya. Se monta
    ya aunque no haya cuentas («quiero salir a mercado»), preparado para que con el login cada
    cliente vea solo lo suyo.
- **Mejora HECHA el 2026-09-30 (Plan 17, subido), elegida por él (opción C, sobre dibujo):** la flecha de
  VUELTA de un ciclo (de la última caja a la primera). Hoy el MCP la traza recta por encima de las
  cajas del medio (y en codo tampoco la aparta; además, en codo no admite texto). El apaño usado
  en la prueba (flecha suelta por debajo, con puntos `{x, y}`) no sigue a las cajas al moverlas.
  Lo elegido: que la flecha RODEE las cajas y vaya ENGANCHADA a las dos. Surgió al montar
  «Prueba MCP · Cómo conseguir clientes para un SaaS» desde la transcripción de un vídeo, que
  salió bien a la primera salvo esto. Cómo quedó: si la recta pisaría otras piezas, va en codo con
  las dos puntas por el mismo lado y un tramo fijo (`fixedSegments`) por fuera de lo que haya en el
  camino (lib/mcp/geometria.ts `rodeo`); los fondos de una punta no cuentan; lleva su texto.

**Why:** «no quiero que esto se convierta en un puzzle»; y al revés, no inventar piezas
compuestas donde el ojo ve cosas separadas.
**How to apply:** al diseñar las plantillas y lo que dibuja el MCP, antes de proponer una pieza
compuesta (o un grupo que la simula), preguntarse cómo lo ve el usuario. De los 5 tableros de
ejemplo de AUTOMIRO (A cerebro, B fases, C serpiente, D duelo, E cadena), casi todo son cajas,
textos, cifras, flechas y marcos que ya existen; faltan de verdad el **hueco para foto**, la
**Barra** y el **trapecio** (embudo). Su kit (skill + 5 ejemplos): ~~de otro, nunca copiarlo~~ —
CORREGIDO por Alejandro el 2026-09-30: son públicas y suyas también; se convierten en plantillas de
la Pizarra. Los enlaces están en su manual (`Downloads/MANUAL_ AUTOMIRO - AUTOSETTER™.pdf`).
**Para enseñarle las 5 plantillas** (A El Cerebro … E La Cadena, `.dc.html`): vienen en el zip
«kit-miro-autosetter» (69 KB, Drive, id `10gNPhnd-naVu5fVaV0tZpYE3SIZfshGt`; descargable con
`curl -L "https://drive.usercontent.google.com/download?id=…&export=download"`), carpeta
«KIT MIRO NICO». Se descomprime en el scratchpad y se sirve con `python -m http.server 3400
--bind 127.0.0.1`: sus pestañas apuntan a `http://localhost:3400/Miro%20A%20-%20El%20Cerebro.dc.html`.
El servidor muere con la sesión (2026-09-30: dejaron de cargar por eso) y no queda nada en disco.

**2026-09-30, Alejandro, sobre las plantillas del panel:** «las plantillas solamente los clientes
las van a poder ver, no las van a poder editar ni nada». Por eso: un clic en una plantilla la ABRE
como una pizarra en solo lectura (moverse y zoom; `/plantilla/<id>`), y «Usar esta plantilla» crea
una pizarra NUEVA del cliente con la copia (esa sí se edita). Antes pidió «ver en grande» NO:
«quiero poder entrar a la pizarra y verla como cualquier otra pizarra».
