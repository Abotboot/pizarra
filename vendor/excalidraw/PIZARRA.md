# Excalidraw de la Pizarra — la copia propia

Código fuente de **Excalidraw 0.18.1** (etiqueta `v0.18.1`, commit `a2ec288` de
github.com/excalidraw/excalidraw, licencia MIT: `LICENSE`, que se queda) con los cambios de
la Pizarra. El original, sin tocar, está en el commit `18fcdb0` del repo: **`git diff 18fcdb0
-- vendor/excalidraw` enseña TODO lo que hemos cambiado.** Cada cambio dentro del código va
marcado con `// PIZARRA:`.

## Cómo funciona

- Aquí solo se **compila**. La Pizarra sigue instalando el paquete `@excalidraw/excalidraw`
  **0.18.1** de npm (por sus dependencias y para que haya un solo React), y
  `scripts/usar-excalidraw-propio.mjs` (en la raíz) le **pone encima** nuestro `dist/`. Lo
  hace solo en `postinstall`, `predev` y `prebuild`: no se puede olvidar.
- `packages/excalidraw/dist/` **va al repositorio**: nadie necesita compilar Excalidraw para
  usar la Pizarra. La marca `dist/PIZARRA.txt` dice que es la copia propia.
- Las dependencias que usa la copia en el navegador (TipTap) están TAMBIÉN en el
  `package.json` de la raíz: el `dist/` las importa por su nombre.

## Comandos

```bash
# en la raíz de la Pizarra (hace todo: compila y la coloca en node_modules)
npm run excalidraw:construir

# la primera vez en un equipo nuevo, instalar lo necesario para compilar
npm --prefix vendor/excalidraw install

# volver a importar las 26 fuentes (solo si se cambia la lista)
node vendor/excalidraw/scripts/importar-fuentes.mjs
```

`scripts/construir.mjs` hace lo mismo que su `yarn build:esm` («borrar dist, esbuild y
tsc»), pero en Node para que funcione en Windows. Tras compilar hay que **reiniciar
`npm run dev`** (Turbopack guarda el paquete viejo). En Windows, parar el servidor con la
tarea NO basta: el `node` de Next se queda escuchando en el puerto 3000 y el nuevo arranca
en el 3001. Se para por el puerto.

## Qué hemos cambiado (Plan 4, 2026-09-27: texto como en Miro)

**Archivos nuevos:**

| Archivo | Qué es |
|---|---|
| `element/richText.ts` | El texto con formato: el modelo (`richText` = párrafos de trozos con marcas), cómo se reparte en líneas, cómo se mide, cómo se dibuja en el lienzo y en SVG, y qué enlace hay en un punto |
| `element/richTextEditor.ts` (+ `.scss`) | El editor con formato (TipTap) que sustituye a la caja de texto simple mientras se escribe, y el «editor activo» que lee el panel |
| `actions/actionPizarraText.tsx` (+ `.scss`) | Los botones Formato, Resaltado y «Listas y enlace» del panel, y los atajos Ctrl+B/I/U, Ctrl+Mayús+S y Ctrl+K |
| `actions/pizarraTextTargets.ts` | A qué textos se aplica (y si hay que pisar los atajos de Excalidraw) |
| `components/PizarraFontSize.tsx` (+ `.scss`) | El tamaño: casilla para escribir (1–999) + los 12 de Miro |
| `components/pizarraIcons.tsx` | Iconos (Tabler, MIT, los mismos que usa Excalidraw) |
| `fonts/Pizarra/` | Las 26 fuentes (Fontsource, OFL/Apache, con su licencia en cada carpeta) y su registro, GENERADOS por `scripts/importar-fuentes.mjs` |

**Archivos de Excalidraw tocados** (buscar `PIZARRA` dentro):

