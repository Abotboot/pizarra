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

⚠️ **PROYECTO SIN EMPEZAR.** A fecha 2026-09-06 no hay ni una línea de código: solo esta base
documental. Las secciones «Arquitectura», «Árbol de decisión» y «Comandos» están en blanco a
propósito y se rellenan cuando exista lo que describen. **Un mapa inventado es peor que no
tener mapa.**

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

1. **Antes de tocar el código de Excalidraw, agotar la configuración.** El paquete se
   personaliza por props (`UIOptions`, `theme`, `renderTopRightUI`, `langCode`,
   `viewModeEnabled`…) y por CSS. **Nivel 1 = configuración: sigues recibiendo gratis todas
   sus mejoras. Nivel 2 = tocar el paquete: cada actualización suya pasa a ser trabajo tuyo
   de fusionar.** Bajar al nivel 2 es una decisión con coste permanente, no un atajo: se
   declara y se justifica, no se hace de paso.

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
| Lienzo | `@excalidraw/excalidraw` (MIT) | **0.18.1** |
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
                    langCode, tema inicial y los UIOptions comentados viven aquí
scripts/
  copiar-fuentes.mjs  copia las fuentes a public/ (privacidad). predev + prebuild
types/global.d.ts   declara window.EXCALIDRAW_ASSET_PATH
public/fonts/       GENERADO por el script. No se edita a mano
docs/               auto-blindaje.md (errores) · auditorias.md (qué se ha revisado)
```

**La pieza central es `components/Pizarra.tsx`**: es el único sitio donde se toca el
comportamiento del lienzo, y se toca por props (Golden Rule #1), nunca modificando el paquete.

---

## Árbol de decisión

```
"No me gusta X de la pizarra"   → components/Pizarra.tsx, por props (UIOptions, zenMode,
                                   gridMode…). Si no hay prop, PARA y avisa: bajar al
                                   nivel 2 es una decisión con coste, no un atajo
"Cambiar colores o tipografía"  → app/globals.css. Excalidraw expone variables CSS propias
"Sale un aviso de fuentes" o
"pide algo a un CDN"            → falló la copia: npm run fuentes, y revisa el orden en
                                   app/page.tsx (la variable ANTES del import dinámico)
"La pizarra sale a 0 px"        → el contenedor perdió la altura: components/Pizarra.tsx
"Añadir guardado"               → todavía NO existe. Es otra fase, con su propio plan
```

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
