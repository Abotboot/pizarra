---
name: referencia-canva
description: Cómo funciona de verdad el botón Dibujo de Canva (medido el 2026-09-27 en su pizarra online) y cómo probar en su editor sin romper nada
metadata:
  type: reference
---

Medido el 2026-09-27 en la pestaña de Canva del grupo de Claude («Texto - Pizarra online»,
un diseño de pizarra de Alejandro, vacío; él dio permiso para dibujar y se borró todo al
acabar). Es la referencia para el botón Dibujo de la barra nueva de la Pizarra (ver
[[project_status]]). Ojo: se copia el FUNCIONAMIENTO, no el aspecto (Alejandro no quiere
problemas legales: nada idéntico).

**El panel.** Pulsar Dibujo abre un estuche pegado a la derecha de la barra: Bolígrafo,
Rotulador, Subrayador, Borrador (Alejandro: ignorarlo, ya hay botón Borrador), botón Color
y botón Configuración. El lápiz elegido asoma 24 px hacia fuera. La punta de cada lápiz
lleva su color. Volver a pulsar Dibujo lo cierra; Escape NO sale del modo dibujo. Nombre
al pasar el ratón: «Dibujo», sin atajo.

**Cada lápiz guarda lo suyo** (color, grosor, transparencia):

| Lápiz | 6 colores propios | Grosor | Transp. | Forma del trazo |
|---|---|---|---|---|
| Bolígrafo | #01184e #031d8c #0034bb **#0571d3** #45a3e4 #8aceff | 4 | 100 | Fino, en punta al empezar y al acabar |
| Rotulador | **#1e1e1e** #e7191f #ffa629 #14ae5c #9747ff #0d99ff | 24 | 100 | Mismo grosor, puntas redondas; deprisa sale más fino |
| Subrayador | #ffb868 **#fff234** #aeff61 #7efff7 #ffa0f9 #bc9bff | 36 | 50 | Empieza plano y acaba en punta; va POR ENCIMA de lo demás |

(en negrita, el de salida). Grosor y transparencia: barras de 1 a 100 con casilla para
escribir. Color: los 6 del lápiz (aro en el elegido) + «Colores de este diseño» (los ya
usados en el diseño, comunes a todos), un «+» (cuadro de tono, barra de color, casilla
#hex, cuentagotas) y un cuentagotas.

**Al dibujar:** sigue en modo dibujo tras cada trazo; cada trazo es una pieza suelta; un
clic sin mover NO pinta; un círculo del tamaño del trazo (a la escala del zoom, borde
blanco) sigue al ratón. Un trazo del subrayador no se oscurece al cruzarse consigo mismo;
dos trazos distintos, sí. No convierte garabatos en formas (probado manteniendo 2,5 s).

**Un trazo ya dibujado** se puede cambiar de color (paleta completa) y de transparencia
(0-100), pero NO de grosor.

**Cómo probar en su editor:** los botones de los lápices son `div[role=button][title]`
(el nombre va en `title`, no en `aria-label`) y NO reaccionan a `.click()`: hay que
fabricar `pointerdown/mousedown/pointerup/mouseup/click`. El lienzo sí acepta
`PointerEvent` fabricados (con `pointerId: 1`), así que se pueden dibujar curvas. Borrar
al acabar: Seleccionar, clic en vacío, Ctrl+A, Supr.

## Cómo une Canva las formas (visto el 2026-09-27, en su pizarra «Texto - Pizarra online»)

- Con la forma ELEGIDA salen **4 botoncitos redondos con una flecha** en los lados; el asa de
  girar está ABAJO. Al pasar por uno: se pone morado, sale el letrero «Arrastra la línea
  desde la forma» y, en gris, la forma que crearía un clic.
- Sin comprobar: si salen también al pasar el ratón sin elegirla, qué hacen el clic y el
  arrastre, y el texto de sus líneas.