| Archivo | Por qué |
|---|---|
| `element/types.ts` | El campo `richText` de los textos |
| `data/restore.ts` | Conserva `richText` solo si su texto coincide con `originalText` |
| `element/newElement.ts`, `element/textElement.ts`, `element/resizeElements.ts`, `actions/actionTextAutoResize.ts`, `actions/actionBoundText.tsx` | Medir y partir en líneas con el formato |
| `renderer/renderElement.ts`, `renderer/staticSvgScene.ts` | Dibujar el formato (pantalla, PNG, miniaturas y SVG). Sin formato, el código de siempre |
| `element/textWysiwyg.tsx` | Reescrito: el editor TipTap en vez del `<textarea>`; no termina de escribir si el foco va al panel |
| `components/App.tsx` | Ctrl+clic abre el enlace de una palabra; recibe el formato del editor; vuelve a medir los textos con formato al llegar sus letras |
| `fonts/Fonts.ts`, `fonts/FontMetadata.ts`, `fonts/ExcalidrawFontFace.ts`, `constants.ts` | Registrar las 26 fuentes con negrita y cursiva, y cargarlas ANTES de medir |
| `components/FontPicker/FontPickerList.tsx` | El selector agrupado (De Excalidraw, Sin remates, Con remates, Llamativas, A mano, De código) y sin comillas en los nombres |
| `actions/actionProperties.tsx` | El tamaño nuevo; el color de «Trazo» colorea solo las palabras seleccionadas si se está escribiendo |
| `components/Actions.tsx`, `actions/index.ts`, `actions/types.ts` | Dar de alta la acción nueva en el panel |
| `actions/actionLink.tsx`, `actions/actionExport.tsx` | Sus atajos (Ctrl+K, Ctrl+Mayús+S) ceden cuando hay un texto seleccionado |
| `actions/actionMenu.tsx` | En el móvil, abrir el panel mientras se escribe no termina de escribir |
| `components/ColorPicker/*`, `types.ts` | El tipo de paleta `textHighlight` (resaltado) |
| `locales/es-ES.json` | Los 91 textos que al original le faltaban en español y salían en inglés: el selector de fuentes (2026-09-27) y los otros 86 (tipos de flecha, buscador, menú, estadísticas, recortar imagen, paleta de comandos… 2026-09-27). Solo AÑADIDOS: ninguno de los que ya había se cambió. Y rellenados los 15 que el original dejó VACÍOS (`""`, p. ej. `toolBar.frame` → «Marco», `colorPicker.shades` → «Tonos»): un vacío cuenta como «sin traducir» y salía el inglés. Medido: 0 claves sin traducir, 0 vacías, y las marcas (`{{…}}`, `<bold>`…) iguales que en inglés en todo el archivo. Es JSON, así que aquí no va la marca `PIZARRA` |
| `components/UserList.scss` | Una ruta de import que en Windows no compila (no cambia nada visible) |

## Qué hemos cambiado (2026-09-27: los lápices del estuche de Dibujo)

El estuche vive en la Pizarra (`components/EstucheDibujo.tsx`); aquí solo lo que
Excalidraw tiene que saber para dibujar con él.

| Archivo | Por qué |
|---|---|
| `element/pizarraLapiz.ts` (nuevo) | El lápiz puesto (`setPizarraLapiz`/`getPizarraLapiz`), su tipo guardado en `customData.pizarraLapiz` y cómo dibuja cada uno (opciones de perfect-freehand): bolígrafo como el lápiz original (sin puntas afiladas desde el Plan 5), rotulador parejo, subrayador parejo y con las puntas planas |
| `components/App.tsx` | Al empezar un trazo con un lápiz puesto, el trazo toma de él color, grosor (`grosor / 4.25` = `strokeWidth`) y opacidad, no los del panel, y guarda su tipo |
| `renderer/renderElement.ts` | Cada lápiz con su forma; el subrayador se pinta «multiplicando» (la letra de debajo sigue negra); `getPizarraTrazoMuestra` para la Muestra del estuche |
| `renderer/staticSvgScene.ts` | El subrayador, con `mix-blend-mode: multiply` también en el SVG |
| `index.tsx` | Exporta `setPizarraLapiz`, `getPizarraLapiz`, `getPizarraTrazoMuestra` y `PIZARRA_ANCHO_POR_STROKE_WIDTH` |

