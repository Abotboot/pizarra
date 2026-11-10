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
| `components/App.tsx` | Un CLIC sin arrastrar con la flecha o la línea ya no empieza la línea punto a punto (se quedaba pegada al ratón hasta Esc): pone una de `PIZARRA_LARGO_CLIC` (160, el mismo con cualquier zoom desde el 2026-10-06; antes 160 ÷ zoom) hacia la derecha y sigue como tras un arrastre (se engancha, se elige, vuelve a Selección salvo con candado). En codo, se recalcula otra vez con los dos puntos (con uno, `updateElbowArrowPoints` no da el tamaño y salía de ancho 0). Y `changeArrowType`, `changeArrowhead` y `pizarraInvertirPuntas` en `PIZARRA_ACCIONES` |
| `actions/actionPizarraFormas.ts`, `actions/index.ts`, `actions/types.ts` | `pizarraInvertirPuntas`: «Dar la vuelta», la punta del principio pasa al final y al revés, en UN paso |
| `locales/es-ES.json` | Los avisos de arriba con la flecha y la línea: «Haz clic para poner una flecha o arrastra para hacerla a tu medida» (antes hablaban de «varios puntos») |

## Qué hemos cambiado (Plan 7, 2026-09-27: unir formas, compilación A)

Unir cajas como Miro y Canva: el gesto, la vista previa y el menú viven en la Pizarra
(`components/formas/UnirFormas.tsx`, `VistaUnir.tsx`, `geometriaUnir.ts` y los «+» de
`BarraForma.tsx`). Aquí, lo que no se puede desde fuera:

| Archivo | Por qué |
|---|---|
| `element/pizarraPoligono.ts` (nuevo, PURO) | Un polígono cerrado: ensancharlo (con límite en las puntas), distancia, dentro/fuera (par-impar, vale para cóncavas), cortes con un segmento y el borde en un rayo. Se prueba con `npm run probar:enganche` |
| `element/pizarraFormaCerradaGeometria.ts` (nuevo) | Las 8 formas de dibujo son líneas y su `x, y` es su PRIMER PUNTO (en el triángulo, arriba en medio), no la esquina: `pizarraComoCaja` da una copia (solo para calcular, cacheada por versión) con `x, y, width, height` de su caja y los puntos movidos. Y su contorno de verdad: `pizarraPoligonoForma`, `pizarraDistanciaForma`, `pizarraDentroForma`, `pizarraCortesForma`, `pizarraBordeEnEje` |
| `element/typeChecks.ts`, `element/types.ts` | `isBindableElement` e `isFlowchartNodeElement` incluyen las formas de dibujo (admiten flechas y tienen «+»). El tipo `ExcalidrawBindableElement` NO se ensancha (rompería `data/transform.ts` y los `.d.ts`); solo `ExcalidrawFlowchartNodeElement` |
| `element/collision.ts`, `element/distance.ts` | `intersectElementWithLineSegment` y `distanceToBindableElement`: con una forma de dibujo, su contorno. Sin esto, la primera lanzaba «Unimplemented element type» y la segunda daba `undefined` |
| `element/binding.ts` | Cada función de enganche que calcula con la caja usa `pizarraComoCaja`; `bindingBorderTest` mira el contorno (y, con `fullShape`, dentro de él, no las esquinas vacías de la caja); el punto medio de un lado (`headingToMidBindPoint`, `snapToMid`) cae en el contorno; `bindPointToSnapToElementOutline` coge el corte más cercano a la punta (formas cóncavas); `updateBoundPoint`, si la recta no toca la forma (el foco cae en una esquina vacía), apunta al centro |
| `shapes.tsx` | `aabbForElement`: la caja de verdad de una forma de dibujo (con eso las flechas en codo rodean su caja bien sin tocar `elbowArrow.ts`) |
| `renderer/interactiveScene.ts` | El resaltado al enganchar una forma de dibujo: su contorno ensanchado, no su caja |
| `element/flowchart.ts` | El «+» de una forma de dibujo crea OTRA igual (`newLinearElement` con sus puntos y su `customData.pizarraForma`; con `newElement` salía una línea sin puntos), en su caja de verdad y con la flecha saliendo de su contorno. Y `pizarraPosicionNodoEnlazado`: dónde saldría la forma nueva, sin crearla (la vista previa en gris) |
| `element/transformHandles.ts`, `element/resizeElements.ts` | El asa de girar va DEBAJO (como Canva): su centro, a ~48 px del borde. Y la cuenta del ángulo pasa de 5π/2 a 3π/2 (con el asa arriba, «recto» era el ratón encima; ahora, debajo). Las pruebas de Excalidraw `rotate.test` y `binding.test` quedan rotas: aquí no se usan |
| `element/pizarraUnir.ts` (nuevo) | `pizarraPuntoDeLado` (el medio de un lado, girado; en las de dibujo, en su contorno), `pizarraFlechaEntre` (la flecha en codo de una forma a otra, como `createBindingArrow`) y `pizarraRecolocarFlechasEnCodo` (ver abajo) |
| `components/App.tsx`, `types.ts` | En la API: `pizarraDondeNodoEnlazado`, `pizarraFormaParaUnir` (a qué se uniría una flecha soltada ahí: las reglas de la herramienta Flecha, sin el origen, marcos ni bloqueados), `pizarraConectar` (unir con una que está o con una NUEVA, en UN paso de deshacer y con su selección; la nueva entra en su marco), `pizarraSustituirForma` («Cambiar forma» conservando id, flechas, grupo, marco y capa) y `pizarraPuntoDeLado`. `pizarraCambiarTipo` deja fuera las de dibujo (les cambiaría el `type`) |
| `components/App.tsx` (`pizarraCambiarTipo` y `pizarraSustituirForma`) | Primero la escena nueva y DESPUÉS las flechas: las de codo se recalculan mirando la ESCENA (`mutateElement`), y con la forma vieja todavía en ella se quedaban en su borde viejo. Y `pizarraRecolocarFlechasEnCodo` lleva cada punta al borde nuevo: las de codo guardan un punto fijo relativo a la caja, que con otro contorno quedaba flotando (medido: de la estrella al triángulo, la punta se quedó a 17 px del borde) |

## Qué hemos cambiado (Plan 7, 2026-09-27: el texto de la flecha, compilación B)

| Archivo | Por qué |
|---|---|
| `element/pizarraRecorrido.ts` (nuevo, PURO) | El recorrido de una flecha: el punto a una fracción del largo, la fracción más cercana a un punto, una curva de Bézier en trocitos (con la cuenta de `getBezierXY`, que va al revés) y la fracción guardada (limitada al 5 %–95 %). Se prueba con `npm run probar:recorrido` |
| `element/linearElementEditor.ts` | `pizarraRecorrido`: el de cada flecha (las curvas, con su curva de verdad; cacheado por versión). `getBoundTextElementPosition`: si el texto trae `customData.pizarraPosicionTexto`, va a esa fracción. Sin ella, el camino de siempre: los textos de antes, idénticos |
| `element/textElement.ts` | `getContainerCenter`: el editor de un texto deslizado se abre donde está (Enter, doble clic, «Texto en la flecha») |
| `components/App.tsx` | El gesto: al pulsar en el texto de una flecha (sin teclas, sin bloquear, no junto a sus puntas, no en un grupo sin editar) se elige la flecha y se desliza el texto (a partir de 4 px; `customData` NUEVO + x/y). Gana al punto del medio de una flecha en codo. Al soltar, UN paso de deshacer, sin pasar por lo de las flechas (no se vuelven a enganchar las puntas). Doble clic en el texto de una flecha en codo: escribir, no `deleteFixedSegment`. El cursor de mover encima. Y `pizarraSitioTexto`: el texto de una flecha lo coloca Excalidraw AL PINTARLO, su x/y guardado se queda viejo; los «¿el ratón está encima?» (el gesto, el doble clic y Ctrl+clic en un enlace, `openRichTextLinkAt`) usan el sitio calculado |

## Qué hemos cambiado (2026-09-27: las notas adhesivas)

> ⚠️ **Desde el Plan 17 (2026-09-30) ya no hay notas**: lo de esta tabla lo tienen TODAS las
> formas con texto y los archivos cambiaron de nombre (`pizarraNota.ts` → `pizarraAjuste.ts`,
> `actionPizarraNota.ts` → `actionPizarraTope.ts`). Se deja como historia; lo de hoy, en la
> sección del Plan 17, abajo.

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
| `element/flowchart.ts` | El «+» y Ctrl+flecha desde una nota crean una NOTA: `pizarraNuevoNodo` (Plan 7) copia su `customData` (también el tamaño elegido). Y la flecha que las une sale negra (la de siempre copia el borde, y una nota no tiene) |
| `element/pizarraUnir.ts` | `pizarraFlechaEntre` (unir arrastrando el «+», Plan 7): lo mismo, desde algo sin borde (una nota o una forma «Sin borde») la flecha sale negra en vez de invisible |
| `actions/actionPizarraNota.ts` (nuevo), `actions/index.ts`, `actions/types.ts`, `components/App.tsx` (`PIZARRA_ACCIONES`) | Acción `pizarraTamanoNota` (maqueta aprobada, A + E): el tamaño de la barra de encima de una nota, `null` = «Auto» o un número = TOPE. Se guarda en la NOTA (sobrevive a borrar el texto) y vuelve a ajustar su texto en UN paso de deshacer |

## Qué hemos cambiado (Plan 8, 2026-09-28: el «Grupo»)

El «Grupo» de la Pizarra (como la «Sección» de Canva) es el **MARCO (frame) de Excalidraw**:
la misma pieza, con su herramienta (tecla F) y su «Agrupar». Encima, color de fondo, nombre
«Grupo» con contador y lápiz, borrar con todo, crecer solo y plegar. El botón, la barra de
encima, Ctrl+G y la lista viven en la Pizarra (`components/grupos/`). Lo del plegado se
guarda en el propio marco: `customData.pizarraGrupo.plegado = { ancho, alto }`.

