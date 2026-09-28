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

## El zoom de Canva (leído el 2026-09-28 en su barra de zoom, sin tocar el diseño)

- Del **1 % al 500 %**: su barra es un `input[type=range]` «Ampliar o reducir» LOGARÍTMICO
  (`min` −4,606 = ln 0,01, `max` 1,61 = ln 5, paso 0,001), así que cada tramo de la barra
  multiplica el zoom lo mismo. El % sale en el botón «Opciones de zoom». AI Studio usa los
  mismos topes (`ZOOM_MIN` 1 y `ZOOM_MAX` 500 en `components/canvas/CanvasEditor.tsx`) con la
  rueda de React Flow. La Pizarra los copió el 2026-09-28.

## La herramienta «Sección» de Canva (probada el 2026-09-28, en la misma pizarra)

- Es un botón de la barra de herramientas de la pizarra (icono: un cuadrado de esquinas
  sueltas con un «+» dentro). **No crea formas**: al pulsarlo, se ARRASTRA en el lienzo y
  sale un RECUADRO con título («Sección», editable con un lápiz al lado) para agrupar y ordenar
  una zona. Tras dibujarla, vuelve a Seleccionar.
- **Fondo de color**: blanco de salida; lisos y degradados («Colores de la sección»).
- **Contiene lo de dentro**: dibujar la sección ALREDEDOR de algo lo mete dentro; al moverla
  (medido con el teclado: 60 px) lo de dentro va con ella. Algo que solo queda ENCIMA (una nota
  puesta en el centro) no entra: la sección se mueve y la nota se queda. Borrar la sección
  borra también lo de dentro.
- **Barra encima**: Comentar, Añadir una reacción, Bloquear, Duplicar, Eliminar y «⋯». En la
  barra de arriba, «Pídeselo a Canva» (su IA), el color y Posición.
- **Clic derecho**: Copiar, Pegar, Duplicar, Eliminar, Capa, **Quitar la sección** (deja lo de
  dentro suelto), **Copiar en una página nueva**, Comentar, Bloquear, **Copiar el enlace a la
  sección**, Añadir un enlace, **Descargar la selección** y Traducir el texto.
- **Cómo probar**: los botones van con `ref` de `find`; el «⋯» no se abre con el clic de la
  herramienta (usar el clic derecho). Arrastrar elementos ya puestos con `left_click_drag` es
  poco fiable (a veces mueve otra cosa o de más): mover con Mayúsculas + flechas. Borrar al
  acabar: clic en el título de cada sección y Supr.
- En Excalidraw lo más parecido es el **Marco** (frame): recuadro con nombre que se lleva lo de
  dentro y recorta lo que sobresale; sin color de fondo.

## Las «Páginas» de una pizarra de Canva (vistas el 2026-09-28, en «Texto - Pizarra online»)

- Botón **«Páginas»** abajo a la derecha: enseña u oculta una **tira de miniaturas** abajo en el
  centro (1, 2, 3…, «Página 2» al pasar el ratón) con **«+»** (página nueva) y una **flechita**
  que abre la página nueva **de OTRO tipo**: Presentación, Redes sociales, Vídeo, Impresión,
  Canva Doc, Pizarra online, Hoja de cálculo, Sitio web, Más. Al lado, «1 de 3» y la vista en
  cuadrícula.
- **Cada página guarda su propio zoom y su sitio** (la 1 a 4 %, la 2 a 100 %).
- **Clic derecho en una miniatura**: Añade un título a la página (lápiz), su tipo, Copiar,
  Pegar, Duplicar, Eliminar 1 página, Añadir una página (Ctrl+Intro), Ocultar esta página,
  Descargar página, Copiar el enlace a esta página, Notas, Redimensionar la página (de pago).
- Su ayuda: hasta 350 páginas; reordenar arrastrando; y las recomienda cuando una pizarra da
  «Demasiados elementos».
- ⚠️ **Cómo entrar**: una pestaña propia en canva.com/projects y clic en el diseño (se abre en
  OTRA pestaña del grupo). Si sale la ventana «¿A qué centro educativo vas…?» no tiene cierre:
  no rellenarla (datos suyos); Alejandro la quitó él el 2026-09-28. La dirección de un diseño no
  se puede leer con la herramienta (la bloquea como «token»).
