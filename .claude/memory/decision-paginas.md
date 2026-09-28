---
name: decision-paginas
description: Las PÁGINAS como Canva (2026-09-28) — qué eligió Alejandro sobre maqueta (A páginas de verdad en Supabase, franja B de dos filas, el menú «⋯»), qué decidí yo, el «espejo» para convivir con el código viejo y lo que NO hace
metadata:
  type: project
---

**Pedido (2026-09-28):** una franja de páginas abajo, como Canva; «quiero que te salga bien a
la primera» y, al acabar, «que lo pruebes para ver si encuentras errores». Plan aprobado:
`~/.claude/plans/jiggly-tinkering-stroustrup.md`. Hecho en el worktree
`adjuntar-button-changes-54d33d`; probado por él («me parece bien») y **subido** en `baea2d3`
(con `d121437`), junto con los «Apuntes» de la otra sesión.

**Elegido por Alejandro:**
- **A — cada pizarra tiene sus propias páginas**, guardadas de verdad en Supabase (tabla
  `wb_paginas`, migración 0004). Descartada: páginas como zonas de un solo lienzo.
- **B — la franja en dos filas, calcada de Canva** (maqueta): fila 1 las miniaturas centradas
  (la actual con borde de rayas, número y título, «⋯» al pasar) y el «+»; fila 2 zoom,
  deshacer/rehacer y (tras juntar con el Plan 10) la fila de Apuntes y Grupos a la izquierda,
  «1 de 3» y «Páginas» (esconde la fila 1) a la derecha. Descartada: A, una sola fila.
- **El menú «⋯»**: título, Copiar, Pegar, Duplicar, Eliminar la página, Añadir una página,
  Bloquear la página, Descargar página, Copiar el enlace. Sin «Ocultar» ni «Notas» (en Canva
  son para presentaciones). Ordenar ARRASTRANDO (lo pidió él: «Canva ya lo permite»).

**Mías, dichas en el plan que aprobó:** eliminar sin preguntar con «Página eliminada ·
Deshacer» (8 s; espera con el ratón encima) y la última no se elimina; bloquear = el modo vista
de Excalidraw (ni dibujar, ni soltar archivos, ni deshacer); móvil en una fila y sin arrastrar;
**ningún atajo** (regla [[feedback-sin-atajos]]); enlace `?pagina=`; zoom propio por página.

**El «espejo» (por qué y cómo):** el 3000 (la otra sesión) sigue con el código de antes y la
MISMA base de datos. La primera página se copia siempre en `wb_pizarras.documento` (+ versión);
si el código viejo escribe después, la página 1 se pone al día; si las dos cambiaron, lo suyo
entra como página «Recuperada» (id repetible: no se duplica). Una pizarra de antes crea su
página 1 al abrirse, con su mismo id y versión. **Nunca se pisa nada.** Cuando todo esté en
main y el 3000 lleve el código nuevo, el espejo sigue haciendo falta para la miniatura del panel
y para deshacer la migración.

**Lo que NO hace (el techo):** el deshacer por página dura lo que la pestaña; «Ya usados en
esta pizarra», la lista de grupos y el buscador miran solo la página actual; las páginas
eliminadas quedan ocultas hasta eliminar la pizarra para siempre; otra pestaña se entera de
páginas nuevas o borradas AL GUARDAR, no al momento; con la franja, un portátil (1366 × 657)
pasa la barra de herramientas a horizontal (el lienzo mide 545); deshacer la migración pierde
las páginas 2 y siguientes.

**Verificado:** pruebas PG-1…PG-24 en `CLAUDE.md` (clics y arrastres de verdad y la BD con
SQL). Tres fallos encontrados probando (dos Ctrl+Z tras ir y volver, el aviso de «Deshacer» que
se cerraba antes del clic, la miniatura sin sus imágenes) y 19 hallazgos en una revisión del
código por un agente aparte (ficha 1 de `docs/auditorias.md`): 13 arreglados y medidos, 1
descartado midiendo (B13) y 5 sin tocar (B6, B8, B11, B12 y B14, explicados allí). Decisión de diseño de esa revisión: una página borrada en
otra pestaña NO se puede cerrar sin elegir «Recuperarla» o «Dejarla borrada».

**Conflicto, por página:** si otra pestaña guarda la misma página, SOLO esa deja de guardarse
aquí; las demás siguen (antes paraba todas).
