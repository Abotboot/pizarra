# Project Status

**Última actualización:** 2026-09-26

## Dónde estamos

**Plan 1 de 2 HECHO (2026-09-26): las pizarras se guardan solas en Supabase**, dentro del
proyecto de AI Studio y separables (Golden Rule #7, `docs/separar-de-ai-studio.md`). Se
arranca con `npm run dev`; `http://localhost:3000` abre la última pizarra (temporal) y cada
una vive en `/p/<id>`. El navegador sigue sin hablar con ningún servidor externo.

**Siguiente: plan 2** — Inicio, Favoritos, Carpetas y Papelera (maqueta aprobada: barra
lateral con buscador opcional, «Nueva pizarra», «+» de carpetas; SIN plantillas, SIN botón de
IA, SIN MCP). La base de datos ya lo tiene preparado: el plan 2 no toca AI Studio.

⚠️ **La única pizarra que hay en la base de datos (`670109d0…`, «Sin título») es de PRUEBAS**:
rectángulos, una imagen de un color, una elipse… Nada de Alejandro. Se puede borrar cuando
exista la papelera.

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