| Archivo | Por qué |
|---|---|
| `element/pizarraGrupo.ts` (nuevo, sin imports de código) | Qué es un grupo plegado, qué esconde (lo de dentro, el texto de lo escondido y las flechas enganchadas a algo escondido), `pizarraSinEscondidos` (devuelve la MISMA lista si no hay plegados), el contador «3 cosas» y las medidas (margen de «Agrupar» 24, de crecer 16). Desde el Plan 9, también la CARPETA (ver abajo) |
| `constants.ts` | `FRAME_STYLE`: borde `#1b1b1f` de 1,5 (era `#bbb` de 2), fondo blanco (era transparente) y el nombre en oscuro |
| `renderer/staticScene.ts`, `renderer/staticSvgScene.ts` | El FONDO de los grupos se pinta en una pasada ANTES de todo (lienzo y SVG): nunca tapa lo de dentro ni lo de al lado. El borde sigue en `renderElement.ts`, sin tocar |
| `element/collision.ts` | `shouldTestInside`: un grupo con fondo NO se agarra por dentro (arrastrar desde un hueco sigue moviendo el tablero); plegado, sí (es una barra maciza) |
| `frame.ts` | `getFrameLikeTitle`: «Grupo» en vez de «Frame» |
| `actions/actionDeleteSelected.tsx` | Borrar un grupo borra también lo de dentro, en el mismo paso (Excalidraw soltaba a los hijos y los dejaba elegidos) |
| `actions/actionFrame.ts` | «Agrupar» (`wrapSelectionInFrame`): margen 24 y el aspecto del grupo. «Seleccionar todo lo del grupo», apagado si está plegado |
| `locales/es-ES.json` | «Grupo» en la herramienta y en los textos del marco; «Agrupar», «Sacar todo del grupo» |
| `components/App.tsx`, `types.ts` | `renderFrameNames`: «Ideas · 3 cosas» + lápiz (clases `pizarra-grupo-nombre*`, estilo en `globals.css`), ancho máximo el del grupo EN PANTALLA con un mínimo de 200 (antes se cortaba de más al acercar), (plegado, ver el Plan 9). Clic derecho sin «Agrupar selección» (el grupo invisible) ni «Agrupar». Un grupo nuevo, siempre opaco. `getTopLayerFrameAtSceneCoords` salta los plegados (no se mete nada en ellos). Lo escondido no se toca: `getElementsAtPosition`, el contenedor de un texto, los enlaces y el recuadro de elegir. «Crece solo» al soltar (crear, mover, estirar: `pizarraSoltarConGrupos`, que envuelve el soltar de Excalidraw), al pegar y al terminar un texto, en el mismo paso de deshacer; nunca el grupo que se está estirando a mano. API nueva: `pizarraCrecerGrupos`, `pizarraEditarNombreGrupo`, `pizarraDesagrupar` (UN paso, lo de dentro queda elegido), `pizarraPlegarGrupo` (UN paso), `pizarraIrAGrupo` (la lista: ir sin pasar del 100 % y elegirlo) y `pizarraElegirGrupoEn` (el clic en un hueco lo elige). `wrapSelectionInFrame`, en `PIZARRA_ACCIONES` |
| `scene/Renderer.ts` | Lo escondido no se pinta (lienzo, recuadro de elegir, barras de desplazamiento) |
| `actions/actionSelectAll.ts`, `scene/selection.ts` | Ctrl+A y el imán, sin lo escondido |
| `element/binding.ts` | Una flecha no se engancha a algo escondido |
| `scene/export.ts` | PNG, SVG, portapapeles y la miniatura del panel, sin lo escondido. La escena que va DENTRO del archivo lo lleva todo |
| `components/SearchMenu.tsx` | El buscador no encuentra lo escondido |
| `actions/actionCanvas.tsx`, `scene/scroll.ts` | «Ajustar a la pantalla» y «volver al contenido», sin lo escondido |
| `element/resizeTest.ts`, `element/transformHandles.ts` | Un grupo plegado no se estira (al desplegarlo vuelve a su tamaño exacto; estirado, Excalidraw sacaría a los hijos) |

## Qué hemos cambiado (Plan 9, 2026-09-28: el grupo plegado es una CARPETA)

Alejandro eligió sobre maqueta la D: plegado, el grupo es una carpeta grande (el icono del
botón «Grupo» con su «+»), del color del grupo, con el nombre y «N cosas» dentro; se estira
desde las esquinas (siempre 3 : 2, mínimo 90 × 60) y **un clic la elige, doble clic la
abre**. `customData.pizarraGrupo.carpeta = { ancho, alto }` recuerda su tamaño.

| Archivo | Por qué |
|---|---|
| `element/pizarraGrupo.ts` | 240 × 160 de salida, el mínimo, la letra mínima en pantalla (11), `pizarraCarpeta` (el tamaño recordado), `pizarraTrazosCarpeta` / `pizarraCarpetaSvg` (el contorno de la maqueta D, caja 180 × 120, escalado) y `pizarraTextosCarpeta` (dónde y de qué tamaño van el nombre y las cosas), `pizarraRecortar` («…») y `pizarraCosasDe` (con caché) |
| `renderer/renderElement.ts` | Caso `frame`: plegado → la carpeta (relleno del color del grupo, borde de `FRAME_STYLE`, nombre y cosas dentro). También al exportar |
| `renderer/staticScene.ts`, `renderer/staticSvgScene.ts` | La pasada del fondo de los grupos salta las carpetas (pintan el suyo). En SVG, la carpeta: dos `<path>` y dos `<text>` |
| `scene/export.ts`, `scene/types.ts` | Sin la etiqueta de encima para las carpetas. Al SVG se le pasa la cuenta de cosas hecha ANTES de quitar lo escondido (`pizarraCosas`) |
| `components/App.tsx` | `renderFrameNames`: carpeta → nada, salvo la casilla para cambiar el nombre (DENTRO, con su letra) o, si la letra de dentro quedaría < 11 px en pantalla, la etiqueta de siempre encima. `pizarraPlegarGrupo`: al plegar, el tamaño recordado; al desplegar, lo apunta. `pizarraElegirGrupoEn` ya no despliega; `handleCanvasDoubleClick`: doble clic en una carpeta sin bloquear → se abre (ni texto nuevo). Al estirar una carpeta: siempre proporcionada, sin recalcular lo de dentro (ni resaltado ni `replaceAllElementsInFrame`: lo sacaría) y 90 × 60 como mínimo al soltar |
| `element/resizeTest.ts`, `element/transformHandles.ts` | Se quita el «plegado no se estira» del Plan 8 |

## Qué hemos cambiado (2026-09-28: fondo de puntitos y guías como Miro)

| Archivo | Por qué |
|---|---|
| `renderer/staticScene.ts` | `pizarraPintarPuntos`: el fondo de puntitos calcado de Canva (2 × 2 px, `#cad1da`, cada 16 de pizarra; a menos de 10 px en pantalla, uno de cada dos). Solo en pantalla (ni al exportar ni en la miniatura) y sin la cuadrícula de Excalidraw. Cada punto en su píxel entero y todo copiado a píxel entero: todos los puntos iguales con cualquier zoom (con un patrón, un zoom no redondo los deformaba; pintarlos uno a uno en cada fotograma tardaba hasta 14 ms, medido). Desde el zoom como Canva, una FILA por zoom copiada fila a fila (ver abajo); antes, una hoja de la pantalla entera |
| `renderer/renderSnaps.ts` | Las rayas del «ajustar a objetos» como las de Miro: azul `#3859ff`, discontinuas 4/4 que se pasan 16 px de cada punta, sin crucecitas; el hueco igual, un segmento con patilla en cada punta. A zoom 100 % con pantalla normal, medio píxel de lado (nítidas) |
| `element/flowchart.ts` | `pizarraNuevoNodo`: la forma nueva del «+», Ctrl + flecha y Tab, girada COMO la de origen (`angle`; antes salía siempre derecha). Pedido por Alejandro el 2026-09-30 |
| `snapping.ts` | `snapResizingElements`: las rayas al ESTIRAR, con la caja ya ajustada (Excalidraw usaba la del movimiento anterior: llegaban un paso tarde y parpadeaban, medido) |

El «ajustar a objetos» se enciende POR FUERA: `objectsSnapModeEnabled: true` en el `initialData` de `components/Pizarra.tsx` (no se guarda con la pizarra; con Ctrl pulsado a mitad del arrastre se mueve suelto). Desde el 2026-09-28, además, SIEMPRE encendido (ver «las guías, siempre encendidas», abajo).

## Qué hemos cambiado (2026-09-28: el botón «Texto», opción 3 B)

> **CAMBIADO el 2026-10-06 (Plan 24, «B»):** el texto suelto nuevo sale SIEMPRE de 24 con
> cualquier zoom (como Miro y Canva), ya no «24 ÷ zoom». El gancho de aquí abajo sigue igual
> (se le pasa el zoom, pero la Pizarra ya no lo usa). Lo demás de esta sección, como estaba.

Un texto SUELTO nuevo se veía igual de grande en pantalla con cualquier zoom (24 en pantalla,
redondeado a la lista de tamaños): hoy sale siempre de 24. La cuenta está FUERA
(`components/texto/tamano.ts`, puro); aquí solo se pregunta. Lo demás del botón (clic, arrastrar = ancho fijo, la barra de encima)
ya lo hacía Excalidraw o es código de la Pizarra.

