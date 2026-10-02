---
name: decision-subrayado
description: 2026-10-02 — el subrayador perfecto (Plan 23, parte 2): letra a letra, hasta donde lo pasas, en todo lo que tiene texto
type: project
---
**Qué pidió el usuario (2026-10-02, con 4 capturas):** «todo el texto (esté donde esté) se tiene que poder
subrayar de forma perfecta. Arréglalo de raíz y que no suceda en ningún lado más. Se tiene que subrayar
hasta donde el cliente lo haya subrayado: si subrayo la mitad de la palabra, la mitad de la palabra (siempre
debe coger la letra y no quedarse a mitad de una letra)».

**Qué se hizo (HECHO, subido a `main` junto al Contexto):**
- UNA cuenta común, PURA y con pruebas (`vendor/…/element/pizarraTramos.ts`, `npm run probar:subrayado`):
  una letra entra si la raya cubre su mitad o más; los signos («%)», «).») cuentan como cualquier letra;
  solo se quitan los espacios de las puntas; el 70 % de la raya tiene que caer sobre el texto o su forma o
  casilla (pasarse un poco ya no la anula).
- Sirve para textos (sueltos, dentro de formas y flechas, Mermaid y plantillas), casillas de tabla, los
  textos de un gráfico (cada uno con su `clave`) y el nombre de un grupo (desplegado y plegado en carpeta).
- Funciona aunque «Formas perfectas» esté apagado (antes dependía de ese interruptor sin tener que ver).
- El texto con resaltado se dibuja en trozos de 12 letras (el color y la letra acaban juntos).
- «Quitar resaltado»: en el «⋯» de gráficos y grupos, y «Resaltado» → «Sin resaltar» en «Color del texto» de
  una tabla (que también PONE resaltado a todo el texto de las casillas elegidas).
- Los datos de cada pieza guardan el resaltado sobre el texto en que se hizo y el dibujo lo recoloca si el
  texto cambia (editor, MCP, pegar…); cada cambio guardado de una tabla lo pone al día.

**Lo que NO se pudo comprobar aquí:** el fallo original (el color corto en un texto largo) NO se reproduce
en Linux (Δ de 0 a 1 px); se arregló por construcción y está medido que ya no queda corto, pero solo la
pantalla del usuario (Windows) lo confirma. Tampoco el dedo ni el resaltado del nombre de un grupo en tema
oscuro (hecho por código).

**Cómo se prueba:** `npm run probar:subrayado` (node, 38) y `scripts/pantalla/probar-subrayado.mjs` (Chromium
con el ratón de verdad, contra la Supabase de mentira; ver su cabecera y «Las pruebas del subrayador
perfecto» del CLAUDE.md).
