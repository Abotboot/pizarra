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

**Estado:** la pizarra corre en local (Excalidraw sobre Next.js), sin guardado todavía. El
detalle y lo verificado, en `.claude/memory/project_status.md`. **Un mapa inventado es peor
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
   y código nuestro alrededor (como `useMoverTablero.ts`). Por dentro = cambiar el paquete.
   **El motivo cambió el 2026-09-26** con la regla #6: antes era «cada actualización suya
   obligaría a rehacer el cambio»; con Excalidraw congelado eso ya no pasa. Hoy el motivo es
   otro: `node_modules` se regenera con cada `npm install`, así que un cambio por dentro
   necesita una herramienta que lo reaplique (p. ej. `patch-package`) — **nunca editar
   `node_modules` a mano**, se pierde en silencio. Por dentro está permitido; se declara y se
   hace con esa herramienta, no de paso.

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
   **Actualizar solo si Alejandro lo pide**, y entonces: revisar todo lo hecho por dentro
   (regla #1) y repetir las pruebas de «Cómo se prueba».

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

*(Vacío: el proyecto no ha tenido todavía ningún incidente propio. Lo genérico —compilar ≠
funcionar, el lint con ruido, las pestañas ocultas, el dato que llega dos veces— está en el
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
| Lienzo | `@excalidraw/excalidraw` (MIT) | **0.18.1, congelada** (Golden Rule #6) |
| BD/Auth/Storage | Supabase | *aún sin instalar* |
| Persistencia hoy | **Ninguna**: el navegador guarda solo | — |
| Despliegue | Sin decidir (`localhost` mientras tanto) | — |
| Pagos | **Ninguno.** Fuera de alcance | — |

**Previsto pero NO instalado** (se instala cuando toque su fase, no antes):
`@supabase/supabase-js` + `@supabase/ssr` · `@excalidraw/mermaid-to-excalidraw` (texto →
diagrama) · Zod.

### Gotchas de esta versión de Next (respetar siempre)

- **`AGENTS.md` lo reescribe `next dev` solo.** No lo edites esperando que se quede.
- Next 16 tiene cambios que pueden no coincidir con lo que el modelo sabe: ante la duda, leer
  `node_modules/next/dist/docs/`.

### ⚠️ Las fuentes se sirven en LOCAL, y es a propósito

Por defecto Excalidraw pide sus fuentes a un **CDN externo (esm.run)**. Eso rompe el requisito
de que la pizarra sea privada. Por eso:

1. `scripts/copiar-fuentes.mjs` copia las fuentes a `public/fonts`, enganchado a `predev` y
   `prebuild` para que no se pueda olvidar.
2. `app/page.tsx` pone `window.EXCALIDRAW_ASSET_PATH = "/"` **dentro del cargador de
   `dynamic`**, no en un import: los imports se izan y Excalidraw se cargaría antes de que la
   variable existiera.

**Cómo se comprueba:** abrir la pizarra y contar las peticiones de red a dominios que no sean
`localhost`. **Tiene que salir cero.**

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
  page.tsx          cliente. Pone EXCALIDRAW_ASSET_PATH y trae la pizarra con
                    dynamic(ssr:false) — Excalidraw NO puede renderizar en servidor
  globals.css       Tailwind + altura completa
components/
  Pizarra.tsx       ⭐ EL SITIO DONDE SE PERSONALIZA. Envuelve <Excalidraw/>;
                    langCode, tema inicial y los UIOptions comentados viven aquí.
                    En `npm run dev` expone la pizarra como `window.__pizarra`
                    (para MEDIR desde la consola; en producción no existe)
  useMoverTablero.ts  mover el tablero con el ratón, los DOS gestos en un sitio:
                    izquierdo en vacío (como AI Studio; quién decide «vacío» es
                    Excalidraw, su `onPointerDown` trae `hit`) y derecho en
                    cualquier sitio y con cualquier herramienta (como Miro)
  useRuedaRaton.ts  qué hace la rueda: «desplazar» (defecto) o «zoom» (como
                    Miro, relanzando el giro con Ctrl). Guardado en localStorage
  MenuPrincipal.tsx el menú de las tres rayas: las opciones de fábrica de
                    Excalidraw (copiadas, un <MainMenu> propio las sustituye) +
                    el selector «Rueda del ratón», calcado a sus filas
scripts/
  copiar-fuentes.mjs  copia las fuentes a public/ (privacidad). predev + prebuild
types/global.d.ts   declara window.EXCALIDRAW_ASSET_PATH
public/fonts/       GENERADO por el script. No se edita a mano
docs/               auto-blindaje.md (errores) · auditorias.md (qué se ha revisado)
```

**La pieza central es `components/Pizarra.tsx`**: ahí se monta el lienzo y se enchufan las
piezas de alrededor (gestos, rueda, menú). Todas por fuera del paquete (Golden Rule #1).

---

## Árbol de decisión

```
"No me gusta X de la pizarra"   → components/Pizarra.tsx, por props (UIOptions, zenMode,
                                   gridMode…). Si no hay prop, código nuestro alrededor;
                                   si ni así, por dentro con patch-package (regla #1)
"Cambiar colores o tipografía"  → app/globals.css. Excalidraw expone variables CSS propias
"Sale un aviso de fuentes" o
"pide algo a un CDN"            → falló la copia: npm run fuentes, y revisa el orden en
                                   app/page.tsx (la variable ANTES del import dinámico)
"La pizarra sale a 0 px"        → el contenedor perdió la altura: components/Pizarra.tsx
"Cómo se mueve el tablero /
 arrastrar / seleccionar /
 botón derecho"                 → components/useMoverTablero.ts. Repetir TODAS las pruebas
                                   de abajo («Cómo se prueba»), no solo que «se mueve»
"Qué hace la rueda"             → components/useRuedaRaton.ts (+ el selector, en
                                   components/MenuPrincipal.tsx)
"Añadir/quitar algo del menú"   → components/MenuPrincipal.tsx. Una fila nueva se CALCA a
                                   sus vecinas midiendo (margen 1, borde 1, relleno 8, icono
                                   16×16 con trazo 1): ver sus reglas en app/globals.css
"Añadir guardado"               → todavía NO existe. Es otra fase, con su propio plan
```

### Cómo se prueba desde aquí (comprobado, no volver a descubrirlo)

- **Se mide con `window.__pizarra`** en la consola de la pestaña: `getAppState()` da
  `scrollX/scrollY` (posición del tablero), `selectedElementIds`, `selectionElement` (el
  recuadro mientras se arrastra); `getSceneElements()` da los elementos. Nada a ojo.
- **Las pestañas las abre Claude, no Alejandro.** El plugin de Claude en Comet solo maneja
  las pestañas de su propio grupo: una que abra él a mano no se puede tocar. Se abre con
  `tabs_create_mcp` y queda en su navegador, con su sesión.
- **Arrastres reales:** `left_click_drag` del plugin de Claude en Comet. Funciona.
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

**Las pruebas de mover el tablero y de la rueda** (todas pasadas el 2026-09-26). Si se toca
`useMoverTablero.ts` o `useRuedaRaton.ts`, se repiten todas:

| # | Gesto | Tiene que pasar |
|---|---|---|
| I-1 | Izquierdo en vacío con algo seleccionado | Se mueve el tablero lo mismo que el ratón; la selección se ve DURANTE y queda al soltar |
| I-2 | Izquierdo encima de un elemento | Se mueve el elemento; el tablero, quieto |
| I-3 | Clic simple en vacío | Deselecciona (el que se rompió: ver `docs/auto-blindaje.md`) |
| I-4 | Izquierdo en vacío sin selección | Se mueve el tablero; sigue sin selección |
| I-5 | Mayúsculas + izquierdo en vacío | Recuadro de selección; el tablero, quieto |
| I-6 | Izquierdo con otra herramienta (rectángulo…) | Dibuja, como siempre |
| I-7 | Ctrl+Z después de mover el tablero | Deshace el último dibujo, no el movimiento |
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

---

## Convenciones

*(Las universales —español, densidad visual, calcar y no aproximar, coherencia y simetría—
están en `../CLAUDE.md` y NO se repiten. Aquí solo irá lo propio de Pizarra: nomenclatura,
tokens de color, dónde vive cada tipo de fichero.)*

- **Prefijo `wb_`** en toda tabla (Golden Rule #4).

---

## Comandos

```bash
npm run dev       # arranca en http://localhost:3000 (copia las fuentes antes, por `predev`)
npm run build     # build de producción (copia las fuentes antes, por `prebuild`)
npm run start     # sirve el build
npm run lint      # eslint
npm run fuentes   # recopia las fuentes a mano, si hiciera falta
```

---

*Pizarra — un lienzo infinito donde lo que ya tienes entra desordenado y sale organizado.*
