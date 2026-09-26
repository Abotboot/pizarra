# Project Status

**Última actualización:** 2026-09-27

## Dónde estamos

**Plan 4 HECHO en el código (2026-09-27), SIN commitear salvo el original:** texto como en
Miro. Copia propia de Excalidraw 0.18.1 en `vendor/excalidraw/` (el original tal cual, en el
commit LOCAL `18fcdb0`, sin push; lo demás, sin commitear, esperando que Alejandro lo pida).
26 fuentes nuevas, tamaños de Miro + número libre, negrita/cursiva/subrayado/tachado, color,
resaltado, listas y enlace, también por palabra; Ctrl+clic abre un enlace. Pruebas T-1…T-15
pasadas, más I, D, R-1 y R-3. **Pendiente de que Alejandro lo pruebe con su ratón y su ojo.**
La pizarra de pruebas se eliminó para siempre (autorizado en el plan): la BD tiene solo la
suya, en la versión 296, sin tocar.

**Plan 1 HECHO (2026-09-26): las pizarras se guardan solas en Supabase**, dentro del
proyecto de AI Studio y separables (Golden Rule #7, `docs/separar-de-ai-studio.md`).

**Plan 2 HECHO en el código (2026-09-26), SIN commitear y pendiente de que Alejandro lo
vea:** `localhost:3000` abre «Mis pizarras» (Inicio, Favoritos, Carpetas, Papelera,
buscador, tarjetas con miniatura o lista) y cada pizarra tiene «← Mis pizarras». Pruebas
P-1…P-12, M-1…M-3 (móvil y páginas de error) y G-1…G-6 pasadas. Dijo: «hazlo como lo tenías
planeado y una vez implementado te diré si cambiar algo» → **esperar su revisión del diseño
antes de tocar nada más.** Después pidió «arregla cualquier fallo que veas» (2026-09-26): se
arreglaron el falso «Cambiada en otra pestaña» al recargar rápido, el panel y la pizarra en
el móvil, y las páginas de error en inglés (ver `docs/auto-blindaje.md`).

**La base de datos quedó VACÍA a propósito** (0 pizarras, 0 carpetas, 0 archivos): las de
prueba se borraron al terminar, con la autorización del plan 2.

## Decidido

| Qué | Decisión | Cuándo |
|---|---|---|
| Ruta del proyecto | `Desktop/Developer/Proyectos/Pizarra` | 2026-09-06 |
| Reglas universales | **No se duplican.** Se heredan de `Proyectos/CLAUDE.md` | 2026-09-06 |
| Estructura de `.md` | Copiar el MECANISMO de AI Studio, no su contenido | 2026-09-06 |
| **Stack** | **Next.js + Supabase** (confirmado, ya no es «probablemente») | 2026-09-06 |
| **Base del lienzo** | **Excalidraw** (MIT). Ver [[base-excalidraw]] | 2026-09-06 |
| Registro de usuarios | No, todavía no | 2026-09-06 |
| Pagos y cobros | Fuera de alcance | 2026-09-06 |
| Persistencia | ~~Ninguna~~ → **Supabase, dentro del proyecto de AI Studio**, para no pagar más; separable cuando salga al público (antes de abrir el registro) | 2026-09-26 |
| AI Studio intacto | Condición suya: «no dañar nada». Foto antes/después al aplicar la migración: idéntico (29 tablas y sus filas, 14 disparadores, funciones y reglas con la misma huella) | 2026-09-26 |
| Dos planes, no uno | Primero el guardado (este), luego la interfaz. Lo propuso él: validar el guardado antes de construir encima | 2026-09-26 |
| Repo | `github.com/alejoo93/pizarra`, **privado**, uno propio (no dentro de `reglas-universales`) | 2026-09-07 |
| **Gestos como el Canvas de AI Studio** | Arrastrar en vacío mueve el tablero; Mayúsculas + arrastrar = recuadro. Lo pidió porque ir a pinchar la mano le hacía perder tiempo | 2026-09-26 |
| **Excalidraw CONGELADO** | **0.18.1 exacta, sin actualizar nunca.** Alejandro lleva el programa por su cuenta y va a hacerle muchos cambios. Sabe que tampoco llegarán arreglos ni novedades de Excalidraw. Es la Golden Rule #6 | 2026-09-26 |
| **Botón derecho + arrastrar** | Mueve el tablero, pinches donde pinches y con cualquier herramienta (como Miro). No sustituye al izquierdo: conviven. Se lo recomendé para cuando dibujas o el tablero está lleno | 2026-09-26 |
| **La rueda, a elegir** | En el menú de las tres rayas: «Desplazar» (por defecto, lo de siempre) o «Zoom» (como Miro). Se programó aquí porque, con Excalidraw congelado, ya no llegaría de ellos | 2026-09-26 |
| **Colores: BLANCO Y NEGRO** | Dicho por él: «los colores principales sean el blanco y el negro… sencillo y claro». Se aplicó también a la interfaz de Excalidraw (su violeta → negro/grises) por coherencia; lo dibujado no se toca. La estrella de favorita es negra rellena, no amarilla | 2026-09-26 |
| Diseño del panel | No quiso decidir sin verlo: «hazlo como lo tenías planeado». Se aplicaron mis recomendaciones: botón «← Mis pizarras» a la vista, tarjetas + lista (tarjetas por defecto), buscador en la barra, estrella siempre visible, papelera con «Eliminar para siempre» y «Vaciar». **Todo revisable cuando lo vea** | 2026-09-26 |
| Sin plantillas, sin botón de IA, sin MCP | En el panel. La IA/MCP es otra fase | 2026-09-26 |
| **Opción elegida del panel de colores con aro negro** (maqueta, opción B) | Pedido por él: en Rellenar, Grosor, Estilos y Bordes no se veía cuál estaba puesta (el gris de «elegida» del blanco y negro era casi igual al de las demás). Descartadas: A, apagar las no elegidas (su idea; parecen desactivadas), y C, rellenar de negro (pesado). También a negro: la barrita de Opacidad y el recuadro de la figura seleccionada (dijo «sí») | 2026-09-26 |
| **Sin la MANO en la barra** (como Miro: solo la flecha) | Pedido por él. Solo en la barra del ORDENADOR, con CSS en `globals.css`: con ratón sobra. En el MÓVIL se queda (allí no hay ratón y un dedo sin mano hace recuadro; dos dedos sí mueven, lo hace Excalidraw). La tecla H sigue funcionando | 2026-09-26 |
| **Texto como en Miro (Plan 4)** | Pedido por él, «de una, en one shot». Eligió en maqueta: **todas las fuentes, A–Z** (las 24 gratis de Miro + Inter y Montserrat, agrupadas) y los **botones en el panel de la izquierda (opción A)**, no en una barra flotante. Tamaños: los 12 de Miro (sacados de su código) + casilla de 1 a 999; por defecto sigue 20. Por palabra: negrita, cursiva, subrayado, tachado, color, resaltado, enlace; por caja: fuente, tamaño, alineación (como Miro); por párrafo: listas de un nivel | 2026-09-27 |
| **Copia propia de Excalidraw** (`vendor/excalidraw/`) | Necesaria para el formato por palabra: cambia cómo se guarda, mide, dibuja y escribe el texto. Descartado un «embebido» HTML encima del lienzo: no iría dentro de formas ni flechas ni en las miniaturas. Editor: TipTap (miré tres: TipTap, Lexical, a mano). El `dist/` va al repo. **Actualizar Excalidraw desde npm lo borraría todo** | 2026-09-27 |
| **Barra de herramientas a la IZQUIERDA, en vertical, como Miro** | Pedido por él. HECHO (plan 3). Eligió en maqueta la **opción A**: barra arriba a la izquierda bajo el menú y el panel de colores pegado a su derecha (descartadas: barra centrada con el panel a la derecha, porque la Biblioteca sin fijar lo tapa; y centrada con el panel al lado, porque no quedan alineados). Solo CSS en `globals.css`. En pantallas de menos de 620 px de alto sigue en horizontal; entre 620 y 719, botones de 32 px. El zoom y deshacer siguen abajo a la izquierda (en Miro no: posible siguiente paso) | 2026-09-26 |

## Verificado midiendo (no «se ve bien»)

| Qué | Medición | 2026-09-06 |
|---|---|---|
| Peticiones a dominios externos | `performance.getEntriesByType('resource')` | **0** |
| De dónde salen las fuentes | Rutas reales de los `.woff2` | `/fonts/Excalifont/…`, `/fonts/ComicShanns/…`, `/fonts/Cascadia/…` — todas de `localhost` |
| Lienzo a pantalla completa | `getBoundingClientRect()` vs `innerWidth/Height` | 1524×1139 contra 1524×1139 — exacto |
| Tema | `matchMedia` vs clase `theme--dark` | Coinciden |
| Idioma | Textos de la barra | Español |
| `npm run build` | Salida real | Sin errores |
| Consola | Filtrada por error/warn/failed | Solo el aviso normal de React DevTools |

## Pendiente / abierto

- **Que Alejandro pruebe el texto con formato** y diga si cambia algo (colores del
  resaltado, tamaños, grupos de fuentes). Luego, el commit y el push si los pide.
- **Excalidraw tiene 91 textos sin traducir al español** (salen en inglés: tipos de flecha,
  buscador, estadísticas, recortar imagen…). Se tradujeron solo los del selector de fuentes.
  Es rellenar `vendor/excalidraw/packages/excalidraw/locales/es-ES.json` y compilar.
- **Fuera de la Pizarra se pierde el formato** (en excalidraw.com el texto se ve sin él) y
  **las listas son de un solo nivel**: límites aceptados en el plan.
- **En `npm run dev`, exportar a SVG saca un aviso rojo** («Failed to use workers for
  subsetting»): Turbopack no encuentra el archivo del «worker» de Excalidraw y lo hace sin él.
  Pasa igual con el Excalidraw original; el SVG sale bien.

- **Revisión del diseño por Alejandro** (ver «Dónde estamos»). La versión móvil del panel
  (barra lateral plegable con tres rayas, tarjetas en una columna) la decidí yo al arreglar
  que no cabía: también entra en su revisión.

- **Personalización.** Hechos: gestos del izquierdo y del derecho, y el ajuste de la rueda.
  El resto sale de lo que Alejandro vaya diciendo al probarla.
- **Probar con su ratón el botón derecho.** Desde aquí solo se pudo simular: la herramienta
  del navegador no sabe arrastrar con ese botón.
- **El menú de las tres rayas lleva enlaces de Excalidraw** («Excalidraw links»: GitHub,
  Follow us, Discord chat) y «Find on canvas» sin traducir. Choca con que no quiere
  nombrarlos en público; quitarlos es borrar unas líneas en `MenuPrincipal.tsx`. Sin decidir.
- **Trackpad en modo «Zoom»:** deslizar dos dedos hace zoom en vez de mover. Miro lo detecta
  solo; aquí no, de momento.
- **AI Studio ya sabe que `wb_*` y `wb-archivos` son de la Pizarra**: Alejandro pegó el
  aviso en su sesión de AI Studio el 2026-09-26. Si AI Studio cambia su clave de servidor, la
  Pizarra deja de guardar hasta copiarla otra vez.
- Login, compartir, tiempo real, IA/MCP, despliegue, landing page. Cada una es su propia
  fase. El login va DESPUÉS de separar de AI Studio.
- **Límites conocidos del guardado:** la copia del navegador no lleva imágenes (una imagen
  soltada justo antes de cerrar de golpe puede perderse); con la misma pizarra en dos
  pestañas, la segunda avisa y no pisa, pero no mezcla.
- **El nicho.** Sigue sin decidir a quién se le vende. Sin eso, el producto es «Excalidraw con
  un botón de IA», y eso ya lo tiene Excalidraw+.
