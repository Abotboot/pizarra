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
tsc»), pero en Node para que funcione en Windows. **ANTES de compilar hay que PARAR
`npm run dev`, y arrancarlo después** (Turbopack guarda el paquete viejo). ⚠️ Compilar con
el servidor encendido y una pizarra abierta la re-monta con el dibujo de cuando se abrió y
el guardado lo sube encima (pasó el 2026-09-27: `docs/auto-blindaje.md`). En Windows, parar el servidor con la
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

## Qué hemos cambiado (Plan 6, 2026-09-27: las formas como en Miro)

La cuadrícula, la herramienta y la barra de encima de la forma viven en la Pizarra
(`components/formas/`). Aquí, lo que no se puede desde fuera: la API de Excalidraw no
deja lanzar sus acciones ni empezar a escribir.

| Archivo | Por qué |
|---|---|
| `components/App.tsx`, `types.ts` | Cuatro métodos más en la API, junto a `pizarraReemplazarConHistorial`. `pizarraEjecutarAccion(nombre, valor, ids?)`: una acción de una lista cerrada (`PIZARRA_ACCIONES`), con toda su lógica; con `ids`, sobre esos elementos (escribiendo dentro de una forma, Excalidraw deja la selección vacía) y SIN cambiar la selección ni el `currentItem*` (la forma siguiente no hereda). `pizarraEditarTexto(id)`: la rama de Enter (`startTextEditing` en el centro). `pizarraCrearNodoEnlazado(dirección)`: Ctrl+flecha y soltar Ctrl de una vez (el «+»), en UN paso de deshacer. `pizarraCambiarTipo(ids, tipo, redondeada)`: rectángulo ↔ óvalo ↔ rombo, volviendo a partir el texto (`redrawTextBoundingBox`) y recolocando las flechas (`updateBoundElements`) |
| `components/App.tsx` | Las formas cerradas de la Pizarra no crean su `LinearElementEditor` al seleccionarlas (clic, recuadro, doble clic con Ctrl, Ctrl+Enter): se estiran como una caja. Y en `getElementAtPosition`, una forma vacía tocada solo «por dentro» cede ante lo que tenga debajo (salvo otra forma vacía) |
| `element/pizarraFormaCerrada.ts` (nuevo) | Qué es una forma de dibujo: una línea con `customData.pizarraForma` de la lista (también el triángulo, la estrella y el corazón de «formas perfectas»). Sin imports de código, para no crear ciclos |
| `element/collision.ts` | `pizarraAgarreSoloInterior`: una forma vacía (rectángulo, óvalo, rombo o forma cerrada, sin relleno ni texto) se agarra también por dentro, como en Miro. **Vale para las formas de antes**: arrastrar dentro de una caja vacía la mueve (antes, el tablero) |
| `actions/actionPizarraFormas.ts` (nuevo), `actions/index.ts`, `actions/types.ts` | `pizarraRelleno` (relleno liso, sin tocar el texto), `pizarraColorBorde` (sin tocar el texto) y `pizarraColorTexto` (solo el texto; escribiendo, solo las palabras elegidas). El «Trazo» de Excalidraw cambia borde y texto a la vez |
| `components/HintViewer.tsx` | Sin el aviso «editar puntos» en las formas cerradas |
| `element/textWysiwyg.tsx` | Una casilla de `.pizarra-mantener-edicion` (el enlace de la barra) no pierde el foco en cada cambio de la escena, como las del panel |

Fuera de la Pizarra, las formas de dibujo se ven igual pero se editan punto a punto, y una
caja vacía se agarra solo por el borde.

## Qué hemos cambiado (2026-09-27: el candado y el grosor en directo)

Alejandro bloqueó una forma y no encontraba cómo soltarla: en Excalidraw un clic no elige
nada bloqueado (solo el clic derecho, «Desbloquear»), y un doble clic encima empezaba un texto
vacío. Ahora un CLIC lo elige y la barra de encima enseña solo el candado (eligió la opción
A sobre maqueta). El clic lo decide la Pizarra (`components/useClicBloqueado.ts`): un
arrastre encima sigue moviendo el tablero, y aquí dentro no se distinguiría de un clic.

| Archivo | Por qué |
|---|---|
| `components/App.tsx`, `types.ts` | `pizarraElegirBloqueado(x, y)` en la API: elige lo bloqueado de ese punto si no hay nada sin bloquear encima (`pizarraBloqueadoEn`). El doble clic en algo bloqueado (o con todo lo elegido bloqueado) no hace nada. Las flechas del teclado no mueven lo bloqueado, y Enter no lo edita. Y `pizarraEjecutarAccion` acepta `{ provisional: true }`: el cambio se ve (`EVENTUALLY`) sin paso de deshacer; la llamada normal de después guarda en UN paso todo el cambio desde antes de empezar (el grosor y la opacidad del relleno mientras se arrastra su barra) |
| `actions/manager.tsx` | Con TODO lo elegido bloqueado, los atajos que lo cambiarían (Supr, Ctrl+D, Ctrl+X, girar, capas, negrita…) no hacen nada y se «gastan» (el navegador tampoco hace lo suyo). Siguen desbloquear (Ctrl+Mayús+L), copiar y pegar |
| `element/pizarraBloqueo.ts` (nuevo) | `pizarraSeleccionBloqueada` y `pizarraCambiaLoElegido` (qué atajos cambian lo elegido: los de categoría «element» y «hyperlink» y los del texto con formato). Sin imports de código |
| `element/resizeTest.ts` | Lo bloqueado no se estira: Excalidraw escondía las asas de las esquinas pero los LADOS (la raya de alrededor) seguían estirando, con la doble flecha al pasar. Lo encontró Alejandro probándolo (2026-09-27) |
| `components/App.tsx` (más) | Con VARIAS cosas bloqueadas elegidas (un grupo), ni asas invisibles para estirar o girar, ni el cursor de mover encima (solo si hay algo sin bloquear, como al pintar las asas). Y `pizarraBloqueadoEn(x, y)` también en la API: la usa `useMoverTablero` para que arrastrar encima de algo bloqueado no haga NADA (eligió él: si el tablero se movía, parecía que se movía la figura) |

