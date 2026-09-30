---
name: cambios-pendientes
description: Los 4 cambios que Alejandro pidió anotar el 2026-09-30 (flecha de vuelta, notas dentro de las formas, «+» sin flecha, borrador a trozos). HECHOS ese día (Plan 17), probados por él y subidos a main.
metadata:
  type: project
---

Lista de cambios pedidos por Alejandro el 2026-09-30 («anota esto a realizar junto a los otros
cambios»). **Los 4, HECHOS el mismo día (Plan 17, «hazlo»), probados por él y SUBIDOS a `main`.** Lo medido, en la tabla P17- de `CLAUDE.md`; el estado, en [[project_status]]. Lo que quedó
distinto de lo dicho aquí: Tab deja el hueco del «+» (100 px), no 16; el MCP no hace crecer hacia
abajo una forma suelta (la letra baja y avisa) pero en un diagrama Mermaid las cajas SÍ crecen
(misma letra en todo); una forma de antes con una palabra más larga que su caja ya no la parte: la
letra baja.

## 1. La flecha de vuelta de un ciclo (opción C, elegida sobre dibujo)
Detalle en [[decision-mcp-tableros]]. Hoy el MCP traza la flecha de la última caja a la primera
recta por encima de las del medio. Lo elegido: que RODEE las cajas y vaya ENGANCHADA a las dos.

## 2. Quitar las «Notas» y pasar sus ventajas a las formas
- Fuera el botón «Notas» de la barra.
- Escribiendo dentro de una forma, la forma NO crece: la letra se encoge, **SIN LÍMITE** (decisión
  suya: «que sea el propio usuario consciente»; se descartó mi propuesta de un mínimo y luego
  crecer). Hoy eso ya existe para las notas (vendor `pizarraNota.ts`, `pizarraLetraDeNota`).
- Una forma nueva nace con la letra del tamaño que se lea bien y se ajusta al escribir.
- Además: Tab = otra al lado escribiendo, colores de pósit, «Tamaño» con «Auto» por defecto y un
  número = tope (como en las notas).
- Por detrás: el MCP deja de hacer crecer las formas para no partir palabras (MCP-14) y encoge.
- **Decidido (2026-09-30):** las notas que ya existen se CONVIERTEN solas, al hacer el cambio, en
  formas cuadradas con su color y su texto.
- Cuidado: en círculo y rombo cabe menos (encoge antes); probar con pizarras que ya tienen notas.

## 3. El «+» de una forma crea la nueva SIN flecha
- Clic en un «+» → la forma nueva igual que hoy (sitio, silueta gris, escribiendo), pero SIN la
  flecha que las une. La flecha la pone el usuario si la quiere.
- **Ctrl + tecla de flecha** con una forma elegida → también SIN flecha («¡Sin flecha!»).
- Arrastrar el «+» hasta otra forma → SIGUE uniendo con flecha (para eso es).
- Arrastrar el «+» a un hueco (menú de formas) → contestó «ok» a «¿sin o con flecha?»: lo tomé como
  que SIGUE con flecha (lo arrastró para unir). Confirmárselo al hacerlo.
- El letrero «Clic: nueva · Arrastra: unir» y la silueta gris, igual. Tab en una nota, igual.
- Código (grupo 3): `pizarraCrearNodoEnlazado` (vendor App.tsx / flowchart.ts), `BotonesMas` en
  `components/formas/BarraForma.tsx`. Pruebas MA-1, MA-4, NT-5.

## 4. Un borrador «a trozos» dentro del botón «Borrador» (opción A, sobre dibujo)
- Hoy solo existe el de Excalidraw: toca algo y lo borra ENTERO.
- El nuevo borra solo el TROZO de trazo por donde pasa (como una goma), con el tamaño de la goma
  ajustable. Solo para DIBUJOS a mano (bolígrafo, rotulador, subrayador): formas, notas, textos e
  imágenes no se tocan (mi recomendación, él la aceptó: «de acuerdo, entiendo»).
- Sin botón nuevo. Al pulsar «Borrador», un panel como el de «Flecha» (opción A, elegida frente a
  un interruptor como el del estuche): título «Borrador», filas «Entero» (elegida de fábrica) y
  «A trozos»; con «A trozos», debajo «Tamaño de la goma» (4 botones + barra, como el grosor del
  estuche). Al pasar el ratón por el botón, «Borrador · A trozos» si es ese.
- Reutilizar las piezas comunes (Plan 15): el panel de Flecha, `components/comunes/`, grosores
  del estuche.