| Archivo | Por qué |
|---|---|
| `element/pizarraTexto.ts` (nuevo, sin imports) | `setPizarraTamanoTextoNuevo(fn)` / `getPizarraTamanoTextoNuevo()`: la Pizarra dice cómo sale el tamaño con el zoom (como `setPizarraLapiz`). Sin nada puesto, como el original |
| `components/App.tsx` | `startTextEditing`: un texto SUELTO nuevo (ni uno que ya existe ni el de una forma o flecha) toma el tamaño de ahí con el zoom actual; vale para el clic con «Texto» y el doble clic en vacío. Las notas y las formas, como antes. `addTextFromPaste`: el texto pegado, igual |
| `index.tsx` | Exporta `setPizarraTamanoTextoNuevo` y su tipo |
| `element/richText.ts` | `getRichTextLinkSegmentAt`: la palabra con enlace en un punto con su CAJA (no solo el enlace), sin medir si el texto no tiene enlaces. `getRichTextLinkAt` la usa |
| `components/App.tsx`, `types.ts` | `pizarraEnlaceEnEscena` (la palabra con enlace en un punto: lo de encima primero, sin lo escondido en un grupo plegado ni el texto que se escribe), que usan el Ctrl+clic y la API nueva `pizarraEnlaceEn(clientX, clientY)` → `{ id, link, arriba, abajo }` en la ventana (arriba/abajo: el punto más alto y más bajo de la palabra, también girada). Para el letrerito «Abrir» que la Pizarra enseña al pasar el ratón (opción A) |
## Qué hemos cambiado (2026-09-28: el zoom como Canva y AI Studio)

Pedido por Alejandro: alejarse mucho más, como en Canva y AI Studio (los dos van del 1 % al 500 % y su rueda MULTIPLICA el zoom), y que vaya rápido y sin tirones. Pruebas ZO- de `CLAUDE.md`.

| Archivo | Por qué |
|---|---|
| `constants.ts` | `MIN_ZOOM` 0,1 → **0,01** y `MAX_ZOOM` 30 → **5**: del 1 % al 500 %, los topes de Canva (su barra de zoom va de ln 0,01 a ln 5, medido) y de AI Studio (`minZoom`/`maxZoom` de React Flow) |
| `scene/pizarraZoom.ts` (nuevo) | La cuenta de la rueda de AI Studio (`wheelDelta` de React Flow): el zoom se MULTIPLICA por `2^(-deltaY × 0,002)` (un giro normal: × 0,87 o × 1,15; en Mac el pellizco × 10). Los botones, un 25 %. Y «ajustar a la pantalla» redondeado hacia abajo a dos cifras |
| `components/App.tsx` | `handleWheel`: Ctrl + rueda (y el pellizco del panel táctil, que llega igual) con `pizarraFactorRueda`, anclado al ratón como antes. Antes restaba 0,1 por giro: de 20 % a 10 % la vista se partía por la mitad |
| `actions/actionCanvas.tsx` | `zoomIn`/`zoomOut` (botones + y −, Ctrl + / Ctrl −): × / ÷ 1,25 (antes ± 0,1: 50 clics del 500 % al 1 %). `zoomToFitBounds` con `pizarraZoomRedondo`: antes bajaba al 10 % entero, que por debajo del 10 % daba 0 y el tope lo dejaba en el mínimo (todo diminuto) |
| `renderer/staticScene.ts` | Puntitos: UNA fila repintada por zoom y copiada fila a fila (la hoja de la pantalla entera había que rehacerla en CADA paso de la rueda, con un lienzo nuevo). Mismos píxeles. Lo diminuto en sencillo (y su etiqueta) y los turnos para rehacer (abajo) |
| `renderer/pizarraDiminuto.ts` (nuevo) | **Lo diminuto en sencillo**: lo que en pantalla no pasa de 8 px (y un texto, si además su letra no llega a 3 px) se pinta con su silueta y sus colores, calibrado contra la exportación (ver su comentario: como mucho 3-5 niveles de 255 de diferencia). **Los turnos**: rehacer los dibujos guardados cuesta hasta 12 ms por pintado; lo demás espera al siguiente fotograma |
| `renderer/renderElement.ts` | `generateElementWithCanvas`: si lo único que cambia es el zoom (o es la primera vez) y en este pintado ya se gastaron 12 ms rehaciendo, se deja para el siguiente fotograma (con el dibujo de antes, o su silueta). Nunca lo elegido ni lo que cambia de dibujo. Y el «sin suavizado» de Excalidraw, solo con un dibujo del zoom de ahora (encogido o estirado sin suavizar sale a trozos) |

Medido con 2.150 cosas a la vista (en desarrollo): al parar la rueda, el parón más largo pasó de 540-680 ms a 28-162 ms (se afina en 0,3-2 s sin bloquear); al 1 %, el lienzo de 25-40 ms a unos 15. Con 338 cosas, 7-13 ms por paso de rueda (versión final). Descartado: reaprovechar al alejar el dibujo de un zoom mayor (ahorraba más, pero el texto quedaba algo borroso).

Por fuera, `components/paginas/guardado.ts` (`vistaDe`; antes `components/useGuardado.ts`) guarda el zoom de la vista con 4 cifras (con 3 decimales, al 1 % se redondeaba hasta un 5 %).

## Qué hemos cambiado (2026-09-28: el puntero láser con su panel)

El botón «Láser» de la barra nueva (por fuera: `components/laser/`) pone el láser de Excalidraw, con los ajustes de su panel. Sin ajustes, todo como en Excalidraw (rojo, 4 px, 1 s).

| Archivo | Por qué |
|---|---|
| `pizarraLaser.ts` (nuevo) | Los ajustes que pone la Pizarra (`setPizarraLaser`, exportado en `index.tsx`): color, grosor en px de pantalla, duración y «mientras» |
| `laser-trails.ts` | La estela propia: su color, y al EMPEZAR cada una su grosor (`size` = la mitad) y su apagado: por el tiempo (la duración) y por el largo (50 puntos por segundo, como Excalidraw en 1 s); en «mientras», nada se apaga hasta soltar y al soltar se desvanece en medio segundo |
| `animated-trail.ts` | `pizarraAlEmpezar`: las opciones de cada estela al empezarla. En «mientras», sus puntos llevan una hora «viva» (`PIZARRA_LASER_VIVO`) y al soltar pasan todos a la de ahora |
| `cursor.ts` | El cursor del láser es el icono de su botón (el puntero con el rayo, dado la vuelta), con borde blanco para el tema oscuro y la punta en el punto de luz (`6 6`). Entre comillas: el dibujo lleva paréntesis |

## Qué hemos cambiado (2026-09-28: la letra blanca sobre un relleno oscuro)

Con los interruptores «Relleno» y «Borde» del panel de «Formas» (por fuera: `components/formas/estiloNuevas.ts`), Alejandro eligió en la maqueta la opción 3 B: si el relleno es oscuro, la letra sale blanca.

| Archivo | Por qué |
|---|---|
| `element/pizarraTinta.ts` (nuevo) | `pizarraFondoOscuro`: la luz (WCAG) del relleno, con su opacidad y la de la forma sobre el blanco de la pizarra, por debajo de 0,3 (blancos: el casi negro, el azul `#5b8def` y el violeta `#8f75ff`, como en la maqueta; negros: el rojo `#ff6464`, el verde y los claros). Con rayas no cuenta |
| `components/App.tsx` | `startTextEditing`: el texto que NACE dentro de una forma (no una flecha) con el relleno oscuro, blanco (`PIZARRA_TINTA_CLARA`); las notas, con su tinta de siempre; lo demás, `currentItemStrokeColor`. Lo ya escrito no cambia solo |

## Qué hemos cambiado (2026-09-28: las páginas, como Canva)

Cada pizarra tiene páginas (por fuera: `components/paginas/`, tabla `wb_paginas`). Hay UN solo
Excalidraw para todas: al cambiar de página se cambia la escena entera, sin volver a montarlo.
Lo que no se puede por fuera es el DESHACER: el de Excalidraw es uno solo y recuerda todo lo
que ha visto, así que sin separarlo un Ctrl+Z en la página 2 resucitaría cosas de la 1.

| Archivo | Por qué |
|---|---|
| `history.ts` | `pizarraSacarPilas` / `pizarraPonerPilas`: saca y pone las pilas de deshacer y rehacer (las de cada página se guardan aparte); `pizarraAvisar` avisa a los botones |
| `components/App.tsx` | `pizarraCambiarPagina({ dejar, poner, elementos, vista, appState })`: no deja cambiar a mitad de un gesto (devuelve `false`); asienta lo pendiente de la que se deja (`shouldUpdateSnapshot`: si había un paso por apuntar entra en SU deshacer; si no, NO se fuerza uno: forzarlo dejaba un paso «invisible», la selección, y hacían falta dos Ctrl+Z); guarda sus pilas, su foto del Store y la huella de sus elementos; pone la nueva (sin paso de deshacer), con su vista o centrada al 100 % y encuadrada; le devuelve su deshacer SOLO si sus elementos son exactamente los que se dejaron (misma huella); si no, empieza limpio. Recarga imágenes, letras y el texto con formato |
| `components/App.tsx` | `pizarraOlvidarPagina` (una página eliminada), `pizarraHistorial` y `onPizarraHistorial` (los botones de deshacer y rehacer de la franja); `PIZARRA_ACCIONES` admite `undo`, `redo`, `zoomIn`, `zoomOut`, `resetZoom` y `finalize` (el zoom y el deshacer de la franja son las MISMAS acciones de Excalidraw) |
| `index.tsx` | Exporta `duplicateElements`: duplicar y pegar una página crean elementos con ids NUEVOS |

Su zoom y su deshacer de abajo a la izquierda siguen ahí, INVISIBLES (`visibility`, en
`app/globals.css`): los paneles que se colocan «8 px por encima del zoom» lo miden.

## Qué hemos cambiado (2026-09-28: «Encajar todo» y el minimapa, de AI Studio)

El botón «Encajar todo» de la franja hace lo de Mayús+1, que ya existía; el minimapa es todo
por fuera (`components/minimapa/`). Lo de dentro es que Excalidraw medía la interfaz como si su
barra de herramientas estuviera ARRIBA, y aquí va a la izquierda: al encajar dejaba sin usar
la franja de arriba entera (medido: con Mayús+1, lo dibujado entre los 656 y los 1.183 px de
1.201 de alto, al 31 % en vez del 65 %).

