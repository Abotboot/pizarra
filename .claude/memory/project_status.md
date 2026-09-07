# Project Status

**Última actualización:** 2026-09-06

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

- **Git: sin inicializar a propósito.** `create-next-app` hizo un commit por su cuenta y se
  borró: la regla universal dice que no se commitea sin que Alejandro lo pida.
- **Personalización.** El sitio está preparado (`components/Pizarra.tsx`, con los `UIOptions`
  comentados), pero **falta que Alejandro diga qué no le gusta.**
- Guardado en Supabase (tablas `wb_*`), login, compartir, tiempo real, IA, despliegue,
  landing page. Cada una es su propia fase.
- **El nicho.** Sigue sin decidir a quién se le vende. Sin eso, el producto es «Excalidraw con
  un botón de IA», y eso ya lo tiene Excalidraw+.
