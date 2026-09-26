# Project Status

**Última actualización:** 2026-09-26

## Dónde estamos

**Fase 1 CERRADA — la pizarra corre en local.** Next.js 16.3.4 + React 19.2.8 +
`@excalidraw/excalidraw` 0.18.1. Se arranca con `npm run dev` y se abre en
`http://localhost:3000`. En español, a pantalla completa, y **sin una sola petición a un
servidor externo**.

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
| Persistencia | Ninguna todavía: al recargar, el lienzo se vacía | 2026-09-06 |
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
- Guardado en Supabase (tablas `wb_*`), login, compartir, tiempo real, IA, despliegue,
  landing page. Cada una es su propia fase.
- **El nicho.** Sigue sin decidir a quién se le vende. Sin eso, el producto es «Excalidraw con
  un botón de IA», y eso ya lo tiene Excalidraw+.