| Archivo | Por qué |
|---|---|
| `components/App.tsx` | `pizarraMargenes`: lo que tapa la interfaz por cada lado, medido de verdad (arriba, el menú y «Guardado», o la barra si está en horizontal; a la izquierda, la barra si está en vertical, el panel de estilo y lo que la Pizarra marca con `data-pizarra-izquierda`, que son su barra nueva y los «Apuntes»; a la derecha, la biblioteca abierta). `getEditorUIOffsets` lo usa de izquierda a derecha. Vale para Mayús+1, Mayús+2, insertar con encuadre y el «¿se ve la forma nueva?» del «+» y de Ctrl + flecha (que antes daba «no» en la mitad de arriba y movía la vista sin hacer falta) |
| `components/App.tsx` + `types.ts` | `pizarraEncajarTodo()`: `scrollToContent` de todo lo de la página con `fitToContent` (sin pasar del 100 % y sin lo escondido en un grupo plegado, como `zoomToFit`), con esos márgenes y animado 200 ms, como en AI Studio. `false` con la página vacía |

## Qué hemos cambiado (2026-09-28: una sola barra, Plan 12)

La Pizarra esconde la barra de herramientas de Excalidraw (con CSS, `app/globals.css`) y deja
solo la suya: a la izquierda y centrada en el ordenador, abajo en horizontal en el móvil.

| Archivo | Por qué |
|---|---|
| `components/App.tsx` | `pizarraMargenes` ya NO mide `.App-toolbar`: escondida con `visibility` sigue midiendo, y en el móvil la primera `.App-toolbar` sería la fila del menú. Nuevo `[data-pizarra-abajo]`: el margen de abajo empieza donde empieza eso (la barra de la Pizarra en el móvil); antes, abajo siempre 16 |

## Qué hemos cambiado (2026-09-28: girar con imán, como Canva)

Alejandro: «si lo muevo y le cambio el ángulo no sé cómo volver a ponerlo recto». Elegido sobre
maqueta: **1 C** (los grados junto al ratón y, al quedar recto, la línea azul), **sin** botón
de «Enderezar» y **3 B** (se pega también en diagonal). Sin Mayúsculas: el atajo de 15° de
Excalidraw sigue, pero no hace falta saberlo.

| Archivo | Por qué |
|---|---|
| `element/pizarraGiro.ts` | NUEVO y PURO (`npm run probar:giro`): el imán (a menos de 5° de un múltiplo de 45°, se queda justo en él), el ángulo común de varias cosas, los grados que se enseñan y lo que se está girando ahora (para pintarlo) |
| `element/resizeElements.ts` | `rotateSingleElement` y `rotateMultipleElements` pasan el ángulo por el imán y apuntan lo girado. Varias cosas: si todas tenían el mismo ángulo, se pega lo que se VE; si no, lo girado (vuelven a como estaban). Con Mayúsculas no se mueve nada: solo dice si ha caído en uno de 45° |
| `renderer/renderSnaps.ts` + `renderer/interactiveScene.ts` | `pizarraPintarGiro`, mientras `isRotating`: la etiqueta con los grados abajo a la derecha del ratón (negra; AZUL al pegarse; se da la vuelta si no cabe) y, pegado, una cruz de rayas por su centro, a lo largo de sus lados y 40 px más allá, con el azul y las rayitas de 4 de las guías de alinear. En píxeles de pantalla |

## Qué hemos cambiado (2026-09-28: las guías de alinear, siempre encendidas)

Alejandro no veía las rayas azules al mover: su pestaña las tenía APAGADAS (el código estaba
bien; en una pizarra nueva, sí salían). Excalidraw deja apagarlas de tres formas fáciles de
hacer sin querer. Decisión suya: «siempre tienen que estar encendidas». Por fuera no se puede:
la prop `objectsSnapModeEnabled` de 0.18.1 ni llega a `App` ni para el atajo (el teclado no mira
`predicate`).

