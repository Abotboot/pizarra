---
name: referencia-miro
description: Cómo se navega en Miro (medido en su tablero el 2026-09-26) y cómo probar en su cuenta sin romper nada
metadata:
  type: reference
---

# Miro, el competidor: cómo se navega (medido)

Probado el 2026-09-26 en la cuenta de Miro de Alejandro, con el tablero editable «Sin título».
🔬 = lo probé yo · 📖 = sale en sus atajos o en su ayuda oficial.

## El patrón de Miro

**Izquierdo selecciona, derecho mueve.** Es el contrario del Canvas de AI Studio.

| Gesto | Miro | La Pizarra |
|---|---|---|
| Arrastrar con el izquierdo en un hueco | Recuadro de selección 🔬 | Mueve el tablero |
| Arrastrar con el derecho | Mueve el tablero 📖 | Mueve el tablero (desde 2026-09-26) |
| Barra espaciadora + arrastrar | Mueve el tablero 📖 | Igual |
| Mayúsculas + arrastrar | Selección múltiple 📖 | Igual |
| Rueda del ratón | **Zoom** 🔬 (70 % → 99 %) | Desplazar, o Zoom si se elige en el menú |
| Ctrl + rueda | Zoom 🔬 | Igual |
| Dos dedos en el trackpad | Desplaza 🔬 | Igual (en modo «Desplazar») |
| Ratón o trackpad | Lo **detecta solo**; también se elige con clic derecho en el tablero 📖 | No lo detecta: se elige a mano |
| Herramientas | V = selección, H = mano 📖 | Igual (vienen de Excalidraw) |

**Por qué la Pizarra no copia a Miro en el izquierdo:** mover el tablero es lo que más se hace,
y con el izquierdo no hacen falta teclas. Además es la costumbre de Alejandro en AI Studio.
El derecho sí se trajo de Miro, para quien venga de allí. Ver [[project_status]].

**Lo que Miro hace mejor y aún no tenemos:** distinguir ratón de trackpad sin preguntar. Con
la rueda en «Zoom», un trackpad en la Pizarra hace zoom al deslizar dos dedos.

## Probar en su cuenta de Miro sin romper nada

- **Plan gratis y en el límite: 3 tableros editables.** Tiene 4; «RESUMEN» sale en **solo
  lectura** por eso. **No crear tableros**: podría bloquear otro.
- **No probar en «RESUMEN»**: en solo lectura los gestos pueden ir distintos.
- **Usar «Sin título»**, y solo mover y hacer zoom. Si se selecciona algo, Escape; nunca
  arrastrar lo seleccionado.
- **La rueda de la herramienta del navegador NO llega al lienzo de Miro** (no cambió nada).
  Hay que fabricar el `WheelEvent` y lanzarlo sobre su `<canvas>`, y el zoom se lee en el
  texto «NN %» de abajo a la derecha. Giro grande (deltaY 120) = ratón; muchos pequeños
  (deltaY 3-4) = trackpad.
- **Consultas largas en su pestaña se cuelgan** (más de 45 s): un gesto de 30 eventos colgó
  la herramienta, aunque el gesto sí se aplicó. Mejor pocos eventos y una captura después.
- Sus atajos oficiales, completos: botón «?» de abajo a la derecha → «Atajos de teclado».
