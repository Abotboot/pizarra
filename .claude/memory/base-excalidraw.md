# Por qué Excalidraw y no las otras

**Fecha:** 2026-09-06. **Estado:** decidido; ver [[project_status]].
**Desde 2026-09-26, congelado en la 0.18.1** (Golden Rule #6): la Pizarra ya no recibe
actualizaciones de Excalidraw. Lo que traigan sus versiones nuevas, si interesa, se programa aquí.

Esto está escrito para **no volver a debatirlo desde cero**. Si alguien propone reabrirlo,
que sea con un dato nuevo, no con una intuición.

## Lo descartado

### `sfmap` (el punto de partida original)

`github.com/saas-factory-community/sfmap`. Alejandro lo trajo pensando que era una web hecha
en Mac. **No lo es: es una app NATIVA de macOS.** Medido en el repo clonado:

| Dato | Valor |
|---|---|
| Lenguaje | Swift 6, `platforms: [.macOS(.v15)]` |
| Tamaño | ~26.000 líneas en `Sources/`, 31.000 con tests |
| Acoplamiento a Apple | `NSColor` ×189, `NSView` ×72, `NSEvent` ×70, `NSImage` ×59, `CGContext` ×36, `CTLine` ×25 |
| Web dentro | **Cero.** Ni HTML, ni CSS, ni JS, ni servidor |

Pinta los píxeles a mano con CoreGraphics y CoreText. En Windows ni compila. **No se
convierte a web: se reescribe.** Y además está incompleto — su propio README dice que crear
diagramas nuevos lo hace un servicio Node (`POST localhost:3000/api/canvas/region`) que vive
en OTRO repositorio (`arbrain`), y que la app aún no sabe crear elementos, editar texto ni
deshacer.

**Lo único aprovechable fue su esquema de Supabase y sus invariantes**, que están recogidos
como Golden Rules #2 y #3 en `CLAUDE.md`.

### tldraw

Técnicamente el más parecido a Miro. **Descartado por licencia: 6.000 $/año** para uso
comercial sin marca de agua. Sin la licencia, el SDK solo corre en modo desarrollo. Muro
absurdo para un proyecto sin validar. **Revisable si algún día hay ingresos.**

## Lo elegido: Excalidraw

- **Licencia MIT.** Gratis, también comercial. Se puede forkear, modificar y vender encima.
- **El paquete `@excalidraw/excalidraw` ES el mismo motor** que mueve excalidraw.com. No es
  una demo recortada.
- Trae hecho lo caro: lienzo infinito, flechas que se pegan a las figuras y se recalculan al
  moverlas, deshacer/rehacer, atajos, exportar, móvil, temas, traducciones.

**Contraste que lo resume:** el README de `sfmap` admite que todavía NO sabe crear elementos,
editar texto ni deshacer. Excalidraw hace las tres cosas hoy, gratis.

## El hallazgo que hace viable el producto

La parte difícil de «texto → diagrama» **no es la IA, es la COLOCACIÓN**: decidir dónde va
cada caja para que no se solapen y cómo rutear las flechas. Ya está resuelta, y por paquetes
oficiales de Excalidraw:

```
Resumen → LLM → sintaxis Mermaid → parseMermaidToExcalidraw() → convertToExcalidrawElements() → lienzo
```

El LLM **solo escribe texto tipo `A --> B`**. No calcula coordenadas. Eso elimina de golpe la
clase de error más molesta (diagramas solapados, flechas cruzadas) y es lo que `sfmap`
llamaba «el compilador» estimando meses de trabajo.

## Los techos, dichos por delante

- **Replicar una captura de pantalla saca la ESTRUCTURA, no una copia al píxel.** Cajas,
  textos, conexiones y colores aproximados: sí. Réplica idéntica: no. Venderlo como «te lo
  redibujo con mis formas», nunca como «te lo calco».
- **El multijugador en tiempo real NO viene con el paquete.** excalidraw.com lo tiene con un
  servidor propio suyo que no se publica con la librería. Hay que montarlo aparte.
- **Excalidraw+ ya tiene «texto a diagrama».** Si el producto es «Excalidraw con un botón de
  IA», se compite de frente contra quien hizo la base. El diferenciador tiene que ser el
  enfoque —convertir material que el usuario YA tiene— y un público concreto.