| Archivo | Por qué |
|---|---|
| `actions/actionToggleObjectsSnapMode.tsx` | `predicate` y `keyTest` a `false`: fuera del clic derecho («Ajustar a objetos»), de la paleta de comandos y de Alt+S |
| `actions/actionToggleGridMode.tsx` | poner la cuadrícula (Ctrl+' o el clic derecho) ya no las apaga |
| `appState.ts` | nace encendido: lo que se abra o restaure sin el dato, con las guías |
| `components/HelpDialog.tsx` | sin la fila de Alt+S en la ayuda de atajos |

## Qué hemos cambiado (Plan 13, 2026-09-29: piezas nuevas para tableros profesionales)

Elegido por Alejandro sobre maqueta (`decision-piezas-nuevas.md`): 6 formas de silueta, foto
dentro de las formas, tamaño por palabra, «Alinear y repartir» y tres PIEZAS (icono, gráfico
y tabla) que son rectángulos marcados en `customData` y dibujados por la Pizarra, como la
carpeta de un grupo plegado. Por fuera: `components/formas/`, `iconos/`, `graficos/`,
`tabla/`, `piezas/`, `temas/` y `masElementos/`.

**Las formas de silueta** (píldora, paralelogramo, cilindro, documento, trapecio, flecha de
proceso): un `rectangle` con `customData.pizarraSilueta` (y `pizarraSiluetaVolteo`). Por
dentro son un rectángulo (texto dentro, «+», flechas); se DIBUJAN con su silueta.

| Archivo | Por qué |
|---|---|
| `element/pizarraSilueta.ts` | NUEVO y PURO (`npm run probar:siluetas`): el contorno de cada una en su caja (la píldora, radio = alto ÷ 2 siempre), su detalle (el arco del cilindro), el polígono para tocarla y engancharle flechas, la caja interior del texto y cuánto crece al escribir |
| `scene/Shape.ts` | el caso `rectangle`: con silueta, `generator.path` de su contorno y el detalle metido en los mismos trazos (una pieza) |
| `shapes.tsx` | su forma para el clic y el borrador, el polígono de la silueta |
| `element/pizarraFormaCerradaGeometria.ts` | `pizarraConContorno`: las 8 formas de dibujo Y las de silueta tienen un contorno propio (no el de su caja) |
| `element/binding.ts`, `distance.ts`, `pizarraUnir.ts`, `renderer/interactiveScene.ts`, `flowchart.ts` | usan `pizarraConContorno` en vez de «es forma de dibujo»: las flechas se enganchan a la silueta y el resaltado la sigue |
| `element/textElement.ts` | el texto de dentro, en la caja interior (`getBoundTextMaxWidth/Height`, `getContainerCoords`); `computeContainerDimensionForBoundText` recibe la forma para crecer lo que pide su silueta |
| `element/textWysiwyg.tsx` | al escribir, la forma de silueta crece lo que pide su silueta |
| `actions/actionFlip.ts` | voltearla (Mayús+H/V) cambia `pizarraSiluetaVolteo` y recoloca su texto |
| `components/App.tsx` | `pizarraCambiarTipo` recibe la silueta (4.º dato): «Cambiar forma» entre todas, con su texto |
| `renderer/pizarraDiminuto.ts` | diminuta, con su silueta (no un cuadrado que parpadea al cambiar) |

**Foto dentro de una forma**: `customData.pizarraFoto = { hueco: true, fileId? }`, en formas
nativas, de silueta y de dibujo (no en notas). El relleno pasa a gris liso (`#e9ecef`).

| Archivo | Por qué |
|---|---|
| `element/pizarraFoto.ts` | NUEVO y PURO (`npm run probar:foto`): `pizarraFotoDe`, `pizarraArchivoDe` (el `fileId` de una imagen O de una forma con foto), el recorte «cubrir» y el letrero «Suelta aquí tu foto» |
| `renderer/renderElement.ts` | `pizarraPintarConFoto`: el relleno, la foto RECORTADA con el relleno de verdad de la forma (su `fillPath` de rough) y el borde encima; en oscuro, sin invertir (como una imagen); el letrero, solo en pantalla |
| `renderer/staticSvgScene.ts` | `pizarraFotoEnSvg`: `<clipPath>` + `<image preserveAspectRatio="xMidYMid slice">`, sin letrero |
| `components/App.tsx` | `pizarraPonerFoto(ids, archivo \| null)` (el tamaño y el id de las imágenes, en UN paso de deshacer) y `pizarraAdmiteFoto`; la caché de imágenes (`clearImageShapeCache`, `updateImageCache`, `addNewImagesToImageCache`) con `pizarraArchivoDe` |
| `scene/export.ts`, `clipboard.ts`, `data/json.ts` | los archivos de las fotos van al exportar, al copiar y al guardar |
| `actions/actionPizarraFormas.ts` | elegir un color de relleno quita la foto, en el mismo paso |
| `element/flowchart.ts` | el «+» y Ctrl + flecha desde una forma con foto: otra con el hueco VACÍO (`pizarraDatosDelNodoNuevo`; también la silueta) |
| `element/mutateElement.ts` | cambiar el `customData` borra el dibujo guardado de la forma (`ShapeCache`): la foto, la silueta o el volteo se VEN al momento |
| `types.ts` | la API nueva |

**Tamaño por palabra**: la marca `size` de `richText`, una PROPORCIÓN del tamaño de la caja
(4 decimales). Estirar la caja, A−/A+ y las notas siguen funcionando.

| Archivo | Por qué |
|---|---|
| `element/pizarraLineas.ts` | NUEVO y PURO (`npm run probar:lineas`): el alto de cada línea (el de su palabra más grande), dónde empieza, dónde va su renglón y en qué línea cae un punto. Sin tamaños, mide EXACTAMENTE lo de antes |
| `element/types.ts` | `RichTextMarks.size` |
| `element/richText.ts` | la marca en limpiar, comparar y detectar; cada trozo con su letra; medir, partir, dibujar, SVG, enlaces y el resaltado por líneas de alto distinto; `unifyRichTextSizes` (si todas tienen el mismo, pasa a la caja) y `stripRichTextSizes` |
| `element/richTextEditor.ts` | `PizarraFontSize` (solo `em`: lo pegado en pt o px se descarta), en la MISMA marca que el color; `clearColors` ya no borra tamaños; `getFontSize`/`setFontSize` y `getPizarraTamanoElegido` (con «mezclado») |
| `actions/actionProperties.tsx` | `changeFontSize` y Ctrl+Mayús+&lt;/&gt;: escribiendo con palabras elegidas, solo a esas (`pizarraTamanoDePalabras`) |
| `components/App.tsx` | al terminar de escribir: tamaños iguales → el de la caja; en una nota, fuera (ahí «Tamaño» es el tope) |
| `element/pizarraSubrayado.ts` | el subrayador, con líneas de alto distinto |
| `index.tsx` | `getPizarraTamanoElegido`, `subscribeActiveRichTextEditor`, `getActiveRichTextEditorVersion` (la barra enseña el tamaño de lo elegido) |

**Las piezas** (icono, gráfico, tabla): un `rectangle` con `customData.pizarraIcono`,
`pizarraGrafico` o `pizarraTabla`. Letra: Inter (17).

| Archivo | Por qué |
|---|---|
| `element/pizarraPiezas.ts` | NUEVO: qué pieza es (`pizarraPiezaDe`), su letra (`PIZARRA_LETRA_PIEZAS`) y qué escribe |
| `element/pizarraDibujo.ts` | NUEVO y PURO: la lista de trazos que dibuja una pieza (rect, línea, círculo, sector, texto, con recorte y opacidad) y cortar un texto con «…» |
| `element/pizarraGrafico.ts` | NUEVO y PURO (`npm run probar:graficos`): barras, barras horizontales, líneas, circular, anillo y progreso → trazos; números en español (1.234,5 y «60 %») |
| `element/pizarraTabla.ts` | NUEVO y PURO (`npm run probar:tabla`): anchos y altos por pesos, partir el texto de cada casilla, los estilos, los colores de los estados y el alto que necesita cada fila |
| `renderer/pizarraPiezas.ts` | NUEVO: pinta esos trazos en el lienzo (`pizarraPintarPieza`) y en SVG (`pizarraPiezaEnSvg`) |
| `renderer/renderElement.ts` + `staticSvgScene.ts` | el `rectangle` que es pieza se pinta con eso, no con rough; la caché del dibujo compara el `customData` con el que se hizo (`pizarraDatos`) |
| `element/typeChecks.ts` | una pieza no lleva texto dentro (`isTextBindableContainer`) ni es nodo (`isFlowchartNodeElement`: sin «+» ni Ctrl + flecha) |
| `element/textElement.ts` | `isValidTextContainer`: tampoco |
| `element/collision.ts` | macizas al tocarlas y al borrar, como una imagen |
| `components/App.tsx` | al estirar, el icono guarda la proporción (como una imagen) |
| `renderer/pizarraDiminuto.ts` | no se aplazan; diminutas, un borrón de su color |
| `fonts/Fonts.ts` | sus letras cuentan: redibujar al cargar una letra, y entrar en el SVG exportado (normal y negrita) |

**Y además:**

| Archivo | Por qué |
|---|---|
| `components/App.tsx` | `PIZARRA_ACCIONES`: `alignTop`, `alignBottom`, `alignLeft`, `alignRight`, `alignVerticallyCentered`, `alignHorizontallyCentered`, `distributeHorizontally` y `distributeVertically` («Alinear y repartir») |
| `components/App.tsx` + `types.ts` | `pizarraReemplazarConHistorial(elementos, appState?)`: también el fondo del lienzo en el MISMO paso de deshacer (un tema de colores) |

## Qué hemos cambiado (2026-09-29: el icono con «Relleno» y «Borde»; la barra de progreso con varios datos)

| Archivo | Por qué |
|---|---|
| `element/pizarraPiezas.ts` | `PizarraIcono.dentro`: la parte de dentro del icono (la capa de dentro de sus «Dos tonos» de Phosphor), comprobada como los trazos |
| `renderer/pizarraPiezas.ts` | el icono pinta `dentro` con su `backgroundColor` (el «Relleno», con su opacidad `#rrggbbaa`) DEBAJO de sus líneas, en el lienzo y en el SVG (`pizarraConRelleno`: transparente o alfa 00, nada) |
| `element/pizarraGrafico.ts` | «Progreso»: una barra por dato, cada una en su franja de la caja y con su color (`color(i)`); con un dato, lo de antes (`npm run probar:graficos`) |
| `element/pizarraTabla.ts` | la tabla nueva: `estilo.grosor` (rayas y borde); la letra, legible sobre el relleno de CADA casilla, también en la cabecera, y con su opacidad (`pizarraTablaOscuro`, exportada); en Modo datos, la cabecera dibuja el tipo (Aa, #, ●, calendario), deja sitio a la ▾ y dibuja la flecha del orden (`npm run probar:tabla`) |
| `element/pizarraTabla.ts` (bordes) | `PizarraCelda.bordes` (las rayas propias de cada lado, opción B como Google Sheets) y `pizarraTablaRaya` (la que se ve en cada borde: la más gruesa de las dos casillas o la de la tabla). Sin rayas propias, el dibujo de siempre |
| `element/pizarraGrafico.ts` (series) | `series` y `otros`: varias líneas, o barras juntas por dato (hasta 5), con su leyenda abajo; `pizarraValoresDe` (`npm run probar:graficos`) |
| `element/pizarraPiezas.ts` | las letras de la leyenda (los nombres de las series) entran en el SVG exportado |

## Qué hemos cambiado (2026-09-29, Plan 15: coherencia)

| Archivo | Por qué |
|---|---|
| `element/pizarraGrafico.ts` | `tam` y `letra` del gráfico (el «Tamaño» y la «Letra» de su barra, los de los textos; sin `tam`, «Auto»). `pizarraTamGrafico`: la letra en «Auto», redondeada a la décima; en la barra de progreso sale de su ANCHO (la misma que un gráfico de barras de ese ancho: 360 → 14,4), no de su franja. `pizarraAltoProgreso`: lo que mide para que cada letrero quepa con esa letra (la Pizarra lo hace crecer hasta ahí). Aplastado a mano, la letra baja lo justo para caber (`npm run probar:graficos`) |
| `element/pizarraTabla.ts` | `letra` de la tabla y `subrayado`/`tachado` por casilla (el «Formato» entero de un texto); el `tam` admite de 1 a 999 (antes 4 a 200, y el «Tamaño» de los textos llega a 999); subrayado y tachado se dibujan como rayas del ancho de cada línea (`npm run probar:tabla`) |
| `element/pizarraDibujo.ts` + `renderer/pizarraPiezas.ts` | una `linea` admite `opacidad` (las rayas de una fila apagada del filtro), también en el SVG |
| `actions/actionPizarraText.tsx` + `index.tsx` | `getPizarraFormato(elementos, appState)`: lo que tiene puesto un texto (negrita, cursiva, subrayado, tachado, lista y resaltado), para que «Formato» y «Resaltado» de la barra lo MARQUEN |
| `index.tsx` | exporta `pizarraTamGrafico` y `pizarraAltoProgreso` |
| `locales/es-ES.json` | el clic derecho con los nombres del «⋯»: «Copiar estilo», «Pegar estilo» y «Eliminar» (antes «Copiar estilos», «Pegar estilos» y «Borrar») |
| `components/App.tsx` (`resetEditingFrame`) | cambiar el nombre de un grupo es UN paso de deshacer propio (`shouldCaptureIncrement` al terminar; sin cambios, el paso sale vacío y no se apunta) |
| `components/App.tsx` (Enter) | Enter en una CARPETA (grupo plegado) la abre, como el doble clic; el nombre, con el lápiz de su barra |
| `components/App.tsx` (doble clic) | doble clic encima de una forma de dibujo (estrella, corazón…) → nada (antes, un texto suelto encima); y el DOBLE TOQUE con el dedo en un icono, un gráfico o una tabla → nada (con el dedo no hay `dblclick`: llega directo a `handleCanvasDoubleClick`) |

## Qué hemos cambiado (2026-09-29, auditoría 3: los arreglos)

| Archivo | Por qué |
|---|---|
| `element/pizarraFormas.ts` | `pizarraEngancharFlecha(flecha, elementos, zoom, fijos?)`: con `fijos` (`inicio`/`fin`), la flecha se engancha a ESAS piezas y no a la de encima cerca de cada punta (AU-16: el MCP enganchaba a la pieza equivocada con dos cajas a 24 px) |
| `components/App.tsx` (`insertImageElement`) | una imagen soltada, pegada o de «Adjuntar → Imagen» es SU paso de deshacer, ya con su tamaño (`shouldCaptureIncrement` al terminar de cargarla; con la herramienta que espera el clic, no). Antes Ctrl+Z quitaba lo de ANTES (AU-44) |
| `components/App.tsx` (`handleTextWysiwyg`) | si el elemento que se escribe (o su forma) se BORRA mientras se escribe, al terminar se queda borrado (antes «⋯ → Eliminar» escribiendo lo devolvía vivo y huérfano, AU-15) |
| `components/App.tsx` (`pizarraEjecutarAccion`) | lo BLOQUEADO (o el texto de una forma bloqueada) no se cambia desde las barras aunque vaya elegido con algo libre; solo el candado lo toca (AU-51) |
| `components/App.tsx` (`refreshEditorBreakpoints`) | móvil o no, por la VENTANA (como la franja de las páginas, que va fuera y le quita alto al lienzo). Antes, en 800 × 560, la pizarra se ponía en móvil y la franja no: «Apuntes» y «Minimapa» no hacían nada (AU-47) |
| `components/App.tsx` (`addTextFromPaste`) | un enlace pegado (de una web que no es de las 4 redes) sale como TEXTO con su enlace (AU-36, opción A); con `validateEmbeddable={() => false}` en Pizarra.tsx, ninguna web se mete como reproductor de Excalidraw |
| `actions/actionLink.tsx` | Ctrl+K ya no abre el cuadro de enlace de Excalidraw (`keyTest` falso): es el de la barra de encima (AU-42). Y «Insertar enlace» del clic derecho, con texto, le pide a la barra su ventanita (`pizarra-insertar-enlace`): el mismo enlace, el de las palabras |
| `actions/actionPizarraText.tsx` | `getPizarraFormato` devuelve también el `link` (la casilla del enlace sale con el que ya hay, AU-25) |
| `actions/actionStyles.ts` (`pasteStyles`) | «Pegar estilo» no toca una nota, un grupo ni una pieza (tabla, gráfico, icono); en el texto de una nota, sin su tamaño (antes la nota quedaba transparente, con borde y en punta, AU-37) |
| `locales/es-ES.json` | el clic derecho: «Traer adelante», «Voltear…» (antes «Girar», que es otra cosa) e «Insertar enlace» (AU-9) |
| `utils.ts` (`getShortcutKey`) | los atajos, en español: «Mayús» y «Supr» (antes «Shift» y «Delete», AU-9) |

## Qué hemos cambiado (Plan 17, 2026-09-30: «+» sin flecha, formas que encogen la letra, borrador a trozos, flecha que rodea)

| Archivo | Por qué |
|---|---|
| `element/flowchart.ts` | El «+» (clic) y Ctrl+flecha crean la forma SIN flecha (`addNewNode`/`addNewNodes` ya no llaman a `createBindingArrow`, que se queda exportada). Sin flechas, los vecinos no se encuentran por ellas: `pizarraPosicionNodoEnlazado` prueba los huecos 0, +1, −1, +2… (los saltos de siempre) y da el primero que no pisa nada (`pizarraOcupa`: ni flechas, ni grupos, ni textos de dentro); fuera `getOffsets`. La forma nueva copia el `pizarraTexto` (su tope) de la de origen. El negro de la flecha de una forma sin borde, `PIZARRA_TINTA_OSCURA` |
| `element/pizarraAjuste.ts` (antes `pizarraNota.ts`, sin imports) | `pizarraEncoge` (rectángulo, rombo, óvalo y siluetas; no flechas ni piezas), `pizarraTopeDe` (`customData.pizarraTexto.tope`), `pizarraLetraMaxima` (el tope o, en «Auto», el 20 % del lado corto), `pizarraConMarcaDeAjuste` (la marca de una forma nueva) y `pizarraMigrarAjuste` (lo de antes, al abrirlo: una nota → cuadrado normal con tope = su tamaño elegido o su letra; una forma con texto sin marca → tope = su letra; sin versión nueva). Sin el margen propio de las notas |
| `element/textElement.ts` | `pizarraLetraQueCabe` (antes `pizarraLetraDeNota`): la letra que cabe, SIN mínimo (el suelo, un paso de lado ÷ 400). `redrawTextBoundingBox` y `handleBindTextResize`: en una forma, la letra que cabe y la forma no crece; con `pizarraCrecer` (5.º argumento), como antes (crece). `pizarraCrecerConSuTexto`: las formas CRECEN hasta que su texto cabe con su tope (lo usa el Mermaid del MCP: todo el diagrama con la misma letra) |
| `element/newElement.ts` | `refreshTextDimensions`: en una forma, la letra que cabe en cada tecla. `_newElementBase`: toda forma que puede llevar texto nace con `customData.pizarraTexto = {}` («Auto»), para no confundirla al abrir con una de antes |
| `element/textWysiwyg.tsx` | Mientras se escribe, una forma no crece ni encoge |
| `data/restore.ts` | `restoreElements` pasa todo por `pizarraMigrarAjuste` (abrir, cambiar de página, pegar, biblioteca) |
| `data/transform.ts` | `bindTextToContainer`: la letra pedida pasa a ser el TOPE de la forma; con su tamaño dado no crece (la letra baja), sin tamaño (0 × 0) crece como antes |
| `actions/actionPizarraTope.ts` (antes `actionPizarraNota.ts`), `actions/index.ts`, `actions/types.ts`, `components/App.tsx` | Acción `pizarraTopeTexto` («Auto» = `null` o un número = tope, en la FORMA, UN paso de deshacer). `pizarraPonerTope`, que usa también `changeFontSize` |
| `actions/actionProperties.tsx` | `changeFontSize` (Ctrl+Mayús+&lt;/&gt;, «Tamaño» con formas y textos a la vez): en una forma cambia su TOPE; `pizarraTamanoDePalabras` también dentro de una forma (sus tamaños son proporciones) |
| `actions/actionStyles.ts` | «Pegar estilo»: el texto de dentro de una forma se queda con su letra (la pone su tope) |
| `components/App.tsx` | `startTextEditing`: en una forma, la letra de su tope y sin agrandarla (sin la tinta ni la opacidad de las notas). `remeasureRichTexts`: también el texto de las formas. Fuera el `stripRichTextSizes` de las notas. `pizarraAdmiteFoto` sin la excepción de las notas. `pizarraCrearNodoEnlazado(lado, desdeId?)`: desde una forma aunque no esté elegida (el Tab). **Borrador «A trozos»**: `pizarraGoma` (la pasada: los trazos tocados, sus puntos densificados, lo quitado y los trozos puestos), `pizarraGomaPasar` (cada tramo: corta los trazos a mano visibles y sin bloquear; los trozos de antes de ese tramo se QUITAN de la escena, nunca se guardan; el original, borrado), `pizarraGomaTerminar` (al soltar, UN paso de deshacer); la estela del ancho de la goma (`pizarraAlEmpezar` del `eraserTrail`). `pizarraConectar(…, opciones)`: `carril` (el tramo largo, fijo, para rodear) y `texto` (el texto de una flecha en codo) |
| `pizarraBorrador.ts` (nuevo) | Los ajustes del borrador que pone la Pizarra: `entero` (lo de Excalidraw) o `trozos`, y el tamaño de la goma en px de pantalla |
| `element/pizarraGoma.ts` (nuevo, PURO: `npm run probar:goma`) | Las cuentas de la goma: puntos absolutos (girados), densificar sin perder cuáles son del trazo de verdad, marcar lo que toca un tramo, los trozos que quedan (2 puntos o más) y sus puntos |
| `element/pizarraUnir.ts` | `pizarraFlechaEntre(…, carril)`: su tramo más largo, llevado al carril con un `fixedSegment` (como arrastrarlo a mano): la flecha de vuelta del MCP rodea lo de en medio y sigue a las formas |
| `index.tsx` | Exporta `setPizarraBorrador`, `getPizarraBorrador`, `pizarraEncoge`, `pizarraTopeDe`, `pizarraLetraMaxima`, `pizarraMigrarAjuste`, `PIZARRA_TINTA_OSCURA` y `pizarraCrecerConSuTexto` |

## Qué hemos cambiado (Plan 18, 2026-09-30: el MCP usa toda la pizarra)

Lo demás del Plan 18 (iconos, gráficos, tablas, siluetas, foto, tamaño por trozo, imágenes y
tema desde el MCP) es código de FUERA (`components/mcp/`, `lib/mcp/`, `mcp/`). Aquí, una sola
función:

| Archivo | Qué |
|---|---|
| `snapping.ts` | `getGapSnaps`, «huecos iguales» con la pieza DEBAJO (`side_bottom`): su cuenta, redondeada como la de los otros tres lados. Fallo de Excalidraw de fábrica: con medidas con decimales daba ~1e-13 en vez de 0 y la raya no salía nunca (la pieza sí se pegaba). Medido en una copia de la pizarra de Alejandro |
| `components/App.tsx`, `types.ts` | `pizarraPrepararImagen(file)` (en la API): una imagen preparada como las que se sueltan (el SVG limpiado, su id por su contenido, reducida a 1440 px, el tope de 4 MB) con su tamaño natural, **sin meterla**: `{ archivo, ancho, alto }` o `{ error }`. Sale de `pizarraPonerFoto`, que ahora la usa (mismo comportamiento y mismos mensajes de error); la usa también el MCP, que mete la imagen con su tanda en UN paso de deshacer |
| `components/App.tsx`, `element/pizarraGrupo.ts` | `renderFrameNames`: el nombre de un grupo (y su «N cosas» y el lápiz) se ENCOGE con el zoom como todo el tablero (2026-09-30, Alejandro: al alejar se pisaban): `transform: scale(zoom)` con origen abajo a la izquierda, el hueco `nameOffsetY` × zoom y el ancho máximo `max(ancho del grupo, 200)` de la pizarra. Cambiándolo, la casilla nunca baja de 14 px en pantalla (`escalaNombre`). Plegado, sin etiqueta encima con ningún zoom (`PIZARRA_CARPETA_LETRA_MINIMA` ya solo decide dónde va la casilla al cambiarlo). Los avisos de ayuda (`HintViewer`) se esconden por fuera, con CSS (`app/globals.css`) |

## Qué hemos cambiado (Plan 19, 2026-09-30: plantillas)

Las plantillas (las 5 de Nico, sus estilos, los bloques y el repaso) son código de FUERA
(`lib/plantillas/`, `components/mcp/`). Aquí, dos cosas:

| Archivo | Qué |
|---|---|
| `scripts/importar-fuentes.mjs`, `package.json` | 3 fuentes más, AL FINAL de `FUENTES` (números 36-38; las de antes no cambian): **Archivo** (sans, normal y negrita, recta y cursiva), **Archivo Black** (display, un solo peso: sin negrita) y **Courier Prime** (mono). Las de la guía de estilo de Nico. Paquetes `@fontsource/archivo`, `archivo-black` y `courier-prime` 5.3.0. El diff de `fonts/Pizarra/index.ts` y `familias.ts`: solo altas. Licencia OFL (en su `LICENSE`, `THIRD-PARTY-NOTICES.md` y `/creditos`) |
| `element/pizarraAjuste.ts` | `pizarraMargenDe`: primero, un margen PEDIDO (`customData.pizarraTexto.margen`, px, 0-200): las cajas de las plantillas llevan más aire que los 5 px de Excalidraw. Lo usan `getBoundTextMaxWidth/Height` y `getContainerCoords` (lo mismo que el de las notas de antes). El MCP solo lo pone en rectángulos |

## Qué hemos cambiado (2026-09-30: flechas rectas y sin «Explorar bibliotecas»)

Alejandro: «lo que esté como hecho a mano y no sea recto no me gusta». Las flechas y las
líneas salían con el temblor de Excalidraw («artista») y se notaba en su punta.

| Archivo | Qué |
|---|---|
| `constants.ts` | `DEFAULT_ELEMENT_PROPS.roughness`: `ROUGHNESS.architect` (0), no `artist` (1). Es de donde sale `currentItemRoughness`: lo nuevo (flechas, líneas y todo lo que no lo ponía a mano) nace recto |
| `element/pizarraRecto.ts` (nuevo, PURO) | `pizarraEsLineaRecta` (flecha o línea) y `pizarraSinTemblor` (una lista con las flechas y líneas de antes enderezadas, sin cambiar su versión: abrir no guarda nada). Exportado en `index.tsx`; lo usa `usePaginas` en el camino que no pasa por `restore` («¿Con cuál te quedas?») |
| `data/restore.ts` | `restoreElementWithProperties`: una flecha o una línea sale SIEMPRE con `roughness: 0` (al abrir, al cambiar de página, al pegar). Medido: 3 flechas guardadas con temblor salen rectas al recargar y la página se queda en su versión |
| `locales/es-ES.json` | `library.hint_emptyLibrary`: «Selecciona algo en la pizarra para añadirlo aquí.» (hablaba del botón «Explorar bibliotecas», que se esconde con CSS en `app/globals.css`) |

## Qué hemos cambiado (Plan 21, 2026-09-30: pegar de una hoja de cálculo)

| Archivo | Qué |
|---|---|
| `clipboard.ts` | `PIZARRA_HOJA_DE_CALCULO = false`: `parseClipboard` ya no lee lo pegado como hoja de cálculo, así que nunca sale el diálogo `pasteDialog` ni el gráfico a mano de `charts.ts`. Lo de Excel y Sheets lo coge antes la Pizarra (`components/pegar/CapaPegarDatos.tsx`) y sale como su gráfico o su tabla; si algo se escapara, se pega como texto. (El panel de estilo del MÓVIL y su botón de la paleta se esconden por fuera, con CSS en `app/globals.css`) |

## Qué hemos cambiado (Plan 23, 2026-10-02: el subrayador perfecto)

El subrayador dejaba fuera «%», «)» y «.» (recortaba los signos y redondeaba a palabras), a veces
pintaba el resaltado corto en un texto largo y no hacía nada en tablas, gráficos ni nombres de grupo.
Ahora hay UNA cuenta, letra a letra, para todo.

| Archivo | Qué |
|---|---|
| `element/pizarraTramos.ts` (nuevo, PURO) | La cuenta común (`pizarraTramoDeRaya`): una letra entra si la raya cubre su mitad o más, los signos cuentan, solo se quitan los espacios de las puntas, el 70 % de la raya sobre el texto (o su forma o casilla), un tramo continuo entre líneas. También recolocar un resaltado al cambiar el texto (`pizarraAjustarTramos`), unir, quitar y comprobar tramos, las «letras» de un texto (`pizarraLetrasDe`: una tilde suelta o un emoji con tono cuentan como una) y los trozos de 12 letras con que se dibuja (`pizarraTrozosDe`). `npm run probar:subrayado` |
| `element/pizarraSubrayado.ts` | `getPizarraSubrayadoTexto` pasa a usar la cuenta común: las líneas del texto con sus letras medidas (`celdasDeLinea`) y la forma que lo contiene como zona. Ya no recorta signos ni redondea a palabras |
| `element/richText.ts` (`drawRichText`, `renderRichTextToSvg`) | Una línea con resaltado, subrayado, tachado o enlace se dibuja en TROZOS de 12 letras, cada uno donde dice la medida (`lineaConDecoracion`, `trozosDeSegmento`): así el color y la letra acaban juntos aunque el navegador dibuje las letras a otra escala que con la que se midió (zoom y pantalla). Las líneas sin decoración van por el código de antes, entero |
| `element/pizarraTabla.ts` | Cada casilla puede llevar `resaltados` sobre `resaltadoTexto` (`PizarraCelda`, comprobado en `pizarraTablaDe`); se pintan detrás de las letras (`pizarraTablaDibujo`, también cortadas con «…»). `pizarraDisposicion` (dónde va el texto de una casilla) la comparten el dibujo y el subrayador; `pizarraTablaTramoDeRaya`; `pizarraCeldaConResaltado`, `pizarraCeldaSinResaltado` y `pizarraTablaRebasada` (cada cambio guardado lo pone al día). Una tabla sin resaltado se dibuja idéntica |
| `element/pizarraGrafico.ts`, `element/pizarraDibujo.ts` | Cada texto del gráfico lleva `clave` (`etiqueta:2`, `leyenda:0`, `valor:1:0`, `eje:3`…) y `completo` (antes de cortarlo con «…»). `resaltados` por clave (`PizarraGrafico`, comprobado), detrás de SUS letras (`pizarraGraficoDibujo`); `pizarraGraficoTramoDeRaya`, `pizarraResaltadosConTramo`, `pizarraResaltadosSin` y, al quitar un dato o una serie, `pizarraResaltadosSinDato`/`SinSerie` (las claves se reordenan). Sin resaltado, el mismo arreglo de trazos |
| `element/pizarraGrupo.ts` | El resaltado del nombre de un grupo en `customData.pizarraGrupo.resaltado = { texto, tramos }`: `pizarraResaltadoDeGrupo` (recolocado sobre el nombre de ahora), `pizarraDatosGrupoConResaltado`/`SinResaltado`, los trozos para el DOM (`pizarraTrozosDeNombre`) y la etiqueta al exportar (`pizarraRichTextDeNombre`), los rectángulos de la carpeta (`pizarraRectasResaltadoCarpeta`) y las cuentas de la raya en la carpeta (`pizarraTramoDeRayaCarpeta`) y en el nombre del DOM (`pizarraTramoDeNombreEnDom`, un `Range` por letra). Importa `pizarraTramos.ts` (puro, sin imports): es el único import de código de este archivo |
| `renderer/pizarraSubrayadoPiezas.ts` (nuevo) | `getPizarraSubrayadoPieza`: la raya (girada o no) en la caja de una tabla o un gráfico → su `customData` nuevo con el resaltado puesto |
| `renderer/renderElement.ts` (`pizarraPintarCarpeta`), `renderer/staticSvgScene.ts` (la carpeta), `scene/export.ts` (`addFrameLabelsAsTextElements`) | El resaltado del nombre de un grupo: detrás de las letras de la carpeta (lienzo y SVG) y, al exportar un grupo desplegado, la etiqueta lleva `richText` con el resaltado (cortada con «...», solo lo que se ve) |
| `components/App.tsx` (`renderFrameNames`, `pizarraTramoDeNombreGrupo`), `types.ts` | El nombre de un grupo desplegado se pinta en trozos (el resaltado, con el filtro del tema oscuro solo en su fondo) y la API da `pizarraTramoDeNombreGrupo(id, puntos)`: plegado, con la letra de la carpeta; desplegado, midiendo el DOM |
| `index.tsx` | Exporta lo nuevo: `getPizarraSubrayadoPieza`, `getFrameLikeTitle` y las funciones de resaltado (y de quitarlo) de grupos, gráficos y tablas |

## Qué hemos cambiado (Plan 22, 2026-10-01: el PDF «al lado»)

| Archivo | Qué |
|---|---|
| `components/App.tsx` (`pizarraMargenes`) | Lee también `[data-pizarra-derecha]` (como ya leía `[data-pizarra-izquierda]` y `[data-pizarra-abajo]`): lo fijo a la derecha de la pizarra (el panel del PDF «al lado», `components/pdf/PanelPdf.tsx`). «Encajar todo» y Mayús+1 dejan lo dibujado fuera de él. La Biblioteca (`.sidebar`) sigue contando igual |

## Qué hemos cambiado (2026-09-30: el zoom con dos dedos)

| Archivo | Qué |
|---|---|
| `components/App.tsx` (`handleCanvasPointerMove`) | Un fallo del ORIGINAL. El zoom con dos dedos llamaba a `translateCanvas` (otro `setState`) DENTRO de un `setState((state) => …)`, y React sacaba en `npm run dev` el aviso rojo «An update … was scheduled from inside an update function» (lo vio Alejandro en su tablet). Ahora es la misma cuenta, pero dentro de la función que recibe `translateCanvas`. Medido con dos dedos fabricados (`pointerType: "touch"`) en `/plantilla/fases`: antes 1 aviso, ahora 0; el zoom igual (0,01 → 0,016). Se revisaron todos los `setState((…) => …)` de `App.tsx`: era el único que pedía otro |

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

## Qué hemos cambiado (2026-10-06: Plan 24 — tamaño fijo, el clic y el imán de la recta)

Tres cosas, pedidas por Alejandro (el detalle y las pruebas, en `CLAUDE.md`: «Plan 24»).

| Archivo | Por qué |
|---|---|
| `components/App.tsx` (`handleCanvasPointerDown`) | **El clic que no hacía nada.** Excalidraw ponía `cursorButton: "down"` en CADA `pointerdown` del lienzo, pero solo lo devolvía a `"up"` al soltar un clic izquierdo, la rueda o una barra de desplazar. Con el botón DERECHO (con el que se mueve la pizarra), el de atrás, un toque cancelado y las salidas tempranas (enlaces, `didAddPoint`) se quedaba en `"down"`, y «down» cuenta como «a mitad de un gesto»: `pizarraCambiarPagina` y el `ocupado` de `usePaginas.ts` se negaban EN SILENCIO a cambiar de página hasta el siguiente clic izquierdo en el lienzo. Ahora cada «down» registra su «up» (`pointerup`, `pointercancel` y `blur` de ese mismo pointer, una sola vez). Reproducido y comprobado con ratón de verdad (`docs/auto-blindaje.md`) |
| `components/App.tsx` | **Tamaño fijo (B).** `PIZARRA_LARGO_CLIC` (la flecha de un clic) ya no se divide por el zoom; `addTextFromPaste`: el ancho de ajuste del texto pegado es el de zoom 100 % (`this.state.width * 0.5`, entre 200 y 800) en vez de la mitad de lo que se VE (se quitó el import de `getVisibleSceneBounds`, que ya no se usaba); `initializeImageDimensions`: el marcador de una imagen suelta es 100 y su tope, la mitad del alto del lienzo, sin `/ zoom` (el umbral clic/arrastre `DRAGGING_THRESHOLD / zoom` se queda) |
| `element/pizarraTexto.ts` | Solo el comentario: el gancho se queda y devuelve 24 (`components/texto/tamano.ts`) |
| `element/pizarraImanRecta.ts` (nuevo, PURO, sin imports; `npm run probar:iman-recta`) | **El imán para poner recta una flecha o línea:** `pizarraImanRecta(destino, referencias, umbral)` lleva el destino a la recta (horizontal, vertical o diagonal) que pasa por una referencia si está a menos de 5°; con dos referencias (un punto del medio) usa la de menos desvío o, si valen las dos y no son paralelas, su cruce. H y V, EXACTOS. `pizarraTramoRecto(desde, hasta)`: ¿ya cae exacto en 45°? (para la raya) |
| `components/App.tsx` (`onPointerMoveFromPointerDownHandler`, rama de la línea NUEVA) | El imán al dibujar una línea o flecha: tras la rama de Mayúsculas (que sigue con sus saltos de 15°). No con Ctrl/Cmd, ni con la rejilla, ni en una flecha en codo, ni si el ratón está sobre una forma a la que se enlazaría (el enlace gana). Y `snapLines` con la raya (`pizarraRayasDeRecta`: una por cada tramo que quedó exacto, también con Mayúsculas a 45°) |
| `element/linearElementEditor.ts` (`handlePointDragging`, rama libre) | El imán al arrastrar una punta o un vértice de una línea o flecha que ya está: con UN punto elegido, respecto a su vecino (a los dos, si es uno del medio). No en codo, formas cerradas de la Pizarra (`customData.pizarraForma`), curvas de varios puntos ni elementos girados; el enlace gana sobre el imán |
| `components/App.tsx` (`onPointerMove` del lienzo) y tras `didDrag` | Las rayas azules de la punta arrastrada (`snapLines`); el borrado de `snapLines` al pasar el ratón NO actúa mientras se arrastra un punto de una línea (si no, la raya parpadeaba) |

## Qué hemos cambiado (2026-11-10: punto 5 B — tamaño y formato por casilla y por palabra en la tabla)

| Archivo | Por qué |
|---|---|
| `element/pizarraTabla.ts` | `PizarraCelda.tam` (el tamaño de ESA casilla; sin él, el de la tabla) y `PizarraCelda.rico` (el formato POR PALABRA: trozos `PizarraTrozoCelda`, con la forma de un `RichTextRun`: `bold`, `italic`, `underline`, `strike`, `color` y `size` en proporción del tamaño de la casilla). `texto` sigue siendo el texto plano; unos trozos que no dan `texto` se ignoran (`pizarraTrozosLimpios`, en `pizarraTablaDe`). `pizarraTablaDe` conserva ahora lo que no conoce de una casilla y de la tabla (Golden Rule #3). El dibujo, los altos de fila y el subrayador: la rama de siempre usa el tamaño de la casilla (con el de la tabla, el MISMO resultado); con trozos, `pizarraDisposicionRica` (las mismas reglas: `pizarraPartirTramos` parte igual que `pizarraPartir`, pero midiendo cada trozo con su letra; cada línea mide lo que su letra más grande y todas se apoyan en su renglón) y `dibujarRica`. Ayudas: `pizarraTamDeCelda`, `pizarraTamVistoDeCelda`, `pizarraTrozosDeCelda`, `pizarraCeldaConTrozos`, `pizarraCeldaSinMarcasDeTrozo`, `pizarraCeldaConMarca`. Una tabla de antes se dibuja, mide y subraya EXACTAMENTE igual: huellas en `npm run probar:tabla` (`scripts/tablas-de-antes.mjs`) |
| `index.tsx` | Exporta las ayudas y los tipos nuevos de la tabla |

## Qué hemos cambiado (2026-11-10: punto 2 — grupos dentro de grupos)

Un Grupo (marco) puede ir DENTRO de otro: su `frameId` apunta al grupo de fuera, como cualquier otra cosa de dentro. Tope de 5 niveles. Las reglas del árbol, calcadas de las carpetas (`lib/carpetas.ts`).

| Archivo | Por qué |
|---|---|
| `element/pizarraGruposArbol.ts` (nuevo, PURO, sin imports; `npm run probar:grupos`) | El árbol: padre, antepasados, descendientes (de uno o de varios), profundidad, altura, `pizarraMotivoNoPuedeIrDentro` (nunca en sí mismo ni en uno de los suyos, tope de 5), `pizarraGrupoComun` y `pizarraAgruparEn` (dónde va el grupo nuevo al agrupar), `pizarraGrupoMasInterior` (el de DENTRO gana bajo el ratón), `pizarraOrdenarConGrupos` (las capas: lo de dentro de cada grupo justo antes de él, a cada nivel; sin grupos anidados devuelve la MISMA lista; lo borrado no se mueve) y la cuenta del nombre («3 grupos · 5 cosas») |
| `scene/Scene.ts` (`replaceAllElements`) | Pasa la lista por `pizarraOrdenarConGrupos` antes de `syncInvalidIndices`: así TODO (agrupar, soltar dentro, traer al frente, deshacer) deja las capas coherentes con grupos anidados. Sin grupos anidados, no cambia nada |
| `element/pizarraGrupo.ts` | `pizarraEscondido`: escondido si CUALQUIER grupo de fuera está plegado. `pizarraCosasPorGrupo`/`pizarraCosasDe` devuelven la cuenta nueva (`PizarraCuentaGrupo`); `pizarraCuentaConAlgo`; `pizarraGruposDeFueraADentro` (el orden de pintar los fondos) |
| `renderer/staticScene.ts`, `renderer/staticSvgScene.ts` | El fondo de los grupos, de FUERA a DENTRO (si no, el de fuera, que va después en las capas, tapaba al de dentro). La carpeta y el SVG dicen «3 grupos · 5 cosas» |
| `renderer/renderElement.ts`, `scene/types.ts` | La carpeta con la cuenta nueva; `pizarraCosas` es ahora un `Map<string, PizarraCuentaGrupo>` |
| `frame.ts` | `pizarraGrupoPuedeEntrar`; `getElementsCompletelyInFrame` («suelto» = al mismo nivel que el grupo, y un grupo de ese nivel entero dentro, si cabe); `filterElementsEligibleAsFrameChildren` y `addElementsToFrame` aceptan un grupo si cabe (lo de dentro de él se queda en él): así estirar el de fuera ya no expulsa a los de dentro, y pegar o soltar un grupo dentro de otro lo mete; `updateFrameMembershipOfSelectedElements`: un grupo arrastrado fuera del suyo sale de él; `pizarraContenidoDeGrupo` (todo lo de dentro, en orden); `pizarraConGruposCrecidos` (para las acciones) |
| `element/dragElements.ts` | Mover un grupo mueve lo de dentro a CUALQUIER profundidad |
| `scene/selection.ts` (`getSelectedElements` con `includeElementsInFrames`) | Lo de dentro a cualquier profundidad (copiar, duplicar, bloquear, voltear, capas, biblioteca) |
| `actions/actionDuplicateSelection.tsx` | Duplicar un grupo duplica lo de sus grupos de dentro (y cada copia, en la copia de su grupo) |
| `actions/actionDeleteSelected.tsx` | Borrar un grupo borra también sus grupos de dentro y lo suyo |
| `actions/actionFrame.ts` (`wrapSelectionInFrame`, el «Agrupar») | También con grupos elegidos (quedan dentro del nuevo); el nuevo va dentro del grupo común de lo elegido y el de fuera crece si hace falta; con 6 niveles, no se hace y sale el aviso con el motivo (el `predicate`, falso) |
| `components/App.tsx` | `getTopLayerFrameAtSceneCoords`: el más interior, nunca uno escondido, con filtro opcional; `pizarraGrupoDestinoEn` (resaltar y soltar: también un grupo arrastrado, que solo entra si cabe ENTERO, sin contar él ni los suyos, sin pasar de 5); un grupo dibujado dentro de otro, dentro; `pizarraCrecerGrupos` en cascada hacia fuera; `pizarraDesagrupar`: lo de dentro pasa al grupo de fuera (o suelto); `pizarraIrAGrupo` despliega los de fuera plegados (UN paso de deshacer; `pizarraGrupoPlegadoONo` sale de `pizarraPlegarGrupo`); `pizarraElegirGrupoEn`: el más interior; `renderFrameNames`: sin el nombre de un grupo escondido y con la cuenta nueva; elegir con Mayúsculas y el clic dentro de un grupo elegido miran todos los grupos de fuera |
| `snapping.ts` (una línea) | El imán no mira lo de los grupos de dentro del que se mueve |
| `index.tsx` | Exporta el árbol (`pizarraAgruparEn`, `pizarraCuentasDeGrupos`, `pizarraGrupoMasInterior`…) para la lista de grupos, la barra y el MCP |
