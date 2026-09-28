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
| Arrastrar con el izquierdo en un hueco | Recuadro de selección 🔬 | Recuadro de selección (desde 2026-09-28; antes movía el tablero); Control + izquierdo, la mano |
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

## Las formas de Miro (medido el 2026-09-27)

- **Botón «Formas y líneas»**: un menú de 240 px con filas de 40 px y nombre: Línea (L),
  Flecha, Flecha curva, Flecha de bloque | Rectángulo (R), Óvalo (O), Rombo, Triángulo,
  Divisor | «Más formas» | Diagrama. El menú se queda abierto mientras la herramienta está
  elegida. «Más formas» abre un panel lateral de 340 px con buscador: 23 formas básicas (con
  «Aplicar colores»), diagramas de flujo y bibliotecas (AWS, UML, Azure…).
- **Al crear**: un clic = forma de tamaño fijo (a zoom 12 % sale diminuta); arrastrar = del
  tamaño que quieras. Recién creada queda **escribiendo dentro** (una tecla va al texto). La
  herramienta vuelve a Selección. Por defecto: sin relleno y borde negro fino.
- **Al seleccionarla**, barra flotante encima (48 px de alto): Cambiar forma (12: tarjeta,
  texto, 2 notas, rectángulo, redondeado, círculo, triángulo, rombo, bocadillo,
  paralelogramo, estrella + «Más formas») · Letra (43) · Tamaño con flechas · Negrita,
  cursiva, subrayado, tachado · Alinear (horizontal y vertical) · Enlace · Color del texto
  (23 + propio) · Resaltado (sin color + 23 + propio) · **Borde** (continuo/discontinuo/
  punteado, grosor en 8 pasos, opacidad, esquinas redondeadas con casilla, color) ·
  **Relleno** (sin color + 23 + propio, pasteles primero; opacidad) · Comentario ·
  Bloquear · IA · «⋯» (copiar, duplicar, eliminar, copiar/pegar estilo, organizar, bloquear…).
- **Puntos azules a los cuatro lados**: al pasar el ratón salen con «+»; un clic crea otra
  forma igual al lado, unida con una línea con punta, y la deja seleccionada.
- **Al seleccionar la línea que las une**: punta inicial, invertir, punta final, tipo
  (recta/codo/curva), estilo, texto, bloquear.

## Probar en su cuenta de Miro sin romper nada

- **Plan gratis y en el límite: 3 tableros editables.** Tiene 4; «RESUMEN» sale en **solo
  lectura** por eso. **No crear tableros**: podría bloquear otro.
- **No probar en «RESUMEN»**: en solo lectura los gestos pueden ir distintos.
- **Usar «Project Tasks»** (el 2026-09-27 ya no hay «Sin título»: sus 4 tableros son Project
  Tasks, RESUMEN, Oferta - Inmobiliarias y Call Center - Plano general). Ahí tiene un círculo
  amarillo suyo: no tocarlo. Si se selecciona algo, Escape; nunca arrastrar lo suyo.
- **Para probar formas**: crear las propias en un hueco y, al acabar, pulsar Deshacer (el
  botón de la barra) hasta que se apague. La pestaña recién abierta empieza sin historial,
  así que Deshacer solo quita lo de la prueba. Pasó así el 2026-09-27: quedó como estaba.
- **Sus menús y ventanitas se abren sin ratón**: `pointerdown`/`mouseup`/`click` fabricados
  sobre el `[data-testid]` del botón (p. ej. `border-item__iconBox`,
  `background-item_button`, `widget-type-item__iconBox`). Más fiable que las coordenadas,
  que en su pestaña oculta bailan entre capturas.
- **La rueda de la herramienta del navegador NO llega al lienzo de Miro** (no cambió nada).
  Hay que fabricar el `WheelEvent` y lanzarlo sobre su `<canvas>`, y el zoom se lee en el
  texto «NN %» de abajo a la derecha. Giro grande (deltaY 120) = ratón; muchos pequeños
  (deltaY 3-4) = trackpad.
- **Consultas largas en su pestaña se cuelgan** (más de 45 s): un gesto de 30 eventos colgó
  la herramienta, aunque el gesto sí se aplicó. Mejor pocos eventos y una captura después.
- Sus atajos oficiales, completos: botón «?» de abajo a la derecha → «Atajos de teclado».
- **Si él está usando su pestaña de Miro, abrir una PROPIA del mismo tablero** y probar en
  un hueco lejano (mano: tecla H y arrastrar). Su «deshacer» es de cada pestaña: así no se
  mezcla con el suyo (el 2026-09-27, en SU pestaña, tres Ctrl+Z quitaron algo invisible).
- ⚠️ **Con la ventana de Comet detrás de otras, el lienzo de Miro casi no se repinta**: las
  capturas salen congeladas, a trozos repetidos o fallan a los 30 s, y el tamaño del
  cuadro cambia entre capturas (los clics caen donde no es). Para gestos finos (arrastrar,
  escribir en una flecha) hace falta la ventana delante, o los eventos fabricados de arriba.

## Cómo une Miro las formas (visto el 2026-09-27)

- Los **4 puntitos azules** de los lados salen solo con la forma ELEGIDA (al pasar el ratón,
  no). Al pasar por uno se vuelve un botón azul y enseña en gris la forma que crearía un clic.
- **Arrastrar el puntito hasta otra forma** → quedan unidas por una flecha, que queda elegida
  con su barra: punta inicial («Ninguna»), dar la vuelta, punta final, Tipo, color, estilo,
  «T+» (texto), candado, IA, «⋯».
- **Soltar en un hueco** (captura suya): un menú con «Agregar el mismo objeto ↵» arriba y
  debajo texto, notas y 6 formas + «Más formas».
- Sin comprobar: qué pasa si en ese menú no se elige nada, si el texto se desliza por la
  flecha, qué hace un clic en el puntito y si la forma de destino se ilumina al arrastrar.
