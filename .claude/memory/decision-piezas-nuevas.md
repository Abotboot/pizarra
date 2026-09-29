---
name: decision-piezas-nuevas
description: Las piezas GENERALES que Alejandro eligió añadir a la Pizarra (2026-09-28) para hacer tableros bonitos con el MCP — cuáles sí, cuáles no, dónde va cada una; HECHAS en el Plan 13 (2026-09-29) y subidas, pendiente de que las pruebe él
metadata:
  type: project
---

**Decidido por Alejandro el 2026-09-28** (tras ver cada pieza marcada en Canva y Miro). Criterio
suyo: solo piezas GENERALES que sirvan a cualquier estilo, «lo justo y necesario», no copiar el
estilo de nadie (ver [[decision-mcp-tableros]]). NADA construido aún; antes, maqueta de dónde va
cada cosa (opciones A/B/C).

| # | Pieza | Decisión |
|---|---|---|
| 1 | Varios tamaños de letra en una caja | Sí. Sin botón: elegir palabra + Tamaño en la barra de encima (como la negrita). Miro NO lo tiene (medido) |
| 2 | Hueco para foto | Sí, CONFIRMADO: no es una pieza aparte, es la opción «Hueco para foto» en la barra de encima de CUALQUIER forma (idea suya); la foto se recorta con la silueta |
| 3 | Tablas | Sí, CONFIRMADO: UNA pieza «Tabla» (la de Canva, para enseñar) con un interruptor «Modo datos» (lo de Miro: columnas con tipo, ordenar, filtrar). En dos pasos |
| 4 | Gráficos | Sí, solo 4: barras, líneas, circular/anillo, barra de progreso |
| 5 | Iconos | Sí, biblioteca **Phosphor** (MIT, 6 grosores); aviso de licencia en «Créditos» |
| 6 | Más formas | Sí, las 6 estándar: píldora, paralelogramo, cilindro, documento, trapecio, flecha de proceso (Formas 12 → 18) |
| 7 | Temas de color | Sí: ~8 hechos + «crear el tuyo», a todo el tablero; en el menú ☰ |
| 8 | Sombra | **NO** («apenas lo veo útil») |
| 9 | Alinear y repartir | Sí: 6 + 2, en la barra de encima con 2 o más elegidas |
| — | Mapas geográficos y líneas de tiempo con fechas (el «Cronograma» de Miro) | **NO**, descartados: «nada útil» |

**Dónde:** lo de cada día se queda en la barra. Formas nuevas dentro de «Formas»; tamaños y alinear
en la barra de encima; temas en el ☰. Tabla, gráficos, iconos y lo nuevo que venga: **idea suya,
un botón «+» abajo** (como el «+» de Miro al final de su barra), con un panel: CONFIRMADO. Al «+»
solo va lo nuevo (Adjuntar, Redes, Grupo, Láser se quedan en la barra).

**La maqueta (pedida así):** UNA página en una pestaña de Comet, a tamaño real, apartados numerados
(qué es + dónde va + maqueta), lo justo, A/B/C solo donde haya elección, CALCADA de las piezas
reales (coherente con lo que ya hay). Solo DÓNDE va cada cosa; el aspecto de cada pieza, cuando se
construya.

**Maqueta APROBADA (2026-09-28):** 1 B (el «+» al final de la barra, separado con una raya) y 3 B
(«Hueco para foto» dentro de la ventanita «Relleno»); el resto tal cual: 6 formas en la cuadrícula
3×6, «Alinear y repartir» junto a «Agrupar» (y el «Alinear» de texto pasa a «Alinear el texto»),
tamaño por palabra sin botón, «Tema de colores» encima de «Fondo del lienzo» en el ☰, móvil con
el «+» antes de «Bloquear». Quiere hacerlo TODO de golpe y revisarlo al final.

**3 planes (decidido):** 1) «+», 6 formas, alinear y repartir, tamaño por palabra, formas-foto;
2) iconos, temas y 4 gráficos; 3) la tabla con su «Modo datos». El MCP, en planes aparte; el orden
(piezas o MCP primero) está pendiente de mi recomendación.

**HECHO (Plan 13, 2026-09-29) y SUBIDO a `main`; falta que lo pruebe él.** Las 3 fases, con
todas sus pruebas pasadas (tablas MS/FS/AL/FT/TP/T-11/IC/GF/TB/TM en `CLAUDE.md`). Cómo quedó, lo
que no se ve en la tabla de arriba:
- Icono, gráfico y tabla = rectángulos con `customData` que dibuja la Pizarra (vendor
  `renderer/pizarraPiezas.ts`), como la carpeta de un grupo plegado. En Excalidraw a secas, un
  rectángulo vacío.
- Las 6 formas nuevas son rectángulos «de silueta» (no líneas cerradas como las 8 de dibujo),
  para que admitan texto dentro.
- Gráficos: 6 tipos (barras, barras horizontales, líneas, circular, anillo, progreso), no 4.
- Temas: se recuerdan por navegador (`pizarra-tema:<pizarra>`); que viajen entre ordenadores
  sería una migración que solo se hace si la pide.
- Desviaciones de la maqueta, dichas en el informe: la barra compacta con 2 px entre botones;
  los controles de «Modo datos» en la ventanita de la barra, no en la cabecera; el cilindro de
  un clic, 120 × 140; los colores del icono = la paleta del texto.
- El texto SIN tamaños por palabra se dibuja idéntico al de antes (T-11, píxel a píxel).

**Why:** la calidad de los tableros del MCP depende de tener estas piezas como UNA pieza cada una
(criterio de [[decision-mcp-tableros]]). Miro ya monta tableros pieza a pieza con su MCP (desde el
14-09-2026, «Canvas Composer SVG»), pero sin plantillas ni estilo: la ventaja es la calidad.
**How to apply:** no re-preguntar lo decidido. Lo pendiente: que las pruebe él, el commit
cuando lo pida, y enchufarlas al MCP (Plan 14, otra sesión, worktree `mcp` en el 3200: su
catálogo de piezas tiene sitio para ellas).