Un trazo SIN `customData.pizarraLapiz` (todos los de antes, y los del móvil, donde no
hay estuche) va por el código original, entero. Fuera de la Pizarra un trazo de lápiz
se ve con su color, grosor y opacidad, pero con la forma del lápiz de siempre y el
subrayador sin «multiplicar».

## Qué hemos cambiado (Plan 5, 2026-09-27: formas perfectas y subrayado inteligente)

El gesto, el reconocedor y la construcción de las formas viven en la Pizarra
(`components/formasPerfectas/`). Aquí, solo lo que no se puede hacer desde fuera.

| Archivo | Por qué |
|---|---|
| `element/pizarraFormas.ts` (nuevo) | `pizarraEngancharFlecha`: engancha una flecha nueva a la caja junto a su punta con las funciones de Excalidraw (`getHoveredElementForBinding`, `bindLinearElement`), sobre COPIAS de las cajas (esas funciones cambian en el sitio). No engancha las dos puntas a la misma caja, como Excalidraw |
| `element/pizarraSubrayado.ts` (nuevo, aparte para no crear un ciclo de imports) | `getPizarraSubrayadoTexto`: qué palabras de un texto toca un trazo (centro real, sin el giro del texto, la misma maquetación con la que se dibuja) y el `richText` con esas palabras resaltadas; `null` si toca menos del 70 % o el texto cambiaría |
| `element/richText.ts` | Exporta `matchLines` como `getRichTextLineRanges` (para saber qué letras hay en cada línea) |
| `components/App.tsx`, `types.ts` | `api.pizarraReemplazarConHistorial(elementos)`: cambia la escena en SU paso de deshacer, como hacen las acciones de Excalidraw (`store.shouldCaptureIncrement`). A diferencia de `updateScene` con `IMMEDIATELY`, no pasa por `filterUncomittedElements`, que cambia por la foto guardada todo elemento que vaya «por delante» de ella (y Excalidraw retoca algunos en el sitio). Es por prudencia: no se llegó a medir que ese filtro mordiera |
| `change.ts` | **Deshacer una propiedad que antes no existía.** Un texto sin formato no tiene `richText`; al deshacer su primer formato, la propiedad vuelve como `undefined` y `newElementWith` se salta los `undefined`: el deshacer no hacía nada (el subrayado seguía, y la negrita de Excalifont, que no cambia el ancho, tampoco se iba). Ahora, si alguna propiedad vuelve a no existir, se fuerza el cambio. Vale para cualquier propiedad opcional (`customData` también) |
| `index.tsx` | Exporta `pizarraEngancharFlecha` y `getPizarraSubrayadoTexto`. Y para «Pasar a texto» (letra y tamaño a elegir en el estuche, con las mismas listas que el panel): `PIZARRA_FONT_CATEGORY` (los grupos del selector de fuentes), `PIZARRA_FONT_SIZES` (los 12 de Miro) y sus límites |

## Lo que no se puede romper

- **Un texto SIN formato va por el código original, entero.** Medido el 2026-09-27: la misma
  escena (7 textos de 5 fuentes, texto en forma, flecha y óvalo) exportada con el Excalidraw
  original y con esta copia sale **idéntica píxel a píxel** (0 de 1.751.952 valores) y con el
  mismo SVG (solo cambia la declaración de las fuentes, que ahora lleva peso y estilo).
- **`text` y `originalText` se siguen rellenando** con el texto plano: la búsqueda, Mermaid,
  copiar como texto y cualquier programa que no conozca `richText` siguen funcionando. Fuera
  de la Pizarra el texto se ve, sin formato.
- **La negrita y la cursiva se cargan antes de medir** (`Fonts.getVariantsPerFamily`). Si
  llegan tarde, `App.remeasureRichTexts` vuelve a medir. Sin eso la caja queda corta: pasó
  (ver `docs/auto-blindaje.md`).
- **Actualizar Excalidraw desde npm lo borraría todo**: la versión del `package.json` de la
  raíz va fija en `0.18.1` y el script comprueba que sea esa.
