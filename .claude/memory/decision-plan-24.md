---
name: decision-plan-24
description: Plan 24 (2026-10-06) — lo nuevo sale SIEMPRE del tamaño de zoom 100 % («B», medido en Miro y Canva), el clic que no hacía nada (cursorButton «down» tras el botón derecho) y el imán para poner recta una flecha o línea (sin botón «Enderezar»)
metadata:
  type: project
---

**Tres cosas pedidas por Alejandro el 2026-10-06, todas decididas por él.**

**1. Tamaño fijo, «B».** Antes (opción 3 B del 2026-09-28, [[decision-texto]]) lo nuevo se dividía por
el zoom para verse igual de grande EN PANTALLA (texto 24 ÷ zoom, formas de un clic, flechas, iconos,
fichas…). Él notó que «dependiendo de a cuánto tenga el zoom, el texto se crea en un tamaño u otro» y
pidió arreglarlo «de raíz, ni con el texto ni nada». Se le dijo (de memoria) que Miro y Canva hacían lo
de antes, y **era falso**: se midió en SU Miro y SU Canva ([[reference-miro-canva-tamano-texto]]): el texto
nuevo NO cambia con el zoom (Miro 14; Canva 34 el primero y 12 los siguientes). Con la tabla delante
(a zoom 25 % lo nuevo sale de 6 px) eligió «B»: siempre el tamaño que tiene a zoom 100 %.
- **Why:** coherencia con lo que ya conoce (Miro, Canva) y con [[feedback-zoom-simetrico]]: lo del tablero
  se encoge por igual al alejar; antes lo nuevo desentonaba con lo ya dibujado.
- **How to apply:** regla en `CLAUDE.md` (Convenciones): nunca `÷ zoom` ni `× zoom` al CREAR. Texto 24 (`components/texto/tamano.ts`),
  formas = su `clic` (`catalogo.ts`), flecha 160 (vendor `PIZARRA_LARGO_CLIC`), icono 48, gráfico 360 × 240, tabla 360 × 120
  con letra 16, fichas el de su ficha, imagen suelta y texto pegado con el tope de zoom 100 %. Una pieza nueva se mide a
  25 · 50 · 100 · 200 · 500 %. Medido el 2026-10-06 en una pizarra de pruebas: 18 formas × 5 zooms (90 de 90), texto, iconos,
  gráficos, tablas (nuevas y pegadas), fichas de archivo y de YouTube, el menú del «+»: todos iguales en los 5 zooms.
- **Techo aceptado:** a 10-25 % de zoom lo nuevo sale diminuto (texto de 24 → 2,4-6 px). Es lo que hacen Miro y Canva.

**2. El clic que «no hacía nada»** («muchas veces, al hacer clic en una página, no funciona»). Causa (reproducida con
ratón de verdad): `cursorButton` se quedaba en «down» tras un clic o arrastre DERECHO (con el que mueve la pizarra) y el
cambio de página se negaba en silencio. Fila en `docs/auto-blindaje.md`. Arreglo en vendor `handleCanvasPointerDown`;
tolerancia en la franja (soltar en el mismo hueco = clic); y un CHIVATO solo para `npm run dev`
(`components/chivato/`, sale en la terminal como `[browser] [chivato] …`) por si hay otra causa. **Lección:** cuando algo se
niega en silencio, mirar primero el estado que usa para negarse (`__pizarra.getAppState()`).

**3. Imán para poner recta una flecha o línea** (vendor `element/pizarraImanRecta.ts`): a menos de 5° de horizontal,
vertical o diagonal (cada 45°), con la raya azul de siempre; al dibujar una nueva y al arrastrar una punta o un vértice.
**Sin botón «Enderezar»**: lo rechazó otra vez («lo del botón de enderezar no lo añadas»), como ya lo rechazó en el giro
([[decision-giro]]). Una línea con un punto en medio (la de su captura) se endereza llevando ese punto: el imán no quita puntos.

Relacionado: [[decision-giro]], [[decision-texto]], [[feedback-zoom-simetrico]].
