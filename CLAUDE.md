# CLAUDE.md — Pizarra (lienzo infinito con IA)

> **Las reglas de COMPORTAMIENTO (cómo trabajar con Alejandro) NO están aquí.** Viven en
> [`../CLAUDE.md`](../CLAUDE.md) (`Desktop/Developer/Proyectos/CLAUDE.md`) y Claude Code las
> carga solas en toda sesión abierta bajo `Proyectos/`. **Ninguna de esas reglas se repite
> aquí**, a propósito: si mañana Alejandro cambia de criterio, lo cambia allí una vez y no
> queda una copia vieja contradiciéndolo desde este archivo.
> **Si hay que cambiar una de esas reglas, se cambia ALLÍ, no aquí.**
> *(Verificado el 2026-09-06: la herencia funciona de verdad — esta sesión cargó el archivo
> universal con la carpeta `Pizarra` todavía VACÍA. No hay que copiar nada para tenerlas.)*

> **Lee `.claude/memory/MEMORY.md` primero.** Es el índice de memoria del proyecto (estado,
> decisiones, preferencias). Este archivo describe la arquitectura estática; la memoria
> describe qué ha pasado y por qué se decidió lo que se decidió.

**Estado:** corre en local. Panel «Mis pizarras» (Inicio, Favoritos, **Plantillas**, Carpetas —**plegable y con
subcarpetas** hasta 5 niveles, en árbol: Plan 28—, Papelera;
«Nueva pizarra» pregunta: en blanco o una de las 5 plantillas, con su estilo; y cada plantilla se
ABRE como una pizarra, solo para ver — Plan 20),
cada pizarra se guarda sola en Supabase, y el texto se escribe como en Miro (29 fuentes,
tamaños de Miro, negrita, color, resaltado, listas y enlaces también por palabra) gracias a
una copia propia de Excalidraw en `vendor/excalidraw/`. **Una sola barra de herramientas,
la nuestra** (`components/BarraHerramientas.tsx`, Plan 12): la de Excalidraw ya no se ve; la
nuestra va a la izquierda y **centrada en vertical como Miro** (idéntica a la suya: 48 de ancho,
botones de 40, iconos de 24), **se ajusta sola** en un portátil pequeño (botones de 32 y, si
ni así, se desliza) y en el **móvil va abajo**, en horizontal y deslizando con el dedo, con sus
paneles como hojas que suben desde abajo y se pliegan al tocar la pizarra (arriba, el ☰, «←»
y el punto del guardado). Alejandro la fue definiendo botón a botón.
Su botón «Dibujo» ya está: estuche con 3 lápices, **formas perfectas** (un garabato
aguantado medio segundo se vuelve una forma limpia) y **subrayado inteligente** (el
subrayador resalta, **letra a letra y hasta donde lo pasas** —con los signos, «%)» y «).»—, lo que
toca de cualquier texto: sueltos, dentro de formas y flechas, **casillas de una tabla, textos de un
gráfico y nombres de grupo**; Plan 23, funciona aunque «Formas perfectas» esté apagado) y **«Pasar a texto»** (lo escrito a mano se lee
con Gemini y se vuelve texto). Y su botón «Formas» (Plan 6, como Miro): una **cuadrícula de 12
formas** (empieza por el cuadrado; sin «Redondeado»: las esquinas, con «Borde» → Esquinas),
un clic pone una de tamaño normal y se escribe dentro al momento (con los interruptores
**«Relleno» y «Borde»** del panel, sale ya rellena y con ese borde; sobre un relleno oscuro, la
letra sale blanca), y una forma
seleccionada lleva **encima una barra** (relleno, borde, texto…) y **4 «+» a los lados**: un
clic crea otra unida con flecha, y **arrastrar un «+»** la une con otra forma (o, soltando en un
hueco, abre un menú con «La misma forma» y las 12), como Miro y Canva (Plan 7). Las 8 formas de
dibujo **también admiten flechas** (por su contorno de verdad), el **asa de girar va debajo**
y el **texto de una flecha se coge y se desliza** a lo largo de ella. Y su botón «Flecha», igual: un **panel con Línea, Recta, Curva y
En codo**, un clic pone una flecha de tamaño normal (ya no el zigzag punto a punto) y una
flecha elegida lleva **su barra encima** (tipo, puntas, dar la vuelta, color, estilo, texto);
sin botón «Línea»: la línea es una flecha sin puntas. Y su botón «Adjuntar» (como Poppy): un
**panel con Imagen, Vídeo, Audio y Documento**; los vídeos, audios y documentos entran como
**fichas** (una imagen de Excalidraw con su fotograma, su onda o su portada) que se reproducen
o se abren ahí mismo, y se suben por trozos a Supabase. **Sin botón «Notas» desde el Plan 17**
(2026-09-30): lo suyo lo tiene TODA forma con texto — la forma **no crece, la letra se encoge**
sin mínimo (en «Auto», el 20 % del lado corto, o hasta el **tope** elegido en «Tamaño»), **Tab**
pone otra igual al lado escribiendo y su «Relleno» trae los **12 colores de nota**; las notas
que había se convierten solas en cuadrados al abrir la pizarra (misma letra). Y desde el Plan 17
el **«+» (clic) y Ctrl + flecha crean la forma SIN flecha** (arrastrar el «+» sí une), el
botón «Borrador» tiene su panel con **«Entero» o «A trozos»** (una goma que corta solo el trozo
de un dibujo a mano por donde pasa, con su tamaño) y, en el MCP, una **flecha que pasaría por
encima de otras piezas las rodea** en codo, enganchada y con su texto. Y su botón «Texto», como
Miro: clic donde quieras y a escribir (arrastrando, una caja de ese ancho), un texto nuevo **sale
siempre del mismo tamaño con cualquier zoom** (24; y lo mismo todo lo que se crea con un clic: formas,
flechas, iconos, gráficos, tablas y fichas, como Miro y Canva, Plan 24) y un texto elegido lleva **la misma
barra encima que las Formas**, también mientras escribes. Y su botón «Grupo» (Plan 8,
como la «Sección» de Canva): una **zona con nombre y color que se lleva lo de dentro** (es el
marco de Excalidraw): «Agrupar» encima de lo elegido y Ctrl+G, 9 colores claros, **crece
solo**, se **pliega** en una barra, borrarlo borra lo de dentro, y una **lista de grupos**
junto al zoom; plegado es una **carpeta** que se estira (doble clic la abre). Y su botón
«Láser», debajo de Selección: un **puntero láser** que deja una estela que se borra sola, con
su panel (color, grosor, cuánto dura o «mientras mantengas pulsado») y el atajo de **mantener
la L**. Y abajo, junto al zoom, el botón **«Apuntes»** (Plan 10, como las «Notas» de Canva): un
**panel a la izquierda** con las notas de la pizarra, que no se ven en ella, **con formato**
(títulos, negrita…, color, listas y **tareas** que se tachan al marcarlas), hasta **5.000
caracteres**, guardadas aparte del dibujo (hoy generales; preparadas para ir por página). Y
debajo de «Adjuntar», el botón **«Redes sociales»** (Plan 11, como Poppy): se pega el enlace de
una **publicación de Instagram, TikTok, X o YouTube** (vídeo, reel, carrusel, foto o tuit) y
sale una **ficha «como en su red»** con su portada; al darle al ▶, su **reproductor oficial**
encima, en la pizarra. Gratis y sin Apify; también pegando el enlace con Ctrl+V. Y en todo el
lienzo, **fondo de puntitos** como Canva y **rayas azules de alineación** como Miro al mover
o estirar, **girar con imán** como Canva (se pega al quedar recto, de lado o en diagonal, con
los grados junto al ratón y una cruz azul), y el **zoom como Canva y AI Studio**: del 1 % al 500 %, la rueda multiplica y, con
miles de cosas a la vista, lo diminuto se pinta en sencillo y se redibuja por turnos (sin
parones). Y cada pizarra tiene **páginas, como Canva**: una franja abajo del todo (opción B,
dos filas) con las miniaturas, el «+», el zoom, deshacer y «1 de 3»; cada página con su dibujo,
su zoom y su deshacer, guardada aparte en Supabase (`wb_paginas`), y su menú «⋯» (título,
copiar y pegar también a otra pizarra, duplicar, eliminar con «Deshacer», bloquear, descargar
y el enlace). Y junto al zoom de la franja, traídos de AI Studio: el **minimapa** (la página en
pequeño con un recuadro de lo que se ve: pinchar, arrastrar y la rueda) y **«Encajar todo»**
(lo que ya hacía Mayús+1, que además dejaba vacía la mitad de arriba: arreglado). Y el **Plan
13** (piezas para tableros profesionales, elegidas sobre maqueta): un **«+»** al final de la
barra con «Más elementos» (**Tabla** con «Modo datos», **Gráfico** de 6 tipos e **Iconos**
Phosphor: ~1.400 en 6 grosores, buscables en español), **6 formas de silueta** en «Formas»
(píldora, paralelogramo, cilindro, documento, trapecio, flecha de proceso: con texto dentro),
**«Alinear y repartir»** junto a «Agrupar», **foto dentro de una forma** (hueco «Suelta aquí tu
foto», recortada con su silueta), **tamaño por palabra** y **«Estilo»** en el ☰ (Plan 20; antes «Tema de colores»: los 8
temas, **Nico** con sus letras Archivo y los **tuyos**, guardados en la base de datos; en todas
las páginas, y lo nuevo sale con él). Y **sin el panel de estilo de Excalidraw** en el ordenador
(2026-09-29, maqueta A): cada cosa elegida lleva su barra encima (también un trazo a mano,
una imagen y una ficha) y una mezcla, su barrita (Relleno, Borde, Agrupar, Alinear, candado,
«⋯»); y desde el **Plan 21** (2026-09-30) tampoco en el MÓVIL: allí la MISMA barra va ABAJO, en el
sitio de la de herramientas (opción B), con sus ventanitas como hojas y los «+» también. Y nada
«a mano»: las **flechas y líneas, rectas** (también las de antes, al abrir), sin «Explorar
bibliotecas», y lo **pegado de Excel o Sheets** sale como gráfico (preguntando el tipo) o tabla de
la Pizarra, nunca el gráfico a mano de Excalidraw. Y desde el **Plan 22** (2026-10-01) un **PDF
adjunto se LEE en la pizarra**, con todas sus páginas: encima de su ficha (A) o en un panel a la
derecha (C), y se pasa de uno a otro sin perder la página. Y todo **coherente** (Plan 15, 2026-09-29): lo que hace lo mismo se ve y
funciona igual en todas partes (Tamaño, Letra, Formato, colores, interruptores, casillas, menús
«⋯», Escape), con las piezas de `components/comunes/`. Y el **MCP de la Pizarra**
(Plan 14, el objetivo de fondo): Claude Code y Codex montan tableros PIEZA A PIEZA
(las 18 formas con texto y foto dentro, textos con formato y tamaño por palabra, notas, flechas
enganchadas, grupos, páginas, diagramas Mermaid y, desde el **Plan 18** (2026-09-30), iconos,
gráficos, tablas, imágenes de un archivo o una dirección web y el tema de colores; aún no
vídeos, audios, documentos ni redes) mientras el usuario lo ve; y desde el **Plan 19**
(2026-09-30) monta tableros ENTEROS con **plantillas** (las 5 de Nico: el Cerebro, las Fases,
la Serpiente, el Duelo y la Cadena, con cualquier estilo desde el Plan 20): la IA da el contenido y
la Pizarra coloca cada pieza, medida, en un paso de deshacer; y **bloques** sueltos (cifra,
etiqueta, caja, remate, pasos, embudo, calendario…); quien dibuja es la
PESTAÑA abierta, con las funciones de siempre, y lo guarda por el camino de siempre (sin
choques); si no está abierta, el MCP la abre. Y la **paleta de colores** (Plan 26, 2026-10-06; Plan 27, 2026-10-06: la
MISMA en TODOS los sitios con colores, sin excepciones: el estuche, todas las barras, Resaltado, el color de un grupo,
el Láser, los Apuntes, el «Fondo del lienzo» del ☰ y los círculos del editor de «Estilo»): filas **«Fijos»** (los de
siempre del sitio − los que quitas + los que fijas, hasta 12) y **«Recientes»**, y «Otro color…» ABAJO del todo; al
pasar el ratón (o tocar) por un color sale su **etiqueta**: nombre, código (un clic lo copia y dice «Copiado», también en
`http://100.79.70.74:3000`; sin botón de copiar aparte), papelera roja o chincheta. Lo fijado se guarda en la base de
datos (`wb_colores`): una lista por lápiz (bolígrafo, rotulador, subrayador), una `comun` para casi todo y una `palidos`
para los colores claros (resaltado, grupos, fondo del lienzo), y se ve igual en el PC, la tablet y el móvil. El detalle
y lo verificado, en `.claude/memory/project_status.md`. **Un mapa inventado es peor
que no tener mapa**: lo que aún no existe no se describe aquí.

---

## Qué es

Una **pizarra infinita en el navegador** —tipo Excalidraw o Miro— **con IA encima**. La idea
no es «un lienzo que además genera diagramas», sino la vuelta: **el usuario mete material que
YA tiene y sale organizado visualmente.**

Casos de uso que definen el producto (dichos por Alejandro el 2026-09-06):

| # | Entra | Sale |
|---|---|---|
| 1 | Un resumen de texto (p. ej. la fotosíntesis) | Diagrama con sus ramas, cajas y flechas |
| 2 | Una captura de pantalla del Miro de otra persona | La ESTRUCTURA replicada en el lienzo |
| 3 | Una petición por chat, con el lienzo delante | Elementos nuevos sobre lo que ya hay |
| 4 | — | Poder enchufar Claude, OpenAI u otras IA |

**Es una WEB, no una app de escritorio.** Da igual que el cliente entre desde Mac, Windows o
un móvil: se sirve por navegador. *(Esto se dice explícitamente porque el proyecto nació
mirando `sfmap`, que es justo lo contrario — ver `.claude/memory/base-excalidraw.md`.)*

**El objetivo declarado es un SaaS**, pero **hoy NO se construye nada de SaaS**: ni pagos, ni
planes, ni registro. Primero que funcione y guste. Todo lo demás, después.

---

## 🔒 Golden Rules — NEVER Break

> Reglas innegociables para CUALQUIER sesión que toque este repo. Las **de comportamiento**
> están en el CLAUDE.md universal — ver la cabecera. Aquí solo lo de Pizarra.
>
> ⚠️ **Los números NO se renumeran nunca.** Son identificadores estables: en cuanto haya
> código, la memoria y los comentarios dirán «Golden Rule #N». Si una regla muere, su número
> se queda con un hueco.

### La base (Excalidraw)

1. **Antes de tocar el código de Excalidraw por dentro, probar por fuera.** Por fuera = sus
   props (`UIOptions`, `onPointerDown`, `langCode`…), sus componentes (`MainMenu`…), su CSS
   y código nuestro alrededor (como `useMoverTablero.ts`). Por dentro = cambiar Excalidraw.
   **Desde el 2026-09-27 «por dentro» tiene un sitio: `vendor/excalidraw/`**, nuestra copia
   del código de la 0.18.1 (se hizo para el texto con formato, Plan 4). Se edita ahí, se
   compila con `npm run excalidraw:construir` y el `dist/` resultante va al repo; un script
   lo pone encima del paquete de npm en cada `npm install` y `npm run dev`. Cada cambio va
   marcado `// PIZARRA:` y listado en [`vendor/excalidraw/PIZARRA.md`](vendor/excalidraw/PIZARRA.md).
   **Nunca editar `node_modules` a mano** (se pierde en silencio) ni el `dist/` (lo borra la
   siguiente compilación). Por fuera sigue siendo lo preferido cuando basta: menos código
   nuestro dentro de Excalidraw es menos que revisar.

2. **Nunca reescribir lo que ya está resuelto.** La colocación de un diagrama (dónde va cada
   caja, cómo se rutean las flechas, cuánto mide un texto) **ya la resuelven paquetes
   OFICIALES de Excalidraw**: `@excalidraw/mermaid-to-excalidraw` y
   `convertToExcalidrawElements()`. El repo `sfmap` llamaba a eso «el compilador» y estimaba
   **meses** para rehacerlo. Es un `npm install`. Antes de construir una pieza, comprobar que
   no exista ya.

3. **El documento se re-emite ENTERO y los campos desconocidos SOBREVIVEN.** Al guardar un
   lienzo nunca se decodifica a una struct cerrada y se vuelve a serializar: eso borra en
   silencio cualquier campo que nuestra versión todavía no conozca (`customData`, capas
   futuras, datos de otra versión del cliente). Se conserva el JSON crudo y se re-emite.
   *(Lección heredada de `sfmap`, donde exactamente así se vació una capa entera.)*

6. **Excalidraw está CONGELADO en la 0.18.1 exacta. No se actualiza.** Decisión de
   Alejandro del 2026-09-26: la Pizarra se lleva por su cuenta, sin traer cambios de
   Excalidraw. En `package.json` va `"0.18.1"` sin `^` a propósito; no se le vuelve a poner.
   Consecuencia asumida: tampoco llegan sus arreglos ni novedades — lo que se quiera de ellos
   (p. ej. el ajuste de la rueda, que su versión de prueba ya traía) se programa aquí.
   **Desde el 2026-09-27 hay copia propia (`vendor/excalidraw/`): actualizar desde npm ya no
   es solo «cambiar un número», BORRARÍA todo el texto con formato.** Excalidraw solo desde
   `vendor/`. Si Alejandro pidiera actualizar: traer la versión nueva a `vendor/`, volver a
   aplicar cada cambio de `PIZARRA.md` y repetir TODAS las pruebas de «Cómo se prueba».

### Datos / BD

4. **Toda tabla de este proyecto empieza por `wb_`** (`wb_boards`, `wb_folders`…) mientras
   comparta base de datos con AI Studio. No es cosmética: es lo que hace que separarla algún
   día sea *exportar las `wb_*` y cambiar dos variables de entorno* en vez de desenredar
   tabla por tabla. En la BD de AI Studio ya existen `canvases`, `folders` y `projects`.

5. **Ojo al disparador de `auth.users` si algún día se abre el registro.** En la BD de AI
   Studio, `on_auth_user_created` → `handle_new_user()` crea automáticamente una fila en
   `profiles` **y un monedero en `wallets`** por cada alta. Verificado el 2026-09-06: el
   monedero nace con **balance 0**, así que no hay fuga de dinero — pero cada usuario de
   Pizarra ensuciaría las métricas de AI Studio. **Abrir el registro y compartir BD son
   incompatibles: cuando llegue lo primero, toca separar.**

7. **La Pizarra no depende de NADA de AI Studio** (decisión de Alejandro del 2026-09-26:
   comparten el proyecto de Supabase para no pagar más, pero se tiene que poder separar
   «sin complicaciones»). En concreto:
   - Ni tablas, ni funciones, ni disparadores, ni espacios de archivos de AI Studio. Nada de
     reaprovechar sus `folders`, `profiles`, `wallets` ni sus buckets `results`/`uploads`.
   - Ninguna clave foránea hacia una tabla que no empiece por `wb_`.
   - Las imágenes van al espacio propio **`wb-archivos`**.
   - **Todo acceso a Supabase pasa por `lib/pizarras.ts`**, que tiene un guardia: solo
     acepta tablas `wb_` y el espacio `wb-archivos`. Ningún otro archivo crea clientes de
     Supabase. Así, auditar o separar es mirar UN archivo.
   - El navegador nunca habla con Supabase: habla con el servidor de la Pizarra.
   ⚠️ La clave de servidor que usa la Pizarra es la de AI Studio y **lo puede todo** en su
   base de datos: lo único que protege a AI Studio es este guardia. Cómo separar, paso a
   paso: [`docs/separar-de-ai-studio.md`](docs/separar-de-ai-studio.md).

8. **Para LISTAR pizarras nunca se pide `documento`.** Solo las columnas ligeras (id,
   nombre, carpeta, favorita, fechas). El documento entero se pide al ABRIR una. Medido en
   `sfmap`: pedir los documentos para listar 129 páginas eran **31,92 MB y 8 s**; sin ellos,
   **0,02 MB y 0,56 s**.

9. *(Hueco: regla retirada el 2026-10-06; los números no se renumeran.)*

---

## 📓 Auto-Blindaje — lecciones que se pagaron caras

> El **historial completo** de incidentes, con su diagnóstico y sus mediciones, vive en
> **[`docs/auto-blindaje.md`](docs/auto-blindaje.md)**. Aquí arriba solo suben las lecciones
> que valgan para CUALQUIER tarea de este repo.
>
> El historial de **AUDITORÍAS** —qué zona se ha revisado ya, con qué método, qué se dejó
> fuera— está en **[`docs/auditorias.md`](docs/auditorias.md)**. Léelo antes de proponer una
> auditoría nueva.
>
> **Y al arreglar un bug que valga la pena no repetir: añade su fila ALLÍ**, no aquí.
> La columna que importa es **«Qué se pensaba» vs «Realidad»**: casi siempre el bug no está
> en el código sino en una creencia falsa sobre cómo funcionaba algo.

Lo que vale para cualquier tarea de este repo (el caso completo, en el historial):

- **Si algo se decide «al moverse», un clic también se mueve**: hace falta umbral.
- **Bloquear el guardado no aísla una prueba**: la red de seguridad rescata lo pendiente.
  Se prueba en una pizarra de pruebas.
- **Un 409 no siempre es otra pestaña**: el mismo guardado puede llegar dos veces. La
  comprobación de versión tiene que reconocer «esto ya lo tengo».
- **Lo que se enchufa en la interfaz de Excalidraw se mide también a 375 px**: en el móvil
  sus piezas cambian de sitio y de tamaño.
- **Toda propiedad NUEVA de un elemento se prueba también DESHACIENDO**, empezando por un
  elemento que no la tenía: Excalidraw no quitaba al deshacer una propiedad que antes no
  existía (arreglado de raíz en `change.ts`). Para cambiar elementos desde fuera con su
  propio paso de deshacer: `api.pizarraReemplazarConHistorial` (guarda como las acciones de
  Excalidraw, sin el filtro que `updateScene` aplica a lo que va «por delante» de su foto).

- **Cambiar el ESTILO de una forma por fuera (`mutateElement`) no cambia cómo se VE** si no
  cambia también su tamaño: Excalidraw guarda el dibujo de cada forma y solo lo rehace con el
  ancho, el alto o los puntos. Pasar el tamaño aunque sea el mismo. Y probarlo con el repintado
  en marcha: en una pestaña oculta no se pinta mientras se arrastra y el fallo no sale.

- **Una propiedad nueva de una pieza la ven TODOS sus tipos y todos sus botones.** Al añadir
  algo (varias líneas, bordes por casilla…), repasar la matriz: cada tipo, cada ventanita,
  varias elegidas, girada, deshacer y lo tecleado sin salir de la casilla. Y si es grande, un
  revisor aparte antes de entregar (2026-09-29: encontró 11 fallos de este tipo).

- **Lo que se pinta en HTML ENCIMA de la pizarra y es del tablero (no un botón) se encoge
  con el zoom**: el lienzo lo hace solo, el HTML no. Los nombres de los grupos medían 14 px en
  pantalla con cualquier zoom y, al alejar, se pisaban (2026-09-30). Los botones y las barras,
  en cambio, se quedan de su tamaño, como en Miro y Canva.

*(Lo genérico —compilar ≠ funcionar, el lint con ruido, las pestañas ocultas— está en el
CLAUDE.md universal.)*

---

## Stack (Golden Path — no se discute)

Confirmado por Alejandro el 2026-09-06. Las versiones están **calcadas de AI Studio** a
propósito: dos proyectos con el mismo stack significa que lo aprendido en uno sirve en el otro.

| Capa | Tecnología | Versión |
|------|------------|---------|
| Frontend/Backend | Next.js (App Router, Turbopack) | **16.3.4** |
| UI | React + React DOM | **19.2.8** |
| Lenguaje | TypeScript | 5.x |
| Estilos | Tailwind CSS | 4.x |
| Lienzo | `@excalidraw/excalidraw` (MIT) — **copia propia en `vendor/excalidraw/`** puesta encima del paquete de npm (Golden Rules #1 y #6) | **0.18.1, congelada** |
| Texto con formato | TipTap (MIT, sobre ProseMirror), dentro de la copia de Excalidraw, y en los «Apuntes» (con `@tiptap/extension-list` y `@tiptap/extensions`, de la misma versión) | **3.31.3** exacta |
| BD y archivos | Supabase — **el proyecto de AI Studio**, tablas `wb_` y espacio `wb-archivos` (Golden Rule #7) | `@supabase/supabase-js` 2.x |
| Portada de los PDF adjuntos | pdf.js (`pdfjs-dist`, Apache-2.0), **servido desde `public/pdfjs`** y cargado solo cuando llega un PDF (`components/adjuntar/leer.ts`) | **6.3.289** exacta |
| Iconos de «Más elementos» (Plan 13) | Phosphor (`@phosphor-icons/core`, MIT, `devDependencies`), **servido desde `public/iconos`** (`scripts/preparar-iconos.mjs`: un JSON por grosor, ~600 KB, sin la categoría de marcas). Aviso de licencia en `/creditos` y `THIRD-PARTY-NOTICES.md` | **2.1.1** exacta |
| Validación | Zod | 4.x |
| IA de «Pasar a texto» | Gemini **3.1 Flash-Lite** por su API REST, **solo desde el servidor** (`lib/escritura.ts`), clave `GEMINI_API_KEY` en `.env.local` | `gemini-3.1-flash-lite` (cambiable con `GEMINI_MODEL`) |
| Guardado | Automático, 1 s después del último cambio, vía el servidor de la Pizarra | — |
| Login | **Ninguno todavía.** Llega DESPUÉS de separar de AI Studio (Golden Rule #5) | — |
| Despliegue | Sin decidir. En local, en **`http://100.79.70.74:3000`** en el PC, el iPhone y la tablet (desde el 2026-10-06, por **Tailscale**: ver «Tailscale» abajo). Es el ÚNICO enlace (Alejandro, 2026-10-06: «a partir de ahora accede a través del enlace…»): `localhost:3000` y `127.0.0.1:3000` llevan solos a él (`proxy.ts`, 307) y `pizarra.localhost:3000` (AU-8) ya no se usa ni se anuncia: queda solo como SALIDA DE EMERGENCIA si Tailscale falla. `next dev -H 0.0.0.0` + `PIZARRA_RED` en `.env.local`: sigue siendo SOLO tu ordenador y esa dirección, porque `proxy.ts` da 403 a cualquier otro anfitrión (AU-3/AU-4) | — |
| Pagos | **Ninguno.** Fuera de alcance | — |

**Previsto pero NO instalado** (se instala cuando toque su fase, no antes):
`@supabase/ssr` (con el login). (`@excalidraw/mermaid-to-excalidraw` ya viene con Excalidraw: lo
usa el MCP para los diagramas Mermaid.)

### Supabase: lo que hay que saber

- **Migraciones en `db/migrations/`**, numeradas, con su `.deshacer.sql`. Se escriben en el
  repo y se aplican vía MCP de Supabase **solo si Alejandro lo pide**, con foto de AI Studio
  ANTES y DESPUÉS (tablas y filas, disparadores, funciones, reglas, espacios, avisos de
  seguridad). Así se hizo la 0001 el 2026-09-26: AI Studio quedó idéntico.
- **Los «Apuntes» viven en `wb_pizarras.notas`** (jsonb, migración 0003, aplicada el
  2026-09-28 con AI Studio idéntico antes y después): `{ version: 1, general, paginas? }`, un
  documento de TipTap. Van APARTE del documento (su ruta `…/notas`, su guardado): guardarlos
  **no mueve `actualizada_en`** (no son el dibujo, como renombrar) y el listado no los pide
  (regla #8). ⚠️ La sesión de las páginas trae su propia migración: **la suya es la 0004**.
- **Los colores fijos viven en `wb_colores`** (migración 0008, Plan 26): UNA fila por lista
  (`boligrafo`, `rotulador`, `subrayador`, `comun` y, desde el Plan 27, `palidos` —sin migración
  nueva: `lista` es texto libre—; `unique (lista, propietario)`). Se escribe con
  `update … where rev = N` (dos aparatos a la vez no se pisan; hasta 4 reintentos) y la operación se
  aplica en el SERVIDOR sobre lo último que hay (`lib/colores.ts`), no sobre lo que vio el navegador.
  Sin cuentas todavía, son los mismos para quien abra la Pizarra; con el login, `propietario`
  los separa (`lib/pizarras.ts` filtra en UN sitio). Lo «de siempre» de cada paleta NO está en la
  base de datos: sale del Estilo (components/temas/paletas.ts) y solo se guarda la diferencia.
- **Justo después de crear una tabla, la API de Supabase tarda unos segundos en verla**
  («Could not find the table … in the schema cache»). Una petición en ese momento falla; las
  siguientes no. No es un fallo del código: esperar y repetir.
- **Los archivos de Supabase no se borran desde SQL** (disparador `protect_delete`): con su
  herramienta de archivos. Y crear un espacio desde SQL SÍ se puede, mientras no se toque su
  configuración de ciclo de vida.
- **La clave vive en `.env.local`** (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`), copiada
  del `.env.local` de AI Studio sin mostrarla. Si AI Studio la cambia, hay que copiarla otra
  vez o la Pizarra deja de guardar (el aviso diría «Sin conexión»).
- **`wb-archivos` admite 500 MB por archivo y, además de imágenes, los tipos exactos de
  `lib/adjuntos.ts`** (migración 0002, aplicada el 2026-09-27 con AI Studio idéntico antes y
  después). 500 MB es también el tope de Supabase para TODO el proyecto (mirado en su panel,
  Settings → Storage): más no se puede sin cambiar la cuenta. Un tipo nuevo de adjunto = añadirlo
  a `lib/adjuntos.ts` Y a una migración nueva.
- **Los adjuntos se suben por TROZOS de 6 MB** (la subida «resumable» de Supabase, protocolo TUS,
  en `lib/pizarras.ts`). De una vez no se puede: Node corta a los 5 minutos
  (`requestTimeout`, que Next no cambia) y el archivo pasaría entero por la memoria. Medido el
  2026-09-27: 200 MB en ~2 min, 34 trozos, la memoria del servidor plana (470 → 495 MB).
  ⚠️ Vercel no deja pasar trozos de 6 MB: si algún día se publica ahí, esto no vale tal cual.
- **`GEMINI_API_KEY` (y `GEMINI_MODEL`) también viven en `.env.local`.** HOY es la clave de
  ViralFeed, de forma temporal (decisión de Alejandro; ver
  `.claude/memory/decision-pasar-a-texto.md`). Cambiarla = cambiar ESA línea y **reiniciar
  el servidor por el puerto**: `next dev` escribe «Reload env» pero la ruta sigue usando la
  clave vieja (medido, ver `docs/auto-blindaje.md`). Nunca pedirle la clave por el chat.

### Gotchas de esta versión de Next (respetar siempre)

- **`AGENTS.md` lo reescribe `next dev` solo.** No lo edites esperando que se quede.
- Next 16 tiene cambios que pueden no coincidir con lo que el modelo sabe: ante la duda, leer
  `node_modules/next/dist/docs/`.

### ⚠️ Las fuentes se sirven en LOCAL, y es a propósito

Por defecto Excalidraw pide sus fuentes a un **CDN externo (esm.run)**. Eso rompe el requisito
de que la pizarra sea privada. Por eso:

1. `scripts/copiar-fuentes.mjs` copia las fuentes a `public/fonts`, enganchado a `predev` y
   `prebuild` para que no se pueda olvidar. Incluye las **29 añadidas** (26 del Plan 4 y Archivo, Archivo Black y Courier Prime del Plan 19) (en
   `public/fonts/Pizarra/`, con negrita y cursiva donde existen: 84 archivos medidos).
2. `components/CargadorPizarra.tsx` pone `window.EXCALIDRAW_ASSET_PATH = "/"` **dentro del
   cargador de `dynamic`**, no en un import: los imports se izan y Excalidraw se cargaría
   antes de que la variable existiera.
3. **pdf.js, igual:** `scripts/copiar-pdfjs.mjs` (también en `predev` y `prebuild`) copia la
   librería, su «worker», `wasm/`, `cmaps/`, `standard_fonts/` e `iccs/` a `public/pdfjs`
   (ignorado por git y por el lint), y `leer.ts` la carga de ahí con
   `import(/* webpackIgnore: true */ "/pdfjs/pdf.min.mjs")`, con esas direcciones locales.

**Cómo se comprueba:** abrir la pizarra y contar las peticiones de red a dominios que no sean
`localhost`. **Tiene que salir cero** — también con el guardado: el navegador nunca habla con
Supabase, lo hace el servidor de la Pizarra (medido el 2026-09-26: 31 peticiones, 0 externas).
Y con «Pasar a texto»: el navegador manda la imagen a la Pizarra y es el SERVIDOR el que habla
con Google (medido el 2026-09-27: 150 peticiones, 0 externas). ⚠️ Eso sí: la imagen de lo
escrito SALE a Google. Por eso el interruptor viene apagado y la clave tiene que ser de pago.
Y con los adjuntos (vídeos, audios, PDF, subidas por trozos): 110 peticiones, 0 externas, y
pdf.js solo desde `/pdfjs` (medido el 2026-09-27).
Y con las publicaciones de las redes (Plan 11): la portada la baja el SERVIDOR y se guarda como
una imagen más; abrir una pizarra con 10 fichas, 54 peticiones y 0 externas (medido el
2026-09-28). ⚠️ La excepción, aceptada por Alejandro: **al darle al ▶, el navegador se conecta a
esa red** (su reproductor oficial). Hasta entonces, nada.
Y con los iconos (Plan 13): el índice y los trazos de cada grosor salen de `/iconos`; una
pizarra con fotos, iconos, gráfico y tabla y el panel de iconos abierto, 49 peticiones y 0
externas (medido el 2026-09-29). `scripts/preparar-iconos.mjs` va en `predev` y `prebuild`.

**Descartado y por qué** (el detalle, en `.claude/memory/base-excalidraw.md`):

- **`sfmap`** — app nativa de macOS en Swift, ~26.000 líneas sobre AppKit/CoreGraphics. No es
  web, no se convierte: se reescribe. Y le falta una pieza que vive en otro repositorio.
- **tldraw** — más parecido a Miro, pero la licencia comercial son **6.000 $/año**. Muro
  absurdo para un proyecto sin validar. Revisable si algún día hay ingresos.

---

## Arquitectura — mapa

```
app/
  layout.tsx        html/body a pantalla completa, sin scroll del navegador
  (panel)/          ⭐ «Mis pizarras»: la barra lateral común + las cuatro vistas
    layout.tsx        barra lateral + contenido (lee carpetas en el servidor)
    page.tsx          Inicio (/) · favoritas/ · plantillas/ (Plan 20) · carpetas/[id]/ · papelera/
    panel.css         TODO el aspecto del panel: tokens en blanco y negro (.panel)
  acciones.ts       Server Actions del panel (crear, renombrar, favorita, mover,
                    papelera, eliminar para siempre, carpetas). Validadas con Zod
  p/[id]/page.tsx   una pizarra. El SERVIDOR solo mira que exista y su nombre (el
                    título de la pestaña); sus páginas las pide el lienzo, sin caché
  p/[id]/not-found.tsx  «Esta pizarra no está» (no existe o está en la papelera)
  plantilla/[id]/page.tsx  (Plan 20) una de las 5 plantillas, SOLO PARA VER (moverse y zoom): la
                    pinta components/plantillas/VisorPlantilla.tsx con `viewModeEnabled` y lo de
                    public/plantillas/<id>.json. «← Plantillas» y «Usar esta plantilla»
                    (→ /plantillas?usar=<id>, que abre «Nueva pizarra» con ella elegida)
  not-found.tsx     «Esta página no existe» (sin esto, Next la da en inglés)
  creditos/         «Créditos» (Plan 13): lo de otros que usa la Pizarra y su licencia
                    (Phosphor lo pide; la enlaza el panel de iconos). Con creditos.css
  (panel)/carpetas/[id]/not-found.tsx  «Esta carpeta no está», dentro del panel
  api/pizarras/[id]/route.ts                    PUT guardar la de ANTES de las páginas (las
                    pestañas viejas; entra por el espejo). 409 otra pestaña, 404 papelera
  api/pizarras/[id]/paginas/route.ts            GET todas las páginas (con su dibujo; crea la
                    página 1 de una pizarra de antes y trae lo del código viejo) · POST
                    una nueva (vacía, duplicada o pegada; `copiarDe`: otra pizarra)
  api/pizarras/[id]/paginas/[pagina]/route.ts   GET una · PUT guardar (409 otra pestaña, 410
                    página borrada, 404 papelera; «ya lo tengo» = 200) · PATCH vista (sin
                    subir la versión), título, bloquear, posición o restaurar · DELETE
                    (borrado suave; la última no: 409). Origen y Zod (`esquemas.ts`)
  api/pizarras/[id]/imagenes/route.ts           POST subir una imagen
  api/pizarras/[id]/imagenes/[imagenId]/route.ts  GET leer una imagen
  api/pizarras/[id]/miniatura/route.ts          GET/POST/DELETE la miniatura de la tarjeta
  api/pizarras/[id]/escritura/route.ts          POST «Pasar a texto»: PNG → { esTexto, texto }.
                    Solo desde la propia Pizarra (Origin), PNG ≤ 1 MB, 20/min por
                    pizarra y 60 en total. ⚠️ Sin login: antes de publicar, saber quién llama
  api/pizarras/[id]/adjuntos/route.ts           POST empezar la subida de un adjunto
                    (`{ archivo, bytes }` → por dónde va). Origen, nombre, tipo (415),
                    500 MB (413) y pizarra viva (404)
  api/pizarras/[id]/adjuntos/[archivo]/route.ts  PATCH un trozo de 6 MB (`x-desde`; 409
                    si no iba por ahí, 410 si la subida ya no existe) · GET el archivo
                    por RANGOS (206/416), sin mirar la base de datos y aunque la
                    pizarra esté en la papelera (las copias apuntan a la original);
                    el Word, como descarga
  api/pizarras/[id]/notas/route.ts              PUT los «Apuntes» (`{ notas }`): origen (403),
                    id (404), ≤ 256 KB (413), JSON y forma (400), ≤ 5.000 caracteres
                    (413) y pizarra viva (404: en la papelera no se guardan)
  api/pizarras/[id]/publicaciones/route.ts      POST `{ enlace }` (Plan 11) → los datos de la
                    publicación y su PORTADA ya bajada. Origen (403), id (404), enlace de las
                    4 redes (400 con el motivo), 20/min por pizarra y 60 en total (429),
                    pizarra viva (404), no disponible (404), red caída (502)
  api/estilos/route.ts, api/estilos/[id]/route.ts  (Plan 20) los estilos «Tuyos»: GET lista,
                    POST crear, GET/PATCH/DELETE uno. Origen (403), tope 16 KB (413), forma
                    comprobada (`lib/estilos/filas.ts`), 502 si la base de datos falla. Y
                    api/mcp/estilos (con la llave del MCP): los de fábrica y los tuyos
  api/colores/route.ts, api/colores/[lista]/route.ts  (Plan 26) los COLORES FIJOS: GET las 4
                    listas (`{ listas: { <lista>: { rev, datos } } }`, sin caché) · PATCH
                    `{ op, color? }` (fijar, quitar o recuperar) sobre UNA lista. Origen (403)
                    al escribir, tope 2 KB (413), lista que no existe (404), op o color mal (400),
                    409 `tope` (12 fijados) u `ocupado` (4 reintentos), 502 si la base de datos falla
  globals.css       Tailwind + estilos propios DENTRO de la pizarra (menú, aviso,
                    botón «← Mis pizarras») + Excalidraw en blanco y negro
lib/
  pizarras.ts       ⭐ EL ÚNICO que habla con Supabase, con el guardia wb_ (regla #7)
  plantillas → components/plantillas/ (Plan 20): usePlantillaInicial.ts (la plantilla que se
                    monta sola al abrir una pizarra nueva, en la MISMA cola que el MCP:
                    components/mcp/cola.ts), CargadorVisor.tsx + VisorPlantilla.tsx + visor.css
                    (verla en solo lectura). public/plantillas/<id>.png (miniatura) y <id>.json
                    (lo dibujado, FIJO: si cambia el motor o el estilo Nico, se rehacen: montar
                    las 5 con `pizarra_plantilla` estilo «nico» en una pizarra de PRUEBAS, una por
                    página, y bajar `GET /api/pizarras/<id>/paginas` → `{ version, fondo,
                    elementos }` sin `pizarraMcp`; la miniatura, con `pizarra_ver` y PIL a 800 × 500)
  estilos/          (Plan 20, PURO, `npm run probar:estilos`) UN ESTILO = colores (el `Tema` de
                    siempre) + letras opcionales (títulos desde 36 y texto) + color de «lo
                    importante». modelo.ts: los 11 de fábrica (Pizarra, Nico y los 9 temas; desde 2026-10-02 también «Blanco y negro» y «Blanco, negro y grises»),
                    `estiloDePlantilla` (un estilo → el de lib/plantillas), `estiloPropio` (lo
                    del editor), `estiloDesdePizarra` («Guardar el estilo de esta pizarra»).
                    filas.ts: una fila de `wb_estilos` ↔ un estilo
  colores.ts        ⭐ PURO (sin imports, `npm run probar:colores`), Plan 26: los COLORES FIJOS. Las
                    5 listas (`boligrafo`, `rotulador`, `subrayador`, `comun` y, Plan 27, `palidos`; y
                    `familiaDe(lista)`: de qué familia son sus «Recientes», `palidos` o `comun`), cada una
                    `{ version: 1, fijados ≤ 12, quitados ≤ 64 }` con los campos desconocidos
                    conservados (Golden Rule #3); `aplicar` (fijar, quitar, recuperar: conjuntos
                    «tontos», sin saber la paleta de fábrica, que cambia con el Estilo: el navegador
                    avisa con `deSiempre` si el color es de los de siempre de ESA paleta; así quitar
                    uno fijado a mano no ensucia `quitados` y fijar uno de siempre quitado no gasta
                    uno de los 12), `fijosDe`
                    (los de siempre − quitados + fijados), `recientesDe`, `colorMarcado` (el aro
                    también en un color que solo «se ve igual») y `cambiarConReintentos` (escribir
                    con `rev`, con las funciones de la BD inyectadas para probar carreras sin BD)
  env.ts            variables del servidor (server-only)
  escritura.ts      «Pasar a texto»: la ÚNICA pieza que habla con Gemini (server-only).
                    Clave por cabecera, nunca en la dirección; AI Studio o Vertex
                    según la clave; respuesta con esquema y comprobada con Zod
  tipos-pizarra.ts  tipos compartidos servidor/lienzo, sin código de Supabase
  adjuntos.ts       ⭐ PURO (sin imports: se prueba con node) y compartido: qué se puede
                    adjuntar (el tipo lo decide la EXTENSIÓN, uno fijo por extensión),
                    500 MB, trozos de 6 MB, el nombre `adjunto-<uuid>.<ext>` y lo que
                    lleva cada ficha (`customData.pizarraAdjunto`, comprobado)
  apuntes.ts        PURO y compartido: la forma de los «Apuntes» (`Notas`: versión 1,
                    `general` y, cuando haya páginas, `paginas`), el límite de 5.000
                    caracteres y cómo se cuentan (`comoNotas` comprueba lo que llega)
  origen.ts         ¿la petición viene de la propia Pizarra? (cabecera Origin) y
                    `anfitrionPermitido` (solo tu ordenador: localhost, *.localhost,
                    127.0.0.1, ::1; AU-3, el truco del «DNS rebinding»)
  cuerpo.ts         leer el cuerpo de una petición con TOPE (se corta al pasarlo: 413;
                    AU-7). `TOPE_DOCUMENTO` 25 MB, `TOPE_ORDEN_MCP` 9,8 MB (Plan 18: con
                    imágenes; por debajo de los 10 MB que deja pasar el proxy de Next)
  imagenes.ts       PURO (Plan 18): `firmaValida` (¿los bytes son de ese tipo de imagen?, la
                    usa la ruta de subir imágenes) y `tipoDeImagen` (el tipo por los bytes:
                    lo usa el MCP)
  limpiar.ts        PURO: `sinCaracteresNulos` (Postgres no admite `\u0000`: AU-12)
  pestana.ts        la LLAVE DE PESTAÑA (AU-6): galleta `pizarra_pestana` firmada con
                    `PIZARRA_MCP_LLAVE` (Web Crypto, sin guardar nada). Sin ella, el canal
                    del MCP y su respuesta dan 403
  publicaciones.ts  ⭐ PURO (`npm run probar:publicaciones`), Plan 11: reconocer el enlace
                    de una publicación (formas copiadas de AI Studio, sin depender de él),
                    lo que lleva cada ficha (`customData.pizarraPublicacion`, comprobado),
                    el reproductor oficial (hecho SOLO con red + id), el token de X, los
                    dominios de portadas permitidos, leer la página de Instagram y medir
                    una imagen por sus bytes
  redes.ts          «Redes sociales» (server-only): la ÚNICA pieza que habla con Instagram,
                    TikTok, X y YouTube. Gratis y sin sesión; Instagram con el módulo
                    `https` de Node (con `fetch` contesta su página de login: ver
                    docs/auto-blindaje.md); portadas solo de sus dominios, ≤ 5 MB, 8 s
  paginas.ts        PURO (`npm run probar:paginas`): el orden entre dos páginas, mover,
                    la vecina al quitar, ids repetibles (`uuidDe`, para «Recuperada»),
                    qué imágenes y adjuntos usa una página y el nombre del PNG
  carpetas.ts       PURO y sin imports (`npm run probar:carpetas`), Plan 28: el ÁRBOL de carpetas.
                    `construirArbol` / `carpetasEnOrden` (hermanas por nombre con tildes; una carpeta con
                    un padre que no existe o metida en un ciclo va a la raíz y NO se pierde),
                    `ancestros`, `descendientes`, `profundidad`, `alturaSubarbol`, `MAX_NIVELES` = 5 y
                    `motivoNoPuedeColgar` (nunca dentro de sí misma ni de una hija suya; el tope cuenta
                    TODO lo que cuelga de la que se mueve). Lo usan el servidor (crear y mover) y la
                    barra lateral (apagar opciones con su motivo). La base de datos solo impide
                    «dentro de sí misma»: sin disparadores (regla #7), lo demás lo impide esto
  fechas.ts         «Editada hoy / ayer / hace 3 días» y buscar sin tildes
proxy.ts            (la «middleware» de Next 16) en TODAS las peticiones: 403 si el
                    anfitrión no es tu ordenador (AU-3); las páginas pedidas a localhost /
                    127.0.0.1 van a `pizarra.localhost` (307, AU-8); y a cada página, su
                    llave de pestaña (`lib/pestana.ts`)
components/
  panel/            las piezas del panel: BarraLateral, VistaPizarras (cabecera,
                    orden, tarjetas/lista, vacíos), ElementoPizarra (tarjeta o fila
                    con su menú «⋯»), Desplegable, CampoNombre (Enter/Escape/salir
                    en UN sitio), Proveedor (avisos de confirmar y de error, y la
                    barra lateral plegable del móvil), usePreferencia
                    (tarjetas/lista y orden, en localStorage)
  BotonMisPizarras.tsx  «← Mis pizarras» + nombre, junto al menú de Excalidraw.
                    Posición y alto MEDIDOS en el botón del menú (con setTimeout,
                    no rAF). En el móvil (Plan 12) la fila del menú sube ARRIBA
                    (globals.css): allí solo «←» y el punto del guardado (su texto,
                    debajo de la fila, si algo va mal), y la fila le deja su hueco
                    (`--pizarra-volver-ancho`). Mira la CLASE `excalidraw--mobile`
  CargadorPizarra.tsx  trae el lienzo con dynamic(ssr:false) y pone
                    EXCALIDRAW_ASSET_PATH antes — Excalidraw NO renderiza en servidor
  Pizarra.tsx       ⭐ EL SITIO DONDE SE PERSONALIZA. Envuelve <Excalidraw/>;
                    langCode, tema inicial y los UIOptions comentados viven aquí.
                    En `npm run dev` expone la pizarra como `window.__pizarra`
                    y `window.__pizarraHerramientas` (exportToSvg, exportToBlob,
                    convertToExcalidrawElements, serializeAsJSON), para MEDIR
                    desde la consola; en producción no existen
  paginas/          ⭐ LAS PÁGINAS (2026-09-28, como Canva; maqueta B). UN Excalidraw para
                    todas: al cambiar se cambia la escena (vendor `pizarraCambiarPagina`,
                    con el deshacer de cada una aparte); nunca se vuelve a montar
    guardado.ts       guardar solo, POR PÁGINAS: 1 s tras el último cambio, una cola, cada
                      página su versión; al dejar una, su FOTO en ese instante; imágenes
                      antes que el documento; copia en el navegador por página
                      (`pizarra:copia:<pizarra>:<página>`); al cerrar, `keepalive` (60 KB);
                      la miniatura del panel, SIEMPRE de la primera página
    usePaginas.ts     la lista, la actual (`?pagina=`), `irA` (termina lo que esté a medias,
                      avisa, fotografía y cambia) y todo el menú «⋯»
    FranjaPaginas.tsx la franja de abajo (dos filas; en el móvil, una): miniaturas, «+»,
                      arrastrar para ordenar, zoom y deshacer (las acciones de Excalidraw),
                      el minimapa y «Encajar todo» (junto al zoom, como AI Studio),
                      «1 de 3», «Páginas» (`pizarra-franja-paginas`) y los avisos
    MenuPagina.tsx    el menú «⋯» (título ahí mismo; sin «Ocultar» ni «Notas»)
    PreguntaCopia.tsx «¿Con cuál te quedas?» (AU-41, opción B): al abrir, si lo hecho en
                      esta pestaña va por detrás de lo que guardó otra. La MISMA para una
                      página y para los Apuntes (cambian las palabras)
    imagenesPendientes.ts  las imágenes aún sin subir, en IndexedDB (`pizarra-imagenes`):
                      al volver se suben solas (AU-13)
    useMiniaturas.ts  cada página dibujada de verdad y en pequeño (`exportToCanvas`)
    eventos.ts        el aviso de «cambio de página» y la época: lo que trabaja por detrás
                      (pasar a texto, adjuntar, unir formas, el letrerito) suelta lo suyo
    imagenes.ts       las imágenes de cada página, pedidas una vez al servidor
    paginas.css       sus estilos, en claro y en oscuro (está FUERA de Excalidraw)
  chivato/          el CHIVATO de los clics (Plan 24, 2026-10-06, SOLO `npm run dev`; se quita
                    borrando la carpeta y su `useEffect` de Pizarra.tsx): `chivato.ts` apunta, de cada
                    pulsar → soltar sobre el lienzo o una miniatura de la franja que NO cambia nada,
                    qué había bajo el dedo y en qué estado estaba la pizarra. Sale en la terminal del
                    servidor como `[browser] [chivato] {…}` (Next 16 reenvía los `console.warn`; el
                    iPhone y la tablet también) y en `.next/dev/logs/next-development.log`. Franja:
                    todo clic que no cambia de página; lienzo: solo con algo raro al pulsar
                    (`cursorButton` «down», un gesto a medias, lápiz…) o, con
                    `localStorage.chivato = "todo"`, todos. Tope: 5 por segundo y 300 por sesión;
                    lo último, en `window.__chivato`
  IndicadorGuardado.tsx  el aviso «Guardado» de arriba a la derecha (data-estado)
  useMoverTablero.ts  la MANO con el ratón, como Miro y Canva (2026-09-28; antes,
                    como AI Studio, el izquierdo en vacío movía el tablero): el
                    izquierdo en un hueco es el RECUADRO de Excalidraw; mueven el
                    tablero el derecho (cualquier herramienta) y Control +
                    izquierdo (con la flecha), pinches donde pinches, y la rueda
                    pulsada (de Excalidraw). Control + clic sin mover sigue siendo
                    de Excalidraw; en una palabra con enlace lo abre este archivo,
                    al soltar. Izquierdo encima de algo BLOQUEADO: nada (para
                    Excalidraw ahí está «vacío»; se pregunta a `pizarraBloqueadoEn`)
  useRuedaRaton.ts  qué hace la rueda: «desplazar» (defecto) o «zoom» (como
                    Miro, relanzando el giro con Ctrl). Guardado en localStorage
  useClicBloqueado.ts  un CLIC (menos de 4 px) en algo bloqueado lo elige, para
                    desbloquearlo con el candado de la barra de encima. Un arrastre
                    no: ese no hace nada (`useMoverTablero`), y dentro de Excalidraw
                    no se distingue de un clic. Ni el teclado (vendor:
                    `element/pizarraBloqueo.ts`, `actions/manager.tsx`) ni los lados
                    (`element/resizeTest.ts`) lo cambian. El mismo clic, en un HUECO
                    de un grupo, lo elige; en la barra de uno plegado, lo despliega
                    (`pizarraElegirGrupoEn`, Plan 8)
  MenuPrincipal.tsx el menú de las tres rayas: las opciones de fábrica de
                    Excalidraw (copiadas, un <MainMenu> propio las sustituye),
                    SIN sus enlaces a Excalidraw (GitHub, redes, Discord) +
                    el selector «Rueda del ratón», calcado a sus filas
  BarraHerramientas.tsx  ⭐ LA BARRA DE HERRAMIENTAS, la única desde el Plan 12 (la de
                    Excalidraw se esconde con CSS). Cambia de herramienta con su
                    `setActiveTool` y marca la elegida leyendo `activeTool` (también con
                    los atajos). Sin números; el nombre sale al pasar el RATÓN. Dónde va
                    lo pone el CSS (bloque «La barra de herramientas» de globals.css):
                    centrada a la izquierda, compacta o deslizando si no cabe; el JS solo
                    mira si es móvil (clase `excalidraw--mobile`) y entonces va ABAJO en
                    horizontal (`data-orientacion`), con «Bloquear» el último, y pliega el
                    panel de la herramienta al tocar la pizarra (`data-plegada`; desde el
                    Plan 25 también en el ordenador, solo con Láser, Dibujo y Borrador).
                    Avisa a
                    Apuntes y minimapa (`barraSitio.ts`). «Dibujo» abre el estuche,
                    «Formas», la cuadrícula (components/formas/), «Flecha», su panel
                    (components/flechas/), «Adjuntar», el suyo (components/adjuntar/) y
                    «Borrador», el suyo (components/borrador/, Plan 17). Sin «Notas»
                    desde el Plan 17. «Grupo», el último (Plan 8), pone la
                    herramienta del marco de Excalidraw (components/grupos/).
                    Sin botón «Línea» (opción A de Alejandro)
  EstucheDibujo.tsx el estuche de «Dibujo» (aprobado sobre maqueta): Muestra, 3 lápices
                    (bolígrafo, rotulador, subrayador) cada uno con su color, grosor y
                    opacidad, todo a la vista, y los interruptores «Formas perfectas»
                    y «Pasar a texto» (este, solo con bolígrafo y rotulador; apagado
                    de fábrica). Encendido, enseña «Como lo escribo» / «A mi gusto»
                    (con «A mi gusto», las listas Letra y Tamaño, las mismas del
                    panel) y «Saldría: hola» dibujado por Excalidraw en un lienzo
                    (`exportToCanvas`; en SVG salía un error rojo en `npm run dev`). Lo de DENTRO
                    de un interruptor no lo apaga: solo se pulsa su cabeza. Todo
                    recordado en localStorage (`pizarra-lapices`). Dice a Excalidraw
                    qué lápiz hay (`setPizarraLapiz`, de vendor/) y esconde su panel
                    mientras está abierto. Se esconde mientras pintas (a prueba: si a
                    Alejandro no le gusta, se quita). Escape vuelve a Selección
  formasPerfectas/  ⭐ los garabatos que se vuelven formas (Plan 5). Solo con el estuche:
    reconocer.ts      PURO (sin imports ni `enum`, se prueba con node): puntos → recta,
                      flecha, tic, punta, rectángulo, elipse, rombo, triángulo, estrella
                      o corazón, o `null` si duda. Umbrales contra letras escritas
    useFormasPerfectas.ts  el gesto: quieto 0,5 s sin soltar → vista previa → al soltar
                      se cambia, en SU paso de deshacer (`pizarraReemplazarConHistorial`),
                      después de que Excalidraw cierre el trazo. Recuerda el trazo
                      anterior 3 s para la flecha de dos trazos y la cruz
    construir.ts      forma → piezas de Excalidraw (`convertToExcalidrawElements`), con
                      el estilo del TRAZO, limpias; flechas de grosor ≤ 8 y enganchadas
    subrayado.ts      `subrayar` (Plan 23; antes `subrayarTextos`): qué piezas toca el subrayador y
                      de qué color. Textos (`getPizarraSubrayadoTexto`), tablas y gráficos
                      (`getPizarraSubrayadoPieza`) y nombres de grupo
                      (`api.pizarraTramoDeNombreGrupo`): devuelve copias nuevas con su resaltado,
                      listas para guardar en UN paso de deshacer. Sin depender de «Formas perfectas»
  pasarATexto/      ⭐ lo escrito a mano → texto (Plan 5, fase 2). En Pizarra.tsx, NO en
                    el estuche: escribir y pulsar Escape no pierde la lectura
    usePasarATexto.ts  el recolector: trazos del bolígrafo/rotulador → 1 s después de
                      soltar, agrupados por cercanía → imagen en negro sobre blanco →
                      servidor → un texto en su sitio, en UN paso de deshacer. Si se
                      sigue escribiendo al lado mientras se lee, se vuelve a leer todo.
                      «Como lo escribo»: Excalifont y la altura de lo escrito; «A mi
                      gusto»: la letra y el tamaño elegidos (se miran AL CONVERTIR)
    interruptor.ts    lo elegido en el estuche (encendido, modo, letra, tamaño), al
                      alcance del recolector
    AvisoLeyendo.tsx  «Leyendo…» debajo de lo escrito, dentro de Excalidraw
  iconosBarra.tsx   sus iconos: 5 de Excalidraw (MIT) y 6 REDIBUJADOS (Selección,
                    Formas, Notas, Texto, Adjuntar, Grupo) — parecidos a los de Canva y
                    AI Studio pero NO copias, a propósito (licencias)
  flechas/          ⭐ el botón «Flecha», como Formas (2026-09-27, sobre maqueta: 1 B panel,
                    2 C un clic = flecha normal, 3 A barra encima completa, 4 A cinco
                    puntas; y la Línea DENTRO, opción A). Solo en el ordenador:
    catalogo.ts       Línea, Recta, Curva y En codo (tipo de Excalidraw y con o sin punta),
                      los 3 tipos de la barra y las 5 puntas (sin, flecha, triángulo,
                      punto, raya)
    eleccion.ts       la elegida (`pizarra-flechas` en localStorage), como la de Formas
    herramienta.ts    SIEMPRE la flecha de Excalidraw: `currentItemArrowType` y las puntas
                      de «lo siguiente». La línea = flecha sin puntas (se engancha y
                      admite texto). Qué opción marcar sale del estado (también A y L)
    PanelFlechas.tsx  el panel (dibujo + nombre) junto a la barra, y la lista que usa
                      también «Tipo» en la barra de encima
    IconosFlecha.tsx  los dibujos de los tipos y las puntas, como salen
                    La barra de encima de la flecha vive en formas/BarraForma.tsx (la
                    misma pieza que la de las formas, rama `flechas`). Un clic con la
                    flecha pone una de 160 hacia la derecha, con cualquier zoom: eso es
                    vendor (App.tsx, `PIZARRA_LARGO_CLIC`)
  adjuntar/         ⭐ el botón «Adjuntar», como Poppy (2026-09-27, sobre maqueta: panel A
                    «como el estuche», documento D «una ficha»). TODO por fuera: cada
                    FICHA es una IMAGEN de Excalidraw (su dibujo, generado aquí) con
                    `customData.pizarraAdjunto`: mover, girar, copiar, deshacer, guardar,
                    miniatura y exportar son los de siempre. Encima, el reproductor
    PanelAdjuntar.tsx el panel (Imagen, Vídeo, Audio, Documento + «O suéltalos»), calcado
                      del estuche y colocado como el de Formas. Imagen = la herramienta
                      de Excalidraw, en el centro; las otras, la ventana de Windows
    adjuntar.css      sus estilos y los de encima de las fichas (aparte de globals.css:
                      se hizo a la vez que otra sesión cambiaba ese archivo)
    leer.ts           del archivo, en el navegador: fotograma y duración del vídeo, onda
                      del audio (Web Audio a 3000 Hz, hasta 20 min), portada y páginas del
                      PDF (pdf.js desde /pdfjs, `intent: "print"`)
    ficha.ts          dibuja la ficha con Canvas (Assistant, blanco y negro, esquinas de
                      8), a doble resolución y en WebP (pocos KB), y dónde están el ▶,
                      el vídeo y la onda en PROPORCIONES de la ficha
    insertar.ts       mete las fichas en el centro (o donde se sueltan), del mismo tamaño
                      en la pizarra con cualquier zoom, seleccionadas, en UN paso de
                      deshacer (`pizarraReemplazarConHistorial` + la selección sin
                      `captureUpdate` justo después) y empieza a subirlas
    subidas.ts        la cola de subidas por trozos (fuera de React): porcentaje, 3
                      reintentos, «Reintentar», aviso al cerrar, y el archivo de TU
                      ordenador para reproducir mientras sube
    CapaAdjuntos.tsx  (en Pizarra.tsx) soltar y pegar archivos (captura en `window`: la
                      prop `onPaste` llega tarde), clic en el ▶ (menos de 4 px, mirado
                      en la ficha, también bloqueada), doble clic y Enter (en vez de
                      recortar), sin voltear ni recortar las fichas, el vídeo encima de
                      su ficha, los controles del audio y «Subiendo 45 %»
    geometria.ts      las zonas de la ficha con ella movida, estirada o GIRADA
  borrador/         ⭐ el panel de «Borrador» (Plan 17, maqueta A: una lista como la de
                    «Flecha»): «Entero» (de fábrica) o «A trozos» y, con este, «Tamaño de la
                    goma» (4 botones y barra). ajustesBorrador.ts (`pizarra-borrador` en
                    localStorage, a vendor con `setPizarraBorrador`) y PanelBorrador.tsx
                    (el panel y `AnilloGoma`, el círculo que sigue al ratón). Lo que corta,
                    en vendor (element/pizarraGoma.ts y `pizarraGomaPasar` en App.tsx)
  texto/            el botón «Texto», como Miro (2026-09-28, sobre maqueta: 1 A clic donde
                    quieras, 2 A la barra de las Formas; el 3 B «igual de grande en pantalla»
                    se CAMBIÓ el 2026-10-06: ahora, siempre 24 con cualquier zoom, como Miro y
                    Canva). Clic y arrastrar ya los hacía Excalidraw (arrastrar > 36 px = ancho
                    fijo). La barra de encima de un texto SUELTO es la de
                    formas/BarraForma.tsx (rama `textos`: Letra, Tamaño, Formato, Alinear
                    sin «Vertical», Insertar enlace, Color del texto, candado y «⋯»;
                    también escribiendo)
    tamano.ts         PURO (`npm run probar:texto`): `LETRA_NUEVA` = 24 (sin zoom), el
                      tamaño de la lista más cercano (en proporción). Pizarra.tsx se lo da
                      a Excalidraw (`setPizarraTamanoTextoNuevo`, vendor
                      element/pizarraTexto.ts): vale al hacer clic con «Texto», con doble
                      clic en vacío y al pegar texto; NO en formas, flechas ni notas.
                      (El panel de Excalidraw, que enseñaba su tamaño, ya no sale nunca
                      en el ordenador: 2026-09-29, globals.css)
    EnlaceAlPasar.tsx (en Pizarra.tsx) el LETRERITO de un enlace (opción A): al pasar el
                      ratón por una palabra con enlace, encima su dirección y «Abrir»
                      (se va 300 ms después de salir, para poder llegar a él; debajo si
                      no cabe). Un clic en el texto lo sigue eligiendo; Ctrl+clic sigue
                      abriendo. Táctil: al tocar el enlace de un texto YA elegido. Qué
                      palabra y dónde: vendor `pizarraEnlaceEn`. Sus estilos, texto.css
  apuntes/          ⭐ «Apuntes» (Plan 10, 2026-09-28, como las «Notas» de Canva; icono A,
                    barra de formato fija arriba, opción A): las notas de la pizarra, que
                    no se ven en ella. Solo en el ordenador y fuera del modo zen:
    Apuntes.tsx       el botón (en la fila 2 de la franja de las páginas, prop `pie`) y el panel: a la
                      izquierda, 8 px junto a la barra nueva, 360 de ancho y desde arriba
                      de la barra de Excalidraw hasta 8 px encima del pie. Se queda abierto
                      (se cierra con su X o con el botón) y, una vez abierto, MONTADO (solo
                      se esconde: no pierde lo escrito ni su deshacer). Para en su caja las
                      teclas y copiar/cortar/pegar: escribir aquí no toca la pizarra
    EditorApuntes.tsx el editor (TipTap SIN React, `new Editor`, como el texto de vendor/)
                      y su barra: Texto/Título/Subtítulo, B I U S, color (los de «Color del
                      texto» sin el blanco), listas con puntos, numeradas y de TAREAS (la
                      marcada, tachada y en gris). «- », «1. », «[] » y Ctrl+B/I/U, solos.
                      5.000 caracteres (`CharacterCount`: ni escribiendo ni pegando pasa)
    guardarApuntes.ts guardar: 1 s después del último cambio, «Sin conexión» y otra vez
                      cada 5 s, 404 = papelera (para), y al cerrar un último envío
                      (`keepalive`) + una COPIA en el navegador (`pizarra:apuntes:<id>`,
                      vale 5 min): al recargar en seguida, la página nueva puede leer lo de
                      antes de que llegue ese envío (medido). Con copia, manda ella
    abierto.ts        abierto o cerrado (el botón) y dónde acaba el panel YA PUESTO
                      (`useBordeApuntes`: lo miran los paneles de las herramientas)
    apuntes.css       su aspecto, con las variables de Excalidraw (el oscuro sale solo).
                      Excalidraw quita los puntos de las listas: aquí se devuelven
                    Y cada panel lateral, apartado de los de herramientas y del minimapa por
                    `PANELES_LATERALES` (components/panelesIzquierda.ts)
  minimapa/         ⭐ el MINIMAPA (2026-09-28, traído de AI Studio; opción A: su botón junto
                    al zoom de la franja, detrás del «+», y «Encajar todo» al lado). Solo en el
                    ordenador y fuera del modo zen:
    Minimapa.tsx      (en Pizarra.tsx) el mapa: 200 × 140 (como AI Studio), abajo a la
                      izquierda junto a la barra nueva (o a la derecha de los Apuntes), con
                      su borde de abajo donde acaban ellos. Lo dibujado + el recuadro de lo
                      que se ve; lo de fuera, un poco más oscuro. Pinchar = la vista salta
                      ahí; arrastrar = se mueve (desde el recuadro, por donde se cogió; la
                      escala no cambia mientras); rueda encima = zoom sin mover el centro.
                      Lo que se toca es un SVG (los gestos de la pizarra solo atienden a un
                      <canvas>). z-index 2: los paneles de las herramientas (3) lo tapan
    dibujar.ts        lo dibujado, en SENCILLO (formas con su color, textos sueltos como
                      raya, imágenes en gris; el texto de dentro de una forma, no). NO con
                      `exportToCanvas`: con 1.855 cosas paraba la pizarra 0,6 s por cambio;
                      así, 2-8 ms (`performance.getEntriesByName("pizarra-minimapa")`).
                      Plan 13: las siluetas con su contorno, las fotos en gris, el icono un
                      borrón de su color, el gráfico franjas de sus colores, la tabla blanca
                      con su cabecera
    geometria.ts      PURO (`npm run probar:minimapa`): vista, encuadre, mapa ↔ pizarra,
                      centrar y la rueda (la cuenta de vendor `pizarraZoom.ts`)
    estado.ts         encendido o apagado (`pizarra-minimapa` en localStorage)
    minimapa.css      su aspecto, con las variables de Excalidraw (el oscuro, con su filtro)
                    «Encajar todo» es vendor `pizarraEncajarTodo` (Mayús+1, animado 200 ms);
                    los márgenes de la interfaz, `pizarraMargenes` (la barra nueva y los
                    Apuntes llevan `data-pizarra-izquierda` para que los aparte)
  masElementos/     ⭐ el «+» del final de la barra (Plan 13, maqueta: tras una raya; en el
                    móvil, antes de «Bloquear»). PanelMas.tsx: Tabla, Gráfico e Iconos,
                    como el de Adjuntar (226, filas de 34, `useSitioPanel`); Iconos cambia
                    el panel al de iconos con «‹» para volver. Sus estilos, masElementos.css
  PIEZAS (Plan 13): icono, gráfico y tabla son RECTÁNGULOS de Excalidraw con
                    `customData.pizarraIcono`/`pizarraGrafico`/`pizarraTabla` que dibuja la
                    Pizarra (vendor renderer/pizarraPiezas.ts, con las cuentas PURAS de
                    element/pizarraDibujo.ts, pizarraGrafico.ts y pizarraTabla.ts): mover,
                    copiar, deshacer, guardar, exportar y miniatura son los de siempre. Sin
                    texto dentro, sin «+» y macizas al tocarlas. Letra: Inter (17)
  piezas/           lo común: insertar.ts (`meterPieza`: en el centro, del mismo tamaño en
                    la pizarra con cualquier zoom, elegida, UN paso de deshacer; `cambiarPiezas`: cambiar una en
                    UN paso), BarraPieza.tsx (la barra de encima: la del icono, la del
                    gráfico, la de la tabla, candado y «⋯»), CapaPiezas.tsx (doble clic y
                    Enter abren el editor de la tabla o los datos del gráfico), pedido.ts,
                    piezas.css
  iconos/           Iconos Phosphor: PanelIconos.tsx (buscador, categorías, 4 grosores,
                    rejilla; un clic pone uno de 48 con cualquier zoom y el panel sigue abierto),
                    buscar.ts (PURO, `npm run probar:iconos`: inglés + ~230 palabras en
                    español), categorias.ts (17, sin marcas), datos.ts (pide `public/iconos`
                    una vez por grosor), insertar.ts, iconos.css. El grosor elegido, en
                    `pizarra-iconos`. En su barra, «Relleno» y «Borde» COMO UNA FORMA
                    (2026-09-29, opción 1 A): el borde = sus líneas (`strokeColor`), con los
                    4 grosores dentro (Phosphor no trae más: sin barra); el relleno = su
                    parte de dentro (`backgroundColor` con opacidad; los caminos, en
                    `pizarraIcono.dentro`, sacados de sus «Dos tonos»). relleno.ts: la parte
                    de dentro y los iconos de antes en «Relleno»/«Dos tonos», que se ven
                    igual y se pasan solos a Normal + relleno (100 % / 20 %) al tocarlos.
                    Sin parte de dentro (2 de 1.434), «Relleno» apagado con su motivo
  graficos/         Gráficos: insertar.ts (uno de barras de ejemplo, 360 × 240),
                    VentanitaDatos.tsx (etiqueta y valor, hasta 12, en UN paso cada cambio;
                    también en «Progreso»: una barra por dato, y el gráfico crece o encoge
                    una franja al añadir o quitar; VARIAS LÍNEAS, en Líneas y Barras, hasta
                    5: una columna por serie con su color, su nombre y su ×, y la leyenda
                    abajo; y los COLORES, opción B de Alejandro: un
                    círculo por fila con el color de ese dato, que abre sus colores debajo
                    de la fila; en «Líneas», un solo «Color de la línea»; quitar un dato se
                    lleva su color), PaletasGrafico.tsx (al final de «Datos»: «Guardar como
                    paleta» y las paletas; la barra ya no tiene botón de colores),
                    IconosGrafico.tsx (los 6 tipos), paletas.ts (las de siempre, del tema,
                    y las PROPIAS: `pizarra-paletas-propias` en este navegador, hasta 20)
  tabla/            La tabla: insertar.ts (3 × 3, 360 × 120), EditorTabla.tsx (la rejilla
                    HTML ENCIMA de la tabla, con zoom, desplazamiento y giro: Tab, Enter,
                    flechas, pegar varias casillas de una hoja de cálculo, arrastrar la raya
                    de una columna, «+» de fila y de columna; al cerrar, UN paso de deshacer
                    y las filas crecen con su texto; una fila nueva, del alto de la más
                    baja), ControlesTabla.tsx (la barra, 2026-09-29 sobre propuesta
                    visual: Relleno, Borde y Color del texto a las casillas ELEGIDAS o, sin
                    ninguna, a todas; el Borde con los ocho de Google Sheets, opción B:
                    todas, fuera, dentro, cada lado o ninguna, más grosor y color; Tamaño;
                    «Modo datos» con su interruptor. Fuera Escribir, Estilo y Filas y
                    columnas), CapaTabla.tsx (encima de la tabla ELEGIDA: elegir casillas
                    con clic, arrastrar, Mayús + clic y Ctrl + clic, sin coger los 8 px del
                    borde, que siguen moviendo la tabla; Supr las vacía y Escape las suelta;
                    los «+» de la derecha y de abajo como Notion, clic = una, arrastrar =
                    varias más o menos; el asa ⋮⋮ de la fila y la columna bajo el ratón con
                    su menú; en Modo datos, la ▾ de cada cabecera: tipo, ordenar, filtrar),
                    seleccion.ts (las casillas elegidas), datos.ts (PURO, `npm run
                    probar:tabla-datos`: tipos texto/número/estado/fecha, ordenar y filtrar
                    APAGANDO filas), cambios.ts (también insertar, duplicar y quitar filas y
                    columnas en cualquier sitio), editando.ts, tabla.css. En Modo datos la
                    cabecera DIBUJA el tipo (Aa, #, ●, calendario) y la flecha del orden
                    (vendor element/pizarraTabla.ts)
  temas/            «Estilo» (Plan 20; antes «Tema de colores»), en el ☰ (MenuPrincipal.tsx):
                    PanelTemas.tsx («De la Pizarra» y «Tuyos», cada uno con su «⋯»: Cambiar…,
                    Duplicar y Borrar solo en los tuyos; «Crear el tuyo» y «Guardar el estilo de
                    esta pizarra»), EditorEstilo.tsx (opción 3 A: controles a la izquierda —
                    nombre, fondo, tinta, 6 colores, «lo importante», letras— y VistaEstilo.tsx,
                    un tablero de ejemplo, a la derecha), letras.ts (las letras de un estilo en
                    cada texto, gráfico y tabla, con la de antes en `pizarraLetraAntes` para
                    devolverla; por PIEZA: un Ctrl+Z no la desordena), aplicarTema.ts
                    (`aplicarEstilo`: colores + letras + lo siguiente que se dibuje, en todas las
                    páginas; «igual» solo si la página no cambiaría; lo usan el panel y el MCP;
                    `aplicarTema`, el `pizarra_tema` del MCP: SOLO colores, las letras se quedan.
                    Un estilo cambia la letra, NUNCA el tamaño de una forma —`sinCrecer`: la letra
                    se encoge— para que flechas y grupos no se queden atrás),
                    catalogo.ts catalogo.ts (cada color con su PAPEL: fondo, tinta, gris, 6
                    claros, 6 medios, 6 fuertes), recolorear.ts (PURO, `npm run
                    probar:temas`: cada color al de su mismo papel, si no es de ninguno al
                    más parecido; la letra de dentro, legible), aplicar.ts (formas, notas,
                    grupos, palabras de color, resaltados, iconos, gráficos y tablas),
                    eleccion.ts (el ESTILO elegido, `pizarra-tema:<pizarra>` en localStorage),
                    paletas.ts (las
                    de las barras salen del tema). Se aplica a TODAS las páginas
                    (`usePaginas.cambiarTodas` + `guardado.cambiarFuera`): en la de la vista,
                    UN Ctrl+Z; el aviso «Tema «X» aplicado · Deshacer» (8 s) lo quita de
                    todas (`deshacerTodas`, sin pisar lo cambiado después)
  comunes/          ⭐ LOS CONTROLES DE TODA LA PIZARRA (Plan 15, coherencia): se reutilizan,
                    no se copian (ver Convenciones)
    Interruptor.tsx   el interruptor del estuche (`Interruptor`, la tarjeta; `Palanca`, la
                      palanca sola, también pequeña para la barra; `InterruptorFila`)
    ListaDesplegable.tsx  LA lista propia (no la de Windows), con grupos y lo elegido en
                      negro; `ListaLetra`: la «Letra» de la barra, la tabla, el gráfico y el
                      estuche. La del «Tamaño» es `formas/SelectorTamano.tsx` (con «Auto»
                      opcional y su propia lista de tamaños)
    Formato.tsx       B I U S (+ listas) y Alinear, que MARCAN lo puesto (vendor
                      `getPizarraFormato`); `iconoAlinear`
    menuMas.tsx       lo que lleva cada «⋯» (mismos nombres que el clic derecho), «Eliminar»
                      en rojo y al final
    escape.ts         la regla de Escape: en una casilla, el primero deshace lo tecleado y
                      sale; el segundo cierra la ventanita
    CampoTexto.tsx    (Plan 23) la PRIMERA casilla de varias líneas de la Pizarra: texto plano que
                      crece con lo escrito hasta un alto máximo (`corta`: una línea, la
                      `pizarra-casilla` de siempre). Su Escape va con un escuchador NATIVO (los
                      paneles paran las teclas en su caja y nunca llegarían a un `onKeyDown`)
                    Y en `app/globals.css` (al final, «LAS PIEZAS COMUNES»): `pizarra-boton`
                    (+ `--principal`), `pizarra-casilla`, `pizarra-panel__titulo` (el título
                    de los 10 paneles), `pizarra-boton-icono` (cerrar X y volver ‹, 28 px),
                    la muestra «Automático» y `pizarra-menu__peligro`. Los paneles, 226 de
                    ancho; lo apagado, al 35 %; el gris de ayuda, `--color-gray-50`
  panelesIzquierda.ts  ⭐ DÓNDE VAN los 7 paneles de las herramientas (Plan 12,
                    `useSitioPanel`): junto a la barra a la altura de su botón (o a la
                    derecha de los «Apuntes»: `bordePaneles`) y, en el móvil, una HOJA a
                    todo el ancho encima de la barra (`data-hoja`). Y `limiteAbajo` (16 px
                    antes del final) y `limiteArriba` (debajo del ☰), que usan también la
                    barra, los Apuntes y el minimapa. `PANELES_LATERALES`: la clase
                    de los paneles que van a la izquierda (`.pizarra-apuntes`): los paneles de herramientas y el minimapa se apartan del
                    abierto, y `comunes/foco.ts` y el Ctrl+K de `BarraForma.tsx` no tratan lo
                    escrito en ellos como de la pizarra. Un panel lateral nuevo: su clase, ahí
  barraSitio.ts     aviso de que la barra ha aparecido o cambiado (Apuntes, minimapa)
  publicaciones/    ⭐ «Redes sociales» (Plan 11, 2026-09-28, sobre maqueta: botón propio
                    como Poppy, icono A de 4 logos, panel A junto a la barra, ficha B «como
                    en su red»). Por fuera de Excalidraw, como «Adjuntar»:
    PanelRedes.tsx    el panel (calcado del de Adjuntar): la casilla dice lo que reconoce
                      («Reel de Instagram») y «Añadir a la pizarra» solo se enciende si vale;
                      Enter añade, Escape cierra; «Buscando la publicación…»
    ficha.ts          dibuja la ficha B con Canvas (WebP, doble resolución): YouTube y
                      TikTok, solo el vídeo; Instagram y X, su tarjeta. `base` = el tamaño del
                      reproductor sin zoom: Instagram MEDIDO (1,25 × ancho + 189; 340 → 614),
                      X calculado por su texto (su reproductor ajusta el alto al abrirse)
    insertar.ts       pide la publicación a la ruta y mete la ficha como las de Adjuntar
                      (centro o ratón, el tamaño de su ficha con cualquier zoom, elegida, UN paso de deshacer)
    CapaPublicaciones.tsx  (en Pizarra.tsx) el reproductor oficial (`<iframe>`) encima de la
                      ficha, a su TAMAÑO REAL en pantalla (si se agrandaba una copia pequeña,
                      la red mandaba baja calidad; bajo el ancho mínimo de Instagram, 326, y
                      X, 250, se hace a ese ancho y se encoge), también girada; toma el alto
                      que dicen Instagram (`MEASURE`) y X (`resize`). SIN PARPADEO: invisible,
                      con la ficha y «cargando» debajo, hasta que la red avisa (YouTube con
                      `enablejsapi` + «listening» y TikTok: vídeo en marcha, o listo + 1,5 s;
                      Instagram y X: su alto), y el cambio de golpe. MOVERLA con él abierto
                      (opción A): un MARCO negro de 6 px alrededor y «Mover» arriba; el
                      arrastre se le pasa a Excalidraw como si se cogiera la ficha por el
                      centro (`PointerEvent` al lienzo; el marco se queda con el puntero de
                      verdad para que Excalidraw no vea dos): rayas de alinear, flechas,
                      grupos y un paso de deshacer, los de siempre. «Abrir en … ↗» y ×; clic
                      en ▶, doble clic, Enter; cierran ×, Escape, clic fuera, borrar,
                      deshacer, cambiar de página y plegar el grupo. PEGAR un enlace de las 4
                      redes con Ctrl+V (captura en `window`, antes que Excalidraw, que haría
                      su «embed») y con el clic derecho → «Pegar» (Excalidraw lee el
                      portapapeles él mismo: se coge el clic en `li[data-testid="paste"]`, se
                      lee con `navigator.clipboard.readText` y, si no es de las 4 redes, se le
                      devuelve el clic); Ctrl+Mayús+V pega texto
    redes.css         el panel y el reproductor
  reproduciendo.ts  una sola cosa sonando: CapaAdjuntos y CapaPublicaciones se avisan
  mcp/              ⭐ el MCP en la PESTAÑA (Plan 14): quien dibuja lo que pide Claude Code
                    o Codex es la pestaña abierta de esa pizarra (Excalidraw no arranca en el
                    servidor, medir un texto necesita su lienzo, y un guardado del servidor
                    con la pizarra abierta chocaría con un 409)
    CanalMcp.tsx      (en Pizarra.tsx) UN canal por navegador (AU-56: con uno por pestaña,
                      a la 6.ª se acababan las conexiones y dejaba de guardar): la pestaña
                      «líder» (`navigator.locks`) escucha `/api/mcp/canal?pizarras=a,b` (SSE,
                      también oculta; se reconecta sola) y pasa cada orden por
                      `BroadcastChannel` a la pestaña de ESA pizarra que tuvo el foco más
                      reciente. Hace las órdenes de una en una y contesta a
                      `/api/mcp/respuesta` (con la llave de pestaña). No pinta nada
    ejecutar.ts       cada orden: esperar si estás escribiendo o arrastrando (5 s, si no
                      «estás editando»), no escribir en una página bloqueada, comprobar que la
                      copia de la página está AL DÍA (con dos pestañas, una puede tenerla vieja:
                      su guardado chocaría), montar la tanda en UN paso de deshacer
                      (`pizarraReemplazarConHistorial`), esperar al guardado de siempre
                      (`paginas.salir()`) y contestar el estado DE VERDAD. Leer, añadir,
                      cambiar (las flechas siguen a la pieza; las de codo se rehacen; un grupo
                      crece), borrar, página nueva, Mermaid con el estilo de la Pizarra, ver
                      (PNG), encajar y, Plan 18, el tema (`components/temas/aplicarTema.ts`,
                      el mismo que usa el panel). Busca los iconos por palabra y prepara las
                      imágenes (`pizarraPrepararImagen`) ANTES de montar la tanda; sus
                      archivos, con `addFiles` justo después (los sube el guardado)
    construir.ts      cada pieza del MCP → elementos, con lo que ya hay: `construirForma`,
                      `convertToExcalidrawElements` (el `label` mide y centra el texto de una
                      forma o nota), el rectángulo de `crearNota`, el marco de «Agrupar» y
                      `pizarraEngancharFlecha`. Rehacer un texto de dentro: con el MISMO
                      `label` (restore no vuelve a medir sin reparar las uniones). Plan 18:
                      las siluetas (con su `pizarraSilueta` ANTES de medir), la foto de una
                      forma (`conFoto`/`sinFoto`), el tamaño por trozo (`size`, proporción de
                      la letra de la caja), iconos, gráficos y tablas (el rectángulo de
                      `meterPieza` en su x, y, pasado por el limpiador de vendor) e imágenes.
                      La tinta por defecto, la del tema (`tinta()`)
    (lib/mcp/piezas.ts, PURO: el esquema del MCP → los datos de un gráfico y de una
                      tabla, `#rgb` → `#rrggbb`, el tamaño de una imagen y de un trozo)
    (mcp/imagenes.mjs: el programa del MCP lee las imágenes, archivo o dirección
                      http/https, con tope de 7 MB por tanda, y las manda en `imagenes` de
                      la orden; el servidor no pide nada fuera y el navegador tampoco;
                      Plan 19: también las de DENTRO de una plantilla o un bloque)
    medir.ts          (Plan 19) medir un texto en la pestaña como lo dibujará Excalidraw
                      (`construirTextoMcp` partido a su ancho + `palabraMasAncha`), para el
                      motor de las plantillas. Se olvida lo medido al empezar cada orden
    (lib/plantillas/, PURO, `npm run probar:plantillas`, Plan 19: las PLANTILLAS. La IA da
                      el contenido; esto coloca cada pieza MEDIDA (una caja sale del alto
                      que pide su texto y nunca más estrecha que su palabra más ancha) y
                      devuelve piezas del MCP con su `ref`, que mete `anadir` en UN paso:
                      tipos.ts, estilos.ts (ESTRUCTURA y ESTILO aparte: «nico», el de su
                      guía, y «pizarra»), maquetar.ts (caja con texto, texto, flecha,
                      columna, mover), bloques.ts (cifra, etiqueta, caja, destacada,
                      remate, lista, pasos, nodo, captura, gráfico, calendario, embudo,
                      testimonio, tarjeta de cierre), secciones.ts (cabecera, raya,
                      columna de un lado, cierre), estructuras/{cerebro,fases,serpiente,
                      duelo,cadena}.ts (las 5, con las medidas de sus `.dc.html`),
                      repaso.ts (nada pisado, letra legible, flechas que no cruzan piezas),
                      montar.ts (`montarPlantilla`, `expandirBloque`) y ejemplos.ts (un
                      contenido por plantilla, para `plantillas_ver`). Las flechas y
                      líneas se ponen DESPUÉS de las formas (encima): lo que tenga que
                      quedar detrás, como la espina del Duelo, va como forma)
  comunes/useMovil.ts, useDeslizar.ts, useTeclado.ts  (Plan 21) si es MÓVIL (la clase
                    `excalidraw--mobile`), la fila que se desliza con su difuminado (`data-mas`) y
                    dónde está el lienzo y lo que tapa el teclado (`--pizarra-teclado`,
                    `--pizarra-fijo-*`): la barra de herramientas y las barras de encima de las
                    piezas, que en el móvil van ABAJO (`data-movil`, CSS «Plan 21» al final de
                    globals.css) con sus ventanitas y listas como HOJAS (`position: fixed`: dentro
                    de una barra que se desliza, con `absolute` se recortarían)
  comunes/pegarMenu.ts  (Plan 21) «Pegar» del clic derecho, compartido: cada capa que pega lo
                    suyo (publicaciones, datos de una hoja) mira el texto; si ninguna, a Excalidraw
  pegar/CapaPegarDatos.tsx  (Plan 21, en Pizarra.tsx) lo pegado de Excel o Google Sheets (Ctrl+V
                    y clic derecho): gráfico → antes «Elige el gráfico» (6 tipos y «Como tabla»);
                    si no, tabla con cabecera, donde se pega. Cómo se lee: lib/pegarDatos.ts
                    (PURO, `npm run probar:pegar`: tabuladores, comillas de Excel, decimales en
                    español, series, al revés, 30 × 30). Vendor ya no lo lee como hoja
                    (`clipboard.ts`, `PIZARRA_HOJA_DE_CALCULO`)
  pdf/              ⭐ (Plan 22, 2026-10-01) LEER UN PDF en la pizarra: pdf.ts (pdf.js desde
                    /pdfjs, compartido con la portada de adjuntar/leer.ts; abrir por TROZOS con
                    `disableStream` + `disableAutoFetch`, un documento por dirección con usos;
                    `pintarPagina` cancelable, `intent: "print"`), paginas.ts (PURO, `npm run
                    probar:pdf`: dónde va cada página, qué se pinta —lo visible ± 2, como mucho
                    12—, el contador y el ancho por escalones), abierto.ts (qué PDF y en qué modo,
                    y la última página de cada uno), VisorPdf.tsx (cabecera + páginas; sus teclas
                    con escuchadores del NAVEGADOR: si no, al pararlas no llegarían a React),
                    PanelPdf.tsx (la C: 400 a la derecha con `data-pizarra-derecha`; en el móvil,
                    hoja) y pdf.css. La A la pone adjuntar/CapaAdjuntos.tsx encima de la ficha
  comunes/encajar.ts  ⭐ LO QUE SE ABRE, SIEMPRE A LA VISTA (AU-1, AU-10, AU-11): ventanitas,
                    listas, menús y letreros de las barras y paneles se abren encima si no
                    caben debajo, se corren de lado y, si no caben de ninguna forma, con su
                    barra de desplazar. `useEncajarAbiertos` (una barra) y `useEncajar`
                    (una lista). Algo nuevo que se abra: su clase en `SELECTOR_ABIERTOS`
  comunes/foco.ts   `devolverFocoALaPizarra`: al soltar una barra deslizante o confirmar
                    una casilla, los atajos y Escape vuelven a la pizarra (AU-26)
  comunes/copiar.ts `copiarTexto` (Plan 26): copiar al portapapeles TAMBIÉN en `http://100.79.70.74:3000`
                    (sin candado no existe `navigator.clipboard`): evento `copy` en `window`
                    (captura, `stopImmediatePropagation`: Excalidraw atiende `copy` en `document` y
                    pisa lo copiado con LO ELEGIDO; medido) y, si no basta, un `<textarea>` DENTRO
                    de la etiqueta (fuera, el foco se iría y el texto que se escribe en una forma
                    terminaría de escribirse). Decide todo sin `await` antes: Safari pierde el permiso
  colores/          ⭐ (Plan 26) los COLORES FIJOS en el navegador. almacenFijos.ts (sin React, se
                    prueba en node): las 5 listas con copia en `localStorage`
                    (`pizarra-colores-fijos`); cada cambio se ve AL MOMENTO y sale en una cola de
                    uno en uno; si falla, se vuelve a lo confirmado y se pide todo otra vez; una
                    lectura que empezó antes de un cambio no lo pisa. fijos.ts: `useFijosDe(lista,
                    base)` (`useSyncExternalStore`; lee al primer uso, al abrir una paleta y al volver a
                    la pestaña, con 10 s de mínimo; la lista es OBLIGATORIA). elegidos.ts: los últimos 8
                    de «Otro color…», POR FAMILIA (`pizarra-colores-elegidos` y
                    `pizarra-colores-elegidos:palidos`, solo ese aparato). usados.ts (PURO,
                    `npm run probar:colores`): los colores usados en el dibujo, partidos en las dos
                    familias (el resaltado de una palabra, una casilla, un gráfico o el nombre de un
                    grupo, y el fondo de un grupo, son pálidos; lo demás, no). PanelFondo.tsx +
                    fondo.css (Plan 27, opción 5A): «Fondo del lienzo» del ☰, una fila con su color
                    que abre, al lado del menú como «Estilo», la paleta de los pálidos; poner uno es
                    UN paso de deshacer y «Otro color…» se ve en directo (`updateScene`
                    EVENTUALLY y al soltar IMMEDIATELY); no sale con la página bloqueada
  grupos/meter.ts   lo que se pone ENCIMA de un grupo entra en él (`conNuevos`, AU-30) y
                    un grupo crece en el MISMO paso de deshacer si lo de dentro crece
                    (`conGruposCrecidos`, AU-55): notas, fichas, publicaciones, piezas y MCP
  adjuntar/fichasAjenas.ts  una ficha pegada desde OTRA pizarra se trae su archivo (lo copia
                    el servidor, `POST …/adjuntos { copiarDe }`) y pasa a apuntar aquí (AU-60)
  abrirFicha.ts     «Abrir» en la barra de una ficha: avisa y la abre su capa (CapaAdjuntos
                    o CapaPublicaciones), lo mismo que el ▶, el doble clic o Enter
  lapices.ts        los 3 lápices del estuche (colores, 4 grosores, de fábrica): los
                    comparten el estuche y la barra de encima de un trazo
  laser/            ⭐ el botón «Láser» (2026-09-28, sobre maqueta: 1 A debajo de Selección;
                    icono B dado la vuelta). La estela la pinta Excalidraw (vendor:
                    laser-trails.ts, animated-trail.ts y pizarraLaser.ts). Aquí:
    ajustesLaser.ts   color, grosor (px en pantalla, 2-40), duración (0,5-5 s) y
                      «mientras»: `pizarra-laser` en localStorage y a Excalidraw con
                      `setPizarraLaser`
    PanelLaser.tsx    el panel (calcado del estuche: son sus piezas), a la altura de
                      «Láser». Sale con el láser puesto (botón, K o «Más herramientas»),
                      no con el atajo
    useAtajoLaser.ts  (en Pizarra.tsx) MANTENER la L + ratón = láser y, al soltar, la de
                      antes (si el ratón sigue pulsado, al levantarlo). Un TOQUE de L sin
                      ratón = la Línea de siempre (se le manda a Excalidraw una L propia, a
                      donde llegó la de verdad). Al montarse pasa los ajustes a Excalidraw
  grupos/           ⭐ el botón «Grupo» (Plan 8, 2026-09-28, sobre maqueta: icono B carpeta
                    con «+», 1 A «Agrupar» encima, 3 B Ctrl+G, 4 A 9 colores; extras A-E).
                    Un grupo es el MARCO (frame) de Excalidraw con fondo, nombre «Grupo»,
                    contador y plegado: todo eso está en vendor/ (element/pizarraGrupo.ts
                    y sus enganches, ver PIZARRA.md). Solo en el ordenador:
    catalogo.ts       los 9 colores, `esGrupo`, `esPlegado` y qué esconde uno plegado
                      (lo usan las fichas de Adjuntar: ni se tocan ni se reproducen)
    useGrupos.ts      (en Pizarra.tsx) Ctrl+G agrupa lo elegido (en vez del grupo
                      invisible de Excalidraw); Ctrl+Mayús+G desagrupa un grupo elegido
                      (con un grupo invisible de antes, sigue siendo de Excalidraw)
    ListaGrupos.tsx   el botón con la carpeta y el número de grupos, en la fila 2 de la
                      franja de las páginas (prop `pie`, detrás de «Apuntes»), como sus botones;
                      su lista lleva la pizarra hasta el grupo y lo elige
                      (`pizarraIrAGrupo`). Sin grupos, no sale
                    La barra de encima de un grupo, en formas/BarraForma.tsx (rama
                    `grupo`: Cambiar el nombre, Color, Plegar/Desplegar, Desagrupar,
                    candado y «⋯» con Duplicar y Eliminar). Y «Agrupar»: un botón más en
                    las barras de formas, notas y flechas con 2 o más elegidas, y en la
                    barrita de las MEZCLAS (2026-09-29: ya sin el panel de Excalidraw)
  formas/           ⭐ el botón «Formas», como Miro (Plan 6, aprobado sobre maqueta: 1 B
                    cuadrícula, 2 A barra encima). Solo en el ordenador:
    catalogo.ts       las 12 (orden de la cuadrícula, tamaño de un clic). 4 NATIVAS de
                      Excalidraw (cuadrado, rectángulo, círculo, rombo: texto dentro,
                      flechas, «+»; el cuadrado es un rectángulo de lados iguales, y
                      `formaDe` lo reconoce por su caja; SIN «Redondeado» desde el
                      2026-09-28: las esquinas, con «Borde» → Esquinas) y 8 DE DIBUJO =
                      líneas cerradas con
                      `customData.pizarraForma` (sin texto dentro; flechas y «+» SÍ,
                      desde el Plan 7). Y desde el Plan 13, 18 en 3 × 6: las 6 DE SILUETA
                      (píldora, paralelogramo, cilindro, documento, trapecio, flecha de
                      proceso) = rectángulos con `customData.pizarraSilueta` que se DIBUJAN
                      con su silueta (vendor element/pizarraSilueta.ts, `npm run
                      probar:siluetas`): texto dentro (en su caja interior), «+», flechas
                      a su contorno y «Cambiar forma» entre todas. `esPieza`: un icono, un
                      gráfico o una tabla NO son formas
    poligonos.ts      PURO (se prueba con node): el contorno de las de dibujo, que llena
                      su caja. El corazón es el de formasPerfectas/reconocer.ts
    IconoForma.tsx    los dibujos de la cuadrícula: el MISMO contorno que sale
    eleccion.ts       la forma elegida (valor del módulo, `pizarra-formas` en localStorage)
    herramienta.ts    qué herramienta pone cada una: las nativas, la de Excalidraw (y
                      R/O/D); las de dibujo, una propia (`custom` «pizarra-forma»)
    CuadriculaFormas.tsx  la cuadrícula (nombre al pasar el ratón) y su sitio junto a la
                      barra (como el estuche). La usa también «Cambiar forma»
    HerramientaForma.tsx  PONER: las nativas se retocan en `onPointerUp` (llega antes de
                      que Excalidraw borre lo diminuto): clic = tamaño de un clic (el mismo con cualquier zoom),
                      `roughness 0`, esquinas; luego, sin candado, a escribir dentro
                      (`pizarraEditarTexto`). Las de dibujo: el gesto entero (vista previa,
                      Mayúsculas = proporcionada, Escape), en UN paso de deshacer
    construirForma.ts forma + caja + estilo → pieza de Excalidraw (poner y cambiar).
                      `cajaAlCambiar`: a cuadrado, lados iguales (el más largo); de
                      cuadrado a rectángulo, 160:100 con el mismo ancho (ir y volver deja
                      el mismo tamaño). `conEsquinasDe`: cambiar no quita las esquinas
    BarraForma.tsx    la barra ENCIMA de la forma seleccionada (48 px por encima, por encima
                      del «+» de arriba; si no cabe, 64 debajo, por debajo del asa de girar;
                      girada casi del revés, 12 más) y sus ventanitas: Cambiar forma, Relleno (con
                      opacidad SOLO del relleno, `#rrggbbaa`), Borde, Letra, Tamaño,
                      Formato (B I U S, listas), Alinear, Insertar enlace (a la vista,
                      como Miro, desde el 2026-09-28; y Ctrl+K), Color del texto
                      (+ resaltado), Bloquear, «⋯». Y los 4 «+» (`BotonesMas`, en las 12):
                      al pasar, la forma nueva en gris donde saldrá y el letrero «Clic:
                      nueva · Arrastra: unir»; al pulsar, el gesto (`gestoUnir.ts`: el
                      clic se decide al SOLTAR, en `UnirFormas`); con el teclado, Enter.
                      «Cambiar forma» a/entre las de dibujo, con `pizarraSustituirForma`
                      (mismo id y mismas flechas). Todo con las acciones de Excalidraw
                      (`pizarraEjecutarAccion`); las de la FORMA, con sus ids (escribiendo
                      dentro, Excalidraw deja la selección vacía) y sin tocar el estilo
                      de lo siguiente que se dibuje. El grosor y la opacidad del
                      relleno se ven EN DIRECTO al arrastrar su barra (`provisional`) y
                      al soltar son UN paso de deshacer. Con algo BLOQUEADO elegido (lo
                      que sea: forma, texto, dibujo, flecha, imagen), solo el candado.
                      SIN EL PANEL DE EXCALIDRAW (2026-09-29, maqueta A): una MEZCLA lleva
                      su barrita (Relleno solo a formas y notas, Borde solo a formas,
                      flechas y líneas; «Sin relleno» no toca notas y «Sin borde» no toca
                      flechas; Agrupar, Alinear, candado y «⋯» corto); un TRAZO a mano,
                      Color, Grosor y Opacidad con los colores y grosores de SU lápiz
                      (components/lapices.ts; la opacidad se cambia por fuera: su acción no
                      está en `PIZARRA_ACCIONES`); una IMAGEN, Recortar
                      (`croppingElementId`); una FICHA, Abrir (components/abrirFicha.ts
                      avisa a su capa); escribiendo el texto de una FLECHA, su barra + Letra,
                      Tamaño, Formato, Alinear, enlace y Color del texto (`controlesTexto`)
    Colores.tsx       ⭐ LA PALETA (Plan 26 y 27; la comparten el estuche y TODOS los sitios con
                      colores): «Fijos» (con «Recuperar los de siempre» si quitaste alguno),
                      «Recientes» (los elegidos con «Otro color…» y los usados en el dibujo DE SU
                      FAMILIA, 8 como mucho, sin repetir los fijos) y «Otro color…» ABAJO del todo.
                      `lista` y `usados` son OBLIGATORIOS (Plan 27: ya no hay paletas «cerradas»;
                      las cuatro que lo eran se quedaron a medias sin que nadie lo eligiera, y una
                      paleta nueva sin el sistema ya no compila). Dos colores que se ven igual
                      cuentan como uno. `FilaMuestras` ya no se exporta
    EtiquetaColor.tsx ⭐ (Plan 26, «B+» sobre maqueta) una muestra con su ETIQUETA: al pasar el
                      ratón (150 ms; se va a los 250), tocar con el dedo (se queda hasta tocar
                      fuera) o llegar con el teclado, sale encima (o debajo si no cabe) nombre,
                      código (un clic copia → «Copiado»; sin botón de copiar aparte, Plan 27) y la
                      papelera ROJA (quitar de Fijos) en un fijo o la chincheta (fijar) en un reciente.
                      Cuelga de la celda de su muestra, no de un portal; Escape la cierra ANTES
                      que a la ventanita (escucha en `window`, en captura); solo una a la vez
    nombresColor.ts   el NOMBRE de cada color («Rojo claro»): los de las paletas, puestos;
                      cualquier otro, por su tono y su luz
    NombreAlPasar.tsx la etiqueta negra con el nombre de lo que hay bajo el ratón
                      (`data-nombre`), en la barra y en el estuche
    ListasTexto.tsx   las listas Letra y Tamaño del panel (las comparte el estuche)
    escribirDentro.ts empezar a escribir dentro de una forma recién puesta (la herramienta
                      y el «+»)
    useTabFormas.ts   (Plan 17, en Pizarra.tsx; antes useNotas) Tab escribiendo en una forma
                      → otra igual en su «+» de la derecha (sin flecha), escribiendo; tras
                      Ctrl + flecha, la nueva se pone a escribir. En un texto suelto, Tab
                      sigue metiendo 4 espacios
    coloresNota.ts    (Plan 17) los 12 colores de nota: la pieza `nota` del MCP, los nombres de
                      color y el recoloreado del Estilo. Desde el Plan 27 ya NO salen en el
                      «Relleno» (no hay notas)
    estiloNuevas.ts   los interruptores «Relleno» (color y opacidad) y «Borde» (color y
                      grosor) de las formas NUEVAS (`pizarra-formas-estilo` en localStorage)
                      y `estiloDeLaNueva`, lo que lleva una forma recién puesta
    PanelEstilo.tsx   los dos interruptores, debajo de la cuadrícula del panel (el panel
                      pasa a 226 px, como el estuche): el `Interruptor` del estuche y los
                      colores, la barra y la casilla de la barra de encima de la forma
    UnirFormas.tsx    ⭐ unir formas arrastrando un «+» (Plan 7, como Miro y Canva). SIEMPRE
                      montado en Pizarra.tsx (la barra se esconde mientras dura). Escucha
                      en `window`, en captura y solo durante el gesto: < 4 px = clic; la
                      guía sigue al ratón y a la rueda (`onChange`); al soltar, en una forma
                      → `pizarraConectar` y queda elegida la flecha; en un hueco → el menú
                      (`MenuUnir`: «La misma forma ↵» + las 12); cerca del origen o sobre la
                      interfaz → nada. Escape cancela; las demás teclas, a ninguna parte
    gestoUnir.ts      el «+» pulsado/arrastrando/menú (valor del módulo, como eleccion.ts)
    geometriaUnir.ts  PURO (`npm run probar:unir`): por qué lado llega la flecha, el lado
                      de un «+» en una forma girada, dónde sale la forma nueva del menú
                      (y apartada del origen), dónde van el menú y el letrero
    VistaUnir.tsx     lo que se DIBUJA (SVG, con el filtro del tema): la silueta gris, la
                      guía discontinua y el contorno azul del destino con su punto
    alinear.ts        PURO (`npm run probar:alinear`, Plan 13): cuándo sale «Alinear y
                      repartir» (alinear con 2, repartir con 3; un grupo invisible cuenta
                      como una; nunca con un Grupo, algo bloqueado o escribiendo) y sus 8
                      acciones (las de Excalidraw, en vendor `PIZARRA_ACCIONES`)
    VentanitaAlinear.tsx  su ventanita (6 + 2, lo apagado con su motivo al pasar). El
                      botón, junto a «Agrupar» en la barra; el de texto se llama ahora
                      «Alinear el texto»
    FilasFoto.tsx     «Hueco para foto» dentro de la ventanita «Relleno» (Plan 13, 3 B):
                      «Una foto: «Suelta aquí tu foto»» → hueco gris; «Elegir foto…»,
                      «Cambiar foto…», «Quitar foto». La foto: `customData.pizarraFoto`,
                      recortada con la silueta de verdad (vendor element/pizarraFoto.ts,
                      `pizarraPonerFoto`, `npm run probar:foto`); un color de relleno la quita
    SoltarEnHueco.tsx (en Pizarra.tsx) soltar una imagen ENCIMA de un hueco la mete dentro,
                      con el hueco resaltado mientras se arrastra; fuera, lo de siempre
                    Y el TAMAÑO POR PALABRA (Plan 13): escribiendo con palabras elegidas,
                    «Tamaño» (y Ctrl+Mayús+&lt;/&gt;) cambia solo esas; se guarda como
                    proporción del de la caja (vendor, marca `size` de richText y
                    element/pizarraLineas.ts, `npm run probar:lineas`); con varias, «—». En
                    las notas no hay: ahí «Tamaño» es el tope
scripts/
  probar-formas.mjs   las pruebas del reconocedor (`npm run probar:formas`): formas con
                    temblor, tamaños y giros, y letras que NO se pueden convertir
  probar-poligonos.mjs  las de las 8 formas de dibujo (`npm run probar:poligonos`):
                    cerradas, sin puntos repetidos, llenan su caja a cualquier tamaño
  probar-adjuntos.mjs  las de lib/adjuntos.ts (`npm run probar:adjuntos`): formatos,
                    nombres en el almacén, límites y lo que se acepta de una ficha
  probar-enganche.mjs  las del contorno de las formas de dibujo (vendor pizarraPoligono.ts,
                    `npm run probar:enganche`): distancia, dentro, cortes, ensanchar
  probar-unir.mjs   las de components/formas/geometriaUnir.ts (`npm run probar:unir`)
  probar-recorrido.mjs  las del recorrido de una flecha (vendor pizarraRecorrido.ts,
                    `npm run probar:recorrido`): por dónde se desliza su texto
  probar-texto.mjs  las del tamaño de un texto nuevo (components/texto/tamano.ts,
                    `npm run probar:texto`): 24 con cualquier zoom
  probar-giro.mjs   las del imán al girar (vendor pizarraGiro.ts, `npm run probar:giro`):
                    dónde se pega, con varias cosas, con Mayúsculas y los grados
  probar-iman-recta.mjs  las del imán para poner recta una flecha o línea (Plan 24, vendor
                    pizarraImanRecta.ts, `npm run probar:iman-recta`): las 8 direcciones a ±3° exactas,
                    el límite de 5°, dos referencias (un punto del medio) y el barrido de 0° a 360°
  probar-siluetas.mjs, probar-alinear.mjs, probar-foto.mjs, probar-lineas.mjs,
  probar-graficos.mjs, probar-tabla.mjs, probar-tabla-datos.mjs, probar-temas.mjs,
  probar-iconos.mjs  las del Plan 13 (`npm run probar:<nombre>`), una por pieza nueva
  probar-subrayado.mjs  (Plan 23, `npm run probar:subrayado`) la cuenta común del subrayador y lo
                    que cuelga de ella: letras, signos, media letra, varias líneas, girado, tablas
                    (varias líneas, casillas, ordenar), gráficos (todas las claves y los 6 tipos),
                    recolocar al editar
  pantalla/         (Plan 23) probar la Pizarra REAL sin tu base de datos: supabase-de-mentira.mjs
                    (PostgREST en memoria, apunta cada petición: así se mira qué columnas pide cada
                    ruta) y
                    probar-subrayado.mjs (el subrayador con el ratón de verdad: mide píxeles).
                    Se arrancan a mano (ver su cabecera y «Las pruebas del subrayador»)
  cargador-ts.mjs   para las pruebas de node: un import sin extensión busca el «.ts» (lo
                    registra `probar-temas.mjs` para probar components/temas/paletas.ts)
  preparar-iconos.mjs  Phosphor → public/iconos (índice + un JSON por grosor, sin marcas;
                    falla si Phosphor trae una categoría que no conoce). predev + prebuild
  copiar-fuentes.mjs  copia las fuentes a public/ (privacidad). predev + prebuild
  copiar-pdfjs.mjs  copia pdf.js a public/pdfjs (privacidad). predev + prebuild
  usar-excalidraw-propio.mjs  pone el dist/ de vendor/excalidraw encima del paquete
                    de npm (marca dist/PIZARRA.txt). postinstall + predev + prebuild
vendor/excalidraw/  ⭐ NUESTRA COPIA DE EXCALIDRAW 0.18.1 (Golden Rule #1). Lo cambiado,
                    en su PIZARRA.md. El texto con formato vive aquí:
  packages/excalidraw/element/richText.ts        modelo, medir, partir, dibujar
  packages/excalidraw/element/richTextEditor.ts  el editor (TipTap) al escribir
  packages/excalidraw/actions/actionPizarraText.tsx  botones del panel y atajos
  packages/excalidraw/element/pizarraLapiz.ts    cómo dibuja cada lápiz del estuche
  packages/excalidraw/element/pizarraFormas.ts   enganchar una flecha a una caja
  packages/excalidraw/element/pizarraTramos.ts  (Plan 23, PURO: `npm run probar:subrayado`) LA cuenta
                    común del subrayador: de la raya a las LETRAS (una letra entra si la raya cubre su
                    mitad o más; los signos cuentan; solo se quitan los espacios de las puntas; el
                    70 % de la raya sobre el texto o su forma), recolocar el resaltado cuando el
                    texto cambia (`pizarraAjustarTramos`) y los trozos de 12 letras con que se dibuja
                    un texto con resaltado (el color y la letra acaban juntos)
  packages/excalidraw/renderer/pizarraSubrayadoPiezas.ts  (Plan 23) el subrayador sobre una tabla o un
                    gráfico: la raya en la caja de la pieza (girada o no) → su `customData` nuevo
  packages/excalidraw/element/pizarraSubrayado.ts  qué letras toca el subrayador en un texto
  packages/excalidraw/element/pizarraFormaCerrada.ts  qué es una forma de dibujo
  packages/excalidraw/element/pizarraGrupo.ts   el Grupo (Plan 8): qué esconde uno plegado,
                    su contador y sus medidas
  packages/excalidraw/element/pizarraTexto.ts  el tamaño de un texto suelto NUEVO (lo
                    calcula la Pizarra: components/texto/tamano.ts)
  packages/excalidraw/element/pizarraGiro.ts  girar con IMÁN (PURO): a menos de 5° de un
                    múltiplo de 45° se queda en él; lo pinta `pizarraPintarGiro` (renderSnaps.ts)
  packages/excalidraw/element/pizarraImanRecta.ts  (Plan 24, PURO: `npm run probar:iman-recta`) el
                    imán para poner RECTA una flecha o línea: a menos de 5° de horizontal, vertical o
                    diagonal, la punta se pega (`pizarraImanRecta`) y `pizarraTramoRecto` dice si un
                    tramo ya cayó exacto. Se usa en App.tsx (línea o flecha NUEVA al arrastrar) y en
                    `linearElementEditor.ts` (`handlePointDragging`: una punta o un vértice de una que
                    ya está); la raya azul son `appState.snapLines` de siempre (`renderSnaps.ts`)
  packages/excalidraw/pizarraLaser.ts  los ajustes del láser que pone la Pizarra (sin
                    tocar, los de Excalidraw: rojo, 4 px, 1 s) y el modo «mientras»
  packages/excalidraw/element/pizarraTinta.ts  la letra BLANCA al empezar a escribir en una
                    forma de relleno oscuro (luz < 0,3; `startTextEditing` en App.tsx)
  packages/excalidraw/element/pizarraAjuste.ts  (Plan 17; antes pizarraNota.ts) qué formas
                    ajustan su letra, su tope, «Auto» (20 %), la marca de una forma nueva y
                    `pizarraMigrarAjuste` (notas y formas de antes, al abrir); la letra que
                    CABE, en `pizarraLetraQueCabe` (textElement.ts)
  packages/excalidraw/element/pizarraGoma.ts  (Plan 17, PURO: `npm run probar:goma`) el borrador
                    «A trozos»: qué parte de un trazo se lleva la goma y qué trozos quedan;
                    los ajustes, en pizarraBorrador.ts
  packages/excalidraw/element/pizarraFormaCerradaGeometria.ts  su caja de verdad y su
                    contorno, para engancharle flechas (Plan 7; lo puro, en pizarraPoligono.ts)
  packages/excalidraw/element/pizarraUnir.ts     la flecha entre dos formas y recolocar
                    las de codo al cambiar de forma (Plan 7)
  packages/excalidraw/element/pizarraRecorrido.ts  por dónde se desliza el texto de una
                    flecha (Plan 7, PURO)
  packages/excalidraw/actions/actionPizarraFormas.ts  relleno, color del borde y color
                    del texto POR SEPARADO (la barra de las formas)
  packages/excalidraw/scene/pizarraZoom.ts   el zoom como Canva y AI Studio: cuánto
                    multiplica un giro de la rueda y un botón (los topes, en constants.ts)
  packages/excalidraw/renderer/pizarraDiminuto.ts  lo diminuto en sencillo (≤ 8 px en
                    pantalla, calibrado contra la exportación) y rehacer por turnos de 12 ms
  Plan 13 (lo puro, sin imports): element/pizarraSilueta.ts (las 6 siluetas),
                    pizarraFoto.ts (la foto de una forma y `pizarraArchivoDe`),
                    pizarraLineas.ts (líneas de alto distinto: tamaño por palabra),
                    pizarraPiezas.ts (qué pieza es), pizarraDibujo.ts (los trazos de una
                    pieza), pizarraGrafico.ts y pizarraTabla.ts (sus cuentas); y
                    renderer/pizarraPiezas.ts (las pinta en el lienzo y en SVG). La lista
                    de enganches, en PIZARRA.md
  packages/excalidraw/dist/  COMPILADO y en el repo. No se edita a mano
types/global.d.ts   declara window.EXCALIDRAW_ASSET_PATH, __pizarra, __pizarraHerramientas y
                    __pizarraPaginas (las páginas, solo en `npm run dev`)
public/fonts/       GENERADO por el script. No se edita a mano
public/pdfjs/       GENERADO por el script. No se edita a mano
public/iconos/      GENERADO por preparar-iconos.mjs (fuera de git y del lint)
THIRD-PARTY-NOTICES.md  las licencias de lo de otros (también en /creditos)
db/migrations/      0001_wb_guardado.sql, 0002_wb_adjuntos.sql, 0003_wb_notas.sql y
                    0004_wb_paginas.sql y 0005_wb_estilos.sql (Plan 20, los estilos «Tuyos»;
                    aplicada el 2026-09-30 con AI Studio idéntico antes y después) (+ .deshacer.sql; el de la 0004 pierde las páginas 2
                    y siguientes). Aplicadas vía MCP. La 0006_wb_contexto.sql añadió una columna (2026-10-02) y la
                    0007_wb_quitar_contexto.sql la quitó (2026-10-06): no queda nada. La
                    0008_wb_colores.sql (Plan 26, los colores fijos; aplicada el 2026-10-06 con AI
                    Studio idéntico antes y después) crea `wb_colores`: una fila por lista, `datos`
                    jsonb y `rev` para escribir con comprobación; sin dueño todavía (`propietario ''`). La
                    0009_wb_carpetas_padre.sql (Plan 28, las subcarpetas; aplicada el 2026-10-06 con AI
                    Studio idéntico antes y después) añade `padre_id` a `wb_carpetas`: clave foránea a sí
                    misma con `on delete cascade` (borrar una carpeta se lleva sus subcarpetas; las
                    pizarras no se borran: `carpeta_id` sigue en `set null`). Deshacer = carpetas planas
docs/               auto-blindaje.md (errores) · auditorias.md (qué se ha revisado)
                    · separar-de-ai-studio.md (la mudanza futura, paso a paso)
```

**La pieza central es `components/Pizarra.tsx`**: ahí se monta el lienzo y se enchufan las
piezas de alrededor (gestos, rueda, menú), por fuera. **Lo que no se puede por fuera —el texto
con formato, las fuentes— está en `vendor/excalidraw/`** (Golden Rule #1).

---

## Árbol de decisión

```
"No me gusta X de la pizarra"   → components/Pizarra.tsx, por props (UIOptions, zenMode,
                                   gridMode…). Si no hay prop, código nuestro alrededor;
                                   si ni así, por dentro en vendor/excalidraw (regla #1)
"El texto: negrita, cursiva,
 colores, resaltado, listas,
 enlaces, cómo se escribe"      → vendor/excalidraw/…/element/richText.ts (medir y dibujar),
                                   richTextEditor.ts (escribir), actions/actionPizarraText.tsx
                                   (panel y atajos). Después: npm run excalidraw:construir,
                                   reiniciar el servidor y repetir las pruebas T- de abajo
"Fuentes o tamaños del texto"   → vendor/excalidraw/scripts/importar-fuentes.mjs (la lista)
                                   y components/PizarraFontSize.tsx (los tamaños de Miro)
"Cambiar colores o tipografía"  → app/globals.css. Excalidraw expone variables CSS propias
"Sale un aviso de fuentes" o
"pide algo a un CDN"            → falló la copia: npm run fuentes, y revisa el orden en
                                   components/CargadorPizarra.tsx (la variable ANTES del
                                   import dinámico)
"La pizarra sale a 0 px"        → el contenedor perdió la altura: components/Pizarra.tsx
"Cómo se mueve el tablero /
 arrastrar / seleccionar /
 botón derecho"                 → components/useMoverTablero.ts. Repetir TODAS las pruebas
                                   de abajo («Cómo se prueba»), no solo que «se mueve»
"Qué hace la rueda"             → components/useRuedaRaton.ts (+ el selector, en
                                   components/MenuPrincipal.tsx)
"El zoom: hasta dónde llega,
 cuánto avanza la rueda o un
 botón, «ajustar a la pantalla»" → vendor/…/constants.ts (MIN_ZOOM 0,01, MAX_ZOOM 5),
                                   scene/pizarraZoom.ts (la cuenta), components/App.tsx
                                   (`handleWheel`) y actions/actionCanvas.tsx (botones y
                                   `zoomToFitBounds`). Pruebas ZO-…
"Va a tirones o se para al
 alejar con muchas cosas; lo
 lejano se ve distinto"         → vendor/…/renderer/pizarraDiminuto.ts (lo diminuto y los
                                   turnos) y `generateElementWithCanvas` en renderElement.ts.
                                   Medir con una pizarra de pruebas CARGADA (ZO-5…ZO-7)
"Añadir/quitar algo del menú"   → components/MenuPrincipal.tsx. Una fila nueva se CALCA a
                                   sus vecinas midiendo (margen 1, borde 1, relleno 8, icono
                                   16×16 con trazo 1): ver sus reglas en app/globals.css
"El guardado / sale «Sin
 conexión» / «Cambiada en otra
 pestaña»"                      → components/paginas/guardado.ts (navegador) y
                                   lib/pizarras.ts, «Páginas» (servidor). Repetir G-1…G-6
                                   y PG-3, PG-6, PG-7 de abajo
"Las páginas: la franja, el menú
 «⋯», cambiar, ordenar, copiar"  → components/paginas/ (FranjaPaginas.tsx lo que se ve,
                                   usePaginas.ts lo que hace) y las rutas `paginas`. El
                                   deshacer de cada página: vendor `pizarraCambiarPagina`.
                                   Pruebas PG-…
"Tocar la base de datos"        → migración nueva en db/migrations/ con su .deshacer.sql,
                                   foto de AI Studio antes y después, y SOLO con permiso.
                                   Nunca algo sin prefijo wb_ (regla #7)
"Listar pizarras"               → lib/pizarras.ts, SIN pedir `documento` (regla #8)
"El panel: barra lateral,
 tarjetas, lista, carpetas,
 papelera"                      → components/panel/* (qué se ve) + app/acciones.ts (qué
                                   cambia) + app/(panel)/panel.css (cómo se ve). Repetir
                                   las pruebas P-… de abajo
"Las carpetas: plegar «Carpetas»,
 subcarpetas, mover, borrar con
 hijas, el tope de niveles"     → components/panel/ArbolCarpetas.tsx (la sección, cada nodo, su menú
                                   «⋯»), lib/carpetas.ts (las reglas: `npm run probar:carpetas`,
                                   añadir el caso ANTES de tocar nada) y lib/pizarras.ts (`crearCarpeta`,
                                   `moverCarpeta`, `eliminarCarpeta`: la cascada es de la base de datos,
                                   migración 0009). Qué está plegado: `usePreferencia` y
                                   `usePreferenciaConjunto` (usePreferencia.ts, localStorage). Pruebas CA-N…
"Colores"                       → blanco y negro, decisión de Alejandro (2026-09-26).
                                   Panel: tokens --p-* en app/(panel)/panel.css. Dentro de
                                   la pizarra: el bloque «Blanco y negro» de globals.css
                                   (sustituye el violeta de Excalidraw; lo dibujado no).
                                   Incluye la opción elegida del panel de colores (aro
                                   negro, solo en `.buttonList`), la barrita de Opacidad y
                                   el recuadro de selección (`--color-selection`: casi
                                   negro también en oscuro, porque ahí el lienzo se invierte)
"El botón «← Mis pizarras»"     → components/BotonMisPizarras.tsx + sus reglas en
                                   globals.css, calcadas al botón del menú (medido)
"La barra de herramientas: dónde
 va, centrada, compacta, en el
 móvil, la de Excalidraw"       → el bloque «La barra de herramientas» de app/globals.css
                                   (sitio, compacta, deslizando, móvil) y
                                   components/BarraHerramientas.tsx (móvil, plegar). La de
                                   Excalidraw se esconde en «SIN la barra de herramientas de
                                   Excalidraw»; la fila del menú del móvil, en «MÓVIL: la fila
                                   del menú, ARRIBA». Los paneles: components/panelesIzquierda.ts.
                                   Repetir las pruebas BH-… de abajo
"El puntero láser: su panel, la
 estela, el atajo de la L"      → components/laser/ (panel, ajustes, atajo) y vendor:
                                   laser-trails.ts (grosor y duración de cada estela),
                                   animated-trail.ts (el modo «mientras»), cursor.ts (su
                                   cursor) y pizarraLaser.ts. Pruebas LA-…
"La barra: un botón, un icono,
 el nombre"                     → components/BarraHerramientas.tsx (qué hace cada botón),
                                   components/iconosBarra.tsx (iconos: nada copiado de
                                   Canva ni de Miro) y el bloque «La barra de herramientas»
                                   de globals.css. Repetir las pruebas N-… y BH-… de abajo
"El estuche de Dibujo, los
 lápices, el subrayador"        → components/EstucheDibujo.tsx (lo que se ve y se elige) y
                                   vendor/…/element/pizarraLapiz.ts (cómo dibuja cada
                                   lápiz). Repetir las pruebas E-… de abajo
"Un garabato no se convierte
 (o se convierte sin querer)"   → components/formasPerfectas/reconocer.ts. Añadir el caso a
                                   scripts/probar-formas.mjs ANTES de tocar un umbral, y
                                   `npm run probar:formas` (todos, también los negativos)
"La forma sale con otro estilo,
 la flecha no se engancha"      → components/formasPerfectas/construir.ts (+ pizarraFormas.ts
                                   en vendor/). Pruebas F-… de abajo
"El gesto: quieto, vista previa,
 Ctrl+Z"                        → components/formasPerfectas/useFormasPerfectas.ts. F-2,
                                   F-3 y S-3 SIEMPRE (el deshacer es lo que más se rompe)
"La flecha: su panel, un clic,
 su barra, las puntas"          → components/flechas/* (panel, tipos, puntas) y la rama
                                   `flechas` de components/formas/BarraForma.tsx (la barra).
                                   El clic de 160 px: vendor App.tsx (`PIZARRA_LARGO_CLIC`);
                                   «Dar la vuelta»: vendor actionPizarraFormas.ts. Pruebas FL-…
"Las formas (botón «Formas»):
 qué formas hay, cómo salen"    → components/formas/catalogo.ts (cuáles y el tamaño de un
                                   clic), poligonos.ts (el contorno de las de dibujo:
                                   `npm run probar:poligonos`) y HerramientaForma.tsx (poner
                                   una: clic, arrastrar, escribir al momento). Pruebas FO-…
"Los interruptores «Relleno» y
 «Borde» de las formas nuevas;
 la letra blanca sobre oscuro"  → components/formas/estiloNuevas.ts (qué se guarda y qué
                                   lleva la nueva), PanelEstilo.tsx (cómo se ven) y
                                   HerramientaForma.tsx (se aplica al nacer). La letra:
                                   vendor/…/element/pizarraTinta.ts. Pruebas FO-9…FO-13
"La barra de encima de una forma,
 una ventanita, un color"       → components/formas/BarraForma.tsx (+ Colores.tsx, que
                                   comparte el estuche: repetir E-5). Los colores por
                                   separado, en vendor/…/actions/actionPizarraFormas.ts.
                                   Pruebas BF-…
"Sale el panel viejo de Excalidraw
 (Trazo, Fondo, Rellenar…), o una
 mezcla / un trazo / una imagen /
 una ficha sin su barra"        → el panel se esconde en el ordenador con UNA regla (globals.css,
                                   «El panel de estilo de Excalidraw, FUERA»; en el móvil se
                                   queda: es la paleta). Qué barra sale para cada cosa:
                                   `leerInfo` en components/formas/BarraForma.tsx (las
                                   piezas, en piezas/BarraPieza.tsx). Pruebas SP-…
"Los «+» de los lados: el clic,
 la silueta gris, el letrero"   → BotonesMas en BarraForma.tsx y `pizarraCrearNodoEnlazado` /
                                   `pizarraDondeNodoEnlazado` (vendor: App.tsx y
                                   flowchart.ts). Pruebas MA-…
"Arrastrar un «+», el menú, a
 qué se une, por qué lado llega" → components/formas/UnirFormas.tsx (el gesto y el menú),
                                   geometriaUnir.ts (los lados: `npm run probar:unir`),
                                   VistaUnir.tsx (lo que se dibuja) y vendor
                                   `pizarraConectar` / `pizarraFormaParaUnir` (App.tsx) y
                                   element/pizarraUnir.ts. Pruebas UN-…
"Una flecha no se engancha bien
 a una forma de dibujo"         → vendor element/pizarraFormaCerradaGeometria.ts (su caja y
                                   su contorno) y sus ramas en binding.ts, collision.ts,
                                   distance.ts y shapes.tsx. Pruebas EN-…
"El asa de girar"               → vendor element/transformHandles.ts (dónde, DEBAJO) y
                                   resizeElements.ts (la cuenta del ángulo, 3π/2). GI-…
"Al girar no se queda recto, se
 pega donde no debe, los grados
 o la cruz azul"                → vendor element/pizarraGiro.ts (el imán: `npm run probar:giro`),
                                   su uso en resizeElements.ts (una cosa y varias) y
                                   `pizarraPintarGiro` en renderer/renderSnaps.ts (lo que se
                                   pinta). Pruebas GI-5…GI-9
"Una flecha o línea no se pega a
 recto, se pega donde no debe o
 la raya azul parpadea"          → vendor element/pizarraImanRecta.ts (la cuenta: `npm run
                                   probar:iman-recta`), sus 2 enganches (App.tsx, rama de la línea
                                   NUEVA de `onPointerMoveFromPointerDownHandler`, y
                                   `handlePointDragging` en linearElementEditor.ts) y la raya:
                                   `pizarraRayasDeRecta` + el borrado de `snapLines` al pasar el
                                   ratón (App.tsx). Pruebas IM-…
"Un clic no hace nada (miniatura
 de página, lienzo)"             → primero `__pizarra.getAppState().cursorButton`: si dice «down»
                                   sin tener nada pulsado, es lo de docs/auto-blindaje.md (vendor
                                   App.tsx, `handleCanvasPointerDown`, el «down» con su «up»). Si
                                   no, el CHIVATO (components/chivato/, solo `npm run dev`): sale
                                   en la terminal como `[browser] [chivato] …`. Pruebas CL-…
"El texto de una flecha: cogerlo,
 deslizarlo, dónde se queda"    → vendor element/pizarraRecorrido.ts, linearElementEditor.ts
                                   (`getBoundTextElementPosition`) y el gesto en App.tsx
                                   (`pizarraEtiquetaEn`, `pizarraMoverEtiqueta`). ET-…
"Bloquear / desbloquear, el
 candado, «no puedo soltarlo»,
 «lo bloqueado se mueve/estira»" → el clic: components/useClicBloqueado.ts; arrastrar
                                   encima: useMoverTablero.ts; el candado encima:
                                   BarraForma.tsx; el teclado y el doble clic:
                                   vendor/…/element/pizarraBloqueo.ts, actions/manager.tsx
                                   y App.tsx (`pizarraElegirBloqueado`); estirar:
                                   element/resizeTest.ts. Pruebas CA-… e I-1…I-8, con
                                   ARRASTRES DE VERDAD (los simulados no mueven nada)
"Una forma vacía no se agarra
 por dentro / gana a lo de debajo" → vendor/…/element/collision.ts
                                   (`pizarraAgarreSoloInterior`) y `getElementAtPosition` en
                                   App.tsx. Repetir MA-2 e I-1…I-4
"El subrayador no resalta hasta
 el final, deja fuera un signo, no
 funciona en una tabla, un gráfico
 o el nombre de un grupo"       → la CUENTA, una sola para todo: vendor/…/element/pizarraTramos.ts
                                   (`npm run probar:subrayado`: añadir el caso ANTES de tocar un
                                   umbral). Cada sitio solo pone sus líneas y letras medidas: textos,
                                   element/pizarraSubrayado.ts; casillas, pizarraTabla.ts
                                   (`pizarraTablaTramoDeRaya`); gráficos, pizarraGrafico.ts
                                   (`pizarraGraficoTramoDeRaya`, cada texto con su `clave`);
                                   nombres de grupo, pizarraGrupo.ts. Qué piezas mira y de qué color:
                                   components/formasPerfectas/subrayado.ts. Pruebas SB-… y SBV-…
"El resaltado se ve corto o se
 pisa con la letra siguiente"   → vendor/…/element/richText.ts (`drawRichText` y el SVG: un texto con
                                   resaltado se dibuja en trozos de 12 letras, cada uno donde dice
                                   la medida) y `pizarraTrozosDe` (pizarraTramos.ts). Medir con
                                   scripts/pantalla/probar-subrayado.mjs (DPR 1-2, zoom 0,5-2)
"Quitar el resaltado de un
 gráfico, un grupo o una tabla" → «Quitar resaltado» en el «⋯» del gráfico y del grupo
                                   (components/comunes/menuMas.tsx + BarraPieza.tsx / BarraForma.tsx);
                                   en la tabla, «Resaltado» → «Sin resaltar» dentro de «Color del
                                   texto» (components/tabla/ControlesTabla.tsx)
"«Pasar a texto» lee mal, no lee
 o tarda"                       → qué se le pide a Gemini y cómo: lib/escritura.ts (el
                                   encargo, el modelo, la clave). Cuándo se manda, qué se
                                   junta y cómo queda el texto (tamaño, sitio, color):
                                   components/pasarATexto/usePasarATexto.ts. Cada lectura
                                   CUESTA: probar con pocas y contarlas. Pruebas X-… de abajo
"Cambiar la clave o el modelo
 de Gemini"                     → la línea GEMINI_API_KEY / GEMINI_MODEL de .env.local y
                                   reiniciar el servidor por el puerto (ver «Supabase: lo
                                   que hay que saber»). La clave NUNCA por el chat
"Redes sociales: el panel, qué
 enlaces vale, qué dice"        → components/publicaciones/PanelRedes.tsx y lib/publicaciones.ts
                                   (`reconocerEnlace`, `MENSAJES`: añadir el caso a
                                   scripts/probar-publicaciones.mjs). Pruebas RS-…
"Una publicación no sale, sale
 sin portada o con otros datos" → lib/redes.ts (lo que se pide a cada red y cómo se lee).
                                   Probar la ruta con curl ANTES que en la pizarra
"La ficha de una publicación: su
 aspecto, su tamaño"             → components/publicaciones/ficha.ts (y `base`: si cambia, el
                                   reproductor deja de coincidir). Pruebas RS-4 y RS-6
"El reproductor de una publicación:
 no coincide, no se cierra,
 Ctrl+V de un enlace"            → components/publicaciones/CapaPublicaciones.tsx (+ la
                                   geometría de adjuntar/geometria.ts). Pruebas RS-5 y RS-6
"Adjuntar: el panel, qué
 formatos, cuánto pesa"         → components/adjuntar/PanelAdjuntar.tsx (el panel) y
                                   lib/adjuntos.ts (formatos y límite: un tipo nuevo, TAMBIÉN
                                   en una migración para wb-archivos). Pruebas A-… de abajo
"Una ficha sale mal (sin
 fotograma, sin portada, fea)"  → components/adjuntar/leer.ts (qué se saca del archivo) y
                                   ficha.ts (cómo se dibuja). Antes, ¿la pestaña está a la
                                   vista? Chrome no carga vídeos en una oculta
"No se reproduce, el ▶ no
 responde, se recorta"          → components/adjuntar/CapaAdjuntos.tsx (+ geometria.ts). El
                                   vídeo que no llega, en la ruta adjuntos/[archivo] (GET)
"No sube, se corta, «Reintentar»" → components/adjuntar/subidas.ts (navegador) y
                                   lib/pizarras.ts, «Adjuntos» (servidor, subida TUS)
"Las formas como notas: la letra
 que encoge, «Auto», el tope,
 Tab, los colores de nota"      → (Plan 17: ya no hay «Notas») vendor element/pizarraAjuste.ts
                                   y `pizarraLetraQueCabe` (textElement.ts); la acción
                                   actions/actionPizarraTope.ts; fuera, formas/useTabFormas.ts
                                   (Tab y Ctrl + flecha), formas/coloresNota.ts y «Tamaño» /
                                   «Relleno» en formas/BarraForma.tsx. `npm run probar:ajuste`.
                                   Pruebas P17-…
"El «+» o Ctrl + flecha: dónde
 sale la forma nueva"           → vendor element/flowchart.ts (`pizarraPosicionNodoEnlazado`:
                                   el primer hueco libre; sin flecha desde el Plan 17)
"El borrador: «Entero» o
 «A trozos», la goma"           → components/borrador/ (panel, ajustes, el círculo) y vendor
                                   pizarraBorrador.ts, element/pizarraGoma.ts y
                                   `pizarraGomaPasar` en App.tsx. Pruebas P17-…
"Una flecha del MCP pasa por
 encima de otras piezas"        → lib/mcp/geometria.ts (`piezasEnMedio`, `rodeo`),
                                   components/mcp/ejecutar.ts (`rodeoEntrePiezas`,
                                   `conectarEnCodo`) y vendor `pizarraFlechaEntre(…, carril)`
"El texto: el botón «Texto», su
 barra encima, de qué tamaño
 sale un texto nuevo"           → la rama `textos` de components/formas/BarraForma.tsx (la
                                   barra) y components/texto/tamano.ts (el tamaño; en vendor,
                                   element/pizarraTexto.ts y sus 2 enganches en App.tsx).
                                   Clic, arrastrar y estirar son de Excalidraw. Pruebas TX-…
"El enlace de un texto: el
 letrerito «Abrir», no se abre" → components/texto/EnlaceAlPasar.tsx (cuándo sale y dónde)
                                   y vendor `pizarraEnlaceEn` / `pizarraEnlaceEnEscena`
                                   (App.tsx) + `getRichTextLinkSegmentAt` (richText.ts).
                                   Pruebas TX-12
"La letra de una forma no cabe,
 va a saltos o la forma crece"  → vendor/…/element/pizarraAjuste.ts y `pizarraLetraQueCabe`
                                   en textElement.ts; los «si ajusta, no crece», en PIZARRA.md
                                   (Plan 17). Medir con el texto NUEVO (docs/auto-blindaje.md).
                                   Pruebas P17-2 y T-2
"Los grupos: crear, color,
 nombre, plegar, la lista"      → la pieza es el marco de Excalidraw: su aspecto, el fondo, el
                                   nombre, borrar con todo, crecer y plegar, en vendor/
                                   (element/pizarraGrupo.ts y lo que lista PIZARRA.md, Plan 8).
                                   Por fuera: components/grupos/ (Ctrl+G, lista), la rama
                                   `grupo` y el «Agrupar» de formas/BarraForma.tsx, y el clic
                                   en useClicBloqueado.ts. Pruebas GR-…
"La carpeta (grupo plegado): su
 dibujo, el nombre dentro,
 estirarla, el doble clic"      → vendor: element/pizarraGrupo.ts (medidas y contorno),
                                   renderer/renderElement.ts y staticSvgScene.ts (el dibujo),
                                   App.tsx (`renderFrameNames`, `pizarraPlegarGrupo`, el doble
                                   clic y el estirado). Pruebas CP-…
"Algo de un grupo plegado se ve,
 se elige o sale al exportar"   → falta el filtro `pizarraSinEscondidos`/`pizarraEscondido`
                                   en ese camino de vendor/ (la lista está en PIZARRA.md).
                                   Repetir GR-11 y GR-12
"El fondo de puntitos"          → vendor/…/renderer/staticScene.ts (`pizarraPintarPuntos`:
                                   tamaño, color, hueco). Pruebas PU-…
"Las rayas azules al mover o
 estirar (alinear, huecos, imán)" → encendido: `objectsSnapModeEnabled` en Pizarra.tsx y, SIEMPRE
                                   (no se puede apagar), vendor actionToggleObjectsSnapMode.tsx,
                                   actionToggleGridMode.tsx y appState.ts. Si «no salen», antes
                                   de nada: `getAppState().objectsSnapModeEnabled` en SU pestaña; su
                                   dibujo: vendor/…/renderer/renderSnaps.ts; cuándo y dónde
                                   se ajusta: vendor/…/snapping.ts. Pruebas GU-…
"Los apuntes: el panel, la barra
 de formato, el límite"         → components/apuntes/ (Apuntes.tsx: botón, sitio y que no
                                   toque la pizarra; EditorApuntes.tsx: formato y límite;
                                   apuntes.css: aspecto) y lib/apuntes.ts (forma y cuenta).
                                   Pruebas AP-…
"Los apuntes no se guardan /
 salen los de antes"            → components/apuntes/guardarApuntes.ts (navegador), la ruta
                                   api/pizarras/[id]/notas y `guardarNotas` en
                                   lib/pizarras.ts. Repetir AP-5 y AP-7
"El panel de Láser, Dibujo o
 Borrador estorba, no se pliega
 o se queda plegado"            → `plegada` / `PLEGABLES_EN_ORDENADOR` / `elegir` de
                                   components/BarraHerramientas.tsx (qué herramientas lo hacen y
                                   cuándo se abre) y `data-plegada` en app/globals.css (lo que
                                   esconde). Pruebas PL-…
"Un panel nuevo a la izquierda, o
 uno que tapa a los otros"      → components/panelesIzquierda.ts (`PANELES_LATERALES`; su
                                   `useBorde…` en `useSitioPanel` y en el minimapa)
"Los botones Apuntes y Grupos
 (abajo) o un panel que tapa
 los apuntes"                   → la fila 2 de components/paginas/FranjaPaginas.tsx (prop
                                   `pie`, sus estilos en paginas.css) y
                                   components/panelesIzquierda.ts (dónde empiezan los paneles).
                                   Repetir AP-1, AP-2 y GR-13
"El minimapa: dónde sale, qué
 dibuja, pinchar o arrastrar"   → components/minimapa/ (Minimapa.tsx el sitio y los gestos,
                                   dibujar.ts lo dibujado, geometria.ts las cuentas:
                                   `npm run probar:minimapa`). Pruebas MM-…
"«Encajar todo» o Mayús+1 dejan
 algo debajo de una barra"      → vendor `pizarraMargenes` (App.tsx): lo que tapa la interfaz
                                   por cada lado. Algo NUEVO fijo a la izquierda, con
                                   `data-pizarra-izquierda`. Pruebas MM-7 y MM-8
"El «+» de la barra, el panel
 «Más elementos»"               → components/masElementos/ y el botón en
                                   BarraHerramientas.tsx (13 botones: `--pb-alto` y los cortes de
                                   la barra compacta en globals.css). Pruebas MS-…
"Una forma de silueta (píldora,
 cilindro…): se ve, el texto
 dentro, las flechas"           → vendor element/pizarraSilueta.ts (`npm run probar:siluetas`) y
                                   sus enganches (PIZARRA.md, Plan 13); fuera, formas/catalogo.ts
                                   y construirForma.ts. Pruebas FS-…
"Alinear y repartir"            → components/formas/alinear.ts (cuándo), VentanitaAlinear.tsx y
                                   el botón en BarraForma.tsx. Pruebas AL-…
"La foto de una forma: no se
 recorta bien, no se guarda,
 soltarla encima"               → vendor element/pizarraFoto.ts, `pizarraPintarConFoto`
                                   (renderElement.ts), `pizarraFotoEnSvg` (staticSvgScene.ts),
                                   `pizarraPonerFoto` (App.tsx); fuera, FilasFoto.tsx,
                                   SoltarEnHueco.tsx y `imagenesDe` (lib/paginas.ts). Pruebas FT-…
"Una palabra de otro tamaño:
 salta, se corta, no se guarda" → vendor element/pizarraLineas.ts y richText.ts (marca `size`),
                                   richTextEditor.ts (`PizarraFontSize`), actionProperties.tsx
                                   (`pizarraTamanoDePalabras`). ANTES de cambiar nada, la prueba
                                   T-11 (texto sin tamaños idéntico al de antes). Pruebas TP-…
"Un icono, un gráfico o una
 tabla se ve mal (o no sale al
 exportar)"                     → vendor renderer/pizarraPiezas.ts (pintar) y element/
                                   pizarraDibujo.ts, pizarraGrafico.ts, pizarraTabla.ts (cuentas;
                                   `npm run probar:graficos`, `probar:tabla`). Sus letras en el
                                   SVG: fonts/Fonts.ts. Pruebas IC-, GF-, TB-…
"Los iconos: buscar, grosores,
 el panel"                      → components/iconos/ (buscar.ts: `npm run probar:iconos`).
                                   Los datos: scripts/preparar-iconos.mjs → public/iconos. IC-…
"El relleno o el borde de un
 icono; los colores o las paletas
 de un gráfico; la barra de
 progreso con varios datos"     → icono: components/iconos/relleno.ts y su rama en
                                   piezas/BarraPieza.tsx; su pintado, vendor
                                   renderer/pizarraPiezas.ts. Gráfico: graficos/
                                   VentanitaDatos.tsx, PaletasGrafico.tsx y paletas.ts; el
                                   progreso, vendor element/pizarraGrafico.ts. Pruebas CI-…
"Editar la tabla (casillas, Tab,
 pegar, anchos) o Modo datos"   → components/tabla/ (EditorTabla.tsx; datos.ts: `npm run
                                   probar:tabla-datos`). Pruebas TB-…
"Elegir casillas, su relleno o
 color, los «+» o el asa ⋮⋮ de
 la tabla, la ▾ de Modo datos"  → components/tabla/CapaTabla.tsx (gestos y menús),
                                   seleccion.ts, ControlesTabla.tsx (la barra) y cambios.ts.
                                   Lo dibujado (grosor, letra legible, marcas del tipo): vendor
                                   element/pizarraTabla.ts (`npm run probar:tabla`). Pruebas TC-…
"El estilo (antes tema de
 colores): un color mal, las
 letras, no cambia otra página,
 el «Deshacer» del aviso, los
 tuyos"                         → components/temas/ (aplicarTema.ts, letras.ts; los colores:
                                   recolorear.ts, `npm run probar:temas`), lib/estilos/ (`npm run
                                   probar:estilos`), las rutas api/estilos y `wb_estilos` en
                                   lib/pizarras.ts. Pruebas P20-…; y
                                   `cambiarTodas`/`deshacerTodas` en paginas/usePaginas.ts +
                                   `cambiarFuera` en paginas/guardado.ts. Pruebas TM-…
"La paleta de colores: «Fijos»,
 «Recientes», «Otro color…», la
 etiqueta al pasar el ratón, copiar
 el código, la papelera o la
 chincheta, los fijos que no se
 ven igual en el móvil"         → la paleta, en components/formas/Colores.tsx (qué filas, qué `lista`)
                                   y la etiqueta, en EtiquetaColor.tsx (cuándo sale, dónde y qué
                                   botones). Dónde se guardan: components/colores/ (el almacén,
                                   `npm run probar:colores`), lib/colores.ts (la lógica), las rutas
                                   api/colores y `wb_colores` en lib/pizarras.ts. Copiar:
                                   components/comunes/copiar.ts. Un SITIO nuevo con colores: pasar
                                   `lista` y `usados` (una lista por lápiz en Dibujo; `palidos` en lo
                                   claro: resaltado, grupos, fondo; `comun` en lo demás: no hay
                                   paletas sin ellos). El fondo del lienzo: components/colores/
                                   PanelFondo.tsx. Pruebas CF-…
"Un control se ve o funciona
 distinto en otra barra o panel
 (Tamaño, Letra, un interruptor,
 una casilla, el «⋯», Escape)"   → components/comunes/ (y formas/SelectorTamano.tsx,
                                   formas/Colores.tsx): se arregla AHÍ, una vez, y lo coge todo.
                                   La paleta de un color que no sigue el tema: temas/paletas.ts.
                                   Pruebas CO-…
"Se ve mal en el móvil"         → panel: el bloque «Móvil» al final de panel.css (≤720 px).
                                   Pizarra: la fila de arriba (bloque «MÓVIL: la fila del
                                   menú, ARRIBA» de globals.css y BotonMisPizarras.tsx), la
                                   barra de abajo y las hojas (BarraHerramientas.tsx,
                                   panelesIzquierda.ts). Medir con las pruebas M-… y BH-6…BH-9
"El MCP: una herramienta nueva,
 qué recibe, lo que lee la IA"  → mcp/herramientas.mjs (las herramientas), lib/mcp/esquemas.ts
                                   (qué vale: lo comparten MCP, servidor y pestaña) y
                                   mcp/guia.md (la guía de estilo que lee la IA). Una pieza
                                   nueva: una entrada más en `Pieza` (y sus campos en `Cambio`,
                                   o zod los tira), su constructor en components/mcp/construir.ts,
                                   su rama en `anadir`/`cambiar`/`resumen` de ejecutar.ts y su
                                   línea en la guía. Lo que aún no pone: `PIEZAS_EN_ESPERA`.
                                   Tras cambiar mcp/, reiniciar el programa del MCP (su lista de
                                   herramientas se hace al arrancar). Pruebas MCP-15…
"El MCP no llega a la pizarra /
 «sin pestaña» / 401 / 504"     → mcp/cliente.mjs (dónde está la Pizarra: `PIZARRA_URL`; la
                                   llave de `.env.local`), las rutas app/api/mcp/ y
                                   lib/mcp/relevo.ts. ¿La Pizarra arrancada en ese puerto?
                                   ¿La pestaña conectada (`/api/mcp/canal`)? Pruebas MCP-…
"Una pieza del MCP sale mal"    → components/mcp/construir.ts (cómo se hace) y ejecutar.ts
                                   (cómo se mete y se guarda). Mirarla con `pizarra_ver` y con
                                   `window.__pizarra` en la pestaña
"La barra de una pieza en el
 MÓVIL: dónde va, sus hojas, las
 herramientas que se esconden"  → `data-movil` en formas/BarraForma.tsx y piezas/BarraPieza.tsx
                                   (`leerInfo`: ya no se esconde en el móvil), el bloque «Plan
                                   21» al final de globals.css y comunes/useMovil, useDeslizar,
                                   useTeclado. En encajar.ts, lo de `[data-movil]` no se mueve
                                   (lo pone el CSS). Pruebas MV-…
"Pegar de Excel o Sheets: sale
 texto, otro gráfico o la tabla
 mal"                           → lib/pegarDatos.ts (qué es: añadir el caso a
                                   scripts/probar-pegar.mjs) y components/pegar/CapaPegarDatos.tsx
                                   (cuándo se coge y cómo se mete). Pruebas PD-…
"Leer un PDF: no abre, no baja,
 la página, el panel de la
 derecha, «Leer aquí / al lado»" → components/pdf/ (VisorPdf.tsx lo que se ve y las teclas;
                                   paginas.ts qué se pinta: `npm run probar:pdf`; PanelPdf.tsx
                                   la C; pdf.ts cómo se lee), la A en adjuntar/CapaAdjuntos.tsx
                                   (`accion`, y cuándo se cierra en su `onChange`) y los botones
                                   en la rama `fichas` de formas/BarraForma.tsx. El hueco de
                                   «Encajar todo»: vendor `pizarraMargenes`. Pruebas PDF-…
"El apartado «Plantillas», la
 ventana «Nueva pizarra», la
 plantilla que se monta sola"   → components/panel/GaleriaPlantillas.tsx (tarjetas como las de
                                   «Tus pizarras»: ElementoPizarra.tsx), ElegirPlantilla.tsx,
                                   `accionNuevaPizarra` (app/acciones.ts) y
                                   components/plantillas/usePlantillaInicial.ts. Las miniaturas,
                                   public/plantillas/*.png (sacadas de la Pizarra con Nico). P20-…
"Una plantilla: dónde va cada
 cosa, sus medidas, sus colores,
 un bloque, una letra"          → lib/plantillas/ (estructuras/ el reparto de cada una;
                                   estilos.ts los colores, letras y tamaños; bloques.ts cada
                                   bloque; secciones.ts cabecera y cierre). Añadir el caso a
                                   scripts/probar-plantillas.mjs y `npm run probar:plantillas`;
                                   después, en la pestaña (P19-…): «creció» o «la letra bajó» en
                                   los avisos = la medida falla (¿letra sin cargar?:
                                   `letrasListas`). Lo que la IA puede pedir, en la sección
                                   «Plan 19» de lib/mcp/esquemas.ts (`CONTENIDOS`, `PiezaBloque`)
```

### Cómo se prueba desde aquí (comprobado, no volver a descubrirlo)

- **Se mide con `window.__pizarra`** en la consola de la pestaña: `getAppState()` da
  `scrollX/scrollY` (posición del tablero), `selectedElementIds`, `selectionElement` (el
  recuadro mientras se arrastra); `getSceneElements()` da los elementos. Nada a ojo.
- **Las pestañas las abre Claude, no Alejandro.** El plugin de Claude en Comet solo maneja
  las pestañas de su propio grupo: una que abra él a mano no se puede tocar. Se abre con
  `tabs_create_mcp` y queda en su navegador, con su sesión.
- **Arrastres reales:** `left_click_drag` del plugin de Claude en Comet. Funciona.
- ⚠️ **Sus coordenadas NO siempre son las de la última captura** (medido el 2026-09-28: la
  captura decía 1288 × 926 para una ventana de 1709 × 1229, ×1,33, pero los clics caían a
  ×1,47). Para apuntar a algo pequeño (un borde de 6 px), antes UN clic de prueba con un espía
  de `pointerdown` que diga dónde cayó, y sacar la escala de ahí.
- ⚠️ **Ese arrastre IGNORA las teclas modificadoras** (`modifiers: "shift"` no llega). Para
  probar Mayúsculas + arrastrar hay que fabricar los `PointerEvent` desde la consola.
- ⚠️ **Los eventos fabricados necesitan `pointerId: 1`** (el del ratón real). Con otro id,
  Excalidraw llama a `setPointerCapture`, el navegador lo rechaza («No active pointer») y
  Excalidraw ignora el gesto entero. Antes de fiarse de una simulación, **una prueba de
  control** que dé un resultado conocido.
- ⚠️ **Para espiar eventos, el espía no puede ir después de `useMoverTablero`**: ese hook hace
  `stopImmediatePropagation` en captura sobre `window`, así que un listener registrado más
  tarde no ve los `pointermove` que el hook se come. Parecerá que no los hay.
- ⚠️ **La herramienta tampoco sabe arrastrar con el botón DERECHO** (solo `left_click_drag`).
  Se simula con `button: 2, buttons: 2`; y el `contextmenu` que Windows manda al soltar no
  llega solo con eventos fabricados: se dispara a mano justo después del `pointerup`.
- ⚠️ **Mira `document.visibilityState` ANTES de probar.** Si Alejandro tiene delante otra
  pestaña u otra ventana, la de la Pizarra está `hidden`: Chrome frena los `setTimeout` (hasta
  1 por minuto) y congela `requestAnimationFrame`. Pasó el 2026-09-26: una prueba del botón
  derecho «falló» (se abrió el menú) solo porque la espera de 50 ms tardó más que la ventana
  de 400 ms que anula el menú. **En oculta, esperar con `MessageChannel`**, que no se frena:
  `new Promise(r => { const ch = new MessageChannel(); ch.port1.onmessage = r; ch.port2.postMessage(0); })`.
  Y no se le quita la pantalla para ponerla delante: suele estar trabajando en otra cosa.
- ⚠️ **Lo que más engaña en una pestaña oculta** (medido el 2026-09-26 con el panel):
  - **Una página del panel ABIERTA DE CERO** (navegar, recargar) se queda a medio arrancar:
    React 19.2 destapa las partes que llegan por streaming con `requestAnimationFrame`, que
    está congelado, así que las tarjetas no reaccionan a clics. **Arreglo para probar:**
    entrar desde el panel con un clic en la barra lateral (navegación interna). En una
    pestaña a la vista no pasa.
  - **Antes de pulsar, esperar a que React haya tomado el botón:**
    `Object.keys(boton).some(k => k.startsWith('__react'))`. Si no, el clic no hace nada.
    **Si no llega nunca, una captura de pantalla de la pestaña la despierta** (obliga a
    pintar un fotograma): medido el 2026-09-27, 20 s sin arrancar y lista justo después de
    la captura. Y no esperar con bucles de `setTimeout` largos: tras un rato oculta, Chrome
    los deja en uno por minuto y la herramienta corta a los 45 s.
  - **Las imágenes `loading="lazy"` no se cargan** (las miniaturas): para medirlas, ponerles
    `loading = 'eager'` desde la consola.
  - **`focus()`/`blur()` no lanzan eventos** si la ventana no tiene el foco: para confirmar
    un campo de nombre, `dispatchEvent(new FocusEvent('focusout', { bubbles: true }))`.
  - **Leer una página con `fetch` y devolver su HTML entero** lo bloquea el plugin («Cookie/
    query string data»): devolver solo booleanos y números.

**Las pruebas de mover el tablero y de la rueda** (todas pasadas el 2026-09-26; las I- y las
de Control, rehechas el 2026-09-28 al pasar a lo de Miro y Canva). Si se toca
`useMoverTablero.ts` o `useRuedaRaton.ts`, se repiten todas:

| # | Gesto | Tiene que pasar |
|---|---|---|
| I-1 | Izquierdo en vacío arrastrando | Recuadro de selección (se ve mientras) y quedan elegidas las cosas de dentro (rectángulo y óvalo, también con el ratón de verdad); el tablero, quieto |
| I-2 | Izquierdo encima de un elemento | Se mueve el elemento; el tablero, quieto |
| I-3 | Clic simple en vacío | Deselecciona (el que se rompió: ver `docs/auto-blindaje.md`) |
| I-4 | Control + izquierdo arrastrando, en un hueco o encima de una forma | Se mueve el tablero lo mismo que el ratón (100, 50 · 80, 40); la forma, quieta; la selección, la de antes |
| I-5 | Control + clic sin mover | En una forma: lo de Excalidraw (la elige), el tablero quieto. En una palabra con enlace: se abre UNA vez; Control + arrastrar desde ella mueve el tablero y NO lo abre |
| I-6 | Izquierdo con otra herramienta (rectángulo…) | Dibuja, como siempre |
| I-7 | Ctrl+Z después de mover el tablero | Deshace el último dibujo, no el movimiento |
| I-8 | Izquierdo encima de algo BLOQUEADO | Nada: ni ello, ni el tablero, ni recuadro (el de Excalidraw se queda en 0 × 0; lo que pase por encima no queda elegido) |
| I-9 | Rueda pulsada arrastrando | Se mueve el tablero (Excalidraw, de fábrica) |
| I-10 | Control + izquierdo con otra herramienta (rectángulo…) | No es la mano: lo de Excalidraw (dibuja); el tablero, quieto |
| I-11 | Página bloqueada | Izquierdo y Control + izquierdo mueven el tablero lo justo (100, 50), no el doble |
| D-1 | Derecho en vacío | Se mueve el tablero; al soltar NO sale el menú |
| D-2 | Derecho empezando encima de un elemento | Se mueve el tablero, no el elemento; sin menú |
| D-3 | Derecho con el rectángulo elegido | Se mueve el tablero, no dibuja, la herramienta sigue siendo rectángulo |
| D-4 | Clic derecho sin mover | El menú SÍ se abre |
| R-1 | Rueda en «Desplazar» | Mueve el tablero; el zoom no cambia |
| R-2 | Rueda en «Zoom» | Cambia el zoom y el punto bajo el ratón NO se mueve |
| R-3 | Ctrl + rueda en «Zoom» | Zoom, como siempre |
| R-4 | Mayúsculas + rueda en «Zoom» | Desplaza en horizontal; el zoom no cambia |
| R-5 | Recargar la página | Sigue en el modo elegido |

⚠️ **Al acabar, dejar la rueda en «Desplazar»**: la elección vive en el navegador de
Alejandro, y si se prueba en su pestaña se queda cambiada para él.

**Las pruebas del guardado** (todas pasadas el 2026-09-26). Si se toca `useGuardado.ts` o
`lib/pizarras.ts`, se repiten todas. El estado se lee en `.pizarra-guardado[data-estado]` y
lo guardado, en la base de datos (versión, elementos, ids):

| # | Qué | Tiene que pasar |
|---|---|---|
| G-1 | Dibujar, esperar, recargar | Mismos elementos, mismos ids, misma posición y zoom |
| G-2 | Soltar una imagen y recargar | Sube a `wb-archivos/<pizarra>/<imagen>`, se ve al recargar |
| G-3 | «Cortar la red» (bloquear los `PUT`), dibujar, recargar | El cambio vuelve de la copia del navegador y se sube solo |
| G-4 | Lo mismo recargando EN EL MISMO INSTANTE de dibujar | Vuelve con su tamaño final (la copia se completa al cerrar) |
| G-5 | Dos pestañas: guarda B, luego intenta A | A dice «Cambiada en otra pestaña» (409); lo de A NO llega a la BD |
| G-6 | Sin dibujar: pasar el ratón, abrir el menú, perder el foco | 0 escrituras de la copia del navegador |

⚠️ **Probar en una pizarra de PRUEBAS, nunca en una de Alejandro.** Bloquear el guardado
(`PUT`) NO basta para que las pruebas no se guarden: con cambios sin subir, la red de
seguridad deja la copia al cerrar la pestaña y al volver a abrirla la sube — que es justo lo
que debe hacer. Pasó el 2026-09-26: un rectángulo de prueba acabó guardado. Para medir sin
tocar datos: una pizarra creada para la prueba.

⚠️ **Las imágenes se meten SOLTÁNDOLAS** (`DragEvent` `drop` con `DataTransfer` sobre el
lienzo). Pegarlas con un `ClipboardEvent` fabricado no funciona en una pestaña oculta.

⚠️ **G-4 provoca una carrera de verdad, y está resuelta en el servidor** (2026-09-26): el
«último intento» al cerrar (`keepalive`) llega DESPUÉS de que la página nueva lea la versión
anterior, y las dos suben lo mismo partiendo de ella. Antes daba un falso «Cambiada en otra
pestaña»; ahora `guardarPizarra` reconoce que el dibujo ya está y responde 200. En el
registro del servidor se ve así: `GET /p/…` → `PUT 200` → `PUT 200` (el segundo, más lento:
hace la comparación). **Un 409 solo sale si el dibujo o los ajustes del lienzo son otros.**
Detalle en `docs/auto-blindaje.md`.

**Las pruebas del panel** (todas pasadas el 2026-09-26). Si se toca `components/panel/*`,
`app/acciones.ts`, `app/(panel)/*` o `BotonMisPizarras.tsx`, se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| P-1 | Abrir Inicio | La página NO trae `documento` ni `elements` (se busca en el HTML y en el RSC) |
| P-2 | «Nueva pizarra» y volver | Abre `/p/<id>`; al volver sale la primera |
| P-3 | Renombrar | Cambia en la tarjeta y en el título de la pestaña. Y DESDE DENTRO (2026-10-01, opción 2 A): clic en el nombre junto a «← Mis pizarras» → la casilla (260 × 36, con el foco); Enter → nombre y título nuevos y UNA escritura en la BD; Escape → no cambia nada. En el móvil no sale (solo la flecha) |
| P-13 | Nombre largo en la tarjeta (2026-10-01, opción 1 A) | Una línea con «…» dentro de la tarjeta (antes se salía: el `<span>` no se cortaba); al pasar el RATÓN, y solo si está cortado, la etiqueta negra con el nombre entero encima del nombre |
| P-4 | Estrella | Aparece y desaparece de Favoritos |
| P-5 | Carpetas | Crear, meter una pizarra, renombrar; Escape NO renombra; borrar la carpeta → la pizarra sigue, sin carpeta |
| P-6 | Papelera | Enviar → fuera de Inicio y `/p/<id>` da 404; Restaurar → vuelve; Cancelar NO borra; Eliminar para siempre y Vaciar → 0 filas y 0 archivos en `wb-archivos` |
| P-7 | Miniatura | Tras dibujar existe `<id>/_miniatura.png`; la tarjeta la pinta (tamaño real > 0) |
| P-8 | Buscar | «optica» encuentra «Óptica»; algo que no existe dice «Ninguna pizarra se llama así» |
| P-9 | Orden | «Nombre» respeta tildes (Óptica antes que Zeta); «Recientes» = orden de `actualizada_en` en la BD |
| P-10 | «← Mis pizarras» | Calcado al botón del menú (alto, radio, fondo, borde, sombra, color, letra); dibujar y pulsar YA → llega a la BD y la miniatura se rehace |
| P-11 | Tirada a la papelera con la pizarra abierta en otra pestaña | La abierta dice «En la papelera» y NO vuelve a mandar `PUT` |
| P-12 | Privacidad | 0 peticiones a dominios de fuera, en el panel y en la pizarra |
| M-1 | Panel a 375 px | Nada se sale (`scrollWidth` = `clientWidth`); barra lateral escondida; las tres rayas la abren (0→280 px, por encima del fondo oscuro); Escape, tocar el fondo o un enlace la cierran; tarjeta y menú «⋯» dentro de la pantalla |
| M-2 | Pizarra a 375 px | (Desde el Plan 12: BH-6 y BH-7.) La fila del menú, ARRIBA; «←» cuadrado y mide lo que el menú (36 px), con el punto del guardado a su lado; nuestra barra, abajo |
| M-3 | Direcciones que no existen | Carpeta que no existe → «Esta carpeta no está» dentro del panel; cualquier otra → «Esta página no existe». Nada en inglés |
| CA-N1 | Árbol (node) | `npm run probar:carpetas` (15 de 15): orden con tildes, huérfanas y ciclos sin perder carpetas, ancestros y descendientes, `motivoNoPuedeColgar` (sí misma, hija suya, tope de 5 niveles contando todo lo que cuelga) |
| CA-N2 | Plegar «Carpetas» (Plan 28, 2026-10-06, `100.79.70.74:3000`, pestaña oculta, pestaña recargada) | Pulsar el nombre: `aria-expanded` falso y la lista fuera; recargar → sigue plegada (`pizarra:panel:carpetas`); el «+» con ella plegada la despliega y abre el campo «Nombre de la carpeta» |
| CA-N3 | Crear y anidar | «⋯ → Nueva subcarpeta»: campo sangrado bajo su madre, la madre se despliega y se navega a la nueva; la cadena A → B → C → D → E, cada `padre_id` correcto en la base de datos. A 5 niveles, «Nueva subcarpeta» apagada con «Pasaría de 5 niveles» |
| CA-N4 | Plegar una madre y abrir directo | La flecha de la madre esconde y enseña sus hijas y se recuerda al recargar (`pizarra:panel:carpetas-abiertas`); abrir `/carpetas/<id de la E>` con eso vacío → sus 4 antecesoras abiertas y ella marcada |
| CA-N5 | El servidor también manda | Con las funciones de la barra (`ctx` sacado de React): crear una 6.ª dentro de la E → «No se pudo crear la carpeta: Pasaría de 5 niveles»; mover la A dentro de la D → «…No puede ir dentro de una de sus subcarpetas»; la B dentro de sí misma → «…No puede ir dentro de sí misma»; en la base de datos, nada cambió |
| CA-N6 | Mover | «Mover a…» no ofrece a la carpeta ni a sus descendientes, marca la madre actual, apaga con su motivo lo que pasaría del tope (la A, de 5 niveles, no cabe bajo ninguna carpeta), sangra el árbol; mover la B (con C, D y E) bajo la Z → las 4 se van con ella (SQL) |
| CA-N7 | Borrar con hijas | Aviso «Se borrarán también sus 4 subcarpetas. Las pizarras NO se borran…» y botón «Eliminar carpeta y subcarpetas»; estando dentro de una de ellas, vuelve a `/`; en la base de datos 0 filas del subárbol y la pizarra de prueba viva, con `carpeta_id` nulo (P-5) |
| CA-N8 | Aspecto (maqueta B) | Flecha a la derecha (`right: 28px`), «⋯» pegado a su derecha (167-191 y 191-215: no se pisan), todas las filas de 32 px, línea guía de 1 px bajo la madre, 15 px por nivel; un nombre largo se corta con «…» |
| CA-N9 | Otras listas | «Mover a carpeta» de una pizarra y «Usar en una carpeta» de una plantilla: el árbol en orden y sangrado (36 → 48 px) |
| CA-N10 | Móvil (375, `<iframe>`) | `scrollWidth` = `clientWidth`; tocar la flecha de una carpeta NO cierra la barra y la pliega y despliega. **Sin medir:** el dedo de verdad (el «⋯» sale siempre con `@media (hover: none)`) |
| CA-N11 | Lo de siempre | `npx next typegen && npx tsc --noEmit`, `eslint` y `npm run build` limpios; 0 errores en la consola; AI Studio idéntico tras la migración (mismos hashes) |

⚠️ **Para probar los menús «⋯» del panel desde la consola** (`Desplegable.tsx`): un `.click()` fabricado NO dispara el `mousedown` que cierra los otros, así que dos menús pueden quedar abiertos a la vez y el siguiente `find` coge el menú equivocado (parecía un fallo de «Mover a…» y era la prueba). Cerrar antes con un `mousedown` sobre `document.body` (sobre `window` lanza «parameter 1 is not of type Node»), o un menú cada vez. Y el `ctx` de `NodoCarpeta` (todas las acciones de la barra) se saca de React subiendo por `__reactFiber` desde `.carpeta` hasta un `memoizedProps.ctx`.

**Las pruebas de la barra ÚNICA** (Plan 12, pasadas el 2026-09-28 en una pizarra de pruebas en
el 3000, en `<iframe>` de cada tamaño dentro de una pestaña oculta; sustituyen a las B- de la
barra de Excalidraw en vertical, que ya no se ve). Si se toca `BarraHerramientas.tsx`,
`panelesIzquierda.ts`, `BotonMisPizarras.tsx`, sus bloques de `globals.css` o `pizarraMargenes`
(vendor), se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| BH-1 | Márgenes de «Encajar todo» | `pizarraMargenes` en el ordenador: 80 a la izquierda (barra 64 + 16), 72 arriba, 16 abajo; en el móvil, abajo 72 (la barra, `data-pizarra-abajo`: 757 − 701 + 16) y arriba 76. Y encajando de verdad (3 cosas lejos): lo dibujado en x 83 → 1690 e y 96 → 1176 de 1709 × 1192, al 22 %; Mayús+1 deja la MISMA vista |
| BH-2 | Paneles | Los 7 en x 72 (barra 64 + 8) y a la altura de su botón; los altos, subidos hasta 16 px del final (Dibujo con «A mi gusto»: 310 → 1176 en 1192). Deslizar o pulsar la barra no cierra Adjuntar, Notas ni Redes; otro botón (Texto, Bloquear) o tocar la pizarra, sí |
| BH-3 | Ordenador (1709 × 1229) | Barra 48 × 545 en x 16 (desde el Plan 13, con el «+», 48 × 602: MS-1), CENTRADA: y 323,5 con la franja plegada (lienzo 1192) y 287 con ella abierta (1119). Botones de 40 e iconos de 24. La de Excalidraw, `visibility: hidden` y 0 de sus botones alcanzables; sin avisos de ayuda desde el 2026-09-30 (`.HintViewer` con `display: none`; antes, centrado arriba, y 72). Panel de colores en x 72, Apuntes en (72, 64) hasta 16 px del final, minimapa en x 72 con su borde de abajo a 16 del final. Atajos R, O, D, A, P, X, T, E, K, 1-8, 0 marcan la barra y Q el candado. Zen y solo lectura: no sale; al salir, sí. Los 11 botones ponen su herramienta, la marcan y devuelven el foco al lienzo. El nombre al pasar el RATÓN: 8 px a la derecha de la barra (72) y centrado en el botón; con el dedo o el lápiz, no sale. «Adjuntar → Imagen» llama a `setActiveTool({ type: "image", insertOnCanvasDirectly: true })` (espía). Con los Apuntes abiertos, paneles y minimapa en x 440 (432 + 8). Tema oscuro: barra, botones y estuche con el fondo de las islas (35, 35, 41), iconos claros, el elegido (58, 58, 64). 68 peticiones, 0 fuera de localhost; 0 errores en la consola |
| BH-4 | Portátil | 1366 × 657, franja abierta (lienzo 547): compacta 40 × 449 en y 60 → 509 (con 36) e iconos de 19,2. 1280 × 609 (lienzo 499): se desliza, 40 × 423 (60 → 483), sin barra de lado, `data-mas` «fin» y, al final, «inicio»; «Grupo» se alcanza; la rueda encima no mueve la pizarra |
| BH-5 | Tablet | 768 × 954: vertical 44 × 497, centrada; 1024 × 700: vertical, cabe |
| BH-6 | Móvil, barra | 375 × 812: 359 × 48 en x 8, 8 px encima del final del lienzo (701 → 749 de 757); botones de 40 e iconos de 24; el orden acaba en «Grupo, Bloquear» y sin raya; fila deslizable (524 de 351), `data-mas` «fin» y difuminado; `scrollWidth` 375. Sin la barra ni el candado de Excalidraw; biblioteca y mano, sí. De 375 a 740 de ancho: vertical 48 × 545 con «Mis pizarras»; a 700: abajo, centrada (532), sin recargar |
| BH-7 | Móvil, arriba | Fila de Excalidraw en y 16 (347 × 52): ☰ (22, 24), «←» cuadrado 36 en x 66 (en su centro, él mismo), el punto del guardado, y deshacer/rehacer a la derecha. Con algo elegido: «←» 66 → 124 y la paleta desde 132 (no se pisan). La paleta abre sus propiedades DEBAJO de la fila (68 → 679) sin tapar la barra (701). El ☰ abre hacia abajo (80 → 525). «Sin conexión»: su texto debajo de la fila (y 72). Sin avisos de ayuda (desde el 2026-09-30; antes, con Flecha, en y 80). «Volver al contenido» en 617 → 663 (encima de la barra) y funciona. La biblioteca, abierta, tapa a «←». Página bloqueada: la barra se va y en la fila solo el ☰ (con «←» y el punto al lado); al desbloquear, vuelve. Tema oscuro: barra y fila (35, 35, 41) |
| BH-8 | Móvil, hojas | Las 7: x 8, 359 de ancho, 8 px encima de la barra, alto máximo el 60 % (454) con desplazamiento dentro; nada se sale. Formas y Notas en 6 × 2. Con Dibujo: tocar la pizarra la PLIEGA (`display: none`), el trazo sale con su lápiz (`customData.pizarraLapiz`) y sigue el lápiz; tocar Dibujo la abre y otra vez la pliega. 844 × 390 (hoja de 828 × 195) y 375 × 667, caben |
| BH-9 | Móvil, herramientas | Cuadrado de un toque: 120 × 120, `roughness 0` y escribiendo dentro. Estrella arrastrada: 120 × 96 con `customData.pizarraForma`. Un segundo dedo a media forma: 0 formas. Nota: 200 × 200 en el centro, escribiendo, y la hoja se cierra. Flecha de un toque: 160 de largo con punta. Láser: hoja, se pliega al tocar y 0 cosas en la pizarra. Forma perfecta con el dedo quieto: rectángulo limpio de 181 × 121 (`roughness 0`) |
| BH-10 | Lo de siempre | Las 11 de node, tipos, lint y `npm run build` sin errores |

⚠️ **Excalidraw hace los botones de 40 px solo si la PANTALLA física mide más de 1920 px**
(`min-device-width: 1921px`, como la de Alejandro); en el resto, de 36. Un `<iframe>` NO simula
eso: mide con los 40 de la pantalla de verdad. Se fuerza `--lg-button-size: 2.25rem` y
`--lg-icon-size: 1rem` en el `.excalidraw` del `<iframe>`, pero el corte de la barra COMPACTA de
las pantallas grandes (625) sigue mandando: con 36 de verdad el corte es 573, y ese no se puede
medir desde aquí (calculado).
⚠️ **En la pestaña oculta, los `ResizeObserver` no avisan** hasta que se pinta: un panel medido
justo después de abrirlo puede estar donde iba ANTES. Una captura de pantalla lo pone al día.
Y Excalidraw no cambia a móvil al cambiar el ancho de un `<iframe>` hasta la siguiente captura.
⚠️ **Un trazo simulado: los `pointermove` sobre el LIENZO (`canvas.interactive`), no sobre
`window`** (en `window` el dibujo sale con 1 punto). Y **tus lápices tienen «Pasar a texto»
ENCENDIDO** (`pizarra-lapices`): un trazo de prueba con el bolígrafo o el rotulador manda una
LECTURA DE PAGO a Gemini (pasó el 2026-09-28: una, 0,00034 $). Antes de dibujar, simular su
respuesta cambiando `fetch` en esa ventana solo para `/escritura`, y contar en el registro del
servidor que no llegó ninguna.
⚠️ **El nombre al pasar (`onPointerEnter` de React) se simula con un `pointerout` en el lienzo**
cuyo `relatedTarget` es el botón; un `pointerover` sobre el botón viniendo de dentro de la
página no lo lanza.

**Las pruebas de la barra NUEVA** (todas pasadas el 2026-09-27). Si se toca
`BarraHerramientas.tsx`, `iconosBarra.tsx` o su bloque de `globals.css`, se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| N-1 | Colocación (1709 × 1229) | (Desde el Plan 12, centrada: BH-3; desde el Plan 13, 48 × 602: MS-1.) 48 × 545 en x 16, y 323,5 con la franja plegada. Botones de 40, de 44 en 44 y 57 del candado a Selección. Iconos de 24 (opción C de Alejandro, 2026-09-28: un 20 % más que los 20 de Excalidraw; ~19 en un portátil; compacta, 19,2 en botones de 32) sin cambiar ni un píxel la barra: 48 × 545 antes y después. Antes del Plan 12 iba 8 px bajo la de Excalidraw (646 → 1191) |
| N-2 | Cada botón | Selección, Dibujo, Formas (rectángulo), Flecha, Texto, Borrador y Grupo (el marco) ponen su herramienta, y la barra de Excalidraw marca la misma; Notas abre su panel (pruebas NT-). Sin «Línea» desde el 2026-09-27 (está dentro de «Flecha»): 9 botones y el candado (hoy 13: con Láser, Adjuntar, Redes y el «+») |
| N-3 | Al revés | Elegir rombo o elipse en la de Excalidraw, o pulsar R, marca «Formas» en la nueva |
| N-4 | Bloquear | Candado cerrado y marcado en las dos; al soltarlo, vuelve a Selección |
| N-5 | Adjuntar | Abre y cierra su panel (pruebas A-… de abajo). Su fila «Imagen» llama a `setActiveTool({ type: "image", insertOnCanvasDirectly: true })` (se prueba con un espía: con un clic de verdad se abriría la ventana de elegir archivo en la pantalla de Alejandro) |
| N-6 | El nombre | Al pasar el ratón: el nombre exacto, 8 px a la derecha de la barra y centrado en el botón; el foco NO se queda en el botón (la barra espaciadora lo volvería a pulsar) |
| N-7 | Dónde no sale | Modo zen y solo lectura (desde el Plan 12, en el móvil y en pantallas bajas SÍ: BH-4, BH-6). En tema oscuro, los colores de las islas de Excalidraw |

**Las pruebas del estuche de Dibujo** (todas pasadas el 2026-09-27). Si se toca
`EstucheDibujo.tsx`, `element/pizarraLapiz.ts` o lo del lápiz en `renderElement.ts`:

| # | Qué | Tiene que pasar |
|---|---|---|
| E-1 | Abrir | Dibujo (barra nueva o de Excalidraw) o la tecla P abren el estuche a la derecha de la barra; si no cabe a la altura de Dibujo, sube hasta quedar 8 px por encima del zoom; el panel de Excalidraw se esconde |
| E-2 | Los 3 lápices | Cada trazo guarda `customData.pizarraLapiz` y el color, el ancho (`strokeWidth × 4,25` = grosor) y la opacidad de su lápiz. Rotulador parejo, bolígrafo como el Dibujar de antes (sin puntas afiladas, desde el Plan 5), subrayador con las puntas planas. Un clic deja un punto |
| E-3 | Memoria | Cambiar el bolígrafo no toca el rotulador; al recargar sigue el lápiz elegido y sus ajustes; el panel de Excalidraw (rectángulos…) conserva sus valores |
| E-4 | Subrayador | Letra negra bajo el amarillo: su píxel más oscuro sigue en ~(30,28,19), no en ~(142,135,70). Igual en el PNG exportado; en el SVG lleva `mix-blend-mode: multiply`; y mientras se dibuja, el lienzo del trazo a medias también multiplica |
| E-5 | Color | (Desde el Plan 26: CF-1…CF-12.) «Fijos» (los 6 del lápiz), «Recientes» y «Otro color…» al final: el elegido sale en «Recientes» (no como 7.º de los fijos) |
| E-6 | Grosor y opacidad | 4 botones, barra y casilla (escribir 70 → 70) |
| E-7 | Teclas | Escape vuelve a Selección; tras pulsar cualquier botón de la barra nueva, P funciona (el foco vuelve al lienzo) |
| E-8 | Círculo | Sigue al ratón por el lienzo, del tamaño grosor × zoom |
| E-9 | Tema oscuro | Colores, Muestra y puntos con el mismo filtro que el lienzo |
| E-10 | Móvil | (Desde el Plan 12.) El estuche es una hoja abajo (BH-8) y el trazo lleva su lápiz (`customData.pizarraLapiz`); tocar la pizarra la pliega |
| E-11 | Mientras pintas | El estuche se esconde (`data-pintando`) al empezar el trazo y vuelve al soltar |

**Las pruebas de las formas perfectas y del subrayado inteligente** (Plan 5, todas pasadas
el 2026-09-27). Si se toca `components/formasPerfectas/*`, `pizarraFormas.ts`,
`pizarraSubrayado.ts` o `change.ts`, se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| F-1 | Reconocedor | `npm run probar:formas`: todo en verde, y 0 conversiones en los negativos (espiral, nube, zigzag, «hola», letras y números pequeños…) |
| F-2 | Gesto y deshacer | Soltar enseguida → garabato. Quieto 0,7 s → vista previa; al soltar → la forma, con el color, el grosor y la opacidad del trazo y `roughness 0`. Ctrl+Z → el garabato; otro Ctrl+Z → nada |
| F-3 | Cancelar | Con la vista previa, moverse más de 10 px → desaparece; al soltar, garabato |
| F-4 | Flecha enganchada | Acaba junto a una caja → `endBinding` a esa caja, grosor ≤ 8; al mover la caja, la flecha la sigue |
| F-5 | Detalles | Recta vertical de ancho 0 (no 100); forma dibujada dentro de un marco → `frameId` del marco (ojo: Excalidraw pone los hijos de un marco JUSTO ANTES del marco, no al final de la lista) |
| F-6 | Interruptor | Apagado → nada se convierte; recordado al recargar |
| F-7 | Subrayador sin texto | Quieto → banda recta (12 puntos a la misma altura), sigue siendo subrayador |
| F-8 | Las de dos trazos y las raras | Flecha de dos trazos, cruz, estrella, corazón, tic, triángulo, rombo, círculo (ancho = alto) |
| F-9 | Tema oscuro | La vista previa pasa por el mismo filtro que el lienzo (`invert(0.93) hue-rotate(180deg)`) y se ve; al soltar, desaparece |
| S-1 | Subrayado inteligente | Sobre un texto → SOLO las LETRAS tocadas (desde el Plan 23, antes palabras enteras) con `highlight` del color mezclado (amarillo al 50 % → `#fff0a6`); el trazo desaparece. Las pruebas SB-/SBV- de abajo son las nuevas |
| S-2 | Casos | Texto suelto, dentro de una caja, girado y en dos líneas |
| S-3 | Deshacer y guardar | Ctrl+Z → vuelve el trazo y el texto SIN resaltar; otro Ctrl+Z → sin trazo; rehacer → resaltado otra vez. Al recargar, el resaltado sigue; el SVG lo lleva |
| S-4 | Lo que no | Bolígrafo sobre texto → nada; texto bloqueado → nada y el trazo se queda; una raya con menos del 70 % sobre el texto (o su forma o casilla) → se queda como trazo |

**Las pruebas del subrayador perfecto** (Plan 23, parte 2, 2026-10-02). Si se toca
`element/pizarraTramos.ts`, `pizarraSubrayado.ts`, `pizarraSubrayadoPiezas.ts`, el resaltado de
`pizarraTabla.ts`, `pizarraGrafico.ts` o `pizarraGrupo.ts`, el dibujo con resaltado de `richText.ts`,
la carpeta de `renderElement.ts`/`staticSvgScene.ts`, la etiqueta de `export.ts`,
`pizarraTramoDeNombreGrupo` (App.tsx) o `components/formasPerfectas/subrayado.ts`, se repiten.

| # | Qué | Tiene que pasar |
|---|---|---|
| SB-1…SB-15 | La cuenta común (node, `npm run probar:subrayado`) | Una raya que cubre todo resalta todo, con signos («%)», «).» y «hoy)» de las capturas del usuario); llega EXACTAMENTE donde llegó, a media palabra y nunca a media letra (≥ la mitad de la letra entra); varias líneas, texto girado, palabras de otro tamaño, un emoji o una letra con tilde suelta cuentan como UNA; solo se quitan los espacios de las puntas; el 70 % sobre el texto o su forma; recolocar al editar el texto (lo escrito al final de un resaltado no se resalta), quitar y unir tramos, comprobar lo que llega de un archivo |
| SB-16…SB-26 | Tablas (node) | Cada casilla guarda `resaltados` sobre `resaltadoTexto`; una raya por UNA fila, por una o varias casillas, con la casilla como zona; casilla de varias líneas; cortada con «…»; columna «estado» y cabecera; una tabla sin resaltado se dibuja IDÉNTICA (hashes de antes) |
| SB-27…SB-37 | Gráficos (node) | Cada texto lleva `clave` y texto entero; sin resaltado, el mismo arreglo de trazos (medido una vez contra la versión anterior: 360 combinaciones iguales; no queda como prueba en el repositorio); comprobar claves y tramos; el rectángulo detrás de SUS letras, hasta el signo; cortado con «…»; recolocar y quitar; en los 6 tipos se puede subrayar cada texto; quitar un dato o una serie reordena las claves |
| SB-38 | La tabla se pone al día | `pizarraTablaRebasada` (lo hace cada cambio guardado por `cambiarTabla`): ediciones sucesivas, una a una; sin resaltado, el mismo objeto |
| SBV-1 | El texto largo de la captura 3 | `scripts/pantalla/probar-subrayado.mjs` (Chromium, ratón de verdad): 165 letras, DPR 1 / 1,25 / 1,5 / 2 × zoom 0,5 / 1 / 1,37 / 2: el último trozo llega hasta «).» y el color acaba de 0 a 3 px DESPUÉS de la letra (el aire de la letra, que crece con el zoom), nunca antes |
| SBV-2 | Letra a letra | Una raya que acaba al 30 % de una letra no la incluye y al 70 % sí (letras 3, 6 y 9 de «Optimización»); «hoy)» y «5 %)» enteros; con «Formas perfectas» APAGADO resalta igual; UN Ctrl+Z quita el resaltado y devuelve el trazo; en negrita igual |
| SBV-3 | Tabla, gráfico y grupo | Casilla entera (`0..12`), media casilla y la fila de 3 casillas; Ctrl+Z; el SVG lleva el color; las 3 etiquetas de un gráfico (color acaba a 0 px de la letra, al 80 % de opacidad); «Quitar resaltado» desde el «⋯» (UN Ctrl+Z lo devuelve); nombre de grupo desplegado (en el DOM) y plegado (carpeta: el color acaba donde acaba el nombre ±2 px), también con el trazo empezando ENCIMA del nombre; el SVG exportado, plegado y desplegado |
| SBV-4 | **SIN medir** | Tu Windows y tu pantalla (el fallo de las capturas del usuario, el resaltado que se queda corto en un texto largo, **no se reproduce en Linux**: se arregló por construcción —dibujo en trozos de 12 letras— y está medido que no deja el color corto, pero solo tu pantalla lo confirma); el ratón y el dedo en tu portátil; el resaltado de un nombre de grupo en tema oscuro (lleva el filtro del lienzo en su fondo, medido solo por código); varias líneas en un texto girado con el ratón; el «Resaltado» de una tabla en el móvil |

⚠️ **Para probarlo en Chromium**: arrancar `scripts/pantalla/supabase-de-mentira.mjs` (puerto 54321) y la
Pizarra con `SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_SERVICE_ROLE_KEY=x PIZARRA_MCP_LLAVE=… npx next
dev -H 127.0.0.1 -p 3000`. Los textos se meten desde fuera con `convertToExcalidrawElements`: **antes hay
que «calentar» la letra** (el script lo hace), porque un texto medido antes de que cargue su letra queda
más estrecho que como se dibuja (parece un fallo del subrayador y es de la prueba). Y el trazo tiene que
EMPEZAR fuera del panel del estuche (a la derecha de x 300): si empieza debajo, el clic cae en el panel.
`probar:auditoria` AU-6 era intermitente (1 de cada 64: cambiar la última letra de la firma por «A»
cuando ya acababa en «A»): arreglada.

**Las pruebas de «Pasar a texto»** (Plan 5, fase 2, todas pasadas el 2026-09-27). Si se toca
`components/pasarATexto/*`, `lib/escritura.ts` o su ruta, se repiten. ⚠️ **Cada lectura
cuesta** (0,00034 $ medidos): contarlas, y pedir permiso para las pruebas de pago.

| # | Qué | Tiene que pasar |
|---|---|---|
| X-1 | Apagado | Escribir con el bolígrafo → 0 llamadas; los trazos se quedan |
| X-2 | «hola» | Encendido: a los ~3 s, el texto «hola» en su sitio, del color del lápiz; los trazos, fuera. Con «Como lo escribo»: Excalifont (5) y de la altura de lo escrito (escrito a 70 → `fontSize` 70); con «A mi gusto»: la letra y el tamaño de las listas (Inter 17 y 36 → 17 y 36) |
| X-3 | Escape | Escribir y pulsar Escape en seguida (se cierra el estuche) → se lee igual |
| X-4 | Un dibujo | Un círculo rápido → 1 llamada, «no es texto», el círculo se queda |
| X-5 | Subrayador | Sin interruptor y 0 llamadas |
| X-6 | Sin clave / errores | Servidor sin `GEMINI_API_KEY` → 503 `sin-clave`, sin llamar a Google; en la pizarra, el aviso de Excalidraw («Pasar a texto: falta la clave…», también `limite` y `caido`) y los trazos se quedan |
| X-7 | Deshacer | Ctrl+Z → vuelven los trazos y se va el texto, y NO se vuelven a leer (0 llamadas); rehacer → el texto |
| X-8 | Seguir escribiendo | «casa» + una «s» mientras se lee → UN texto «casas» (la primera lectura se descarta) |
| X-9 | Dos sitios | Dos palabras lejos, una tras otra → dos lecturas, dos textos |
| X-10 | Con formas perfectas | Un rectángulo aguantado → rectángulo, 0 llamadas |
| X-11 | «Leyendo…» | Sale 6 px debajo de lo escrito, sigue al tablero al moverlo, colores de isla (también en oscuro) y se va al acabar |
| X-12 | La ruta | Sin `Origin` u otro sitio → 403; no PNG → 415; más de 1 MB → 413; id malo → 404. Ninguna llega a Google |
| X-13 | Privacidad | 0 peticiones del navegador fuera de `localhost` |
| X-14 | El estuche | Apagado → ni botones, ni listas, ni «Saldría». Encendido → «Como lo escribo» elegido y sin listas; «A mi gusto» → Letra (30 letras en los 6 grupos del panel) y Tamaño (los 12 de Miro); pulsar dentro NO apaga el interruptor; tras elegir en una lista, el foco vuelve a la página; con el subrayador no sale nada; recordado en `pizarra-lapices`; en oscuro, la muestra con el filtro del lienzo |
| X-15 | Cabe | Con «A mi gusto» el estuche mide ~830 px: en 1710 × 1229 sube solo hasta quedar 8 px encima del zoom (331 → 1165). En una pestaña oculta tarda en subir (su `ResizeObserver` espera a que se pinte): despertarla con una captura antes de medir |

Para X-14 y X-15 **no hace falta gastar lecturas**: se simula la respuesta de Gemini cambiando
`window.fetch` en la pestaña de pruebas (solo para `/escritura`), porque lo que se prueba es lo
que pasa DESPUÉS de leer.

**Cómo lee** (20 palabras con las letras «a mano» de la Pizarra —Caveat, Permanent Marker y
Excalifont—, con tildes, ñ, ¿?, números y dos líneas): **20 de 20 bien leídas**, 14 idénticas
y 6 que solo cambian mayúsculas (5 en Permanent Marker, que escribe todo en mayúsculas).
**0,00034 $ por lectura** (≈ 1.250 tokens de entrada, casi todo la imagen; 0,34 $ cada mil) y
Gemini tarda 1,4 s de mediana. ⚠️ No es letra de una mano de verdad: la prueba buena es la de
Alejandro.

- **Letra «a mano» para probar desde aquí**: no hay datos de letra de verdad; se escriben
  palabras con letras «de palo» (arcos y rayas, con un poco de temblor) trazo a trazo con
  `PointerEvent`, como el resto de pruebas. Para medir CÓMO LEE, mejor imágenes hechas con
  las fuentes a mano de `public/fonts/Pizarra/` mandadas a la misma ruta.
- ⚠️ **La herramienta corta a los 45 s** y el resultado se pierde, pero lo que estaba
  haciendo la página SIGUE: pasó el 2026-09-27 con 20 lecturas seguidas (se hicieron, se
  pagaron y no se vieron). Los bucles largos, **en tandas** y guardando el resultado en
  `window`.
- ⚠️ **El puerto 3100 es el servidor local de ViralFeed.** Para un segundo servidor de la
  Pizarra (p. ej. `next start` con otra clave), usar otro (el 3200) y comprobar antes que
  está libre.

- **Cómo se simula un trazo en la pestaña OCULTA** (así se midió todo lo de arriba): con
  `PointerEvent` fabricados (`pointerId: 1`, `pointerType: 'mouse'`) sobre
  `canvas.interactive`, y **solo mientras dura el trazo** se cambian `requestAnimationFrame`,
  `setTimeout` y `clearTimeout` por versiones con `MessageChannel` (si no, el «quieto medio
  segundo» tarda un minuto). ⚠️ **Nunca dejarlos cambiados**: con el `requestAnimationFrame`
  cambiado para siempre, Excalidraw lo pide sin parar (24.000 veces por segundo, medido) y la
  CPU se dispara. ⚠️ **Y guardar los originales con `.bind(window)`**: un `clearTimeout`
  llamado sin su `this` da «Illegal invocation», rompe el `onChange` del guardado y **la
  página entera se desmonta** (pasó el 2026-09-27).
- ⚠️ **Las teclas de la herramienta a veces no llegan a una pestaña oculta** (Ctrl+Z «no hace
  nada»). Un `KeyboardEvent` fabricado sobre `.excalidraw` sí llega.
- ⚠️ **Al medir un arrastre, copiar los números ANTES**: Excalidraw mueve los elementos
  cambiándolos en el sitio (`mutateElement`), así que el objeto guardado antes del arrastre
  ya tiene la posición nueva y parece que no se movió.

⚠️ **`pizarra-lapices` es de Alejandro: dejarlo como estaba.** La pizarra de pruebas
comparte origen con la suya, así que los ajustes de prueba de los lápices se le quedan a él
(pasó el 2026-09-27). Al EMPEZAR, guardar su valor (`localStorage.getItem`); al ACABAR, con
el estuche cerrado, volver a ponerlo tal cual y comprobar que es idéntico. Borrarlo también
le quita sus ajustes (p. ej. «Pasar a texto» encendido).
⚠️ **Y devolver SOLO lo que la prueba tocó, no «todo como al empezar»**: Alejandro sigue
usando su pizarra mientras se prueba y puede cambiar un ajuste a la vez. Pasó el 2026-09-28:
puso la rueda en «Zoom» a mitad de una prueba, y devolverlo todo a la foto del principio se lo
deshizo (se le volvió a poner). Si una clave ha cambiado sin que la prueba la toque, es suya.
- ⚠️ **Con `requestAnimationFrame` cambiado, el cursor al pasar (`style.cursor`) no se pone
  al día**: para encontrar un asa por su cursor, buscarla ANTES de cambiarlo. El asa de girar
  está 48 px debajo de lo elegido (a zoom 1), también con varias cosas elegidas.

**Cómo se prueba el móvil sin tocar la ventana de Alejandro:** un `<iframe>` de 375×812
dentro de la pestaña de pruebas (`document.body.innerHTML = ''` y se añade), y se mide dentro
con `iframe.contentDocument`. Dos trampas: **las animaciones CSS no avanzan en pestaña
oculta** (la barra se queda a medio abrir: para medir, `style.transition = 'none'`), y
**guardar un archivo recarga la página anfitriona** (Fast Refresh) y se lleva el `<iframe>`:
hay que volver a crearlo.

**Las pruebas de las formas** (Plan 6, todas pasadas el 2026-09-27). Si se toca
`components/formas/*`, `actionPizarraFormas.ts`, `pizarraFormaCerrada.ts`, `collision.ts` o
los `pizarra*` de la API en `App.tsx`, se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| FO-1 | Abrir | «Formas» (barra nueva o de Excalidraw), R, D u O → la cuadrícula a la derecha de la barra y el panel de Excalidraw escondido; nombre al pasar el ratón; «Formas» marcado |
| FO-2 | Un clic | **(Plan 24, 2026-10-06: el MISMO tamaño con cualquier zoom)** Cada forma, a 25 · 50 · 100 · 200 · 500 %: su `clic` de `catalogo.ts` (rectángulo 160 × 100, cuadrado y círculo 120 × 120, rombo 140 × 110, las 8 de dibujo 120 × 120, píldora 160 × 70, cilindro 120 × 140…), centrada en el clic; `roughness 0`; seleccionada y en Selección. Medido: 18 formas × 5 zooms = 90 de 90 |
| FO-3 | Arrastrar | El tamaño arrastrado; con Mayúsculas, ancho = alto (hexágono 200 × 60 → 200 × 200) |
| FO-4 | Escribir al momento | Tras poner una nativa, el editor abierto; lo escrito queda dentro (`containerId`). Con candado: 2 clics → 2 formas de 120 × 120, sin editor, herramienta sigue |
| FO-5 | Deshacer | Un Ctrl+Z quita la forma entera (también las de dibujo); «Cambiar forma» ×3 → 3 Ctrl+Z vuelven de triángulo a rectángulo, estrella, hexágono; rehacer las devuelve |
| FO-6 | Las de dibujo | Cerradas (último punto = primero) y con `customData.pizarraForma`; seleccionadas SIN editar puntos (`selectedLinearElement` vacío), 4 asas que estiran la forma entera; sin el aviso «editar puntos»; al recargar siguen igual |
| FO-7 | Escape | Con la herramienta propia, vuelve a Selección; a media forma, la cancela |
| FO-9 | Interruptores (2026-09-28) | Panel de «Formas» de 226 px con «Relleno» y «Borde» debajo, apagados de fábrica; encendidos, sus colores (15 del relleno en 8 + 7; desde el Plan 26, en «Fijos» y «Recientes»), «Otro color…», opacidad del relleno (10-100) y grosor del borde (4 botones, barra y casilla, 1-20). Recordados al recargar (`pizarra-formas-estilo`) |
| FO-10 | Salen con su estilo | Relleno `#c6dcff` y borde `#1971c2` de 4: un clic con el cuadrado → 120 × 120 con ese relleno liso y ese borde; arrastrando un círculo, ya así MIENTRAS se arrastra; un triángulo y una estrella (de dibujo), igual; opacidad 50 → `#c6dcff80`. Los `currentItem*` de Excalidraw no cambian |
| FO-11 | Apagados, como antes | Relleno `transparent`, borde `#1e1e1e` de 2 |
| FO-12 | La letra | Al empezar a escribir: sobre negro (`#1b1b1f`) y azul (`#5b8def`), BLANCA (`#ffffff`, también en el editor); sobre azul claro al 50 % y rojo claro (`#ff6464`), la de siempre. «Hola» en la negra sigue blanco al recargar |
| FO-13 | Deshacer y lo de antes | UN Ctrl+Z quita la forma nueva (con su estilo) y rehacer la devuelve igual; en el clic derecho siguen «Copiar estilos» y «Pegar estilos» |
| FO-14 | Arrastrando, igual que con un clic (2026-09-28) | Rectángulo, rombo y óvalo arrastrados: `roughness 0` y sin esquinas redondeadas YA a mitad del arrastre y al soltar, y en PANTALLA rectos (se mide con el repintado en marcha: en una pestaña oculta, `requestAnimationFrame` cambiado por `MessageChannel` durante el arrastre; sin eso no se pinta mientras se arrastra y el fallo no sale). Antes: datos rectos y en pantalla redondeado y a mano hasta recargar. Redondear después con «Borde» → «Esquinas» sigue funcionando |
| FO-8 | El cuadrado (2026-09-28) | La cuadrícula empieza por Cuadrado, Rectángulo, Círculo, sin «Redondeado»; un clic → 120 × 120 centrado y escribiendo; «Cambiar forma» cuadrado → rectángulo → cuadrado: 120 → 120 × 75 → 120, mismo centro, con su texto; la cuadrícula marca la que es; con esquinas redondeadas, las conserva y UN Ctrl+Z lo devuelve; el «+» de un cuadrado crea otro igual |
| BF-1 | Sale y se coloca | Centrada 48 px encima (desde el Plan 7: por encima del «+» de arriba; antes 40); se mueve con el tablero y el zoom; se esconde al arrastrar, estirar y girar, y al arrastrar un «+» |
| BF-2 | Dónde no sale | Selección mezclada (forma + flecha, forma + texto…) → la barrita de las mezclas (desde el 2026-09-29: pruebas SP-); móvil: desde el Plan 21, la barra ABAJO y los «+» también (pruebas MV-) |
| BF-3 | Relleno | «Color de dentro» → `backgroundColor` y `fillStyle` liso; «Sin relleno» → `transparent` y la opacidad apagada; opacidad 50 (barra al soltar o casilla al salir) → `#rrggbb80` con `opacity` 100; en el PNG, rojo al 50 % sobre blanco = (255,127,127); el SVG lleva `#rrggbbaa`; no cambia el `currentItem*` |
| BF-4 | Borde | Estilo (continuo, rayitas, puntos: se ven distintos), 4 grosores + barra (al soltar) y casilla (al salir, 45 → 20); esquinas (solo rectángulo y rombo); el color cambia el borde y NO el texto; no cambia el `currentItem*` |
| BF-9 | Nombres y colores | Al pasar el ratón, la etiqueta negra 6 px encima y centrada: «Sin borde», «Discontinuo»…; también en el estuche; «Otro color…» abre el selector; #1b1b1f y #1e1e1e cuentan como UN negro. **Desde el Plan 26, en una muestra de color la etiqueta es la nueva (nombre + código + papelera o chincheta: CF-2); la de solo nombre se queda en «Sin relleno», «Automático», «Otro color…» y lo que no es un color** |
| BF-10 | Tamaño | Un clic → la lista propia hacia abajo (a los 220 ms: si llega el doble clic, no se abre), la elegida en negro; doble clic → casilla solo con números (máx. 3 cifras), Enter o salir la pone, Escape la deja; Enter NO empieza a escribir en la forma |
| BF-5 | Texto | Escribiendo con «mundo» elegida: color solo a «mundo» y el editor sigue abierto; relleno mientras se escribe → llega a la forma; sin escribir: color, letra, tamaño, negrita, vertical → al texto; Ctrl+K → la ventanita del enlace y el enlace en la palabra |
| BF-6 | Cambiar forma | Rectángulo con texto y flecha → círculo: el texto se vuelve a partir, la flecha se recoloca; las 8 de dibujo apagadas con su motivo; dibujo ↔ dibujo ↔ nativa: misma caja, misma capa |
| BF-7 | Bloquear y «⋯» | Bloquear → solo «Desbloquear»; los 6 del «⋯» (duplicar +1, eliminar −1) |
| BF-8 | Tema oscuro | Las muestras con el filtro del lienzo; la barra con los colores de las islas |
| MA-1 | Los «+» | 4 «+» (desde el Plan 7, también arriba y en las 12). Derecha → otra igual a +100 px, flecha enganchada a las dos, ya escribiendo dentro; Escape y UN Ctrl+Z la quitan (y la flecha); no salen con una ventanita abierta |
| MA-2 | Agarrar por dentro | Caja vacía: clic dentro → seleccionada; arrastrar dentro → se mueve; un texto debajo de una caja vacía dibujada después se sigue eligiendo; con cajas una dentro de otra, gana la de dentro; en un hueco, el tablero se mueve |
| BF-11 | Grosor y opacidad en directo | Arrastrando la barra del grosor, la forma cambia en cada paso (5, 9, 14); al soltar, UN Ctrl+Z vuelve al de antes (2) y rehacer, al último (14). Igual la opacidad del relleno (`#ffc6c6cc` → `80` → `4d`), también soltando FUERA de la barra. No cambia el `currentItem*` |
| CA-1 | Clic en lo bloqueado | Forma, texto, dibujo y flecha bloqueados: un clic → elegido y encima SOLO «Desbloquear»; el panel de Excalidraw, escondido; sin editor de puntos |
| CA-2 | No se cambia | Elegido y bloqueado: Supr, Retroceso, Ctrl+D, Ctrl+X, flechas del teclado, Enter, Mayús+H → nada. **Control**: desbloqueado, la flecha lo mueve (500 → 501) y Ctrl+D duplica (sin el control, parecería que las teclas no llegan) |
| CA-3 | Doble clic | Encima de lo bloqueado → ni texto nuevo ni editar; queda elegido |
| CA-4 | Arrastrar encima (ratón de verdad, `left_click_drag`) | NADA: ni lo bloqueado ni el tablero (antes se movía el tablero y parecía moverse la figura; lo eligió Alejandro). Con el DERECHO, el tablero sí se mueve |
| CA-7 | Estirar | Bloqueado y elegido: pasar por la raya de alrededor NO saca la doble flecha y arrastrarla no cambia el tamaño (340 → 340). **Control**: sin bloquear, doble flecha `ew-resize` y se estira (200 → 266) |
| CA-8 | Grupo bloqueado | Un clic elige el grupo entero con el candado; esquina y lados no estiran; dentro no sale el cursor de mover |
| CA-5 | Desbloquear | Clic en el candado → `locked` falso, sigue elegido y sale la barra entera |
| CA-6 | Lo de antes | Clic derecho encima → menú con «Desbloquear» (D-4); en vacío, «Desbloquear todo»; clic en una forma sin bloquear → la elige ella |

**Las pruebas de unir formas** (Plan 7, el 2026-09-27). Si se toca `UnirFormas.tsx`,
`geometriaUnir.ts`, `VistaUnir.tsx`, los «+» de `BarraForma.tsx`, o en vendor el enganche
(`binding.ts`, `pizarraFormaCerradaGeometria.ts`, `pizarraUnir.ts`, `flowchart.ts`), el asa
(`transformHandles.ts`, `resizeElements.ts`) o el texto de las flechas
(`pizarraRecorrido.ts`, `linearElementEditor.ts`, el gesto en `App.tsx`), se repiten. Lo
marcado **(sin medir)** no se ha comprobado todavía:

| # | Qué | Tiene que pasar |
|---|---|---|
| EN-1 | Flecha hacia las 8 | Se engancha por el CONTORNO, no por la caja. Medido: en codo, al lado inclinado del triángulo (730, no 700); recta, a su hueco exacto del hexágono (14 = 14); la esquina vacía de la caja del triángulo no engancha. Resaltado con el contorno **(sin medir a la vista)** |
| EN-2 | Moverlas | Triángulo y estrella movidos con arrastre de verdad → sus flechas (de codo) los siguen hasta su contorno |
| EN-3 | Borrar, duplicar, deshacer, recargar | Deshacer y recargar, medidos; borrar y duplicar **(sin medir)** |
| EN-4 | «+» en una forma de dibujo | Otro triángulo (`customData.pizarraForma`) a +100 y unido de contorno a contorno (796 → 944 a y 463) |
| EN-5 | Cambiar forma | Estrella con flecha → triángulo → círculo → rombo: mismo id, la flecha sigue enganchada y su punta se recoloca en el borde nuevo (rombo: a 4 px de su vértice) |
| EN-6 | Formas perfectas | Una flecha garabateada hasta una estrella se engancha **(sin medir)** |
| MA-1 | Clic en un «+» | 4 «+» (arriba también); la forma nueva sale unida, justo donde la silueta, con el editor abierto; Escape y UN Ctrl+Z la quitan (con su flecha) |
| MA-3 | Pasar por un «+» | La silueta gris en `pizarraDondeNodoEnlazado` (con un nodo ya a la derecha, en la fila de abajo: y +200); el letrero debajo del «+» y hacia fuera (x 475 = «+» − 11) |
| MA-4 | Clic o arrastre | < 4 px = clic; tras soltar, el `click` que manda el navegador NO crea otra (8 = 5 + forma + flecha + texto). Con el teclado, Enter **(sin medir)** |
| UN-1 | Arrastrar a otra forma | Guía azul, contorno y punto en su borde; la barra y los otros 3 «+» escondidos; al soltar, flecha en codo enganchada a las dos y elegida (con su barra); UN Ctrl+Z |
| UN-2 | Por dónde llega | En su centro, el lado que mira al origen (medido); por los bordes, las pruebas de node |
| UN-3 | Destinos | Rectángulo y formas de dibujo, medidos; texto suelto e imagen **(sin medir)**; el origen o cerca (40 px): nada |
| UN-4 | Soltar en un hueco | Menú a +12 del punto, 12 formas; Enter → copia exacta (160 × 100, mismos colores) centrada; rombo → 140 × 110 y estrella → 120 × 120 con los colores del origen y con cualquier zoom (medido a 25 · 50 · 200 · 500 %); editor abierto; UN Ctrl+Z quita las dos piezas |
| UN-5 | Cancelar | Escape o clic fuera con el menú: 0 piezas nuevas y el origen sigue elegido (el clic no llega al lienzo) |
| UN-6 | Rueda | Con el tablero movido a media unión, el principio de la guía se va con él (+100) y el final sigue al ratón |
| UN-7 | Marcos | La forma nueva entra en el marco donde cae su centro, y queda antes que él en las capas |
| UN-8 | Giradas | Origen girado 30°: la flecha sale justo del medio de su lado derecho girado (454,5, 446) |
| UN-9 a UN-12 | Detalles | Barra y «+» se esconden y vuelven; al recargar las uniones siguen. Tema oscuro y 375 px **(sin medir)** |
| GI-1 | Asa de girar | Debajo: agarrada a ~50 px del borde y llevada a la derecha → 4,712 rad |
| GI-2 a GI-4 | Asa y barra | Barra a 48 px encima (medido: 305 → 353); debajo (64) y a 180° **(sin medir)** |
| GI-5 | Imán (2026-09-28) | Girando una forma: 87° → 90, 43° → 45, 176° → 180, 92° → 90, 3° → 0; 80° se queda en 80. Al soltar, UN Ctrl+Z vuelve a 0 y rehacer a 90 |
| GI-6 | Lo que se pinta | Girando: la etiqueta con los grados abajo a la derecha del ratón, negra (`#1b1b1f`) y AZUL (`#3859ff`) al pegarse; pegado, la cruz de rayas azules por el centro y 40 px más allá (a 0° en horizontal y vertical; a 45°, en diagonal: vista en captura). Al soltar, nada |
| GI-7 | Varias cosas | Dos rectos: 3° → 0/0 y 41° → 45/45. Dos a 30°: +13° → 45/45. Uno a 0° y otro a 20°: +2° y −3° → 0/20 (vuelven a como estaban); +7° se queda |
| GI-8 | Mayúsculas | Saltos de 15° como siempre (28° → 30); 44° → 45 y pegado |
| GI-9 | Lo de siempre | `probar:giro` (8 de 8) y las otras 10 de node, tipos, lint y `npm run build` |
| ET-1 | Deslizar el texto | Recta y en codo: se desliza, la flecha no cambia ni se dobla (gana al punto del medio), y se para en el 95 % (679,6 de 679,55) |
| ET-2 | Se queda | Al recargar, en su sitio; al cambiar la forma de destino, en el PNG/SVG sale a su fracción del recorrido nuevo (496,9 = lo esperado) |
| ET-3 | Deshacer | Cada arrastre, UN paso; el primero vuelve al medio y SIN `customData`; rehacer lo devuelve |
| ET-4 | Escribir | «Texto en la flecha» abre el editor donde está el texto (650, 464 frente a 650, 463); Escape lo deja en su sitio |
| ET-5 | Clic | Un clic en el texto elige la flecha y no lo mueve; el cursor encima es el de mover |
| ET-6 a ET-11 | El resto | Las puntas ganan, las flechas de antes idénticas, Ctrl+clic en un enlace, en un grupo se mueve el grupo, bloqueada nada **(sin medir: hechos en el código)** |

- ⚠️ **En la pestaña oculta, el PRIMER arrastre de verdad tras cargar o recargar a veces no
  llega**: medido con un espía el 2026-09-27, solo llegó un `pointermove`, sin `pointerdown`.
  Otras veces llega y mueve el tablero de más. **Repetirlo**: el segundo o el tercero van. Los
  gestos que son código nuestro (el «+», deslizar el texto) sí se prueban con `PointerEvent`
  fabricados y los relojes cambiados (ver «Cómo se simula un trazo en la pestaña OCULTA»).
- ⚠️ **Para mandar Escape al editor de texto, al que tiene el foco** (`document.activeElement`,
  el de TipTap): con `querySelector('.excalidraw-wysiwyg')` puede salir uno viejo y la prueba
  «falla» (el texto vacío no se borra).
- ⚠️ **El texto de una flecha se lee con su sitio CALCULADO**, no con su `x`/`y` (viejo en
  cuanto se mueve la flecha): el SVG exportado o `pizarraPuntoDeLado` para comparar.

**Las pruebas de la flecha** (todas pasadas el 2026-09-27). Si se toca
`components/flechas/*`, la rama `flechas` de `BarraForma.tsx` o el clic de las flechas en
`App.tsx` (vendor), se repiten, con CLICS Y ARRASTRES DE VERDAD:

| # | Qué | Tiene que pasar |
|---|---|---|
| FL-1 | Abrir | «Flecha» → el panel (Línea, Recta, Curva, En codo) 8 px a la derecha de la barra, a la altura del botón; la última elegida marcada; el panel de Excalidraw, escondido |
| FL-2 | Elegir | Línea → sin puntas; Recta/Curva/En codo → `arrowType` sharp/round/elbow con punta final; recordado en `pizarra-flechas` |
| FL-3 | Un clic | Una flecha de 160 (con cualquier zoom desde el 2026-10-06; antes 160 ÷ zoom) desde el clic hacia la derecha, elegida, en Selección, sin zigzag (`multiElement` vacío). En codo: también 160 de ancho (antes salía 0). Con el candado de la herramienta: dos clics, dos flechas, y sigue la flecha |
| FL-4 | Arrastrar | Del largo arrastrado, como siempre; UN Ctrl+Z la quita |
| FL-5 | La barra | Tipo, puntas (5), Dar la vuelta, Color, Estilo y grosor (en directo, UN Ctrl+Z), Texto en la flecha (el editor dentro de la flecha), Bloquear (solo «Desbloquear»), «⋯». 48 px encima y centrada. No cambia el `currentItem*` |
| FL-6 | Líneas de antes (tecla L) | Su barra sin puntas ni texto; «En codo» apagado con su motivo; Curva → `roundness` |
| FL-7 | Teclas | A cambia el tipo y el panel lo marca; L marca «Línea»; Escape vuelve a Selección y cierra el panel |
| FL-8 | Con las formas | El «+» de una forma crea la flecha enganchada, que lleva la barra de la flecha; forma + flecha elegidas → el panel de Excalidraw |
| FL-9 | Rectas, nunca a mano (2026-09-30) | `currentItemRoughness` 0 al abrir; 3 flechas del botón «Flecha» y una línea (L) → `roughness` 0, y las puntas «Flecha», «Punto» y «Raya» rectas y el punto redondo (captura). 3 flechas guardadas con `roughness` 1 → al recargar, 0 en pantalla y la página sigue en su versión (abrir no guarda). Vendor `DEFAULT_ELEMENT_PROPS`, `element/pizarraRecto.ts` y `restore.ts`. Y la Biblioteca sin «Explorar bibliotecas» (`display: none`) y su texto de vacía sin mencionarlo |

Y las de siempre que tocan: FO-1, BF-4 (el «Borde» comparte el estilo y el grosor con la
flecha), MA-1, BF-2, N-2, tipos, lint y build.

Y las de siempre que tocan: E-1, E-2, E-5, X-14 (el estuche usa los colores y las listas
compartidos), I-1…I-4, G-1, P-12/T-14, tipos, lint, build y las dos de node.

- ⚠️ **Un dibujo a mano hecho con `convertToExcalidrawElements` sale INCOMPLETO** (sin
  colores, sin `groupIds`, sin `pressures`): al tocarlo, Excalidraw falla y la página entera
  se cae («This page couldn't load»). Pasó el 2026-09-27 probando el candado: parecía un
  fallo del código y era la prueba. Para un trazo de prueba, dibujarlo con `PointerEvent` o
  recargar la pizarra (al abrirla, Excalidraw completa lo que falta).
- ⚠️ **Arrastrar un ELEMENTO en una pestaña oculta no funciona** ni cambiando
  `requestAnimationFrame` (sí mover el tablero). Para I-2, un `left_click_drag` real.
- ⚠️ **En la Papelera, buscar la tarjeta por el contenedor MÁS PEQUEÑO que tenga su id y su
  botón «Opciones de…»**: subir un número fijo de padres llega a la barra lateral y abre el
  menú de una carpeta de Alejandro (pasó el 2026-09-27; no se pulsó nada).

⚠️ **Recompilar Excalidraw con la Pizarra ABIERTA en `npm run dev` puede subir un dibujo
viejo.** Pasó el 2026-09-27 (ver `docs/auto-blindaje.md`). Orden obligatorio: parar el
servidor por el puerto → `npm run excalidraw:construir` → `npm run dev`.

**Las pruebas de «Adjuntar»** (2026-09-27, en una pizarra de pruebas en el 3200). Si se toca
`components/adjuntar/*`, `lib/adjuntos.ts`, las rutas de `adjuntos` o lo de «Adjuntos» de
`lib/pizarras.ts`, se repiten. Los archivos de prueba se hacen en la propia pestaña: vídeo
WebM con `MediaRecorder` sobre un lienzo, un WAV escrito a mano, un PDF de 3 páginas escrito a
mano (texto de objetos y su `xref`) y `.txt`, `.md` y `.docx` de relleno. Se meten por el
`input` del panel (`files` de un `DataTransfer` + `change`), soltando y pegando.

| # | Qué | Tiene que pasar |
|---|---|---|
| A-1 | Panel | 226 × ~222, relleno 10, radio 8, filas de 34, título 12 px `#7a7a7a` (lo del estuche), 8 px a la derecha de la barra y 8 px por encima del zoom (sube desde «Adjuntar»); «Adjuntar» marcado mientras está abierto; Escape, otro clic en «Adjuntar» y elegir otra herramienta lo cierran; en oscuro, los colores de la barra |
| A-2 | Imagen | La fila llama a la herramienta de Excalidraw con `insertOnCanvasDirectly: true`; una imagen soltada sola la mete Excalidraw (sin `customData`) y se sigue recortando con doble clic |
| A-3 | Ficha y deshacer | Cada tipo: UNA imagen seleccionada, en el centro de la vista, con su `customData.pizarraAdjunto`, WebP de 4-6 KB; vídeo 320 × 212, audio 260 × 64 (44 barras), PDF 200 × 296 («3 páginas»), TXT/MD/Word 200 × 186 con icono; varias, una al lado de otra a 16 px. Ctrl+Z → fuera y selección de antes; Ctrl+Shift+Z → vuelve igual |
| A-4 | Subida | Por trozos a `wb-archivos/<id>/adjunto-<uuid>.<ext>` con su tamaño y su tipo exactos (`storage.objects`); el aviso «Subiendo %» se va al acabar |
| A-5 | Rutas | POST: sin origen 403, `.avi` 415, nombre raro 400, más de 500 MB 413, pizarra que no existe 404. PATCH: sin subida 410, fuera de sitio 409, trozo que no mide 6 MB sin ser el último 400; volver a empezar uno ya subido → `completo`. GET: sin rango 200 + `Accept-Ranges`, `bytes=0-99` 206 con 100 bytes, rango imposible 416, Word como descarga con su nombre, TXT con `charset=utf-8`, `nosniff` |
| A-6 | Archivo grande | 200 MB en ~2 min (34 trozos de ~3 s con la conexión de Alejandro), 209.715.200 bytes en Supabase, memoria del servidor plana (470 → 495 MB) |
| A-7 | Vídeo encima | Clic en el ▶ → el `<video>` tapa el fotograma con 0 px de diferencia; también tras mover el tablero, con zoom 1,5 y con la ficha girada 30°; Escape, un clic fuera y borrar la ficha lo quitan; con la ficha bloqueada, también; arrastrar desde el ▶ mueve la ficha y NO reproduce |
| A-8 | Audio | Clic en el ▶ → ▶/⏸ y la onda encima (44 barras); Escape lo para |
| A-9 | Documento | Doble clic en el PDF → pestaña nueva (espía de `window.open`) con `application/pdf` desde el servidor (o desde tu ordenador si se acaba de adjuntar); Enter en el Word → se descarga con su nombre |
| A-10 | Recortar y voltear | En una ficha, doble clic y Enter no recortan, un recorte forzado se cierra solo, Mayúsculas+H no voltea, y no se ven «Recortar imagen» (panel y menú) ni «Voltear» (menú); en una imagen normal, sí |
| A-11 | Soltar y pegar | Vídeo + dos imágenes a la vez → la ficha y LAS DOS imágenes (antes, solo la primera); un `.zip` → aviso «no se puede adjuntar» y nada más; Ctrl+V de un audio → ficha donde está el ratón |
| A-12 | Guardar y volver | Tras recargar: las mismas fichas (ids, `customData`, `fileId`) con su dibujo; la miniatura del panel las enseña |
| A-15 | Privacidad | 0 peticiones fuera de `localhost` de 110; pdf.js solo desde `/pdfjs` |
| A-16 | Móvil (375 px) | Nada se sale (`scrollWidth` = 375) y tocar el ▶ del audio saca sus controles. Desde el Plan 12, con barra abajo y el panel como hoja (BH-8) |
| A-17 | Lo de siempre | I-3 (clic en vacío deselecciona), I-1 (hasta el 2026-09-28 arrastrar en vacío movía el tablero; ahora, recuadro); `probar:adjuntos`, `probar:formas` y `probar:poligonos` en verde; tipos, lint y `npm run build` con 0 errores |
| A-18 | Con la pestaña A LA VISTA | Fotograma de verdad y duración (3 s) en un vídeo horizontal (320 × 212) y en uno vertical (180 × 352); el vídeo del servidor avanza 1 s por segundo y salta (206); el recién adjuntado se reproduce desde el ordenador mientras sube; el audio avanza, la onda se oscurece (11 barras en 1 s de 4) y un clic al 75 % salta ahí; Escape lo para. ⚠️ Con clics FABRICADOS el vídeo no arranca solo (Chrome pide un clic de verdad para reproducir con sonido): se prueba con `muted` + `play()` |
| A-14 | Eliminar para siempre | La pizarra de pruebas, desde la papelera del panel: 0 filas y 0 archivos (también el de 200 MB y los adjuntos sueltos); en la papelera, POST → 404 y GET → 206 (las copias siguen leyendo) |

⚠️ **La pestaña de pruebas tiene que estar A LA VISTA para lo del vídeo y el audio.** Cada
sesión de Claude tiene su PROPIO grupo de pestañas en Comet (el de Alejandro, con su pizarra,
Miro, Canva y Poppy, es de otra sesión: desde aquí no se ve). Si al crear el grupo
(`tabs_context_mcp` con `createIfEmpty`) la ventana de Alejandro está delante, la pestaña se
abre ahí y queda a la vista; si no, sale en una ventana nueva, detrás, y cuenta como oculta.
**No hace falta el control de la pantalla** (Alejandro, 2026-09-27: «solamente tienes que
tomar el control de la pestaña»): se le pide que ponga la ventana delante.
⚠️ **Desde aquí NO se puede poner una pestaña delante** (comprobado el 2026-09-29): ni una
pestaña nueva (`tabs_create_mcp`) ni `window.focus()` sacan la ventana del grupo de Claude si
Alejandro tiene otra delante (siguen `hidden`). Para enseñarle una página (una guía, una
maqueta): darle el ENLACE en el chat y decirle en qué ventana está la pestaña.

⚠️ **Con la pestaña OCULTA no se puede probar lo que necesita cargar el vídeo o el audio**
(sacar el fotograma, reproducir y saltar, el audio sonando): Chrome no los carga hasta que la
pestaña se ve (medido: se quedan en `stalled`). Por eso la ficha de un VÍDEO espera a que la
pestaña esté a la vista antes de leerlo (`cuandoVisible` en `leer.ts`); la del audio, no (su
onda y su duración salen de descodificarlo, que sí va oculto). Y pdf.js pinta la portada con
`intent: "print"`: con el de pantalla espera a `requestAnimationFrame`, congelado en oculta.

- **Si la ventana de pruebas se queda minimizada** (`innerWidth` de 288 × 228): no se le
  cambia el tamaño a la ventana de Alejandro; se prueba en un `<iframe>` de 1713 × 1270 dentro
  de una página ligera del 3200 (una que no exista: sale «Esta página no existe» y se vacía el
  `body`), midiendo con `iframe.contentWindow.__pizarra`.
- **Para VER una ficha**: la herramienta del navegador no deja sacar imágenes en base64
  («BLOCKED»). Se bajan del servidor, que ya las tiene: `curl` a
  `/api/pizarras/<id>/imagenes/<fileId>` (WebP) y se juntan con Python (PIL) en un PNG.

**Las pruebas del Plan 24** (2026-10-06, en una pizarra de pruebas del 3000 por Tailscale, pestaña
OCULTA, un ratón de verdad para el derecho y `PointerEvent` fabricados para lo demás). Si se toca
el tamaño de lo que se crea con un clic, el arreglo del «down» de `handleCanvasPointerDown`, la
tolerancia de `FranjaPaginas.tsx`, el imán de la recta o el chivato, se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| TF-1 | Tamaño fijo, texto y formas | Con zoom 0,25 · 0,5 · 1 · 2 · 5: texto (clic con «Texto») `fontSize` 24; las 18 formas, su `clic` de `catalogo.ts` (90 de 90 mediciones); el menú del «+» (rombo 140 × 110, estrella 120 × 120); datos pegados «como texto» 24 |
| TF-2 | Tamaño fijo, piezas | Iconos 48 × 48; gráfico 360 × 240; tabla 360 × 120 con letra 16; tabla pegada de 2 columnas 184 × 154 con letra 16 y gráfico pegado 360 × 240; ficha de un `.txt` 200 × 186 y de YouTube 320 × 180; flecha y línea de un clic 160 × 0; imagen suelta 870 × 580 (la PNG de 3000 × 2000, con un lienzo de 2266 × 1693); texto largo pegado, ~775 de ancho (tope 800) con cualquier zoom. Todos IGUALES en los cinco zooms |
| CL-1 | El «down» que se quedaba | Antes del arreglo (REPRODUCIDO con ratón de verdad): clic derecho o arrastre derecho → `getAppState().cursorButton === "down"`; el clic en la miniatura llega (`pointerdown`, `pointerup` y `click` en el espía) pero la página no cambia; un clic izquierdo en el lienzo lo devolvía a «up». Después: tras 4 arrastres derechos seguidos, `cursorButton` «up» y 4 de 4 cambios de página |
| CL-2 | Tolerancia de la franja | Un toque que se mueve 8 px y se suelta sobre la misma miniatura cambia de página (antes no hacía nada) |
| IM-1 | El imán al dibujar | Flecha de 300 a 2° → `points[1] = [299,817; 0]` (y EXACTA) con 1 raya durante y 0 al soltar; a 44° → diagonal exacta (212,1 · 212,1); a 10° libre y sin raya; con Mayúsculas a 28° → 30° (salto de 15°), sin raya; con Ctrl en los movimientos, libre; una línea a 91,5° → vertical exacta; a 178° → horizontal hacia la izquierda |
| IM-2 | El imán en una que ya está | La punta de una flecha de (700, 500) a (1000, 540), arrastrada hacia el ratón en (1100, 512): sin Ctrl queda `[400, 0]` con raya; con Ctrl pulsado A MITAD del arrastre, `[400, 12]` libre. El punto del medio de una línea de 3 puntos (arrastrado a (802, 503)): `[102, 0]`, las dos rayas, y recta de verdad. ⚠️ Con Ctrl desde el pulsar, Excalidraw mueve el TABLERO (I-4) |
| IM-3 | Lo que no actúa | El enlace gana: una flecha hacia un rectángulo termina enlazada (`endBinding`, 1 `suggestedBindings`) en su punto libre (300, 10), no pegada; flecha en codo: sin rayas |
| IM-4 | Lo de siempre | GU-1 (alinear al mover: 3 rayas y 400 exacto) e I-4 (Ctrl mueve el tablero 100 · 50 y la forma, quieta) |
| CH-1 | El chivato | En la consola de la pestaña sale `[chivato] on {...}`; en la terminal del servidor, como `[browser] [chivato] …`. Con `next build` no existe |
| TF-3 | Lo de siempre | Las 31 suites de node (`probar:texto` 5, `probar:iman-recta` 14…), tipos de la app (`npx next typegen && npx tsc --noEmit`) y de la copia de Excalidraw (se comprueban al compilar), lint y `npm run build` sin errores |

⚠️ **Para medir gestos con una pestaña OCULTA (Plan 24):**
- Los movimientos tienen que ir al **LIENZO** (`canvas.interactive.dispatchEvent`), no a `window`: el manejador de Excalidraw descarta lo que no viene de un `HTMLElement`.
- Y con `requestAnimationFrame` cambiado por uno de `MessageChannel` mientras dura el gesto (y devuelto al acabar): sus manejadores van limitados por `requestAnimationFrame`, congelado.
- Un texto abierto se queda abierto: cerrarlo con Escape sobre su `contenteditable` ANTES de la siguiente medida, o se mide el texto anterior.
- Una línea en modo de edición de puntos (Ctrl+Intro) que se deja a medias por un error de la prueba descoloca las siguientes: recargar la página.
- Una miniatura se pulsa sobre `.pizarra-franja__dibujo` (el `DIV` de fuera no tiene el manejador).

**Las pruebas de los 13 puntos** (2026-11-10, plan aprobado sobre maqueta `plans/maquetas-13-puntos.html`:
2 ok · 3 A · 4 ok · 5 B · 6 A · 8 A · 9 A · 10 A+B+C+D · 12 ok · 13 B, enlace con candado y Noto Sans de fábrica;
medido en una pizarra de PRUEBAS por el enlace https, pestaña A LA VISTA en Comet). Piezas nuevas:
`components/comunes/pegarMenu.ts` (`usePegarDelMenu`: LA puerta de «Pegar» del clic derecho, fabrica el
mismo `paste` que Ctrl+V), `components/comunes/escribiendo.ts` (`estaEscribiendo`: UNA forma de saber si
la tecla va a algo editable; `[contenteditable='true']` no veía las casillas `plaintext-only`),
`components/comunes/useAltSinMenu.ts`, `components/texto/ultimoTamano.ts`, vendor
`element/pizarraImanes.ts` (PURO, `npm run probar:imanes`), `element/pizarraGruposArbol.ts` (PURO, `npm run
probar:grupos`), `components/tabla/BarraEscribiendo.tsx` y `rico.ts`. Si se toca lo de una fila, se repite:

| # | Qué | Tiene que pasar |
|---|---|---|
| 13P-1 | Pegar con el clic derecho | Con el portapapeles de un enlace de YouTube / un texto / datos de Sheets: ficha, texto (Noto Sans 36) y «Elige el gráfico», los tres en el punto del clic derecho y con el menú cerrado (la LECTURA se simuló cambiando `navigator.clipboard.read`: escribir en el portapapeles desde la página se cuelga sin el foco y leerlo pide el permiso de Chrome, que da Alejandro la primera vez). Sin candado: «Para pegar desde aquí hace falta el enlace con candado: pulsa Ctrl+V» |
| 13P-2 | La «L» en una casilla | Escribir «hola lila» en una casilla con el teclado de verdad → se escribe entera y la herramienta sigue en Selección |
| 13P-3 | Vídeo | YouTube sonando, ×, Enter → la dirección lleva `start=34` (siguió donde iba). «Ver en grande» → 1.386 de 1.733 (80 %), velo detrás y el MISMO `contentWindow` (no se recarga); «Volver a su sitio» → 320 de ancho, mismo `contentWindow`. ⚠️ Probar los vídeos SIN SONIDO (molesta a Alejandro) |
| 13P-4 | Texto nuevo y letra | Texto, tabla y gráfico nuevos con `fontFamily`/`letra` 12 (Noto Sans); texto pegado a 36; `probar:texto` 7/7 |
| 13P-5 | Viñetas | Una lista escrita con «- » se dibuja con CÍRCULOS del tamaño de los del editor al salir del texto |
| 13P-6 | Tamaño fijo | Círculo vacío: «Tamaño» YA activo (antes apagado «primero escribe algo»); 16 → `pizarraTexto { tope: 16, fijo: true }`; texto largo → letra 16 y el círculo 300 → 385 de alto; `probar:ajuste` 6/6 |
| 13P-7 | Juntar | Texto + rectángulo → «Juntar» → mismos `groupIds`, el botón dice «Separar»; un clic real en el texto elige los dos |
| 13P-8 | Imanes | Texto al centro de un rectángulo → se pega (320, 175) con las dos rayas que lo cruzan; 4 rombos en página vacía → hueco horizontal 170 = vertical 170 con dos rayas rosas; estirar 100 → 140 con «= 140» en las dos; alinear con una pieza fuera de la pantalla (120,5); Alt + pasar por otra → 120 y 20 (los esperados); `probar:imanes` 7/7. ⚠️ En una página llena, el hueco en cruz se pega a los huecos de otras piezas (es lo correcto): medir en una página vacía |
| 13P-9 | Colores de la tabla | Asa ⋮⋮ de la columna → 3 casillas elegidas, barra «… de las casillas elegidas»; Amarillo claro → la columna entera; «Sin relleno» → la cabecera `#ffffff` (no vuelve a negro) con la letra oscura |
| 13P-10 | Formato por palabra | Doble clic en una casilla → editor TipTap con foco; «El plan más vendido», Mayús+← ×11, Ctrl+B y Tamaño 24 → `rico: [{text:"El plan "},{text:"más vendido",bold:true,size:1.5}]`, dibujado así y la fila crece; `probar:tabla` 20/20 (tablas de antes idénticas) |
| 13P-11 | Menú de la columna | 254 de ancho y las 4 opciones en una línea (32 de alto cada una) |
| 13P-12 | Grupos dentro de grupos | 3 grupos → «Agrupar» → los 3 con `frameId` del nuevo, «Grupo · 3 grupos»; Plegar → carpeta «3 grupos · 6 cosas» y nada de dentro a la vista; 2 Ctrl+Z → 3 grupos sueltos sin plegar; 2 rehacer → igual que antes y se guarda; `probar:grupos` 21/21 |
| 13P-13 | Enlace con candado | https → 200; `100.79.70.74:3000/` y `localhost:3000/…` → 307 al enlace; `/api` por la IP → 200; `Host` falso → 403; `isSecureContext` verdadero; Funnel sigue solo en el 443 |
| 13P-14 | Lo de siempre | Las 34+ suites de node sin fallos, `npx tsc --noEmit` y `eslint` limpios, compilación de vendor |

**Sin medir desde aquí:** el iPhone y la tablet con el enlace nuevo, el permiso de leer el portapapeles de
Chrome la primera vez, el dedo de verdad, y TikTok recordando el segundo (`seekTo` sin medir).

**Las pruebas del Plan 25** (2026-10-06, el panel de Láser, Dibujo y Borrador se pliega al tocar la
pizarra; pizarra de pruebas del 3000 con clics y un arrastre de verdad, y el móvil en un `<iframe>`
de 375 × 812). Si se toca `plegada` / `PLEGABLES_EN_ORDENADOR` / `elegir` de
`BarraHerramientas.tsx` o el `data-plegada` de `globals.css`, se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| PL-1 | Láser, Dibujo y Borrador (ordenador) | Recién elegida, su panel a la vista. Un clic en la pizarra → el panel plegado (`display: none`) y la herramienta SIGUE puesta. Su botón con el panel plegado → vuelve a verse, misma herramienta. Con el panel abierto, su botón la suelta (Selección), como siempre |
| PL-2 | Reelegir | Con el panel plegado, Selección y la misma herramienta otra vez SIN tocar la pizarra → el panel sale abierto (sin el arreglo se quedaba plegado) |
| PL-3 | Lo que no cambia | Formas y Flecha: panel fijo hasta poner una pieza (y su botón otra vez las suelta); Adjuntar, Redes y «+» se cierran al tocar la pizarra; un trazo de verdad con Dibujo se dibuja (1 freedraw) y el panel queda plegado |
| PL-4 | Móvil (375, `<iframe>`) | Igual que antes: Dibujo y Láser se pliegan al tocar, su botón los abre y, abierto, los pliega; y Selección → Dibujo los deja abiertos |

⚠️ **El panel de una herramienta se mide con `getComputedStyle(…).display`**: plegado, no se desmonta.

**Las pruebas de los colores fijos** (Plan 26, 2026-10-06, en una pizarra de pruebas del 3000 por
Tailscale, pestaña OCULTA: ratón de verdad con `hover` por `ref` y clics, toques fabricados con
`PointerEvent` de `pointerType: "touch"` + un `MouseEvent` de `detail: 1`, el móvil en un `<iframe>`
de 375 × 812 y el portátil en uno de 1366 × 657). Si se toca `components/formas/Colores.tsx`,
`EtiquetaColor.tsx`, `components/colores/*`, `components/comunes/copiar.ts`, lo de `.pizarra-colores__*`
de `globals.css`, `encajar.ts` o las rutas `api/colores`, se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| CF-1 | El diseño | Estuche de Dibujo: «Color» → «Fijos» (los 6 del lápiz) → «Recientes» → «Otro color…» ABAJO; sin «Ya usados». Relleno de una forma: «Fijos» (Sin relleno + 15), «Recientes», «Otro color…», «Hueco para foto» y la opacidad (**sin «Colores de nota»: ya no hay notas**, Plan 27). Láser y Apuntes: también «Fijos», «Recientes» y «Otro color…» (Plan 27) |
| CF-2 | La etiqueta | Al pasar el ratón (con `hover` por `ref`, a los ~2 s en la pestaña oculta) sale encima de la muestra, pegada a ella (su borde de abajo = el de arriba de la celda): «Verde fosforito · #9BF06B» y papelera roja (**sin botón de copiar**: el clic en el código ya copia, Plan 27); en un reciente, la chincheta; igual en Láser, Resaltado, Apuntes y Fondo. No hay etiqueta sobre «Sin relleno», «Automático» ni «Otro color…» (su nombre de siempre). Una sola abierta a la vez |
| CF-3 | Copiar | En `http://100.79.70.74:3000` (sin candado, `navigator.clipboard` no existe): clic en el código → «Copiado» y, pegado con Ctrl+V en una casilla, `#9BF06B` (también copiando con el editor de texto de una forma abierto: el editor y la ventanita siguen abiertos y el foco, en el editor). ⚠️ Excalidraw atiende `copy` en `document` y pisa lo copiado con lo elegido: por eso copiar.ts escucha en `window`, en captura, y corta. Antes del arreglo decía «Copiado» y el portapapeles llevaba otra cosa |
| CF-4 | Papelera | Quitar «Verde fosforito» de Fijos → desaparece al momento, sale «Recuperar los de siempre» y en la BD `quitados: ["#9bf06b"]` (rev 1); desde OTRO origen (`pizarra.localhost:3000`) se ve igual |
| CF-5 | Chincheta y tope | Un reciente → «Fijar» → pasa a Fijos con el aro y en la BD `fijados` (rev 2). Con 12 fijados en `comun`: la chincheta apagada (`aria-disabled`) con «Ya tienes 12 fijos: quita alguno para fijar otro» (en el título y, al pulsarla, en la etiqueta); el servidor, 409 `tope` a la 13.ª |
| CF-6 | Otro color… | El que se elige sale en «Recientes» ya puesto (con el aro) sin haber dibujado; se guarda solo en ese aparato y por familia (`pizarra-colores-elegidos` y `pizarra-colores-elegidos:palidos`). Con el selector nativo no se puede probar a mano: se pone el valor al `<input type="color">` y se lanza `input` y `change` |
| CF-7 | Una lista por lápiz | Quitar y fijar en el subrayador no cambia el bolígrafo ni el rotulador; en la BD, la fila `subrayador` aparte de `comun` |
| CF-8 | Lista común | Los 12 fijados de `comun` salen en Relleno (28 muestras en «Fijos»), Color del texto (20), los colores de un dato de un gráfico (22) … y en las demás barras con paleta |
| CF-9 | Recuperar | «Recuperar los de siempre» → «Verde fosforito» vuelve a su sitio, lo fijado («Verde») se queda, el enlace desaparece y en la BD `quitados: []` (rev 3) |
| CF-10 | Con otro Estilo | **(Sin medir a la vista; lo cubre `probar:colores`)** los de siempre cambian de tono con el Estilo y lo fijado, no |
| CF-11 | Tema oscuro | La etiqueta con fondo claro (241, 241, 244) y la papelera `#c92a2a` (contraste 4,8:1); en claro, `#ff7b7b` sobre el negro (6,2:1) |
| CF-12 | El aro de «se ve igual» | Un texto con `#1e1e1e` (el negro de Excalidraw) marca «Negro» en Color del texto (el nuestro es `#1b1b1f`); el aro, solo en una muestra |
| CF-13 | Táctil | Un toque (con `detail: 1`) pone el color y deja la etiqueta, que se queda hasta tocar fuera (también cierra la ventanita, como siempre) o Escape; elegir con el dedo la deja y marca el color nuevo |
| CF-14 | Teclado y Escape | Con el teclado (`:focus-visible`) sale al enfocar la muestra; Tab va muestra → código → papelera → la muestra siguiente (que abre la suya y cierra la anterior). Escape cierra primero la etiqueta y el siguiente, la ventanita |
| CF-15 | Móvil (375, `<iframe>`) | La hoja del Relleno 359 × 383; la etiqueta SE QUEDA ENCIMA en la fila de arriba (el recorte de la barra que se desliza ya no cuenta: `limitesDe` corta en `position: fixed`) y se corre de lado (`translate` 58 px a la izquierda y −45 a la derecha: dentro de 16 → 359); `scrollWidth` 375 |
| CF-16 | Portátil (1366 × 657) | La hoja de Relleno con 12 fijados mide 394 y se desplaza por dentro; las etiquetas de la primera, la de en medio y la última muestra, encima y dentro. Color del texto + Resaltado en la misma ventanita: 4 filas, la etiqueta de Resaltado solo con copiar |
| CF-17 | El servidor | `GET /api/colores` sin caché; `PATCH` con `Origin`: fijar, quitar y recuperar; 409 `tope`; sin `Origin` 403; lista que no existe 404; color o `op` mal 400; los mismos datos desde `100.79.70.74:3000` y `pizarra.localhost:3000` |
| CF-18 | «De siempre» o fijado a mano | Quitar uno de los de siempre («Rosa fosforito») → `quitados: ["#ff8fd8"]`; quitar uno fijado a mano («Verde») → solo sale de `fijados` y `quitados` no cambia; con 12 fijados, fijar uno de siempre quitado NO da «tope» (`probar:colores`) |
| CF-19 | Revisor aparte (arreglos) | Pulsar sobre el NOMBRE de la etiqueta (no un botón) con el editor de una forma abierto: sigue escribiendo y el foco, en el editor (antes terminaba de escribir); el puente hacia la etiqueta cuelga de la celda (el punto 3 px encima de la muestra es de la celda), así no se atasca al subir a la fila de encima; «Recientes» mira 40 colores usados (8 ya eran todos de paleta y salía vacío); una lectura que salió con un cambio en vuelo y llega tarde no lo pisa (`probar:colores`); «Otro color…» solo cuenta en las paletas con fijos (no en Resaltado); un aviso de fallo sale solo en su paleta; una etiqueta oculta sin desmontar no se come Escape; tras fijar o quitar con el teclado, el foco vuelve a la pizarra |
| CF-20 | Lo de siempre | `visual.mjs` (`auditoria.localhost:3000`): 882 aperturas, 0 cortadas (las etiquetas no se abren ahí); las 31 de node, tipos, lint y `npm run build`; 0 errores en la consola y el servidor |
| CF-21 | **Plan 27: todas las paletas, el mismo sistema** (2026-10-06, `pizarra.localhost:3000`, pizarra de PRUEBAS) | Resaltado (barra de un texto y de una tabla), Color del grupo, Láser, Apuntes (Color del texto), Fondo del lienzo y los círculos del editor de Estilo llevan «Fijos», «Recientes» y «Otro color…», con la etiqueta de nombre, código y papelera/chincheta: 0 paletas sin ello (`Colores` ya no compila sin `lista` y `usados`). **0 botones «Copiar el código» aparte** en toda la pizarra (el código copia y dice «Copiado») |
| CF-22 | La lista `palidos` | Quitar «Rosa claro» en Resaltado → BD `palidos.quitados: ["#ffc7ec"]` (rev 1) y la lista `subrayador` (la de los lápices) NO cambia; «Recuperar los de siempre» → `quitados: []`; «Otro color…» en Resaltado (`#aaddee`) → sale en «Recientes» de los pálidos y NO en los de lo común (`pizarra-colores-elegidos:palidos`, la de siempre sin tocar); chincheta → `palidos.fijados: ["#aaddee"]`; entonces sale en «Fijos» del Color del grupo, del Fondo del lienzo y del Resaltado, y NO en el Relleno ni en el Borde (lista `comun`) |
| CF-23 | «Recientes» por familia | El negro de las letras ya no sale en «Recientes» del Resaltado (antes sí: la captura de Alejandro); un resaltado usado sale en el de los pálidos y no en el de un Borde. Lo cubre `probar:colores` (`coloresUsados`) |
| CF-24 | Color del grupo | Ya con «Fijos», «Recientes» y «Otro color…»; elegir un fijo pinta el marco (`#aaddee`); «Otro color…» se ve al mover (`#ffd8a8` sin soltar) y al soltar queda y sale en «Recientes» |
| CF-25 | Fondo del lienzo (opción 5A) | En el ☰, la fila «Fondo del lienzo» con el color puesto a la derecha (punto de 14, a 9 del borde); al pulsarla el menú se cierra y sale el panel (226 × 208 en (16, 64); en el móvil, en y 76) con la paleta de los pálidos; un clic pone el fondo (`viewBackgroundColor`), con el aro; «Otro color…» se ve al moverse y cuenta UN paso: UN Ctrl+Z → el de antes y otro → el blanco. Escape y un clic fuera lo cierran; con la página bloqueada la fila no sale |
| CF-26 | Editor de Estilo | Los 8 círculos (Fondo, Tinta y los 6 tonos) son botones; pulsar uno abre debajo su paleta (Fondo: los pálidos, con el fijado; los demás: los de siempre, sin él) con «Otro color…» en directo (el ejemplo cambia) y el círculo, con el aro; Escape cierra primero la paleta, el siguiente el editor, el siguiente el panel. Ya no sale la ventana de colores de Windows |
| CF-27 | Móvil y teclado | En un `<iframe>` de 375 × 812: la hoja del Relleno sin «Colores de nota»; un toque deja la etiqueta (Amarillo claro y Negro, la primera y la última de 17) dentro de 0-375, encima de su muestra, con solo código y papelera; `scrollWidth` 375. Orden de Tab de una muestra: muestra → código → papelera; Escape cierra la etiqueta y la ventanita sigue. **Sin medir:** teclear Tab de verdad (la pestaña oculta no recibe el foco de la ventana) y el dedo de verdad |
| CF-28 | Lo de siempre | Las 31 suites de node (`probar:colores`, 37 pruebas, con la lista `palidos`, `familiaDe` y `coloresUsados`; `probar:temas`, 7, con `fondosDe`), tipos, lint y `npm run build` sin errores; `visual.mjs` (`auditoria.localhost:3000`): 882 aperturas, 0 cortadas; en el Láser el panel crece (226 × 465) y sigue dentro |

⚠️ **Sin medir desde aquí:** el dedo de verdad, copiar en el iPhone y la tablet (iOS pide un `<textarea>` sin
`readonly` y `setSelectionRange`, ya puestos), y el selector de color nativo con el ratón.
⚠️ **Limpiar al acabar**: las pruebas dejan filas en `wb_colores` (`delete from wb_colores`: son de prueba, la tabla
nació vacía) y `pizarra-lapices` / `pizarra-colores-elegidos` / `pizarra-colores-fijos` en el navegador: devolver SOLO lo
que la prueba tocó.

**Las pruebas del Plan 17** (2026-09-30, en pizarras de pruebas del 3000, pestaña oculta,
gestos fabricados y el MCP de verdad). Si se toca `pizarraAjuste.ts`, `pizarraLetraQueCabe`,
`flowchart.ts`, `pizarraGoma.ts`, el borrador de `App.tsx`, `components/borrador/*`,
`useTabFormas.ts` o el rodeo del MCP, se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| P17-1 | «+» sin flecha | 3 clics en el «+» de la derecha de un rectángulo 160 × 100 en (100, 100) → formas en (360, 100), (360, 300) y (360, −100), 0 flechas; la silueta gris (`pizarraDondeNodoEnlazado`) = donde sale; UN Ctrl+Z por clic. Ctrl + flecha abajo → forma nueva sin flecha y escribiendo en ella. `pizarraConectar` (arrastrar el «+» a otra) → 1 flecha |
| P17-2 | La letra encoge | Escribiendo 104 letras: rectángulo 160 × 100 se queda así y la letra baja a 13,5 (texto 84 de alto); rombo 160 × 100 → 6,3 (sin mínimo); óvalo: 20 con «Una» y baja palabra a palabra (13,5 → 8,3), siempre 160 × 100 |
| P17-3 | Estirar | De 160 × 100 a 400 × 260 arrastrando la esquina → la letra de 13,5 a 35,1 |
| P17-4 | Tamaño | «Auto» → 18 (letra 18) → 64 (la que cabe, 35,1) → «Auto»; 3 Ctrl+Z, paso a paso. En la barra, «Tamaño» dice «Auto» en una forma nueva; «Relleno» (desde el Plan 27, sin fila de «Colores de nota»: las formas que ya los llevan no cambian) |
| P17-5 | Tab | Escribiendo en una forma, Tab → otra igual en el primer hueco libre, escribiendo en ella, 0 flechas, y el texto de la primera se queda |
| P17-6 | Lo de antes | Una nota vieja (`pizarraNota`, 200 × 200, letra 24) y una forma vieja sin marca (letra 20), guardadas y recargadas → cuadrado sin nota con `pizarraTexto` `{ tope: 24, nota: true }` (en «Auto», el «Auto» de las notas, 12 % del lado; y su margen de nota, 7 %) y letra 24; forma con tope 20 y letra 20; abrir no guarda nada (0 `PUT`). `npm run probar:ajuste` |
| P17-7 | Borrador | Panel a 226 en x 72, a la altura de su botón; «Entero» de fábrica; «A trozos» saca «Tamaño de la goma» y se recuerda (`pizarra-borrador`). Un rotulador de 20 de 0 a 400, goma de 16 pasada en vertical por x 200 → 2 trozos (0 → 180 y 220 → 400) con su lápiz, color, grosor y opacidad; el original borrado; 4 formas intactas; UN Ctrl+Z → el trazo entero (mismo id). `npm run probar:goma` |
| P17-8 | Flecha que rodea (MCP) | 5 cajas en fila y una flecha de la última a la primera con texto → aviso «va en codo, rodeándolas por abajo», enganchada a las dos, con `fixedSegments` y su texto; subir la primera 150 px a mano → la punta la sigue y el tramo de abajo se queda; `piezas_cambiar` de una caja → la flecha rehecha con el rodeo y el texto |
| P17-9 | Mermaid | «¿Pagarían?» en un rombo y «MCP» en un óvalo: todo a 20, las cajas crecen (rombo 230 de ancho) y las flechas «Sí»/«No» salen de su borde; con la pizarra recién abierta (el MCP espera a la letra Inter), igual, y al recargar sigue a 20 |
| P17-10 | Lo de siempre | Las 24 de node (`probar:*`), tipos, lint y `npm run build` sin errores; la barra, 48 × 558 con 12 botones |
| P17-11 | Revisión (arreglos) | «Hola» en un rectángulo de 300 × 200 («Auto» 40), todo elegido y 36 escribiendo → al terminar, tope 36 y letra 36 (antes volvía a 40). Ctrl+Mayús+&gt; → tope 40 (sube desde el tope, no desde la letra encogida). Tope 14 y «Cambiar forma» a cuadrado (300 × 300) → sigue en 14. `piezas_cambiar` con `tamano: 28` → en la BD tope 28 y letra 28. Borrador: corte a 181,3 y 218,8; UN Ctrl+Z → el trazo entero y rehacer → 2 trozos; «Entero» borra el trozo tocado entero. Rejilla de 3 filas: la vuelta de la fila del medio va entre las filas 2 y 3 (carril 340), sin tocar las de fuera |

⚠️ **Un trazo metido con `convertToExcalidrawElements` sin `backgroundColor` tira la página** al
cortarlo con la goma (sus trozos lo heredan): es de la prueba, no de la goma. Dibujarlo con el
lápiz de verdad (gestos fabricados con la herramienta «freedraw»).
⚠️ **Si el MCP abre la pizarra de pruebas en la ventana de Alejandro** (porque la tuya se estaba
recargando), a partir de ahí las órdenes van a ESA pestaña (tuvo el foco) y con copia vieja
responde «recarga la pizarra». Seguir en otra pizarra de pruebas nueva.

**Las pruebas de «Notas»** (HISTORIA: desde el Plan 17 ya no hay notas; lo que queda de ellas,
en P17-2…P17-6). Pasadas el 2026-09-27, en una pizarra de pruebas en el
3200, con la pestaña oculta:

| # | Qué | Tiene que pasar |
|---|---|---|
| NT-1 | Panel | 198 de ancho, relleno 10, 12 colores de 40 × 40 en 4 × 3 con su nombre, a la altura de «Notas» y 8 px a su derecha; Escape, fuera, otra herramienta y elegir color lo cierran; abrir Notas cierra Adjuntar y al revés; en oscuro, fondo de isla (35,35,41) y colores con el filtro del lienzo |
| NT-2 | Crear *(HISTÓRICA: ya no hay notas, Plan 17; y las medidas «a zoom 0,5 → 400 × 400» ya no valen: lo nuevo sale del mismo tamaño con cualquier zoom, Plan 24)* | Rectángulo con `customData.pizarraNota`, el color elegido, `strokeColor` transparente, `roughness 0`, en el centro de la vista, elegido y escribiendo con letra 12 % del lado, `#1b1b1f` y opaca. 200 × 200 a zoom 1 (letra 24, esquina 6), 400 × 400 a zoom 0,5 (48, 12), 100 × 100 a zoom 2 (12, 3). Un Ctrl+Z la quita |
| NT-3 | La letra se encoge | Escribiendo mucho, la nota sigue 200 × 200 y el texto cabe EN CADA TECLA (24 → 19,5 → 10,5); borrarlo todo → 24; estirar la nota a 400 → la letra crece (10,5 → 21) y cabe; deshacer y rehacer, coherentes; al recargar, la misma letra y la misma versión |
| NT-4 | Tab | 3 Tabs → 4 notas en fila (cada 216 a zoom 1), mismo color y tamaño, cada una con su texto y la última escribiendo; cada Tab son dos pasos de deshacer (texto y nota) y se rehacen; Tab en una nota vacía la deja vacía; **en un texto que no es nota, Tab mete 4 espacios** y no crea nada |
| NT-5 | «+», Ctrl + flecha y unir | Con los 4 «+» (Plan 7) o Ctrl + flecha: nota nueva (mismo color, `customData`) unida con flecha `#1b1b1f` y escribiendo; un Ctrl+Z quita nota y flecha. Unir dos notas arrastrando el «+» (`pizarraConectar`) → flecha `#1b1b1f`, no invisible. Desde una forma normal, como el Plan 7 (forma igual, flecha del color del borde, escribiendo) |
| NT-6 | Barra encima | «Color de la nota» (12 colores con su nombre; cambia el relleno y se deshace), Letra, Tamaño, Formato, Alinear, Color del texto, Bloquear y «⋯»; sin Cambiar forma ni Borde. Cambiar la letra o poner negrita (en Inter: 12 → 13 líneas) reajusta y cabe. Ctrl+Mayús+&lt;/&gt; no cambia nada ni deja paso de deshacer |
| NT-10 | Tamaño (A + E) | El botón dice «Auto»; su lista: «Auto» marcado, una raya y los 12 de Miro. 48 → `customData.pizarraNota.tamano` 48 y «Hook» a 48; escribiendo más, la letra baja (40,5 → 27,5 → 18) y la nota sigue 200 × 200. «Auto» quita `tamano`; Ctrl+Z / rehacer, paso a paso (10 ↔ Auto ↔ 48). Doble clic → casilla con el número (64 → 20). Cambiarlo escribiendo → el editor pasa a esa letra y se sigue escribiendo. Tab y «+» → la nueva hereda el tope y nace con esa letra. Estirar a 400 con tope 64 → 64 (no más). Borrar el texto y volver a escribir → la elegida. **Nunca corta una palabra** si bajando la letra cabe entera («Segunda idea» a 64 → 43 px en dos líneas; «Supercalifragilisticoexpialidoso» → 11,5 en una). Una caja normal: su Tamaño sin «Auto» y crece como siempre (36 → 505 de alto) |
| NT-7 | Guardar y exportar | En la base de datos, las notas con su `customData` y su letra (21, 24…); el SVG lleva esas mismas letras; PNG y miniatura existen |
| NT-8 | Móvil (375) | Nada se sale; las notas llegan con la misma letra. Desde el Plan 12, con barra abajo y los 12 colores en una hoja de 6 × 2 (BH-8) |
| NT-9 | Lo de siempre | Una forma normal: el texto la hace crecer (100 → 185) y Ctrl+Mayús+&gt; cambia la letra (20 → 22) y se deshace (T-2); `probar:formas`, `probar:poligonos`, `probar:adjuntos`; tipos, lint y `npm run build` sin errores |

⚠️ **Sin probar desde aquí: con el ratón y el teclado de VERDAD** (Tab y teclas se fabricaron
como `KeyboardEvent`). La prueba buena es la de Alejandro.

**Las pruebas de «Texto»** (todas pasadas el 2026-09-28, en una pizarra de pruebas en el 3200,
con la pestaña A LA VISTA: clics, arrastres y teclas de verdad). Si se toca la rama `textos` de
`BarraForma.tsx`, `components/texto/*`, `element/pizarraTexto.ts` o sus enganches en `App.tsx`,
se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| TX-1 | Clic con «Texto» | Texto en el punto, escribiendo, herramienta en Selección; la barra 48 px encima y centrada (864 = 864) con Letra, Tamaño, Formato, Alinear, Color del texto, Bloquear y Más; sin «+»; panel de Excalidraw escondido, también con «Texto» elegido antes del clic |
| TX-2 | Arrastrar | Caja del ancho arrastrado (399 = 399), `autoResize` falso, el texto salta de línea |
| TX-3 | Tamaño nuevo | **(Plan 24, 2026-10-06, «B», como Miro y Canva)** `fontSize` 24 con zoom 0,25 · 0,5 · 1 · 2 · 5 (clic con «Texto», doble clic en vacío, pegar y datos pegados «como texto»; medido). Dentro de una forma, el último elegido, como antes. `npm run probar:texto` (5 de 5). *Antes (2026-09-28): 24 ÷ zoom, redondeado a la lista (48 a 0,5; 80 a 0,25; 12 a 2).* ⚠️ En pruebas, cerrar el editor de texto entre medidas (Escape sobre su `contenteditable`): si se queda abierto, se mide el texto anterior |
| TX-4 | Barra escribiendo | Con «mundo» elegida: negrita y color solo a «mundo» y el editor sigue abierto; Tamaño (36) a todo el texto y al editor; Escape cierra primero la ventanita |
| TX-5 | Barra sin escribir | Cursiva a todo; Alinear solo Izquierda/Centro/Derecha (en una forma, también Vertical); Letra (Inter = 17); Ctrl+K abre el enlace; los 6 del «⋯» (Duplicar: 2 textos) |
| TX-12 | El letrerito del enlace | Al pasar por «web»: 6 px encima (394 = 400 − 6), centrado (741 ≈ 740,6), «miro.com» + «Abrir» (`_blank`, `noopener noreferrer`); se va al salir (300 ms; 950 con la pestaña oculta: Chrome frena los relojes) y NO si se entra en él; clic en el texto → elegido, 0 aperturas; Ctrl+clic → 1; escribiendo → no sale; girado 90° → encima de toda la palabra (347 < 353); pegado arriba → debajo (40 = 34 + 6); táctil: con el texto ya elegido sale y se queda, sin elegir no, tocar fuera lo quita |
| TX-11 | «Insertar enlace» a la vista | En las barras de textos, formas y notas, entre Alinear y Color del texto; ya no dentro de «Formato». Escribiendo con «web» elegida → enlace solo en «web» y el editor sigue abierto; sin escribir → a todo el texto, y UN Ctrl+Z lo quita. La casilla: «www.google.com» → `https://www.google.com` (antes el navegador lo rechazaba); «hola mundo» → «Eso no parece una dirección…» y no cambia nada |
| TX-6 | Varios | Dos textos → su barra con «Agrupar» y el tamaño cambia en los dos; texto + forma → solo «Agrupar» y el panel de Excalidraw, como antes |
| TX-7 | Deshacer | Cada cambio de la barra, un Ctrl+Z (derecha → izquierda → sin cursiva); rehacer los devuelve |
| TX-8 | Candado de la herramienta | Sigue en «Texto» escribiendo, la barra sale; dos textos con dos clics |
| TX-9 | Móvil (375, en `<iframe>`) | Nada se sale (375); el texto nuevo a 24 con cualquier zoom (desde el Plan 24; antes 48 con zoom 0,5; desde el Plan 12, con la barra abajo) |
| TX-10 | Candado del texto | Bloqueado → solo «Desbloquear»; al soltarlo, la barra entera y sigue elegido |

- ⚠️ **Letra y alineación elegidas en la barra se recuerdan** para lo siguiente (como en las
  Formas: `accion` cambia el `currentItem*`); el TAMAÑO de un texto suelto nuevo, no (sale
  siempre 24 con cualquier zoom, desde el Plan 24).
- ⚠️ **Al probar, no cambiar el zoom ni la herramienta desde la consola justo antes de un
  clic**: el primer clic puede quedarse a medias y deja un texto vacío (sin abrir el editor)
  que no se borra hasta recargar. Con clics de verdad no pasa; y al recargar, Excalidraw lo
  quita. Y un clic con «Texto» ENCIMA de un texto lo edita (no crea otro).

**Las pruebas de los grupos** (Plan 8, todas pasadas el 2026-09-28, en una pizarra de pruebas
con la pestaña OCULTA y gestos fabricados). Si se toca `components/grupos/*`, la rama `grupo`
o el «Agrupar» de `BarraForma.tsx`, `useClicBloqueado.ts` o lo de los grupos en `vendor/`
(ver su `PIZARRA.md`), se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| GR-1 | Botón | El último de la barra nueva, debajo de «Adjuntar», y la barra mide 48 × 457 (N-1) |
| GR-2 | Crear | «Grupo» marcado y herramienta `frame`; arrastrar de (380,280) a (740,420) → marco 360 × 140, fondo `#ffffff`, borde `#1b1b1f` de 1,5, opacidad 100, «Grupo · 2 cosas»: las 2 formas enteras dentro, la que queda a medias FUERA; vuelve a Selección |
| GR-3 | Agrupar | Dos formas → «Agrupar lo elegido (Ctrl+G)» en su barra. Forma + elipse + texto → la barrita de las mezclas (desde el 2026-09-29; antes, solo «Agrupar» y el panel de Excalidraw); al pulsar, grupo a 24 de ellas (376, 576, 386 × 108) con las 3 dentro, elegido y el último de la lista; UN Ctrl+Z lo quita; Ctrl+G igual y sin grupos invisibles (`groupIds` vacíos) |
| GR-4 | Nombre | El lápiz abre la casilla (`editingFrame`); «Ideas» → «Ideas · 2 cosas»; peso 500, `#1b1b1f`. **Se encoge con el zoom como todo el tablero** (2026-09-30, Alejandro: al alejar, los nombres de los grupos se pisaban): 18 de alto a zoom 1 → 36 a 2, 9 a 0,5, 4,5 a 0,25 y 1,8 a 0,1, a 3 × zoom de su grupo, y nunca más ancho que él (mínimo 200 de la pizarra): tres grupos de 248 separados 48, 0 nombres que se pisan del 10 % al 200 %. Cambiándolo, la casilla nunca baja de 14 px en pantalla. Arrastrar el grupo por su nombre a zoom 0,5: el grupo y lo de dentro +100/+62 |
| GR-5 | Color | La barra: Cambiar el nombre, Color del grupo, Plegar, Desagrupar, candado, «⋯»; 48 px encima y centrada. Los 9 en UNA fila con su nombre («Azul muy claro»…) → `#e6f1fb` sólido, pintado DEBAJO de lo de dentro y de lo de al lado; UN Ctrl+Z → `#ffffff`, rehacer → azul |
| GR-6 | Elegir | Clic en un hueco → el grupo elegido; arrastrar desde un hueco (sin nada elegido) → el tablero se mueve (60, 40) y el grupo no (desde el 2026-09-28, como Miro: el recuadro de selección); arrastrar desde el nombre 50/50 → grupo y lo de dentro +50/+50 |
| GR-7 | Meter y sacar | Soltar una forma dentro → entra («3 cosas»); sacarla arrastrando → fuera («2 cosas») y el grupo no encoge |
| GR-8 | Crece solo | Forma soltada que sobresale (690→770, 370→430) → el grupo pasa de 360 × 140 a 406 × 166 (hasta 16 px más allá); UN Ctrl+Z deshace el arrastre Y el crecer; rehacer, las dos |
| GR-9 | Borrar | Supr con el grupo elegido → fuera el grupo y lo de dentro (0 de 2 vivos); Ctrl+Z → vuelve todo, dentro del grupo |
| GR-10 | Desagrupar | Desde la barra: fuera el recuadro, lo de dentro en el MISMO sitio, sin marco y elegido (solo eso); UN Ctrl+Z lo devuelve; Ctrl+Mayús+G igual |
| GR-11 | Plegar | (Desde el Plan 9, una CARPETA: pruebas CP-… de abajo.) `customData.pizarraGrupo.plegado = { ancho, alto }`; la barra de encima dice «Desplegar». Lo de dentro: un clic donde estaba no elige nada; Ctrl+A y el recuadro (con Mayúsculas) no lo cogen; no sale en el SVG («hola» plegado: fuera). Soltar una forma encima → no entra. Mover la carpeta → lo escondido también. Plegado, se guarda y al recargar sigue igual |
| GR-12 | Flechas | Una flecha enganchada a algo de dentro: se elige; plegado, NO (escondida); desplegado, otra vez sí |
| GR-13 | Lista | Botón con la carpeta (20 px) y «2», 40 de alto, en la fila de abajo (desde el Plan 10, detrás de «Apuntes»: x 362; antes, 10 px a la derecha de deshacer/rehacer, x 256), fondo `--color-surface-low` y borde blanco de 1 px como ellos; la lista encima con «Ideas» y «Grupo» y sus cosas; desde (−3000, −2000), un clic en «Ideas» → el grupo en el CENTRO de la pantalla (855, 615), zoom 1 (nunca más) y elegido |
| GR-14 | Lo de antes | Dos formas con un grupo invisible viejo: Ctrl+Mayús+G lo deshace (`groupIds` vacíos) y no crea ni quita marcos; el clic derecho sin «Agrupar selección» ni «Agrupar» |
| GR-15 | Tema oscuro y móvil | Oscuro: nombres `rgb(214, 214, 220)`, barra y lista con el fondo de las islas (35, 35, 41), el fondo del grupo con el filtro del lienzo. Móvil (375, en `<iframe>`): `scrollWidth` 375, sin barra nueva ni lista, los nombres a la vista |

Y las de siempre que tocan (pasadas el mismo día): I-1, I-2, I-3, I-8, CA-1, P-12 (44
peticiones, 0 fuera), las 6 de node, tipos, lint y `npm run build`.

**Las pruebas de la carpeta** (Plan 9, todas pasadas el 2026-09-28, pestaña oculta). Si se toca
lo de la carpeta en `vendor/` (ver `PIZARRA.md`, Plan 9), se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| CP-1 | Plegar | Grupo 428 × 128 → carpeta 240 × 160 en su esquina (376, 276); en el lienzo, la maqueta D (pestaña, «+», color del grupo, «Ideas» y «3 cosas» dentro); sin etiqueta en el DOM |
| CP-2 | Clic y doble clic | Un clic → elegida, con esquinas y «Desplegar», SIN abrirse; doble clic → 428 × 128, 0 textos nuevos; UN Ctrl+Z → carpeta otra vez |
| CP-3 | Estirar | Esquina (cursor `nwse-resize`) → 360 × 240 (proporción 1,5 exacta), lo de dentro en su sitio y en el grupo; UN Ctrl+Z / rehacer |
| CP-4 | Recordar y mínimo | Estirada a 360 × 240 → desplegar 428 × 128 → plegar 360 × 240. Encogida del todo → 90 × 60; Ctrl+Z → 360 × 240 |
| CP-5 | Nombre | Largo → «Ideas para la ca…» antes del «+»; sin etiqueta encima con ningún zoom (desde el 2026-09-30: el nombre de dentro se encoge con la carpeta; antes, a zoom 0,2, una de 14 px encima); el lápiz → casilla DENTRO (32 px, color del grupo) y Enter guarda |
| CP-6 | Exportar | SVG: el contorno, el «+», «Ideas para la ca…» y «3 cosas», sin etiqueta encima ni lo de dentro; PNG con el color de la carpeta y 0 puntitos |
| CP-7 | Lo de antes | Mover la carpeta +100 → lo escondido +100; una forma soltada encima no entra; guardar y recargar → igual (con `carpeta` y `plegado`); bloqueada: doble clic no la abre y un clic la elige con solo el candado; abierta: etiqueta encima, un clic en un hueco la elige, clic en vacío deselecciona; tema oscuro |

⚠️ **Una captura de la pestaña OCULTA puede salir a medias** (formas con un lado sin pintar):
es el fotograma de antes. Una segunda captura sale bien. No es un fallo del pintado.

⚠️ **Al medir algo del DOM después de mover el tablero con `updateScene`, esperar a que React
lo pinte** (varias vueltas de `MessageChannel`): si no, se mide el sitio viejo. Pasó con el
nombre del grupo y parecía que el arrastre movía de más.

⚠️ **`scrollToContent` animado en una pestaña oculta no se mueve** si su primer
`requestAnimationFrame` se pide antes de cambiarlo: cambiar `requestAnimationFrame` ANTES
del clic que lo lanza (y devolverlo después).

**Las pruebas del fondo de puntitos y de las guías** (2026-09-28, pestaña oculta y gestos
fabricados). Si se toca `pizarraPintarPuntos`, `renderSnaps.ts`, `snapping.ts` o el
`objectsSnapModeEnabled` de `Pizarra.tsx`, se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| PU-1 | Puntos | En el lienzo estático, a zoom 1: cuadraditos de 2 × 2 px, color exacto (202, 209, 218), cada 16 px; con el tablero movido (7, 3), corridos 7 y 3 |
| PU-2 | Limpios con cualquier zoom | A 0,37 · 0,61 · 0,83 · 1 · 1,37 · 2,21 con desplazamientos no redondos: TODOS los puntos 2 × 2 y del mismo color (contados con componentes conexas: 0 de otra forma) |
| PU-3 | Alejar | A 0,5, cada 8 px; a 0,25, cada 8 (uno de cada dos: 32 de pizarra); a 2, cada 32 |
| PU-4 | Exportar | En el PNG exportado, 0 píxeles de puntos (tampoco en la miniatura: va por el mismo camino) |
| GU-1 | Alinear al mover | Forma soltada a 3 px del borde izquierdo de otra → se engancha (403 → 400); mientras, 3 rayas `points` azules (56, 88, 255) discontinuas 4/4 que se pasan 16 px de las dos formas, nítidas a zoom 1 (4 píxeles llenos, 4 vacíos, en UNA columna); al soltar, 0 rayas |
| GU-2 | Huecos iguales | Entre dos formas separadas 300, la del medio a 47 y 53 → se engancha a 50 y 50 y arriba (550, 300), con 2 rayas `gap` (segmento + patillas) |
| GU-3 | Ctrl | Ctrl pulsado a mitad del arrastre → suelta, sin imán ni rayas (547, 301). ⚠️ Ctrl pulsado AL EMPEZAR es otro gesto de Excalidraw (no mueve la forma) |
| GU-4 | Estirar | Lado izquierdo arrastrado hasta 7 px del borde de otra → 400 exacto y las rayas estables en cada movimiento mientras sigue enganchada (antes parpadeaban); también por abajo |
| GU-5 | Siempre encendidas (2026-09-28) | Al abrir una pizarra, `objectsSnapModeEnabled` verdadero; Alt+S → sigue verdadero; Ctrl+' pone y quita la cuadrícula y sigue verdadero (**control**: Ctrl+' sí cambia la cuadrícula, así que las teclas llegan); en el clic derecho en vacío NO sale «Ajustar a objetos»; y el imán engancha (soltada a 303 → 300) |
| MA-5 | El «+» copia el giro (2026-09-30) | Trapecio girado 180° → la copia del «+» (y su silueta gris) sale girada 180°; un rectángulo a 30° → la copia a 30°. «La misma forma» del menú al soltar en un hueco, también. Vendor `pizarraNuevoNodo` (flowchart.ts), `Silueta` (VistaUnir.tsx), UnirFormas.tsx |
| GU-6 | Huecos iguales DEBAJO, con decimales (2026-09-30) | Tres trapecios en columna con medidas con decimales (copia de la pizarra de Alejandro: alto 150,917…, girados 180°): arrastrando el de abajo píxel a píxel, en la posición de hueco igual (y −104) salen las 2 rayas `gap` (antes 0: la pieza se pegaba pero la raya no salía; vendor `snapping.ts`, `side_bottom` sin redondear). Probar SIEMPRE con decimales: con medidas enteras el fallo no se ve |
| PU-5 | Del 1 % al 500 % | A 0,01 · 0,013 · 0,037 · 0,3 · 1 · 2,7 · 4,7 · 5 (desplazamiento no redondo): 0 puntos deformes y 0 píxeles de otro color |

**Las pruebas del puntero láser** (2026-09-28, pestaña oculta y gestos fabricados). Si se toca
`components/laser/*`, su botón en `BarraHerramientas.tsx` o, en vendor, `laser-trails.ts`,
`animated-trail.ts`, `pizarraLaser.ts` o el láser de `cursor.ts`, se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| LA-1 | Botón y panel | «Láser» el 3.º de la barra nueva (bajo Selección); pulsado → herramienta `laser`, marcado, y el panel a su altura (226 × 364): Color («Fijos» con sus 6, «Recientes» y «Otro color…» ABAJO, lista `comun`, Plan 27), Grosor (4 botones, barra y casilla 2-40), «Cuánto dura la estela» (barra 0,5-5 s, casilla «1,5 s»), «Mientras mantengas pulsado» y «Atajo: mantén la L y pulsa el ratón» |
| LA-2 | La estela | De fábrica: `#e03131`, 8 px de alto, y al soltar se borra a los 1,4 s; grosor 22, azul y 4 s → 22 px, `#1971c2` y se borra a los 3,9 s. Con zoom 2, el mismo ancho en pantalla. 0 elementos en la pizarra |
| LA-3 | «Mientras» | La barra de la duración, apagada; con el ratón pulsado 3 s la estela sigue entera (22 × 315); al soltar, se borra en 0,5 s |
| LA-4 | Atajo | Rectángulo puesto; L pulsada → `laser` SIN panel; pintar → estela; soltar L → `rectangle`. Soltar la L con el ratón aún pulsado → sigue el láser hasta levantarlo, y luego la de antes. Un toque de L sin ratón → `line` (y el panel de Flecha). En una casilla, la L se escribe (no se coge) |
| LA-5 | Recordado y cursor | Al recargar, el panel con lo elegido (`pizarra-laser`); el cursor, el icono del botón con la punta en el punto (`url("…") 6 6`: sin comillas el navegador lo descarta, el dibujo lleva paréntesis) |

⚠️ **Para medir la estela en una pestaña OCULTA:** su `AnimationFrameHandler` no pide otro
fotograma mientras tiene uno pendiente, y uno pedido con el `requestAnimationFrame` de verdad
se queda congelado para siempre. Cambiar `requestAnimationFrame` y `cancelAnimationFrame` por
`MessageChannel` ANTES de tocar el láser (o borrar su id pendiente: `app.animationFrameHandler
.rafIds.delete(app.laserTrails.localTrail)`, con `app` sacado de React), y esperar con vueltas
de `MessageChannel`, no con `setTimeout` (en oculta va de segundo en segundo).

**Las pruebas del zoom** (2026-09-28, como Canva y AI Studio; pestaña oculta, rueda y teclas
fabricadas, y una pizarra de pruebas con 2.150 cosas: 600 cajas con texto, 300 óvalos, 200
flechas, 150 textos y 300 trazos, en 12.000 × 6.400). Si se toca `constants.ts` (MIN/MAX_ZOOM),
`pizarraZoom.ts`, `handleWheel`, `actionCanvas.tsx`, `pizarraDiminuto.ts`,
`generateElementWithCanvas` o los puntitos, se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| ZO-1 | La rueda | Ctrl + un giro (deltaY 100) → × 0,870551; el de vuelta → 1 (1,000001); el punto bajo el ratón NO se mueve (900, 500 antes y después); 34 giros del 100 % al 1 % y 45 del 1 % al 500 %; en los topes, un giro más no cambia nada |
| ZO-2 | Botones y teclas | − × 3 → 0,8 · 0,64 · 0,512; + × 3 → vuelve a 1; Ctrl − → 0,8, Ctrl + → 1; 21 clics hasta el 1 % (− se apaga, dice «1%») y 28 hasta el 500 % (+ se apaga) |
| ZO-3 | Ajustar a la pantalla | Mayús+1 con algo a 60.000 de distancia → 0,027 y todo dentro (1.628 de 1.709 de ancho). Antes: 0,1 y no cabía |
| ZO-4 | Lo de antes | Rueda sin Ctrl en «Desplazar»: se mueve 100 y el zoom igual (R-1); Mayús + rueda: en horizontal (R-4); en «Zoom» del menú, un giro sin Ctrl → × 0,870551 anclado (R-2). Al acabar, la rueda en «Desplazar» |
| ZO-5 | Sin tirones (2.150 cosas, versión final) | Por paso de rueda: 100→25 % 15 ms, 3→1 % 32 ms (media). Con 338 cosas: 7-13 ms, y como mucho 22 |
| ZO-6 | Sin parones al parar | 2.150 cosas: la tarea más larga al parar la rueda, 28-162 ms (antes 540-680) y todo nítido en 0,3-2 s; con 338, 29 ms |
| ZO-7 | Lo diminuto se ve igual | En pantalla frente a la exportación (que se pinta entera), celdas de 600 × 600 de pizarra: como mucho 4,7 niveles de 255 de diferencia de media del 1 al 4 % (con los puntitos), menos de 1 al 5 y al 10 % |
| ZO-8 | Carga y vista | La pizarra de 2.150 guardada al 1,37 % abre en 2,1 s (como al 100 %) y vuelve a 0,0137 exacto (`vista` en la BD: 4 cifras, antes 3 decimales) |
| ZO-9 | Nítido al 100 % | Cajas, texto, óvalos, flechas y trazos como siempre (captura); 0 errores en consola recorriendo del 1 % al 500 % |

⚠️ **Medir el zoom en una pestaña OCULTA**: los turnos se repiten con `requestAnimationFrame`
(congelado): cambiarlo por `MessageChannel` mientras se mide (y devolverlo). Lo que tarda cada
paso se mide como el tiempo entre dos vueltas de `MessageChannel` (la tarea más larga = el
parón). En `npm run dev` React va más lento: para las cifras de verdad, `npm run build` y
`npx next start -p 3300` (la carpeta del build es otra que la del dev: pueden ir a la vez),
con la API sacada de React (`__reactFiber` de `.excalidraw` → el que tiene `onChangeEmitter`),
porque en producción `window.__pizarra` no existe.

**Las pruebas de las páginas** (2026-09-28, en pizarras de pruebas en el 3200, con la pestaña
oculta: clics y arrastres de verdad en la franja, y la base de datos mirada con SQL). Si se toca
`components/paginas/*`, el guardado, las rutas de `paginas` o `pizarraCambiarPagina` (vendor),
se repiten. Lo marcado **(sin medir)** no se ha comprobado todavía:

| # | Qué | Tiene que pasar |
|---|---|---|
| PG-1 | Pizarra de antes | Abre con 1 página (id = el de la pizarra, misma versión), el mismo dibujo y la misma vista (120/60/1,25); abrirla no guarda nada (versión igual) |
| PG-2 | Crear y cambiar | «+» → página nueva vacía, a la vista, «2 de 2» y `?pagina=`; cada página con su dibujo y su zoom, también al recargar; la primera sin `?pagina=` |
| PG-3 | Guardado por página | En la BD cada página lo suyo y su versión; moverse o hacer zoom sin dibujar guarda la vista SIN subir la versión; la primera, copiada en `wb_pizarras` (espejo) |
| PG-4 | Cambiar a mitad | Dibujar y cambiar al instante → lo dibujado se guarda en SU página (medido en la BD); escribiendo en una forma → se termina el texto y se cambia. Una línea de varios puntos **(sin medir: el clic de la flecha ya pone una entera)** |
| PG-5 | Deshacer por página | Ir y volver: cada página deshace SOLO lo suyo, rehacer también; tras ir y volver, UN Ctrl+Z quita el último dibujo (antes hacían falta dos: `docs/auto-blindaje.md`) |
| PG-6 | Sin conexión | Guardados bloqueados, dibujar en dos páginas → «Sin conexión», una copia por página en el navegador; al recargar, las dos vuelven, se suben y las copias se borran. Recargar en el mismo instante de dibujar → llega (G-4) |
| PG-7 | Dos pestañas | Misma página → la segunda «Cambiada en otra pestaña»; páginas distintas → las dos guardan; una página nueva en una → la otra la ve al guardar; guardar una página borrada en la otra → «Esta página se borró en otra pestaña · Recuperarla» → vuelve con lo de esa pestaña |
| PG-8 | Convivencia con el código viejo | Simulado con SQL: escribe DESPUÉS → la página 1 se pone al día; escribe A LA VEZ → página «Recuperada» al final con lo suyo, y la página 1 con lo nuevo |
| PG-9 | Menú «⋯» | Calcado a la maqueta (240 de ancho, hacia arriba); título (Enter lo pone; las letras no llegan a la pizarra), Duplicar (ids nuevos, mismo título, detrás), Eliminar + «Deshacer» (mismo id, sitio, título y dibujo; el aviso dura 8 s y espera con el ratón encima), «Pegar» apagado sin nada copiado, Añadir detrás, Bloquear (modo vista, sin barras, deshacer apagado, candado en la miniatura, «Página bloqueada · Desbloquear»; soltar un archivo → aviso y nada entra), Descargar (PNG «Pizarra - Título.png»), Copiar el enlace (`?pagina=`). En la única página, «Eliminar» apagado («Es la única página»); Escape cierra el menú y el teclado vuelve a la pizarra |
| PG-10 | Copiar y pegar | En OTRA pizarra: ids nuevos, la imagen y el adjunto copiados a su `wb-archivos/<pizarra>/` (mismos bytes) y la ficha apuntando a ella |
| PG-11 | Ordenar | Arrastrar la última a la primera (arrastre de verdad) → orden en la BD, espejo = la nueva primera, miniatura del panel rehecha |
| PG-12 | Miniatura del panel | Siempre la primera página aunque se dibuje en otra (medida: la de la pizarra C es el rectángulo de su página 1) |
| PG-13 | Lo de alrededor | Un adjunto soltado justo antes de cambiar cae en SU página. «Pasar a texto», unir formas y el letrerito del enlace al cambiar **(sin medir: hechos en el código)** |
| PG-14 | Franja | 110 de alto (fila 1: 73 con su raya; fila 2: 36); miniaturas 96 × 54, «+» 54, botones 28; zoom y deshacer = los de Excalidraw; «Páginas» la deja en 37 y se recuerda al recargar; tema oscuro con el filtro del lienzo; 0 peticiones fuera de `localhost` (45) |
| PG-15 | Tamaños | 1366 × 657 y 990 × 620: franja entera, nada se sale (la barra de herramientas pasa a horizontal: el lienzo mide 545 y 508); 375: una fila (65), el «⋯» a la vista en la actual, nada se sale |
| PG-16 | Papelera | Eliminar para siempre → 0 filas en `wb_pizarras` y `wb_paginas`, 0 archivos |
| PG-17 | «Atrás» | Dibujar, «← Mis pizarras» y volver con Atrás → el dibujo al día, «Guardado» |
| PG-18 | Lo de siempre | `probar:*` (9 de 9 en `probar:paginas`), tipos, lint y build sin errores; compilación de Excalidraw |
| PG-19 | El espejo no pisa | Código viejo escribe, y después se elimina la primera página con otra que tiene casualmente su misma versión → esa otra, intacta, y lo del código viejo en una «Recuperada» nueva (SQL + `DELETE`) |
| PG-20 | Respuesta perdida | Un `PUT` que llega al servidor pero cuya respuesta se pierde: el reintento manda la MISMA foto («ya lo tengo») y después lo nuevo, sin 409. Y si se recarga sin red antes de reintentar, la copia (con `enviado`) se recupera y se sube |
| PG-21 | Una página en conflicto | Conflicto en la página X → X no se guarda, las DEMÁS sí (medido en la BD); el aviso dice «Cambiada en otra pestaña» |
| PG-22 | Borrada en otra pestaña | Al guardar: indicador «Página borrada», aviso SIN cerrar con «Recuperarla» y «Dejarla borrada»; «Dejarla borrada» → a la vecina y fuera de la franja |
| PG-23 | Sin conexión | Eliminar con algo sin subir → «No se pudo eliminar…» y NO se elimina; al volver, la copia de esa página (que no está a la vista) se sube sola, sin dibujar |
| PG-24 | Detalles | Duplicar una página que esta pestaña no había cargado → funciona; Escape en el título → no se guarda (0 `PATCH`); la miniatura de la página a la vista se rehace al dibujar; un clic derecho junto a la franja → el menú se recoloca por encima |

- ⚠️ **`window.__pizarraPaginas` es la foto del ÚLTIMO pintado**: justo después de un `await`
  que cambia la lista puede no estar al día. Medir en la franja (el DOM) o esperar un poco.
- ⚠️ **Una pestaña VIEJA de la misma pizarra sube su dibujo si el código se recarga** (solo en
  `npm run dev`): un cambio que añade o quita un archivo del lienzo hace que TODAS las pestañas
  vuelvan a pedir las páginas, y la que tenía un dibujo viejo lo guarda encima (reproducido el
  2026-09-28: 3 cosas → 0). Mientras no se arregle (`docs/auto-blindaje.md`): al probar, UNA
  sola pestaña por pizarra de pruebas, y ninguna de Alejandro abierta en el puerto donde se
  cambia código.

**Las pruebas del minimapa y de «Encajar todo»** (2026-09-28, en pizarras de pruebas en el
3200, con la pestaña oculta; clic y arrastre de ratón de verdad en el mapa, lo demás con
gestos fabricados y 1.851 cosas para la velocidad). Si se toca `components/minimapa/*`, sus
botones en `FranjaPaginas.tsx` o, en vendor, `pizarraMargenes` / `pizarraEncajarTodo`, se
repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| MM-1 | Botones | En la fila 2: −, %, +, Minimapa, Encajar todo, deshacer, rehacer, Apuntes. Minimapa: «Mostrar minimapa» / «Ocultar minimapa» y, encendido, el fondo de «Páginas» (230, 230, 236). Encajar todo, apagado con la página vacía |
| MM-2 | Sitio | 200 × 140 en x 72 (barra 64 + 8) y su borde de abajo a 16 px del final del lienzo (desde el Plan 12: 1103 en 1119; antes, 8 encima del pie escondido); con los Apuntes abiertos, a su derecha (440 = 432 + 8) y con el mismo borde de abajo; se recoloca al cambiar el tamaño de la ventana; el panel de Adjuntar lo tapa (es el de encima) |
| MM-3 | Pinchar | Fuera del recuadro: el centro de la vista va a ese punto exacto (1985, 669 = lo calculado); dentro, no salta |
| MM-4 | Arrastrar | El recuadro sigue al ratón paso a paso (4 y 2 px), sin cambiar de escala mientras (143,3 fijo); al soltar, la escala se pone al día; el centro final = lo calculado. Con el ratón de verdad: salta, se mueve y NO elige nada en la pizarra |
| MM-5 | Rueda y derecho | Un giro encima → × 0,8706 y el centro quieto; el de vuelta, al zoom de antes. El derecho arrastrando encima: el tablero quieto y sin menú |
| MM-6 | Se pone al día | Una forma nueva lejos → el mapa la incluye (en la pestaña oculta, 2,4 s; a la vista, ~0,1 s). Cambiar de página → lo de esa página (vacía: solo el recuadro) |
| MM-7 | Encajar todo | Botón y Mayús+1 dejan la MISMA vista; lo dibujado entre las barras: x 91 → 1.847 e y 90 → 1.212 de 1.874 × 1.246, al 66 % (antes, Mayús+1: y 656 → 1.183, al 31 %). Nunca más del 100 % |
| MM-8 | Con los Apuntes | Lo dibujado empieza 16 px a la derecha de ellos (448 = 432 + 16) |
| MM-9 | Velocidad (1.851 cosas) | Dibujar el mapa: 2-8 ms (con `exportToCanvas` eran parones de 0,6 s por cambio y 1,3 s al encenderlo) |
| MM-10 | Modos | Zen: sin mapa ni su botón («Encajar» sigue). Oscuro: lo dibujado con el filtro del lienzo, isla (35, 35, 41), recuadro claro. Página bloqueada: pinchar mueve la vista y «Encajar» funciona. Móvil (375, en `<iframe>`), aunque esté encendido: sin mapa y nada se sale (375) |
| MM-11 | Recordado | Encendido y recargar → sigue encendido (`pizarra-minimapa`); apagarlo lo quita de la página |
| MM-12 | Lo de siempre | Ctrl + flecha desde una forma arriba a la izquierda: la nueva sale y la vista NO se mueve; 0 peticiones fuera (45); 0 errores en la consola; las 9 de node, tipos, lint y `npm run build` |
- ⚠️ **En la pestaña oculta, antes de un arrastre de verdad, una captura de pantalla**: sin
  ella, los arrastres del lienzo (dibujar) a veces no llegan; con ella, sí (medido 3 veces).

**Las pruebas de los «Apuntes»** (Plan 10, todas pasadas el 2026-09-28, en una pizarra de
pruebas con la pestaña OCULTA y gestos fabricados, 1288 × 926). Si se toca
`components/apuntes/*`, la prop `pie` de `components/paginas/FranjaPaginas.tsx`, `components/panelesIzquierda.ts`,
`lib/apuntes.ts`, la ruta `notas` o `guardarNotas`, se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| AP-1 | Botón | (Desde las páginas, 2026-09-28, a 1687 × 1180.) «Apuntes» (icono y texto) en la fila 2 de la franja, tras deshacer/rehacer y una raya (x 216), 28 de alto como sus vecinos; con grupos, «Grupos» detrás (x 304) y su lista se abre ENCIMA (por encima de la franja y del lienzo); un clic en un grupo lo elige y cierra la lista |
| AP-2 | Panel | Botón y X lo abren y cierran; en (72, 64) desde el Plan 12 (debajo del ☰; antes, 80, donde empezaba la barra de Excalidraw) hasta 16 px del final del lienzo (1103 en 1119). Con él abierto, estuche, formas, flechas, adjuntar, notas y láser salen a su derecha (su borde + 8), también el que ya estaba abierto cuando se abren POR PRIMERA VEZ; cerrados, a 72 (barra 64 + 8). En zen se esconde (y su botón). **Con una página BLOQUEADA** (modo vista) sigue a la vista y se escribe; y es el mismo en todas las páginas |
| AP-3 | Formato | Cada botón (Texto/Título/Subtítulo, B I U S, color y «Color de siempre», las 3 listas) y «- », «1. », «[] »; marcar una tarea la tacha y la pone gris (153) |
| AP-4 | Límite | Contador exacto; a 5.000 no se escribe más; pegar 6.000 deja 5.000 |
| AP-5 | Guardar | 1 s después, PUT 200 y `notas` en la BD (1.250 bytes) con la versión del dibujo y `actualizada_en` sin tocar; sin red → «Sin conexión: se guardará al volver» y llega ~6 s después de volver; recargar al escribir → llega (`keepalive`) y la página nueva abre con la copia, la sube y la borra |
| AP-6 | No toca la pizarra | Escribiendo con una forma elegida: l, Supr, Retroceso, Ctrl+G/K/Z/D, copiar, cortar y pegar → la pizarra igual y 0 eventos llegan a `document`. **Control**: Supr en la pizarra sí borra |
| AP-7 | La ruta | Sin origen u otro sitio 403; id malo o pizarra que no existe 404; JSON roto o versión mala 400; más de 5.000 caracteres o de 256 KB 413; en la papelera 404 |
| AP-8 | Lo de antes | El dibujo se guarda (G-1); el listado sin `notas` ni `documento` (P-1, en el HTML y en el RSC); tema oscuro (fondo 35, 35, 41); móvil (375, en `<iframe>`): la fila 2 escondida (el botón sigue MONTADO, 0 de ancho: no pierde lo que se guarda), sin panel, `scrollWidth` 375; 55 peticiones, 0 fuera; las de node, tipos, lint y `npm run build` |

⚠️ **Para probar el formato sin teclado de verdad:** el editor cuelga de su caja
(`document.querySelector('.pizarra-apuntes__texto').editor`), y los atajos «- », «1. » y «[] »
se lanzan con `ed.view.someProp('handleTextInput', f => f(ed.view, desde, hasta, texto))`.
Las tareas de TipTap 3 son `ul[data-type="taskList"] > li[data-checked]` (el `li` NO lleva
`data-type`).

- **Para probar con Chromium sin tu base de datos** (así se midió el subrayador):
  `node scripts/pantalla/supabase-de-mentira.mjs`, y la Pizarra con
  `SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_SERVICE_ROLE_KEY=x PIZARRA_MCP_LLAVE=<32 letras> npx next dev -H 127.0.0.1 -p 3000`
  (las variables en la orden, sin tocar `.env.local`). Luego `node scripts/pantalla/probar-subrayado.mjs`
  (Playwright: `PLAYWRIGHT_DIR=<node_modules que lo tenga>`;
  capturas en `CAPTURAS=<carpeta>`). ⚠️ Es una IMITACIÓN de PostgREST: prueba la lógica de la Pizarra,
  no cómo se comporta la Supabase de verdad. ⚠️ **No hacer `npm run build` con ese `next dev`
  arrancado** (los dos escriben en `.next`): pararlo antes. ⚠️ **`npx tsc --noEmit` pide antes
  `npx next typegen`** (los tipos globales `RouteContext`, `PageProps` y `LayoutProps` los genera Next:
  sin ellos salen 22 errores falsos).
- ⚠️ **Al probar con `pkill -f <nombre>` desde la propia orden de bash, se mata a sí misma** (el nombre
  está en su línea de órdenes): buscar el proceso con `ps aux | grep '[n]ombre'` y parar su id.

**Las pruebas de «Redes sociales»** (Plan 11, pasadas el 2026-09-28 en una pizarra de pruebas
con la pestaña OCULTA y gestos fabricados, 1709 × 1229). Si se toca `components/publicaciones/*`,
`lib/publicaciones.ts`, `lib/redes.ts`, su ruta o `adjuntar/geometria.ts`, se repiten. Lo
marcado **(sin medir)** no se ha podido comprobar desde aquí:

| # | Qué | Tiene que pasar |
|---|---|---|
| RS-1 | Botón y panel | Entre Adjuntar (y 1059) y Grupo (1147), en 1103; la barra 48 × 545 (hoy 48 × 602, con el «+»); panel 226 × 248 en (72, 880), subido para no pisar el zoom; marcado mientras está abierto; se cierra con Escape y al añadir; nunca a la vez que Adjuntar o Notas; en oscuro, fondo de isla (35, 35, 41) |
| RS-2 | Reconocer | `npm run probar:publicaciones`: 12 de 12 (formas de enlace de las 4 redes, cortos de TikTok, otras redes → «todavía no», perfiles no, basura no, `datosPublicacion` estricto, token de X, dominios de portadas, página de Instagram, medidas de imagen) |
| RS-3 | Panel | «hola» → «Ese enlace no es de…»; Facebook → «Todavía no…»; YouTube → ✓ «Vídeo de YouTube» y el botón se enciende; Enter añade y cierra; escribir en la casilla no toca la pizarra |
| RS-4 | Fichas | YouTube 320 × 180 y Short 200 × 356, TikTok vídeo y carrusel (12 fotos) 200 × 356, Instagram reel y carrusel (11) 340 × 614, X vídeo 340 × 499 (su reproductor, 490), foto 340 × 519 y solo texto 340 × 176; en el centro o donde está el ratón, elegidas; UN Ctrl+Z la quita y devuelve la selección de antes, rehacer la devuelve |
| RS-5 | Ctrl+V y clic derecho → «Pegar» | Con el clic derecho: un enlace de YouTube → su ficha justo donde se hizo clic (700 · 600) y el menú cerrado; un texto cualquiera → lo de siempre de Excalidraw (el clic se le devuelve). Ctrl+V: las 4 redes con el ratón sobre la pizarra → su ficha; encima de un panel, nada; en una casilla, pega normal (sin `preventDefault`, 0 fichas); Ctrl+Mayús+V → texto; YouTube ya no crea el «embed» de Excalidraw; página bloqueada → aviso y nada |
| RS-6 | Reproductor | Tapa la ficha con 0 px de diferencia (694,5 · 506 · 320 × 180), también con zoom 1,5, girada 30° y el tablero movido (caja 550,7 × 473,8 las dos) y a zoom 0,8 en el móvil; Instagram 340 × 614 = su ficha; X toma el alto que dice (461 → 490); lo abren clic en ▶, doble clic (sin recortar) y Enter; lo cierran ×, Escape, clic fuera, borrar, plegar el grupo y empezar un adjunto; voltear, no. **Que suene de verdad (sin medir: la pestaña oculta no carga vídeo)** |
| RS-11 | Sin parpadeo y a tamaño real (arreglos del 2026-09-28) | Al darle al ▶: reproductor invisible y «cargando» encima de la ficha hasta que la red avisa, y luego de golpe (opacidad 0 → 1, sin fundido; sin fondo en YouTube y TikTok). YouTube a zoom 2: 640 × 360 sin agrandar (antes 320 × 180 agrandado: a ese tamaño YouTube elige «medium»). Instagram a zoom 1,5: 510 de ancho real y el fondo blanco tapa lo que sobra; a zoom 0,5: 326 encogido a 170 × 307 = la ficha; al cambiar de tamaño manda su alto (846) y lo toma. ⚠️ En una pestaña OCULTA el primer aviso de Instagram no llega hasta que cambia de tamaño (a la vista, sí) |
| RS-12 | Moverla con el reproductor abierto (opción A, 2026-09-28) | Marco de 6 px alrededor (332 × 192 para 320 × 180) y «Mover» encima. Arrastre de ratón de verdad desde «Mover» → +100 · +60 exactos, desde el borde izquierdo → −100 · −60; el vídeo sigue abierto, el marco pegado (−6 · −6) y el tablero quieto; un clic en el marco sin mover no cierra ni mueve; cada arrastre, UN Ctrl+Z |
| RS-7 | Guardar y volver | Al recargar, 10 de 10 fichas con su dibujo; en Supabase, WebP de 56 KB de media (89 como mucho); la miniatura del panel y el PNG exportado las enseñan |
| RS-8 | La ruta | Sin origen u otro sitio 403; id malo 404; pizarra que no existe 404; JSON roto 400; > 4 KB 413; Facebook 400 «otra-red»; «hola» 400; publicación que no existe (Instagram, YouTube, X, TikTok) 404 «no-disponible»; la 21.ª en un minuto 429 |
| RS-9 | Privacidad | Pizarra con 10 fichas recargada: 54 peticiones, 0 fuera de `localhost` |
| RS-13 | Loom (2026-10-01) | `probar:publicaciones` 13 de 13 (share, embed, `?sid`, con el título delante; ids que no valen). La ruta con un vídeo público de verdad (`184bd186…`): 200, título, portada JPG fija de 58 KB (Loom da un GIF animado de 371 KB: se pide la misma dirección en `.jpg`); uno que no existe → 404 «no-disponible». Ctrl+V del enlace en una pizarra PRUEBAS → ficha 320 × 200 con su portada, subida y guardada (PUT 200). Enter → el reproductor de `loom.com/embed/<id>` con `autoplay=1` y sin su barra de arriba; «Abrir en Loom» lleva a `/share/<id>`. **Que suene de verdad (sin medir: pestaña oculta)** |
| RS-10 | Lo de siempre | Página bloqueada: la barra se esconde y las fichas se reproducen igual; móvil (375, en `<iframe>`): `scrollWidth` 375 (desde el Plan 12, con la barra abajo y «Redes sociales» en ella), tocar ▶ abre el reproductor; las 9 de node, tipos, lint y `npm run build` |

⚠️ **Probar la ruta con `curl` es lo más rápido** (cabecera `Origin: http://localhost:3000`):
así se ven los datos y la portada de cada red sin tocar la pizarra.
⚠️ **Dar Ctrl+Z justo al aparecer una ficha en una pestaña oculta no la quita**: el historial se
apunta un momento después. Esperar un segundo (medido: con 1 s, sí).

**Las pruebas del MCP** (Plan 14, 2026-09-29, en pizarras de pruebas en el 3200 con la pestaña
OCULTA; las órdenes a mano con un `fetch` a `/api/mcp/orden` y el programa MCP con el cliente
oficial del SDK por stdio). Si se toca `mcp/`, `lib/mcp/`, `app/api/mcp/`, `components/mcp/` o
lo que usan (`construirForma`, `crearNota`, el guardado de las páginas), se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| MCP-1 | Conexión | El cliente del SDK por stdio: 11 herramientas y la guía en `instructions`. `claude mcp list` (en la carpeta): «pizarra … Pending approval» hasta aprobarlo; `codex mcp list`: «pizarra … enabled» |
| MCP-2 | Llave | Sin cabecera o con otra: 401; el canal y la respuesta sin ser del mismo sitio: 403; desde otra web (otro origen), el navegador bloquea (`Failed to fetch`: el `OPTIONS` no da permiso) |
| MCP-3 | Crear y abrir | `pizarra_crear` → sale en el panel con su nombre, se abre sola en el navegador y conecta (3,9 s); una orden sin pestaña: 409 `sin-pestana` y el MCP la abre |
| MCP-4 | Cada pieza | Las 12 formas (las 4 nativas con texto centrado), las 12 notas (letra que cabe, `customData.pizarraNota`), texto con 2 trozos de formato (`richText`), flechas recta/curva/codo/línea con sus puntas y ENGANCHADAS por los dos lados (`startBinding`/`endBinding`), una suelta con texto, y un grupo con nombre y color con sus hijos (y sus textos) dentro; `roughness 0`; letra blanca sobre relleno oscuro |
| MCP-5 | En directo, sin choques | Una tanda de 11 piezas: 4,2 s con el guardado; en la BD versión 1 y 15 elementos; 0 PUT con 409 |
| MCP-6 | Deshacer | Una tanda (16 piezas de Mermaid): UN Ctrl+Z → 0 (guardado, versión 5); rehacer → 16 (versión 6) |
| MCP-7 | Pestaña oculta | Todas las de esta tabla, con la pestaña oculta: 0,2-4 s por orden |
| MCP-8 | Casos raros | Página bloqueada → «la página está bloqueada», nada cambia; escribiendo en una forma → espera 5 s y «estás editando»; «tabla» → «todavía no disponible (Plan 13)»; dos pestañas → solo la ÚLTIMA la hace; una pestaña con la copia VIEJA de la página → «recarga la pizarra», nada tocado y 0 PUT con 409 |
| MCP-9 | Leer y ver | `pizarra_leer`: cada pieza con id, tipo (`forma:rombo`, `nota`…), caja, texto, colores, grupo y qué une cada flecha; `pizarra_ver`: el PNG de la página (50-75 KB) |
| MCP-10 | Mermaid | Un flowchart de 5 nodos: 16 piezas, trazo recto, letra Inter, flechas con texto, en su esquina pedida |
| MCP-11 | Cambiar | Mover una forma: su flecha la sigue y el grupo CRECE; texto nuevo dentro de una forma: partido, centrado, en negrita y la forma crece; tamaño nuevo de un rombo: su flecha curva, a su borde nuevo; la flecha en codo se REHACE (`pizarraConectar`); texto y color de un título y de una nota |
| MCP-13 | Lo que la IA manda mal (2026-09-29, con Codex de verdad) | `negrita: true` en la propia pieza (texto, forma, nota o cambio) → todo el texto en negrita; un campo que no existe (`alineacion`, `ancho` en una nota) → sigue la tanda y vuelve en los `avisos` con su parecido («¿querías «alinear»?», «lado») |
| MCP-14 | Ninguna palabra partida (2026-09-29) | Rombo de 120 con «Fotosíntesis», óvalo de 100 con «Clorofila», rectángulo de 100 con «Supercalifragilístico» a 24 y cambiar un texto a «Electroencefalograma»: cada forma crece lo justo (con su aviso) y la palabra va en una línea. Mermaid horizontal y vertical con «MCP» en un rombo, «Guardado» en un óvalo y «Electroencefalograma»: 0 palabras partidas, la misma letra (20) en todo y lo de los lados apartado (0 cajas pisadas; las flechas, a su borde) |
| MCP-12 | Lo de siempre | `npm run probar:mcp` (12 de 12), tipos y lint sin errores |
| MCP-15 | Plan 18: una tanda con TODO (2026-09-30, cliente del SDK por stdio, pestaña oculta) | 25 piezas en 10,8 s: las 6 siluetas con su texto en su caja de dentro, una flecha a un cilindro (llega a su tapa curva), un hueco para foto y un círculo con foto de un archivo, 3 iconos por palabra y por nombre («casa» → house, «dinero» → coins; uno con relleno), los 6 gráficos (barras con 2 series y leyenda; «progreso» de alto 60 crece a 192), 2 tablas (una fila larga en negrita crece; otra en Modo datos con sus tipos) y 3 imágenes (archivo de 2400 × 1600 → 480 × 320; dirección local y de fuera). `pizarra_ver`: todo bien |
| MCP-16 | Errores (misma tanda) | icono que no existe, archivo que no es imagen, imagen de 9,3 MB (tope 7), dirección 404, `ftp://`, 13 datos, `video` → cada uno su aviso y lo demás puesto |
| MCP-17 | Deshacer y guardar | UN Ctrl+Z quita la tanda entera (31 → 0), rehacer la devuelve; en la BD las 31, 3 imágenes (webp, png y jpeg reducida a 33 KB) y 2 fotos; recargar: las 31 y todas las imágenes cargan; 60 peticiones, 0 fuera |
| MCP-18 | Cambiar (una orden) | foto en el hueco desde una dirección, quitar otra foto (con relleno), gráfico de circular a barras con otros datos y color, icono a estrella naranja, relleno a otro icono, «progreso» a 6 datos (crece), tabla con rayas, cabecera azul y letra 18, título con «+120 %» a 80; texto a un gráfico → aviso «no lleva texto». Deshacer: UN paso |
| MCP-19 | Tema (`pizarra_tema`) | «oceano» en 2 páginas: las dos en la BD (fondo `#f5fafc`, rellenos recoloreados); otra vez → «ya tenía el tema»; lo puesto después, con su tinta (`#0b2537`); con una página bloqueada y un tema propio, esa no cambia y lo dice; `deshacerTodas` («Deshacer» del aviso) vuelve al anterior. El panel del ☰ sigue igual (Bosque → `#f7f8f3`) |
| MCP-20 | Letras cargadas | En una pestaña RECIÉN abierta, la tabla con la casilla larga en negrita sale ya de su alto justo (221; antes, con la negrita sin cargar, una línea corta y «…»: ahora el MCP carga negrita y cursiva antes de medir) |
| MCP-22 | Revisor aparte (7 arreglos) | Un error de imagen larguísimo (dirección firmada) ya no tumba la tanda (antes 400: el error pasaba de 500 letras); `leer` da las casillas ENTERAS, con su formato y los `anchos`, y `cambiar` las `filas` respeta el formato de cada casilla dada como texto, los anchos, el grosor de las rayas y el Modo datos; un relleno quita la foto (como la barra) y `foto: "ninguna"` sin foto no toca el relleno; `borde` en un icono o un gráfico → aviso (antes desaparecían); `grosor: 4` en una flecha → 4 (antes tumbaba el cambio); un emoji como icono → aviso (antes «acorn»); ruta de Git Bash (`/c/Users/…`) → vale; sin GIF (se reducía como PNG y la subida lo rechazaba); `tema` mira antes que la copia esté al día; lo que se busca (iconos, imágenes) se carga ANTES de tomar la escena y se espera otra vez a que estés libre |
| MCP-21 | Lo de siempre | `probar:mcp` 18 de 18 y las 24 de node, tipos, lint y `npm run build`; Mermaid (rombo 230, P17-9) y nota como antes; la foto a mano (`pizarraPonerFoto`) igual: 2000 × 1000 → 1440 × 720 y «Tipo de archivo no admitido» |

**Las pruebas de las plantillas** (Plan 19, 2026-09-30, en pizarras PRUEBAS del 3000 con la
pestaña oculta y el programa del MCP de verdad por stdio). Si se toca `lib/plantillas/`,
`components/mcp/medir.ts`, la rama `plantilla` o los bloques de `ejecutar.ts`, o el margen de
vendor (`pizarraMargenDe`), se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| P19-1 | Motor (node) | `probar:plantillas` 24 de 24: los 5 ejemplos valen; cada plantilla con los 2 estilos, con lo mínimo y lo máximo (fases 2/3/8, pasos 3/7, ramas 3/6, filas 3/8, carriles 2×3 y 5×7), textos larguísimos y todo el cierre: 0 avisos del repaso, piezas que valen, refs únicas y las de las flechas existen, posiciones enteras; los 14 bloques en los 2 estilos; un campo de más dentro de un bloque se avisa |
| P19-2 | Las 5 en la pestaña (estilo nico) | Fases 73 piezas, Serpiente 48, Duelo 31, Cadena 45, Cerebro 53: 0 avisos (ni «creció» ni «la letra bajó»: la medida de la pestaña coincide); en una pestaña RECIÉN abierta, igual (las letras se cargan antes) |
| P19-3 | Deshacer | Dos Fases seguidas: UN Ctrl+Z quita la segunda entera (218 → 109), otro la primera y el fondo vuelve a blanco (#f4f4f4 → #ffffff); rehacer, las dos y el fondo |
| P19-4 | Recargar | 520 elementos y 272 textos: 0 cambios de letra ni de alto |
| P19-5 | Estilo «pizarra» y lo completo | La Serpiente en «pizarra» (Inter, azul) sin avisos; un Duelo con diferencia, conclusión, pruebas (una con foto de un archivo), tarjeta de cierre y testimonio (avatar con foto): 49 piezas, las fotos dentro de su marco; en una página con cosas, el fondo NO cambia y lo avisa |
| P19-7 | Con Codex de verdad | «monta con Las Fases» + un texto de 6 líneas: `plantillas_ver` → `pizarra_leer` → UNA `pizarra_plantilla` → `pizarra_encajar` → `pizarra_ver`; tablero de 4 fases con plazos, entregables, la alerta del cuello de botella, 3 cifras (una héroe) y la conclusión, sin retoques |
| P19-9 | Revisor aparte (arreglos) | La `ref` de un bloque va a su CAJA (la tarjeta de un testimonio, no su comilla: una flecha llega a 520 × 119) y un grupo que lo contiene se lleva el bloque entero (7 piezas); un salto de la cadena sale de la última caja de su celda (0 avisos con 3 cajas); el título largo de la tarjeta de cierre se parte y no pisa su captura; el embudo se estrecha menos si una palabra no cabe y ningún nivel baja de 52; las cifras de la cabecera en filas y la palabra enorme del duelo más pequeña (nada se sale de 3460); saltos, celdas y uniones de más, avisados; el margen solo en rectángulos sin silueta (vendor); las ramas del cerebro se llaman `rama1…`; la curva se mira por donde pasa de verdad; «casi alineadas» no avisa de lo que va dentro de otra cosa; una tanda repetida devuelve la caja de lo puesto |
| P19-8 | Privacidad y lo de siempre | 74 peticiones, 0 fuera (las 9 de las letras nuevas, desde la Pizarra); las 25 de node, tipos, lint y `npm run build` |
| P19-6 | Bloques sueltos | Los 14 en los 2 estilos en una tanda (142 piezas): se ven bien; lo de dentro de su caja no cuenta como «se pisan»; una flecha a la `ref` de un bloque llega a su pieza principal |

**Las pruebas de los estilos y del apartado «Plantillas»** (Plan 20, 2026-09-30, en pizarras
PRUEBAS del 3000 con la pestaña oculta, el panel pulsado desde la consola y el MCP por stdio). Si
se toca `lib/estilos/`, `components/temas/`, `components/panel/{GaleriaPlantillas,ElegirPlantilla}`,
`usePlantillaInicial.ts`, `accionNuevaPizarra`, las rutas `api/estilos` o `letraDe` del MCP, se
repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| P20-1 | «Plantillas» | 5 tarjetas IGUALES a las de «Tus pizarras» (222 × 198, imagen 137, pie 59, «⋯» 30 × 30): nombre, una línea y su «⋯» («Ver la plantilla», «Usar esta plantilla», «Usar en una carpeta ›» con las carpetas). Clic en la tarjeta → la plantilla abierta (P20-10); «Usar…» → la ventana «Nueva pizarra» con ella elegida (y esa carpeta) |
| P20-10 | Verla sin poder cambiarla (Alejandro: «las plantillas solamente las van a poder ver») | /plantilla/<id> de las 5: 200 (109, 90, 87, 54, 71 piezas); una que no existe, 404. Modo vista (`excalidraw--view-mode`), sin barra ni ☰; Ctrl+A + Supr no cambian nada. «← Plantillas» y «Usar esta plantilla» de 40 a 16 px del borde; «Usar…» → /plantillas?usar=fases con la ventana abierta en Las Fases y Nico; al cerrarla, la dirección sin `?usar`. Móvil (375): la flecha sola y el botón sin pisarse, `scrollWidth` 375. 46 peticiones, 0 fuera |
| P20-2 | «Nueva pizarra» | «En blanco» + las 5 (3 por fila; 2 en el móvil) y «Estilo» con el `selector` del panel (el de «Recientes»): en blanco, Pizarra; con plantilla, Nico (el elegido a mano se queda). «Crear» con Las Fases y Nico → `/p/<id>?plantilla=fases&estilo=nico` → 109 piezas en Nico, la dirección sin `?plantilla`, UN Ctrl+Z las quita (109 → 0) y rehacer; letra de lo nuevo Archivo (36); al recargar, 109 y no se vuelve a montar |
| P20-3 | ☰ «Estilo», de fábrica | 9 filas (Pizarra, Nico y los 7), la puesta marcada. Nico en una página con Inter: título ≥ 36 → Archivo Black (37), lo demás Archivo (36), tabla y gráfico 36, mismos tamaños, fondo #f4f4f4 y «Estilo «Nico» aplicado · Deshacer». Pizarra → Nico → Pizarra: los 10 elementos IDÉNTICOS (letra, tamaño, caja, colores, texto) |
| P20-4 | Deshacer | Nico y Ctrl+Z → idéntico a antes (fondo incluido); Nico otra vez → se aplica (la memoria del estilo no manda: letras y colores se deciden por pieza). Tras un Ctrl+Z que deja la memoria desfasada, elegir otro estilo deja cada pieza bien |
| P20-5 | MCP | `pizarra_estilo` «nico» → letras Archivo; `piezas_anadir` sin letra → título 37, caja 36, tabla 36; `pizarra_tema` «oceano» sigue (solo colores; «nico» no es un tema: 400); `plantillas_ver` lista `estilos.fabrica` (y `tuyos`) |
| P20-6 | Editor 3 A | «Crear el tuyo»: controles a la izquierda y el ejemplo a la derecha; «Cancelar» y «Guardar y aplicar» a lo ancho, en una línea |
| P20-7 | Móvil (375) | «Plantillas»: `scrollWidth` 375, tarjetas de 328; la ventana cabe (645 de alto, «Crear» en 707 de 812); «Estilo»: de 76 a 693 (la barra en 701) y el editor a 343 de ancho |
| P20-8 | Privacidad y lo de siempre | 59 peticiones, 0 fuera; las 26 de node (`probar:estilos` 7 de 7), tipos, lint y `next build` |
| P20-9 | «Tuyos» (con `wb_estilos`) | «Crear el tuyo» (fondo #fff8e7, Archivo Black y Roboto Slab; el ejemplo cambia al momento) → «Guardar y aplicar»: en la BD con `tema.id` «propio» y solo sus claves, aplicado (título 37, texto 22) y marcado en «Tuyos». «⋯» de uno de fábrica: solo «Duplicar»; de uno tuyo: «Cambiar…», «Duplicar», «Eliminar» en rojo (con iconos, como las barras). Cambiar el nombre, Duplicar Nico («Nico (copia)» con sus letras) y Eliminar con su pregunta. Escape: la pregunta, el menú, el editor y, al final, el panel; en la casilla del nombre, deshace lo tecleado. «Guardar el estilo de esta pizarra» saca fondo y letras. MCP: `pizarra_estilo` «nico (COPIA)» lo encuentra; uno que no existe, error; `plantillas_ver` lo lista. Rutas: sin origen 403 al escribir, estilo roto 400 |
| P20-11 | Revisor aparte (14 arreglos) | «Deshacer» del aviso con 2 páginas: en la otra página, un texto por forma (antes, duplicados) y de vuelta a Inter; Nico cambia la letra de la otra página (Archivo) y las formas y flechas se quedan de su tamaño (240 × 100, 148). Volver a un estilo sin letras carga ANTES las de antes de todas las páginas; `pizarra_tema` deja las letras; un bloque suelto acepta cualquier estilo (o avisa); una plantilla en una página vacía de una pizarra con más páginas no cambia el estilo de la pizarra; `accionNuevaPizarra` comprueba antes de crear; un texto que no se puede rehacer se queda como estaba; el «⋯» siempre a la vista en táctil; la plantilla inicial va en la cola del MCP |

⚠️ **Un estilo de solo colores (los 7 temas, Pizarra) NO cambia las letras de lo que NACIÓ con
otras** (una plantilla montada en Nico, lo que el MCP puso con Nico): solo devuelve las que un
estilo cambió (`pizarraLetraAntes`). Es a propósito («sin letras, no toca las letras»).
⚠️ **Una letra más ancha (Archivo Black) alarga los textos sueltos** y pueden tocar lo de al lado:
un estilo no mueve cajas.
⚠️ **Si el MCP abre la pizarra de pruebas en la ventana de Alejandro** (porque la tuya no estaba en
ella), las órdenes siguientes van ahí y responden «copia VIEJA»: para probar el MCP, crear la
pizarra con `mcp-cli.mjs crear` y abrirla ANTES en tu pestaña.


⚠️ **Con dos pestañas de la misma pizarra, el MCP le habla a la ÚLTIMA que se conectó.** La otra
no se entera de lo nuevo: si luego se le manda una orden (al cerrar la última), contesta
«recarga la pizarra» en vez de escribir encima de su copia vieja.
⚠️ **`claude -p` desde una sesión de Claude Code no sirve para probarlo**: la versión de la
terminal no tiene la sesión iniciada (401). Codex sí: `codex exec` con
`-c mcp_servers.pizarra.default_tools_approval_mode='"approve"'` (sin eso, cancela las
herramientas porque no hay nadie para aprobarlas).
⚠️ **Codex no está en el PATH** (2026-09-30): es el de su aplicación,
`%LOCALAPPDATA%\OpenAI\Codex\bin\<versión>\codex.exe`. Con `--skip-git-repo-check` y la
entrada CERRADA (`< /dev/null`): si no, se queda esperando «Reading additional input from
stdin». Y **nunca parar Codex por su NOMBRE** (`Stop-Process codex`): la aplicación de Codex
de Alejandro corre un `codex.exe app-server` y se lo lleva por delante (pasó el 2026-09-30; se
volvió a abrir solo). Parar solo el proceso lanzado, por su id.
⚠️ **Para que el MCP no abra pestañas en la ventana de Alejandro**: crear la pizarra de pruebas
por la API, abrirla en la pestaña propia y darle a Codex su id (con la pestaña conectada, el MCP
no abre nada).
⚠️ **Tocar un archivo que usa la pizarra con una pestaña abierta en `npm run dev` la vuelve a
cargar y puede subir su dibujo viejo** (el fallo ya conocido de `docs/auto-blindaje.md`):
parecía un fallo del deshacer del MCP y no lo era. Probar sin tocar código entre medias.
**Las pruebas del Plan 21** (2026-09-30, pizarra PRUEBAS del 3000, pestaña oculta; el móvil en un
`<iframe>` de 375 × 812; gestos del dedo fabricados con `pointerType: "touch"`). Si se toca la barra
de encima (BarraForma, BarraPieza), comunes/useMovil, useDeslizar, useTeclado, encajar.ts, el
bloque «Plan 21» de globals.css, lib/pegarDatos.ts o components/pegar/, se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| MV-1 | La barra abajo | Caja con texto elegida: su barra en 8 · 701, 359 × 48 (8 px del final del lienzo de 757), `data-movil`, `data-pizarra-abajo`; la barra de herramientas `display: none`; nada elegido → vuelve (`flex`) y la de la pieza se va. `scrollWidth` 375 |
| MV-2 | Las variantes | Forma (13 botones, desliza 696/359 con `data-mas` «fin»), texto, flecha, gráfico, tabla (desliza), icono, grupo y mezcla («Varias cosas»): todas abajo, en lugar de las herramientas |
| MV-3 | Hojas | «Relleno»: hoja 8 · 358, 359 × 336, 8 px encima de la barra, `position: fixed`; «Rojo claro» → `#ffc6c6` y UN Ctrl+Z vuelve a `#c6dcff`. «Letra»: hoja de 359 × 454 (60 % del lienzo), 8 px encima; Roboto → `fontFamily` 10 |
| MV-4 | Los «+» | 4 con una forma; tocar (dedo) → otra forma + su texto, escribiendo, el tablero quieto; arrastrar (dedo) hasta el rombo → flecha enganchada a los dos (`startBinding`/`endBinding`), el tablero quieto |
| MV-5 | Escribiendo | Dentro del rombo, «Formato → Negrita» con el dedo → negrita y se sigue escribiendo |
| MV-6 | Sin Excalidraw | La fila de arriba: ☰, «←», Duplicar, Eliminar, deshacer; «Editar» (la paleta) `display: none` y sin `.App-mobile-menu` |
| MV-7 | El PC, igual | Rombo elegido a 1705 × 1229: la barra 48 px encima, 40 de alto, sin `data-movil`, las herramientas a la vista, 4 «+». `visual.mjs` en 1709 × 1229: 1.017 aperturas, 0 cortadas (los 4 avisos de siempre de la pestaña oculta: «Tamaño» tarda y tapa a «Formato») |
| PD-1 | Gráfico | Ctrl+V de «Mes/Ventas · Ene 10 · Feb 20,5 · Mar 15» con el ratón en el lienzo → «Elige el gráfico» en ese punto (900, 400; 226 de ancho) con los 6 tipos y «Como tabla»; «Barras» → gráfico centrado en el punto, datos 10 / 20,5 / 15, elegido, `roughness` 0; UN Ctrl+Z lo quita |
| PD-2 | Tabla | 3 columnas de texto → tabla 3 × 3 con cabecera, sin preguntar; 40 × 40 → tabla de 30 × 30 y el aviso «Solo caben 30 filas y 30 columnas» |
| PD-3 | Como siempre | Un párrafo de dos líneas y Ctrl+Mayús+V de datos → texto (el pegado de Excalidraw); lo de Excel (con su imagen) → la ventanita; Escape → nada |
| PD-4 | Móvil | La ventanita, hoja 8 · 424, 359 × 269, 8 px encima de la barra de herramientas; `scrollWidth` 375 |
| PD-5 | Node | `probar:pegar` 9 de 9 |
| PD-6 | Revisor aparte (arreglos) | «Producto · 2023 · 2024» → series «2023» y «2024» (antes, «Producto» salía como un dato); un código con sangrías de tabulador y una lista con sangría → texto (antes, tabla); «600 123 456» no es un número; «2020 · 2021 · 2022» → la ventanita, y su «Como texto» lo pega tal cual (24, centrado, elegido); el «+» con el dedo, 10 px antes de contar como arrastre; en el móvil (también en una ventana estrecha con ratón) sin nombre al pasar |

⚠️ **Sin probar desde aquí:** el teclado de verdad del móvil (`--pizarra-teclado`), el dedo de
verdad y «Pegar» del clic derecho con datos (leer el portapapeles en una pestaña oculta no se
deja). La prueba buena es la de Alejandro.

**Las pruebas del Plan 22** (2026-10-01, pizarra PRUEBAS del 3000 con la pestaña OCULTA y en
0 × 0: sale en MÓVIL; PDF de prueba de 60 páginas y otro de 11 MB hechos con PyMuPDF en `public/`
y soltados con un `DragEvent`). Si se toca `components/pdf/`, lo del PDF en `CapaAdjuntos.tsx`,
la rama `fichas` de `BarraForma.tsx` o `pizarraMargenes`, se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| PDF-1 | Abrir encima (A) | Enter, doble clic o «Leer aquí» → el visor tapa la ficha con 0 px de diferencia (también girada 30°, con zoom 1,5 y el tablero movido); «1 / 60»; 3 páginas pintadas; el foco dentro |
| PDF-2 | Bajar | En la página 5, pintadas la 3 a la 7; al final, «60 / 60» y la 58 a la 60; con páginas diminutas, como mucho 12. Av Pág y las flechas bajan; una letra (la R) NO llega a la pizarra |
| PDF-3 | Al lado (C) y volver | «Leer al lado» en la página 5 → el panel en la 5 y la ficha con su contorno; «Volver a la ficha» → la A en la 5. En el ordenador (medido quitando a mano `excalidraw--mobile`): 400 de ancho a 16 px de la derecha y `pizarraMargenes().right` = 432 |
| PDF-4 | Cerrar | A: ×, Escape dentro y en la pizarra, clic en la pizarra fuera de la ficha. C: ×, Escape dentro; Escape en la pizarra y un clic fuera NO la cierran. Las dos: borrar la ficha, rehacer su borrado, cambiar de página y plegar su grupo. Deshacer el borrado devuelve la ficha sin abrir el PDF |
| PDF-5 | Ctrl + rueda | Encima de la A → zoom de la pizarra (1 → 1,15) |
| PDF-6 | Por trozos | PDF de 11 MB recargado (del servidor): la página 1 en 1,3 s y saltar a la 61 de 120 en 30 ms; en el servidor, 16 peticiones 206 (de 256 KB como mucho) y la primera 200 que pdf.js corta. Sin `disableStream` bajaba los 11 MB en una. Uno de 300 KB (menos de 2 trozos) se baja entero una vez |
| PDF-8 | Revisor aparte (arreglos) | Las páginas son `<canvas>` DENTRO de la pizarra y todo lo que dice «es el lienzo» con `instanceof HTMLCanvasElement` las tomaba por él: ahora `pointer-events: none` (la rueda encima de una página deja la pizarra quieta; Ctrl + rueda, UN paso: 1 → 1,15). El ancla es la página de ARRIBA (`anclaEn`): con la 5 arriba, zoom 1,6 y 0,7 → sigue la 5. Al cerrar, el foco vuelve a la pizarra (`.excalidraw`). `scrollbar-gutter: stable` (sin él, un PDF de una página podía parpadear). Las teclas dentro del visor no llegan al láser (L), a Ctrl+G, a Enter de tablas/gráficos/redes ni a la tabla (`[data-pizarra-visor-pdf]` en sus comprobaciones). Al salir de la pizarra se cierra **(sin medir: la pestaña oculta no vuelve a montar la pizarra tras «Atrás»)** |
| PDF-9 | Ancho del panel C (2026-10-01, idea de Alejandro) | El borde izquierdo con el cursor de doble flecha (`ew-resize`) y una raya azul al pasar. Arrastrar 200 px → 400 a 600, a 16 px de la derecha, y se recuerda (`pizarra-pdf-ancho`); tope el 70 % de la pizarra (956 en 1366) sin tapar la barra de herramientas; mínimo 320; doble clic → 400. En el móvil no sale (la hoja ya es a todo el ancho) |
| PDF-7 | Lo de siempre | La portada de un PDF nuevo sigue saliendo (60 páginas); `probar:pdf` 6 de 6 y las 28 suites de node, tipos, lint y `next build` |

⚠️ **Sin probar desde aquí:** la rueda, el dedo y el ratón de verdad, y la altura del panel C en un
ordenador de verdad (en la pestaña en 0 × 0 Excalidraw deja el ☰ abajo, como en el móvil: su arriba
sale de `limiteArriba`, el mismo que usan los «Apuntes»). Word y TXT siguen por su camino de antes
(`abrirDocumento`), sin tocar.

**⚠️ Desde el 2026-11-10 el enlace es CON CANDADO: `https://desktop-546qugg.tailc3d309.ts.net:8443`**
(punto 1 de Alejandro: sin https el navegador no deja leer el portapapeles desde «Pegar» del clic
derecho). Lo da `tailscale serve --bg --https=8443 http://127.0.0.1:3000` (solo dentro de la red de
Tailscale, SIN Funnel; se guarda en Tailscale y vuelve solo tras reiniciar). ⚠️ El puerto 443 de ese
nombre es del «Conector Obsidian» (Funnel, público): no tocarlo. Tailscale pasa el `Host` tal cual
(`desktop-546qugg.tailc3d309.ts.net:8443`, medido con un eco), así que `Origin` y `Host` coinciden.
`.env.local` lleva `PIZARRA_ENLACE` (lib/origen.ts `enlacePizarra`): ese nombre es anfitrión permitido
y proxy.ts manda las PÁGINAS de `100.79.70.74:3000`, `localhost` y `127.0.0.1` (307) al enlace nuevo;
las rutas `/api` no se redirigen (pestañas viejas, MCP de una sesión anterior). El MCP coge el enlace
https de `PIZARRA_ENLACE` del `.env.local` (desde el 2026-11-30 `.mcp.json` no lleva dirección: ver
«Open source» abajo; reiniciar Claude Code para que lo coja). Lo de abajo (la IP y
`PIZARRA_RED`) sigue valiendo como entrada de las rutas `/api` y como historia.

**Tailscale: el MISMO enlace en el PC, el iPhone y la tablet** (2026-10-06, pedido por Alejandro:
«exactamente el mismo enlace en los tres… déjalo fijo siempre»). Su red privada (tailnet de
`alejandrozlatin@gmail.com`, plan Free) tiene 3 aparatos: el PC `desktop-546qugg` (**`100.79.70.74`**,
fijo), `iphone182` (`100.86.156.97`) y `xiaomi-pad-7` (`100.117.197.115`). El enlace de los tres es
**`http://100.79.70.74:3000`** (con `http://`, no `https`). Cómo queda fijo: `npm run dev` (`scripts/dev.mjs`,
desde el 2026-11-30) escucha en 0.0.0.0 PORQUE `.env.local` lleva `PIZARRA_RED=100.79.70.74` (lib/origen.ts y
next.config.ts), así que `npm run dev` ya sirve esa dirección sin pedirle nada a nadie.
- **Se enciende sola con Windows** (2026-10-06, pedido por Alejandro: «quiero que la pizarra esté siempre
  encendida»): la **tarea programada «Pizarra»** (al iniciar sesión, desde el 2026-10-23) lanza
  `C:\Users\alex\pizarra-autostart\run-hidden.vbs` (FUERA del repo), que hace `npm run dev` oculto con el
  registro en `C:\Users\alex\pizarra-autostart\registro.log`. Antes era `Pizarra.vbs` en la carpeta Inicio
  y Windows lo arrancaba ~3 min después de entrar (medido el 2026-10-23); con la tarea responde a los ~7 s.
  No vuelvas a ponerlo en la carpeta Inicio. Para quitarlo, borrar la tarea («Programador de tareas»).
  ⚠️ Si ya hay una Pizarra en el 3000 (esa o una arrancada a mano), otra `npm run dev` se va al
  3001 y los enlaces dejan de coincidir: para reiniciarla, parar lo que escucha en el 3000 (por el
  puerto) y lanzar la tarea (`Start-ScheduledTask Pizarra`). Probado lanzando la tarea a mano (los dos
  enlaces responden); **sin probar:** el reinicio de Windows de verdad.
- **Solo vale el NÚMERO, no el nombre** (`desktop-546qugg.tailc3d309.ts.net`): `PIZARRA_RED` admite
  UN valor y se compara exacto; con el nombre daría 403.
- **Qué cambia de dirección a dirección:** las pizarras y sus dibujos son los mismos (están en la
  nube); lo que se guarda por dirección en el navegador (lápices, rueda, minimapa…, `localStorage`)
  empieza vacío en cada una. Alejandro lo sabe y lo aceptó.
- **Medido (2026-10-06):** por `100.79.70.74:3000` 200; `localhost:3000` → 307 a `pizarra.localhost`;
  `pizarra.localhost:3000` 200; con un anfitrión falso (`Host: malvado.example`) y con la IP de la wifi
  (`192.168.1.47`) 403. El PC en el navegador, el iPhone y la tablet: todo bien (lo probó Alejandro).
- ⚠️ **Es una puerta más abierta, a propósito** (Alejandro, 2026-10-06): escuchar en `0.0.0.0` deja de
  ser «solo tu ordenador» a nivel de red (AU-4); lo que lo sostiene es el guardia de anfitrión de
  `proxy.ts`. Alguien en la wifi de casa que FALSEARA la cabecera `Host: 100.79.70.74:3000` sí pasaría.
  Si alguna vez se publica o se comparte la wifi con desconocidos, volver a `-H 127.0.0.1` y quitar
  `PIZARRA_RED`.
- ⚠️ **El router de casa es un Starlink: no deja reservar un número** (por eso Tailscale y no «reservar
  la IP en el router»). Y la llave de cada aparato en Tailscale caduca por defecto a los ~180 días:
  se vuelve a entrar con Google (o se desactiva la caducidad en la web de Tailscale).
- **El MCP y mis pruebas también usan ese enlace** (2026-10-06; desde el 2026-11-30 el MCP lo lee de
  `PIZARRA_URL` o `PIZARRA_ENLACE` del `.env.local`, no de `.mcp.json`; antes `.mcp.json` llevaba
  `PIZARRA_URL=http://100.79.70.74:3000`) (el de fábrica de `mcp/cliente.mjs` sigue siendo
  `pizarra.localhost`, solo si falta la variable) y las pruebas en el navegador, a `100.79.70.74:3000`
  (las pantalla/ con la Supabase de mentira no llevan `PIZARRA_RED`, así que siguen en `pizarra.localhost`).
  Para que el MCP cambie hay que **reiniciar Claude Code** (o `/mcp`): el que está en marcha sigue con
  la dirección vieja, que sigue valiendo. ⚠️ Con Tailscale caído, el MCP (y el PC) no llegan a la
  Pizarra: la salida es `pizarra.localhost:3000` o arreglar Tailscale. **Montar en una pizarra abierta por
  el enlace de Tailscale funciona desde el 2026-11-02** (antes el canal daba 403: esa dirección es `http` y no
  trae `Sec-Fetch-*` ni `navigator.locks`): las pestañas se turnan por `BroadcastChannel`
  (components/mcp/eleccion.ts) y el canal se pide con `turno=1` (lib/origen.ts, `canalDelMismoSitio`).
  Medido con 8 pestañas en Comet: 1 canal, todo responde y el MCP monta. El detalle, en docs/auto-blindaje.md.

**Open source (2026-11-30)**: el repo es público en GitHub (github.com/alejoo93/pizarra) con licencia
**MIT** (`LICENSE`, `THIRD-PARTY-NOTICES.md` en inglés), y se puede instalar con un Supabase propio:
`INSTALL.md` (inglés), `.env.example` completo, `npm run db:sql` (`scripts/sql-instalacion.mjs`: lee
`db/migrations/`, no es una copia). Lo público va en INGLÉS (README, INSTALL, CONTRIBUTING, SECURITY,
CODE_OF_CONDUCT, CHANGELOG, `.github/`); lo interno (este archivo, la memoria, `docs/`), en español.
- **`npm run dev` = `scripts/dev.mjs`**: lee `.env.local` con `@next/env` y escucha en `PIZARRA_HOST`;
  si no, en 0.0.0.0 si hay `PIZARRA_RED` (Alejandro); si no, en 127.0.0.1. La Pizarra no tiene login:
  abierta a la red, cualquiera de esa wifi que mande `Host: localhost` la usaría.
- **`.mcp.json` no lleva dirección**: `mcp/cliente.mjs` busca `PIZARRA_URL` del entorno → `PIZARRA_URL` del
  `.env.local` → `PIZARRA_ENLACE` del `.env.local` → `http://pizarra.localhost:3000` (`deEnvLocal`, la misma
  que lee la llave).
- **CI** (`.github/workflows/ci.yml`, Ubuntu y Node 22): `npm ci` (también en `mcp/`), `next typegen` +
  `tsc`, lint, `npm run probar` y `npm run build`, en cada PR y en cada subida a `main`. Una prueba nueva en
  `scripts/probar-*.mjs` entra sola.
- **GitHub**: aviso de secretos y bloqueo de subidas con claves ENCENDIDOS; avisos privados de seguridad
  ENCENDIDOS (`SECURITY.md`). Comprobado con gitleaks el 2026-11-30: 0 claves en todo el historial.
- **Cómo se probó que otro lo puede instalar**: clonar en una carpeta temporal, `npm install`, el SQL de
  `npm run db:sql` en un Postgres en memoria (pglite, con un esquema `storage` de relleno: 5 tablas iguales
  que las de verdad) y la app con `scripts/pantalla/supabase-de-mentira.mjs` en el 3300. **Sin probar:**
  subir archivos a un Supabase NUEVO de verdad y las claves nuevas `sb_secret_`.

**Probar en el teléfono de Alejandro por la wifi** (2026-09-30; con Tailscale, ya no hace falta). Se para el `npm run dev` de
siempre (por el puerto) y se arranca `PIZARRA_RED=<IP del ordenador> npx next dev -H 0.0.0.0 -p
3000`, que abre `http://<IP>:3000`. `PIZARRA_RED` hace dos cosas: la deja pasar en
`anfitrionPermitido` (lib/origen.ts) y la añade a `allowedDevOrigins` (next.config.ts). Al
acabar, se para y se vuelve a `npm run dev`, solo en tu ordenador.
- Sin «https» no hay `crypto.randomUUID`. Por eso se usa `idNuevo` (lib/idNuevo.ts).
- El canal del MCP da 403: no hay `Origin` ni `Sec-Fetch-Site`. Es inofensivo.
- ⚠️ **Chrome del iPhone pone sus marcas antes de que React arranque:** `__gcruniqueid` en los
  `<input>` y `<select>`, y `__gcrremoteframetoken` en `<html>`. Eso saca el aviso rojo «A tree
  hydrated but some attributes…», que solo existe en `npm run dev`. Lo quita
  `suppressHydrationWarning` en esas etiquetas:
  - el `<html>` de app/layout.tsx;
  - el buscador de BarraLateral;
  - «Ordenar» de VistaPizarras;
  - «Estilo» de ElegirPlantilla.

  Un campo NUEVO que el servidor pinte necesita lo mismo. El detalle de cada aviso del
  teléfono llega al registro del servidor (`[browser]`).
- **Cómo se reproduce sin el teléfono:** un `<Script strategy="beforeInteractive">` provisional
  en app/layout.tsx que pone esas marcas, con un `MutationObserver` para los campos. Con
  `?control` marca también `<body>`, que no tiene excepción: la prueba de control, cuyo aviso
  sale SOLO con `<body>`. El aviso se lee en la consola de la pestaña. Luego se quita el script.

**Las pruebas de «sin el panel de Excalidraw»** (2026-09-29, maqueta A, en una pizarra de
pruebas del 3000 con la pestaña oculta y los botones pulsados desde la consola). Si se toca
`leerInfo` o las barras nuevas de `BarraForma.tsx`, `abrirFicha.ts`, `lapices.ts` o la regla
del panel en `globals.css`, se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| SP-1 | El panel, nunca (ordenador) | `.App-menu__left` con `display: none` (ancho 0) en las 20 selecciones de SP-2, moviendo, estirando, girando (`isResizing`, `isRotating`, arrastrando) y con el clic derecho abierto |
| SP-2 | Qué barra sale | forma + tabla, forma + texto, forma + flecha, trazo + forma, imagen + forma, ficha + forma → «Varias cosas»: Relleno, Borde, Agrupar, Alinear, candado, «⋯». Texto + flecha → sin Relleno. Icono + gráfico → sin colores. Nota + rombo → la de las formas. Grupo + texto → solo candado y «⋯». Un trazo → Color, Grosor, Opacidad; dos, con Agrupar y Alinear. Una imagen → Recortar; una ficha (documento, vídeo, YouTube) → Abrir; dos fichas → sin Abrir. Tabla, icono y gráfico → su barra de siempre |
| SP-3 | El color en una mezcla | Rombo + tabla + flecha + nota + texto: rosa → rombo y nota (tabla y texto igual); «Sin relleno» → el rombo sí, la nota no; rojo de borde → rombo y flecha (texto no); «Sin borde» → el rombo sí, la flecha no; Grosor 4 → rombo y flecha (texto 2, tabla 1). 5 Ctrl+Z → uno por cambio, hasta los colores de antes |
| SP-4 | El trazo | Bolígrafo: sus 6 colores y 2/4*/6/10; rojo → `#d42f2f`; Grosor 10 → `strokeWidth × 4,25` = 10; Opacidad a 70 y 40 arrastrando → se ve 40 y, al soltar, UN paso. 3 Ctrl+Z → opacidad, grosor, color; rehacer. Subrayador: sus 6 colores, 20/36*/48/64 y opacidad 50 |
| SP-5 | Recortar y Abrir | Recortar → `croppingElementId` de la imagen, sin barra encima; Escape lo termina. Abrir: documento → `window.open` a `/api/pizarras/<id>/adjuntos/…pdf`; vídeo → lo mismo que Enter (aviso «adjuntos»); YouTube → su reproductor (aviso «publicaciones» y `<iframe>` de youtube-nocookie; en la prueba, bloqueado para no cargar nada de fuera) |
| SP-6 | Texto de una flecha | Escribiéndolo: barra «Flecha» con Tipo, puntas, Color, Estilo + Letra, Tamaño (20), Formato, Alinear, enlace, Color del texto; sin «Texto en la flecha». Negrita y rojo a lo elegido → `bold` y `#e03131` en su `richText`, y se sigue escribiendo |
| SP-7 | Móvil (375, en `<iframe>`) | Sin `.App-menu__left`; la paleta de arriba («Editar») abre Trazo, Fondo… (68 → 679) y `scrollWidth` 375 |
| SP-8 | Lo de siempre | Las 20 de node, tipos, lint y `next build` sin errores; 0 errores en la consola |

⚠️ **Para probar una ficha sin subir nada**: una imagen con `customData.pizarraAdjunto` (o
`pizarraPublicacion`) válido y un `fileId` que no existe. No se ve ni suena (sin archivo), pero
su barra y su «Abrir» sí se prueban: el aviso `pizarra-reproduce` dice que llegó a su capa.
⚠️ **Los trazos metidos con `convertToExcalidrawElements` salen sin `pressures`**: completarlos
(`pressures: []`, `simulatePressure: true`) antes de tocarlos (ver más arriba, el candado).

**Las pruebas del Plan 13** (piezas nuevas; pasadas el 2026-09-28 y 29 en pizarras de pruebas
del 3000, pestaña oculta, gestos fabricados y la base de datos mirada). Si se toca lo de cada
fila (ver el árbol de decisión), se repite su fila; si se toca `richText.ts`, TAMBIÉN la T-11:

| # | Qué | Tiene que pasar |
|---|---|---|
| MS-1 | El «+» | 13 botones de 40 e iconos de 24; la barra 48 × 602, centrada (596 = 596 en un lienzo de 1192); dos rayas. Su panel a la altura del «+» (853 = 853), 226 de ancho, Tabla, Gráfico, Iconos; Escape lo cierra. 1366 × 657: compacta 40 × 462 (botones de 32). Lienzo de 499: se desliza (454 de 411) y al final se ve el «+». Móvil 375: barra 359 × 48 abajo, acaba en Grupo, «+», Bloquear; su hoja 359 de ancho, 8 px encima de la barra; nada se sale (375) |
| FS-1 | 6 siluetas | Se dibujan con su silueta y el texto dentro de su caja interior; un clic con el cilindro, 120 × 140 escribiendo; «Cambiar forma» con su texto; voltear en vertical; una flecha acaba en su CONTORNO (5346 = 5340 + 6); el minimapa las dibuja con su forma |
| AL-1 | Alinear y repartir | Con 2 elegidas, el botón junto a «Agrupar» y «Repartir» apagado (`aria-disabled`, «elige 3 o más»); «Alinear arriba» → 345 y 345; UN Ctrl+Z (345, 496) y rehacer; el de texto, «Alinear el texto» |
| FT-1 | Foto | «Una foto» → hueco gris con letrero; recortada en círculo y cilindro; SVG con 2 imágenes recortadas y sin letrero; PNG: amarillo en el centro, blanco en la esquina; un color la quita; el «+» da un hueco vacío; al recargar y al copiar la página a otra pizarra sigue (el archivo se copia: 200); en oscuro NO se invierte (como una imagen). Soltar una imagen encima: resaltado exacto (500, 300, 200 × 130) que se va al salir, la foto dentro (sin imagen suelta), UN Ctrl+Z, subida (200, PNG) |
| TP-1 | Tamaño por palabra | «18» a 44 con el resto a 24: líneas 54,97 + 30 = la caja (84,99); la barra dice 44; el SVG lleva un `font-size` por trozo; se guarda y se copia (85); en las notas no hay tamaños (NT-3) |
| T-11 | Texto de antes, idéntico | 6 textos con formato SIN tamaños (5 letras, listas, enlace, resaltado, uno dentro de una caja) con la versión anterior (el `dist` de HEAD) y la nueva: el MISMO resultado (e85a3c7e) y 0 de 6.300 bloques distintos. Control: una píldora sale rectángulo en la de antes y píldora en la nueva |
| IC-1 | Iconos | «casa» y «house» dan la casa; 48 × 48 con cualquier zoom (medido a 25 · 50 · 100 · 200 · 500 %); color y grosor en su barra (cambiar de grosor cambia el dibujo); UN Ctrl+Z; SVG con su trazo; sin marcas (`probar:iconos`); 49 peticiones y 0 fuera; `/creditos` 200 |
| GF-1 | Gráficos | Barras 360 × 240; cambiar un dato (1250,5 → 77), UN Ctrl+Z y rehacer; tipo anillo; añadir dato; el SVG con sus letras (Inter con `@font-face`) y cortadas con «…» |
| TB-1 | Tabla | 3 × 3 de 360 × 120; el editor justo encima (644, 784, 360 × 120); Tab, Enter, fila nueva sola; una fila crece con su texto (141) y la nueva sale de 40; pegar 2 × 4 de una hoja → 6 × 5 y las columnas nuevas «Columna N»; arrastrar la raya (120 → 180 / 60); TODO lo del editor, UN Ctrl+Z y rehacer; la barra: «Con rayas», «+ Fila», «− Columna», letra 18, cada uno un paso; Modo datos: tipos solos [texto, número, estado], ordenar (40, 12, 3,5), filtrar apaga; SVG con 24 textos, PNG con la cabecera (27, 27, 31) |
| TM-1 | Temas | «Océano»: fondo `#f5fafc` y cada color al de su papel; volver a «Pizarra» deja los colores EXACTOS de antes. Con 2 páginas: «Bosque» cambia las dos (la 2.ª, también en la BD); el «Deshacer» del aviso (8 s) devuelve las dos (BD: versión 4); Ctrl+Z quita el tema SOLO de la página que se ve, y rehacer. «Crear el tuyo»: relleno claro → letra oscura, relleno oscuro → blanca; las paletas de la barra salen del tema |
| — | Lo de siempre | Las 20 de node (142 comprobaciones), tipos, lint y `npm run build`; FO-2 (rombo 140 × 110 recto, escribiendo), NT-3, MA-2, I-3, BH-3/4/6, PG (duplicar, copiar a otra pizarra, crear), G-1 (recargar), MM, zoom del 1 al 500 % sin errores, tema oscuro |

**Las pruebas del color de los iconos y de los gráficos** (2026-09-29, en una pizarra de
pruebas del 3000, pestaña oculta y botones pulsados desde la consola). Si se toca
`iconos/relleno.ts`, las barras de `BarraPieza.tsx`, `graficos/PaletasGrafico.tsx`,
`paletas.ts`, `VentanitaDatos.tsx` o, en vendor, el pintado del icono o el «Progreso»:

| # | Qué | Tiene que pasar |
|---|---|---|
| CI-1 | Barra del icono | Relleno, Borde, candado, «⋯». «Relleno»: «Color de dentro» y «Opacidad del relleno» (sin «Una foto»); «Borde»: «Grosor» (Fino, Ligero, Normal*, Grueso) y «Color del borde», sin «Sin borde» |
| CI-2 | Pintar | Casa roja + Amarillo claro → `backgroundColor #fff6b6` y `dentro` (1 camino); Grueso → `bold`; Morado → `strokeColor #7048e8` con el relleno igual. Se ve: dentro amarillo, líneas moradas; el SVG, un `<path>` `#fff6b6` debajo del de `#7048e8` |
| CI-3 | Los de antes | Un «Dos tonos» enseña el relleno `#e0313133`; Fino → `thin` con relleno `#e0313133` y `dentro`. Un «Relleno» + Azul claro → `regular` con `#c6dcff` |
| CI-4 | Sin parte de dentro | `wifi-none`: «Relleno» apagado, «este icono no tiene parte de dentro» |
| CI-5 | Deshacer | 5 cambios → 5 Ctrl+Z, uno por cambio, hasta como estaban; 5 rehacer, los devuelven. Al recargar, todo igual |
| CI-6 | Progreso | «+ Añadir un dato» ×2 → 3 datos y el gráfico 80 → 160 → 240; quitar el 2.º → 160. «De cuánto (para todas)». Dibujo: una barra por franja con su color (`probar:graficos`) |
| CI-7 | Colores en «Datos» (opción B) | Barra del gráfico: Tipo, Datos, candado, «⋯» (sin colores). En «Datos», un círculo por fila con su color (4 datos y 3 colores: el 4.º repite el 1.º); «Color de «Mar»» → Azul: solo «Mar» cambia y se cierra; quitar «Feb» → «Mar» sigue azul y «Abr» con el suyo. «Líneas»: sin círculos y un «Color de la línea» (Rojo → el 1.º). Al final, «Paletas»: «Guardar como paleta» (propone «Mi paleta»; `pizarra-paletas-propias`, sale la primera con su ×) y las 6 de siempre |
| CI-8 | Lo de siempre | Las 20 de node, tipos, lint y `next build` sin errores |

**Las pruebas de la tabla nueva** (2026-09-29, sobre propuesta visual; pizarra de pruebas del
3000, pestaña oculta, `PointerEvent` fabricados sobre `canvas.interactive`). Si se toca
`CapaTabla.tsx`, `seleccion.ts`, `ControlesTabla.tsx`, `cambios.ts` o el dibujo de la tabla:

| # | Qué | Tiene que pasar |
|---|---|---|
| TC-1 | Barra | Relleno, Borde, Color del texto, Tamaño, «Modo datos» + interruptor, candado, «⋯»; sin Escribir, Estilo ni Filas y columnas |
| TC-2 | Elegir casillas | Tabla elegida: arrastrar de (1,0) a (2,1) → 4 casillas y la tabla QUIETA y elegida; Mayús + clic en (2,2) → 6 (desde el ancla); clic → 1; Ctrl + clic suma otra → 2 y la tabla sigue elegida |
| TC-3 | A las elegidas | Amarillo claro → solo esas 4 casillas; rojo de letra → solo la elegida; sin ninguna, Azul claro → las 9. Borde: grosor 4 y rojo, a toda la tabla |
| TC-4 | Teclas | Supr vacía las elegidas y la tabla sigue (un Ctrl+Z las devuelve); Escape las suelta |
| TC-5 | «+» de los bordes | Clic en el de la derecha → 4 columnas (360 → 480); arrastrar 250 px → «+2 columnas» y 6 (720); el de abajo hacia arriba → «−1 fila» y 2 filas (120 → 80); 3 Ctrl+Z → 3 × 3 de 360 × 120 |
| TC-6 | Asa ⋮⋮ | El ratón en la fila 3 y la columna 1 → sus dos asas; menú de la fila (encima, debajo, duplicar, eliminar): Duplicar → «Plan pro» dos veces; el de la columna: Añadir a la izquierda → «Columna 4» en su sitio |
| TC-7 | Modo datos | El interruptor lo enciende (tipos solos: texto, número, estado) y se ve encendido; una ▾ por cabecera; su menú: Tipo (4), Ordenar (2), Filtrar, y los de la columna; «de mayor a menor» en Precio → 49, 19 y la flecha dibujada. La cabecera dibuja Aa / # / ● y deja sitio a la ▾ (el nombre, cortado con «…») |
| TC-8 | Dibujo | `probar:tabla`: letra oscura sobre una casilla de cabecera blanca y sobre un negro al 10 %; el grosor en rayas y borde; las marcas del tipo y la flecha |
| TC-9 | Lo de siempre | Recargar: todo igual; las 20 de node, tipos, lint y `next build` sin errores |
| TC-10 | Bordes por casilla (opción B) | Primera fila elegida (arrastrando): «Qué rayas de lo elegido» con los 8; Grosor 4 + Rojo → solo esa fila (sus 4 lados y el de arriba de la fila 2, que comparten), la tabla sin tocar (`#ced4da`); «Sin borde» → 0 en esas; «Bordes de fuera» → 4 fuera y las de dentro siguen en 0. Se ve: fila de arriba con marco rojo. En el editor, las mismas rayas (`pizarraTablaRaya`) |
| TC-11 | Varias líneas | «+ Añadir una línea» → 2 series («Línea 1» gris, «Línea 2» azul) y la nueva con la mitad de cada dato (6, 10, 8, 12); cambiar un número, el nombre («Gastos») y el color (naranja) de la 2.ª; una 3.ª y su × → 2. Se ve: dos líneas de su color y la leyenda abajo. `probar:graficos`: líneas y barras juntas por dato |

- **T-11 para el Plan 13, cómo se mide** (el `dist` de antes está en git): una página
  temporal que solo carga `exportToCanvas` (así no compila el resto, que importa lo nuevo);
  exportar con la nueva y guardar su firma en `localStorage`; parar el 3000, poner
  `git archive HEAD vendor/excalidraw/packages/excalidraw/dist` en
  `node_modules/@excalidraw/excalidraw/dist` y arrancar `npx next dev` (SIN `predev`, que la
  volvería a cambiar); exportar y comparar; parar y `npm run dev` (el `predev` pone la nueva).
  Borrar la página y las claves. ⚠️ **La pestaña de Alejandro se reconecta a ese servidor y
  enseña «Build Error»**: al acabar, recargarla con la herramienta (`navigate` a su misma
  dirección, con su guardado en «guardado»); un `location.reload` con `setTimeout` en una
  pestaña oculta no llega a hacerse (Chrome frena el reloj).
- ⚠️ **El aviso «Tema aplicado · Deshacer» dura 8 s**: entre dos llamadas de la herramienta se
  va. Aplicar y pulsar «Deshacer» en el MISMO script.
- ⚠️ **Un `updateScene` con `captureUpdate` en la pestaña oculta puede no guardarse como paso
  propio** y juntarse con la siguiente acción en el deshacer. Para probar un Ctrl+Z, que lo
  anterior venga de otra acción (o esperar con `setTimeout` y una captura).
- ⚠️ **Mira los ajustes de Alejandro antes de «devolverlos»**: `pizarra-formas` pasó de
  «cilindro» (de la prueba) a «rombo» a mitad de la sesión: lo había cambiado él. Ese no se toca.

**Las pruebas de coherencia** (Plan 15, pasadas el 2026-09-29 en una pizarra de pruebas del
3000, pestaña oculta y botones pulsados desde la consola). Si se toca `components/comunes/*`,
`SelectorTamano`, `Colores`, `temas/paletas.ts`, una barra o un panel, se repiten las que tocan:

| # | Qué | Tiene que pasar |
|---|---|---|
| CO-1 | Tamaño y Letra | En textos, formas, notas, flechas con texto, mezclas con texto, tabla y gráfico: la MISMA lista de Tamaño (Miro: 10…288, la elegida en negro, doble clic para escribir) y la misma Letra (30 letras en sus grupos). Tabla: 24 → las filas crecen (120 → 196,8); Excalifont; subrayado dibujado. Gráfico: «Auto», 24 y vuelta a «Auto»; UN Ctrl+Z por cambio |
| CO-2 | Progreso | Pasar a progreso crece lo que pide su letra (4 datos, 360: 240 se queda; con 24, 320); en «Auto» la letra es la de un gráfico de barras de ese ancho (14,4); el letrero, entero (captura) |
| CO-3 | Formato y Alinear | Marcan lo puesto (negrita en una flecha: false → true; tabla: subrayado 9 de 9, Centro marcado) |
| CO-4 | Flecha con texto y mezclas | Una flecha con texto elegida: Letra, Tamaño, Formato, Alinear, enlace y Color del texto sin escribir. Forma + texto + flecha: Letra y Tamaño comunes; 36 → los tres a 36 |
| CO-5 | «⋯» y clic derecho | «Duplicar, (Copiar estilo, Pegar estilo), Traer al frente, Enviar al fondo, Eliminar» (rojo, 219·105·101); el clic derecho dice «Copiar estilo», «Pegar estilo» y «Eliminar» |
| CO-6 | Apagado con su motivo | Dos gráficos: «Datos: elige un solo gráfico», `aria-disabled`, opacidad 0,35 |
| CO-7 | Escape | En la casilla del enlace: el 1.º borra lo tecleado y sale (la ventanita sigue); el 2.º la cierra |
| CO-8 | Colores | «Automático» en una forma oscura → letra `#ffffff`; el resaltado, los 6 del subrayador al 50 % (amarillo `#fff0a6`) y el puesto, marcado; «Borde» con nota + forma → la forma roja, la nota sin borde; el color de la flecha y del trazo, un aro. Con «Pizarra», las paletas idénticas a las de antes y, con los 8 temas, sin colores ni nombres repetidos (`npm run probar:temas`) |
| CO-9 | Varias tablas | La barra sale con dos tablas; Tamaño 18 y Modo datos → las dos |
| CO-10 | Paneles | Los 8 de la barra a 226 con el mismo título (12 px, 122·122·122); las filas de Flecha, 34 |
| CO-11 | Doble clic y Enter | Nota encima de una tabla: se escribe en la nota y la tabla NO se abre; en un hueco de la tabla, su editor. En una estrella: 0 textos nuevos. Enter en una carpeta: se abre. Cambiar el nombre de un grupo: UN Ctrl+Z vuelve al de antes y rehacer lo devuelve. El DOBLE TOQUE con el dedo en una pieza **(sin medir: un `TouchEvent` fabricado no llega a Excalidraw, ni en la prueba de control)** |
| CO-13 | La lista ABIERTA en la barra (2026-09-29, lo vio Alejandro) | «Letra» de un rectángulo, abierta: 30 opciones UNA DEBAJO DE OTRA (26 de alto cada una), 135 × 320, sin nada de lado (`scrollWidth` = `clientWidth`); la pizarra sin correrse (`.excalidraw-container` con `overflow: clip` y `scrollLeft` 0; la barra de herramientas en x 16); los «+» de la forma escondidos mientras está abierta. Se mide la lista ABIERTA dentro de la barra, no solo cuántas opciones tiene |
| CO-12 | Lo de siempre | Las 20 de node, tipos, lint y `next build` sin errores |

⚠️ **Al simular un doble clic, elegir antes lo de encima**: `getTextBindableContainerAtPosition`
de Excalidraw usa lo ELEGIDO si hay una sola cosa elegida. Con la tabla elegida y un `dblclick`
fabricado encima de una nota, sale un texto suelto; con el ratón de verdad, el primer clic ya
elige la nota. ⚠️ Y **un `contextmenu` fabricado deja el menú abierto** (`contextMenu` en el
estado) y ninguna barra de encima sale hasta cerrarlo (`updateScene({ appState: { contextMenu:
null } })`).

**Las pruebas del texto con formato** (todas pasadas el 2026-09-27). Si se toca algo del
texto en `vendor/excalidraw/` (ver su `PIZARRA.md`), se repiten:

| # | Qué | Tiene que pasar |
|---|---|---|
| T-1 | Las 29 fuentes (26 del Plan 4 + 3 del Plan 19) | Cada una carga en normal, negrita, cursiva y negrita cursiva desde `localhost` y cambia el ancho del texto; el selector las agrupa (De Excalidraw, Sin remates, Con remates, Llamativas, A mano, De código), en orden y SIN comillas |
| T-2 | Tamaños | Los 12 de Miro en la lista y uno escrito a mano (30); el texto se vuelve a partir y la forma que lo contiene crece |
| T-3 | Formato a toda la caja (sin escribir) | Ctrl+B/I/U, Ctrl+Mayús+S; se guarda en `wb_pizarras` y al volver a abrir los textos son idénticos (mismo JSON) |
| T-4 | Formato a UNA palabra | En el SVG exportado solo esa palabra lleva `font-weight="bold"` |
| T-5 | Color, resaltado, enlace, listas | Escribiendo con palabras seleccionadas: solo a esas; el enlace sobre una palabra DENTRO de otro enlace cambia solo esa palabra; Ctrl+clic abre el enlace (también con el texto girado) |
| T-6 | Dentro de formas y flechas | Todo lo anterior también ahí |
| T-7 | Deshacer, copiar-pegar, duplicar | El formato se conserva |
| T-8 | Escribir y pegar | Acentos, ñ, ¿?; pegar HTML de Docs/Word → solo nuestros formatos (fuera imágenes, tablas, títulos y enlaces `javascript:`) |
| T-9 | Miniatura del panel | Muestra el formato |
| T-10 | Móvil (375 px) | Tocar la paleta mientras se escribe NO termina de escribir; dar formato a una palabra desde su menú |
| T-11 | Textos de antes | Misma escena con el Excalidraw ORIGINAL y con la copia: idéntica píxel a píxel y mismo SVG salvo la declaración de fuentes |
| T-12 | Mermaid | Sigue insertando el diagrama |
| T-13 | Lo de siempre | I-1…I-7, D-1…D-4, R-1 y R-3 |
| T-14 | Privacidad | 0 peticiones fuera de `localhost` |
| T-15 | Tipos, lint, build | 0 errores (la raíz NO revisa `vendor/`: se revisa al compilarlo) |

- **Para seleccionar palabras** dentro del editor: TipTap cuelga el editor de su propio
  elemento, `document.querySelector('.excalidraw-rich-text-editor').editor`, y
  `editor.commands.setTextSelection({ from, to })`. Las posiciones cuentan los párrafos: dentro
  de una lista, el texto empieza 2 más allá. Buscar la posición recorriendo
  `editor.state.doc.descendants` en vez de adivinarla.
- **T-11 se mide así** (no se puede de otra forma: el `dist/` original ya no existe): sacar el
  commit `18fcdb0` a una carpeta temporal (`git archive 18fcdb0 vendor/excalidraw | tar -x`),
  enlazarle el `node_modules` de `vendor/excalidraw` con una unión (`mklink /J`), compilarla y
  ponerla un momento en `node_modules/@excalidraw/excalidraw/dist`. Arrancar con `npx next dev`
  (con `npm run dev` el `predev` volvería a poner la copia propia), exportar una escena fija
  guardada en `localStorage`, volver a poner la copia y comparar. ⚠️ **Al limpiar, quitar
  PRIMERO la unión con `rmdir`**: un `rm -rf` la sigue y borraría el `node_modules` de verdad.
- ⚠️ **El `double_click` de la herramienta a veces no llega a la página**: medido con un espía,
  0 eventos. Si un doble clic «no abre el texto», mirar antes con un espía si llegó. Un clic
  normal primero y luego el doble clic sí funciona.
- ⚠️ **Tras navegar, las teclas no van a ninguna parte** hasta que la página tiene el foco: un
  clic en el lienzo antes de pulsar atajos. Si no, Ctrl+Z o Enter «no hacen nada».
- ⚠️ **Reiniciar el servidor, por el PUERTO.** En Windows, parar la tarea deja vivo el `node`
  de Next en el 3000 y el nuevo arranca en el 3001: otro origen, otro `localStorage`, y la
  pestaña sigue hablando con el viejo. Parar el proceso que escucha en el 3000.
- ⚠️ **Una pestaña de pruebas OCULTA puede no recibir los cambios del código** (Fast Refresh):
  medido el 2026-09-27, compilado y la pestaña seguía con el código viejo. Antes de probar
  un cambio, comprobar que llegó (p. ej. `el[claveReactProps].onClick.toString()`) o
  recargar la pestaña de pruebas. **Y la de Alejandro tampoco, aunque esté a la vista:** el
  2026-09-28 probó Control + arrastrar en su pestaña del 3200 abierta desde antes del cambio
  de `useMoverTablero.ts` y «no funcionaba»; al recargar, sí (medido con un espía: sus dos
  arrastres movieron el tablero). Al darle algo para probar, decirle que RECARGUE.
- ⚠️ **Un servidor que escucha en el 3000 no es un servidor sano.** Si lo arrancó una sesión
  de Claude que ya terminó, cada página da 500 («Jest worker encountered 2 child process
  exceptions»): pasó el 2026-09-27. Al empezar a probar, abrir una página y mirar el
  registro; si está así, parar su árbol entero (`taskkill /PID <cmd de «next dev»> /T /F`)
  y arrancar `npm run dev` desde la sesión actual. Detalle en `docs/auto-blindaje.md`.

**Las pruebas de la auditoría 3** (Plan 16, arreglos del 2026-09-29/30, en las pizarras de
pruebas «AUDITORÍA 3 arreglos A/B» abiertas en `auditoria.localhost:3000`, con la pestaña oculta;
el servidor con `curl` y la base de datos con SQL). El cuaderno entero, con cada fallo, su medida
y su causa: `docs/auditoria-3-hallazgos.md`. Si se toca lo de una fila, se repite:

| # | Qué | Tiene que pasar |
|---|---|---|
| AU-1 | Lo que se abre, a la vista | `visual.mjs` (abajo): 855 aperturas en 1709 × 1229 y 909 en 1366 × 657, 0 cortes (antes 185). Con algo alto en una pantalla baja, la BARRA misma se queda dentro de la pizarra (antes, 72 cortes en 1366 × 657); con algo abierto, la barra va por encima de la capa de Excalidraw (`:has`, z 5). El aviso que queda, «Tamaño» apagado con una forma sin texto (AU-39) |
| AU-31/32 | Pizarra grande (1.857 cosas, `npm run dev`) | Mover la vista con una forma elegida: 38 ms como mucho por paso, 15 de media (antes 2.970 ms); sin nada elegido, 10. Guardar: 1,6 s (antes 3-5 s); el primero, con el espejo, 3,4 |
| AU-3/4/8 | Tu ordenador y su nombre | `curl` con `Host: malvado.example` → 403; `localhost:3000/` → 307 a `pizarra.localhost:3000/`; el servidor escucha solo en 127.0.0.1; en `pizarra.localhost` 0 galletas a la vista (`document.cookie`) |
| AU-5/6/7 | Rutas | Imagen sin origen 403, un «PNG» que no lo es 415, la buena 200 y servida con `nosniff` + CSP `sandbox`; miniatura sin origen 403 y no PNG 415; 26 MB a una página → 413 en 1 s; el canal y la respuesta del MCP sin la llave de pestaña → 403; la llave, `HttpOnly; SameSite=Strict` |
| AU-10 | Listas de los Apuntes | La de color cabe en el panel (218 → 424 dentro de 72 → 432); Escape y un clic fuera las cierran |
| AU-12 | Carácter nulo | Un texto con `\u0000` → «Guardado» y en la BD sin él |
| AU-13 | Imagen sin subir al cerrar | Con la subida colgada, en IndexedDB `pendientes`; al recargar se sube sola (200) y la cola queda vacía |
| AU-14 | «Cambiar forma» y Ctrl+A | La ventanita se cierra al cambiar lo elegido; nada cambia de tipo |
| AU-15 | «⋯ → Eliminar» escribiendo | Forma y texto borrados, 0 textos huérfanos; UN Ctrl+Z devuelve los dos |
| AU-16…21, 45, 50, 52, 53 | MCP | Flecha a las piezas pedidas con otra a 24 px; mover un grupo mueve lo de dentro (+1000/+500 los tres); triángulo pedido en 4100 queda en 4100; cambiar el texto de una flecha no la mueve; negrita respeta el tamaño por palabra («49» sigue `size: 2`); tarta de Mermaid = imagen guardada (200) + aviso; la misma tanda dos veces → una; aviso al tapar algo de antes; lo bloqueado no se borra; leer otra página no te cambia |
| AU-22/23 | MCP con el SDK | Una tabla en la tanda → aviso y lo demás puesto; «arreglos B» (trozo) → error con las parecidas |
| AU-24 | Menú de columna tras Ctrl+Z | Se cierra solo; `cambios.ts` no hace nada con una fila o columna que no existe |
| AU-25 | El enlace | La casilla sale con el que hay; «Poner» vacío no lo borra |
| AU-26 | Foco | Al soltar la barra de grosor, el foco en `.excalidraw` |
| AU-27/28 | Apuntes | Al volver con «Atrás» y tras pasar por móvil, lo último; una pestaña vieja → 409, «Cambiados en otra pestaña», y al recargar la pregunta; «Los míos» los sube |
| AU-29 | Papelera | En la papelera no se escribe (versión quieta) y al restaurarla guarda sola en ≤ 15 s |
| AU-30/55 | Grupos | Una nota del panel encima de un grupo entra (`frameId`, antes que el marco); una tabla que crece hace crecer el grupo (1250 → 1366) y UN Ctrl+Z deshace las dos cosas |
| AU-33/34/49 | Tema | Pizarra → Océano → Pizarra: 25 de 25 cosas EXACTAS; página bloqueada sin tocar y el aviso lo dice; tras «Deshacer» del aviso, Ctrl+Z no vuelve a poner el tema |
| AU-35/47/48 | Tamaños | 1366 × 657: Formas y Dibujo con barra de desplazar, Iconos dentro; 800 × 560: pizarra y franja en ordenador, Apuntes y minimapa salen; 844 × 390: la hoja empieza debajo de «Biblioteca» (162 > 154) |
| AU-36 | Enlace de Vimeo | Pegado → texto con su enlace; 0 peticiones a Vimeo |
| AU-37 | Pegar estilo en una nota | Sigue con su color, sin borde y sus esquinas |
| AU-38/39 | Barra | Dos textos distintos → «—»; una forma sin texto → Letra, Tamaño, Formato, Alinear, Enlace y Color apagados con su motivo |
| AU-40 | Salir con «Atrás» | Dibujar y salir enseguida → en la BD sin volver a abrir; la escena NUNCA se manda vacía |
| AU-41/46 | Otra pestaña | Dibujar en la vieja → «Cambiada en otra pestaña»; recargar → la pregunta; «La mía» → lo suyo en la BD y la copia borrada; si copia y servidor dicen lo mismo, no se pregunta |
| AU-42 | Ctrl+K | Solo la ventanita de la barra (`showHyperlinkPopup` falso) |
| AU-43 | Nota encima de una tabla | El clic la elige a ella, 0 casillas |
| AU-44 | Soltar una imagen | UN Ctrl+Z la quita a ella sola (ya cargada) |
| AU-51 | Bloqueado + libre | «Rojo claro» pinta solo lo libre |
| AU-54 | «Otro color…» | En directo al moverlo; UN Ctrl+Z |
| AU-56 | 8 pestañas | La última guarda y el MCP llega a las dos pizarras en < 0,2 s |
| AU-57 | Sin red y sin sitio | «Sin conexión: no cierres» (no «a salvo»); al volver, guarda |
| AU-58 | Tabla con el editor abierto | Lo escrito, en la BD sin cerrarlo; al cerrar, UN paso de deshacer |
| AU-59 | «Una foto» con dos formas | La que tenía foto la conserva |
| AU-60 | Ficha pegada en otra pizarra | Su archivo copiado (200 en la nueva) y la ficha apunta a ella |

**Cómo se repite la auditoría** (el plan entero, en el Plan 16; aquí lo que se reutiliza):
- `node scripts/auditoria/servir.mjs` (sirve el comprobador en 127.0.0.1:3402) y, en una pizarra
  de PRUEBAS en `auditoria.localhost:3000` (otra dirección: sus ajustes y sus pestañas no se
  mezclan con los de Alejandro): `const v = await import("http://127.0.0.1:3402/visual.mjs?" +
  Date.now()); await v.preparar(); v.empezar();` y leer `window.__auditoriaVisual`. En otro
  tamaño, dentro de un `<iframe>` de ese tamaño en una página ligera (`/no-existe`), con
  `iframe.contentWindow.eval('import(…)')`. En el móvil no aplica (allí no hay barra encima).
- ⚠️ **Un `<iframe>` de la Pizarra por página**: al tercero en la misma página, la pestaña se
  cuelga (memoria). Y en una pestaña oculta, una CAPTURA la despierta (el marco no cambia a móvil
  ni se recoloca un panel hasta que se pinta).
- ⚠️ **Tocar código con pestañas de prueba abiertas las recarga en caliente** y pueden volver a
  su dibujo de al abrir (el fallo conocido de `npm run dev`): al volver a esa pizarra saldrá la
  pregunta «¿con cuál te quedas?». Es de desarrollo, no de la Pizarra.
- ⚠️ **Tras navegar dentro de la Pizarra, `window.__pizarra` puede ser el de ANTES** hasta que
  monta la nueva: esperar a que CAMBIE (`window.__pizarra !== viejo`) antes de dibujar.
- ⚠️ **«Tamaño: no abre» en el comprobador, con la pestaña OCULTA, no es un fallo**: la lista
  espera 220 ms por si llega un doble clic y en oculta esa espera tarda ~1 s y a veces más de
  los 3 s del comprobador (medido 2026-09-30: 1134, 1004, 998 ms). La lista se abre tarde y tapa
  el control siguiente («Formato: tapado por la lista de Tamaño»). Salen 2-3 de 909.
- ⚠️ **Borrar las pizarras de pruebas desde el panel con la pestaña OCULTA**: el menú «⋯» y el
  aviso de confirmar se abren un momento DESPUÉS del clic (pulsar, y en la llamada siguiente
  buscar la opción), y la acción del servidor («Enviar a la papelera», «Eliminar para siempre»)
  se queda esperando hasta que la pestaña NAVEGA: navegar a la misma dirección la suelta (en el
  registro sale «destination stream closed early», sin consecuencias). Mientras, las capturas
  fallan («Script injection timed out»). Comprobar siempre con SQL. Y nunca «Vaciar papelera»:
  puede haber pizarras de Alejandro en ella.

Ojo al renombrar: **cambiar el nombre NO cuenta como «Editada»** (no mueve `actualizada_en`).
Es a propósito: «Editada» es el dibujo.

---

## Convenciones

*(Las universales —español, densidad visual, calcar y no aproximar, coherencia y simetría—
están en `../CLAUDE.md` y NO se repiten. Aquí solo irá lo propio de Pizarra: nomenclatura,
tokens de color, dónde vive cada tipo de fichero.)*

- **Prefijo `wb_`** en toda tabla (Golden Rule #4).
- **Un control que ya existe se REUTILIZA** (Plan 15, 2026-09-29: Alejandro, «busco
  coherencia»). Tamaño, Letra, Formato, Alinear, colores, interruptores, casillas, botones,
  menús «⋯», cerrar y volver: las piezas de `components/comunes/` (y `formas/SelectorTamano.tsx`,
  `formas/Colores.tsx`) y las clases comunes del final de `app/globals.css`. Si una pieza nueva
  lo necesita distinto, se le añade una opción a la pieza común; si de verdad tiene que ser otra
  cosa, el MOTIVO va escrito en su comentario. Antes de entregar una pieza nueva, repasar la
  tabla CO- de abajo. *(Origen: una auditoría encontró 47 incoherencias, todas por lo mismo:
  cada pieza nueva se hizo con sus propios controles. Ficha 2 de `docs/auditorias.md`.)*
- **Lo que se crea con un clic sale SIEMPRE del tamaño que tiene a zoom 100 %: nunca `÷ zoom` ni
  `× zoom` al CREAR** (Plan 24, 2026-10-06: Alejandro, «B», tras medir su Miro y su Canva, donde el
  texto nuevo no cambia con el zoom: Miro 14, Canva 12 o 34). Vale para texto (24), formas
  (su `clic` de `components/formas/catalogo.ts`), flechas y líneas (160), iconos (48), gráficos
  (360 × 240), tablas (360 × 120, letra 16), fichas (el de su ficha) e imágenes sueltas. Una pieza
  NUEVA que se cree con un clic se mide a 25 · 50 · 100 · 200 · 500 % y tiene que dar lo mismo.
  Las tolerancias de clic o de arrastre, el HTML sobre el lienzo y la interfaz SÍ usan el zoom (no
  son lo que se crea). *(Antes se dividía por el zoom para que se viera igual de grande en
  pantalla: de lejos, lo nuevo salía enorme en la pizarra y desentonaba con lo ya dibujado.)*

---

## Comandos

```bash
npm run dev       # scripts/dev.mjs: escucha en PIZARRA_HOST; si no, en 0.0.0.0 si hay PIZARRA_RED
                  # (tu caso: http://100.79.70.74:3000 y el enlace https); si no, solo 127.0.0.1.
                  # Copia las fuentes antes, por `predev`. Otro puerto: npm run dev -- -p 3300
npm run probar    # TODAS las pruebas de scripts/probar-*.mjs de una vez (lo que pasa la CI)
npm run db:sql    # el SQL de db/migrations/ en orden, para montar la Pizarra en un Supabase vacío
npm run build     # build de producción (copia las fuentes antes, por `prebuild`)
npm run start     # sirve el build
npm run lint      # eslint
npm run fuentes   # recopia las fuentes a mano, si hiciera falta
npm run probar:formas  # pruebas del reconocedor de formas perfectas (node --test)
npm run probar:poligonos  # pruebas de las 8 formas de dibujo del botón «Formas»
npm run probar:enganche   # el contorno de las formas de dibujo (enganchar flechas)
npm run probar:unir       # los lados y los sitios del «+» que une formas
npm run probar:recorrido  # por dónde se desliza el texto de una flecha
npm run probar:texto      # el tamaño de un texto nuevo con cada zoom (botón «Texto»)
npm run probar:adjuntos   # pruebas de lib/adjuntos.ts (formatos, nombres, límites)
npm run probar:paginas    # lib/paginas.ts: orden, mover, ids repetibles, nombres
npm run probar:publicaciones  # lib/publicaciones.ts: enlaces de las 4 redes, fichas, portadas
npm run probar:minimapa   # las cuentas del minimapa (vista, encuadre, rueda)
npm run probar:giro       # el imán al girar (dónde se pega, varias cosas, los grados)
npm run probar:iman-recta # Plan 24: el imán para poner recta una flecha o línea (8 direcciones, 5°, un punto del medio)
npm run probar:mcp        # el MCP: relevo de órdenes, flechas, piezas (Plan 14)
npm run probar:auditoria  # lo puro de la auditoría 3: nulos, versión de los Apuntes,
                          # anfitrión permitido, cuerpo con tope y llave de pestaña
npm run probar:goma       # Plan 17: el borrador «A trozos» (qué se lleva la goma)
npm run probar:ajuste     # Plan 17: la letra que se ajusta a la forma y lo de antes al abrir
npm run probar:plantillas # Plan 19: el motor de las plantillas y los bloques (medida falsa)
npm run probar:estilos    # Plan 20: los estilos (de fábrica, propios, a plantilla y de la pizarra)
npm run probar:pegar      # Plan 21: lo pegado de Excel o Sheets (gráfico, tabla o texto)
npm run probar:pdf        # Plan 22: el visor de PDF (qué páginas se pintan, el contador)
npm run probar:subrayado  # Plan 23: la cuenta común del subrayador, tablas y gráficos (letra a letra)
npm run probar:colores    # Plan 26: los colores fijos (la lógica pura y el almacén del navegador con un servidor de mentira)
npm run probar:carpetas   # Plan 28: el árbol de carpetas (orden, ciclos, tope de 5 niveles, huérfanas)
(cd mcp && npm install)       # las dependencias del MCP (su SDK), la primera vez.
                              # ⚠️ DESDE DENTRO de mcp/: `npm --prefix mcp install` desde la
                              # raíz le añade `"pizarra": "file:.."` (medido)
npm run probar:siluetas   # Plan 13: las 6 formas de silueta (contorno, píldora, caja interior)
npm run probar:alinear    # cuándo sale «Alinear y repartir»
npm run probar:foto       # la foto de una forma (cubrir, letrero, su archivo)
npm run probar:lineas     # el tamaño por palabra (y que sin tamaños mide lo de antes)
npm run probar:graficos   # los 6 gráficos y los números en español
npm run probar:tabla      # la tabla: medidas, partir el texto, altos
npm run probar:tabla-datos  # Modo datos: tipos, ordenar, filtrar
npm run probar:temas      # recolorear por papel y la letra legible
npm run probar:iconos     # el buscador de iconos (español, inglés, sin marcas)
npm run iconos            # rehace public/iconos a mano, si hiciera falta
npm run excalidraw:construir  # compila vendor/excalidraw y lo pone en node_modules.
                              # ANTES, parar `npm run dev` (por el puerto: ver arriba);
                              # con la Pizarra abierta puede subir un dibujo viejo.
                              # Después, arrancarlo otra vez
```

---

*Pizarra — un lienzo infinito donde lo que ya tienes entra desordenado y sale organizado.*