Lo que NO cambia, a propósito: arrastrar un recuadro sigue sin coger lo bloqueado, y el menú
del clic derecho sigue igual (también «Borrar» y «Desbloquear todo»). Arrastrar lo
bloqueado ya no lo movía Excalidraw; estirarlo SÍ (ver `element/resizeTest.ts`).

## Qué hemos cambiado (2026-09-27: la flecha como Formas)

El panel y la barra de la flecha viven en la Pizarra (`components/flechas/` y la rama
`flechas` de `components/formas/BarraForma.tsx`). Aquí, lo que no se puede desde fuera:

| Archivo | Por qué |
|---|---|
| `components/App.tsx` | Un CLIC sin arrastrar con la flecha o la línea ya no empieza la línea punto a punto (se quedaba pegada al ratón hasta Esc): pone una de `PIZARRA_LARGO_CLIC` (160 px ÷ zoom) hacia la derecha y sigue como tras un arrastre (se engancha, se elige, vuelve a Selección salvo con candado). En codo, se recalcula otra vez con los dos puntos (con uno, `updateElbowArrowPoints` no da el tamaño y salía de ancho 0). Y `changeArrowType`, `changeArrowhead` y `pizarraInvertirPuntas` en `PIZARRA_ACCIONES` |
| `actions/actionPizarraFormas.ts`, `actions/index.ts`, `actions/types.ts` | `pizarraInvertirPuntas`: «Dar la vuelta», la punta del principio pasa al final y al revés, en UN paso |
| `locales/es-ES.json` | Los avisos de arriba con la flecha y la línea: «Haz clic para poner una flecha o arrastra para hacerla a tu medida» (antes hablaban de «varios puntos») |

## Qué hemos cambiado (2026-09-27: las notas adhesivas)

El panel, crear la nota y el Tab viven en la Pizarra (`components/notas/`). Una nota es un
RECTÁNGULO normal con `customData.pizarraNota`. Aquí, lo que no se puede desde fuera (desde
fuera, la nota crecería y encogería a cada tecla y el deshacer se ensuciaría: medido):

| Archivo | Por qué |
|---|---|
| `element/pizarraNota.ts` (nuevo, sin imports) | Qué es una nota, su margen interior (7 % del lado corto) y su letra máxima (12 %, o el tamaño ELEGIDO: `customData.pizarraNota.tamano`, `pizarraTamanoDeNota`) y mínima (2,5 %), y el negro de su texto |
| `element/textElement.ts` | `pizarraLetraDeNota`: el TOPE (el tamaño elegido o, en «Auto», el 12 %) si cabe; si no, la letra más grande por debajo (en pasos de lado ÷ 400) con la que el texto, partido y medido como siempre (también con formato), cabe sin agrandar la nota **y sin cortar ninguna palabra** (si una palabra sola no cabe ni con la mínima, entonces sí se corta). Solo depende del texto, de su letra y del tamaño de la nota (nunca del tamaño que tenía): deshacer y volver a medir no cambian la versión. Se usa en `redrawTextBoundingBox` (al terminar, deshacer, pegar, cambiar la letra) y `handleBindTextResize` (al estirar la nota); en una nota, ninguno de los dos agranda la caja. El margen, en `getBoundTextMaxWidth/Height` y `getContainerCoords` |
| `element/newElement.ts` | `refreshTextDimensions` (cada tecla): en una nota, mide con la letra que cabe y la devuelve (`fontSize`), así se aplica en la misma tecla |
| `element/textWysiwyg.tsx` | Mientras se escribe, una nota no crece ni encoge. Y el editor activo se puede terminar desde fuera (`submit`, como un Escape) |
| `element/richTextEditor.ts` | El editor activo lleva su `submit` |
| `components/App.tsx`, `types.ts` | `startTextEditing`: en una nota, la letra grande, negra (`#1b1b1f`) y opaca, sin agrandar la nota. `remeasureRichTexts` vuelve a medir también el texto de las notas al llegar su letra. API nueva `pizarraTerminarTexto()` (el Tab de las notas: termina de escribir sin depender de que llegue el Escape, que la barra de las formas se come si tiene una ventanita abierta) |
| `actions/actionProperties.tsx` | `changeFontSize` no toca el texto de una nota (su letra se ajusta sola; si no, dejaría un paso de deshacer vacío y un tamaño de fábrica falso) |
| `element/flowchart.ts` | El «+» y Ctrl+flecha desde una nota crean una NOTA (copian su `customData`, también el tamaño elegido), y la flecha que las une sale negra (la de siempre copia el borde, y una nota no tiene) |
| `actions/actionPizarraNota.ts` (nuevo), `actions/index.ts`, `actions/types.ts`, `components/App.tsx` (`PIZARRA_ACCIONES`) | Acción `pizarraTamanoNota` (maqueta aprobada, A + E): el tamaño de la barra de encima de una nota, `null` = «Auto» o un número = TOPE. Se guarda en la NOTA (sobrevive a borrar el texto) y vuelve a ajustar su texto en UN paso de deshacer |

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
