---
name: decision-iconos-color
description: El icono con «Relleno» y «Borde» como una forma (grosor dentro de «Borde», 1 A); y en los gráficos, «Progreso» con varios datos y paletas propias. HECHO el 2026-09-29 y subido
metadata:
  type: project
---

**Elegido por Alejandro el 2026-09-29 sobre maqueta** (`scratchpad/maqueta/iconos-color.html`):
«1 A». Lo dejó de pendiente y el mismo día dijo «implementa esto con lo anterior (1A)».
**HECHO el 2026-09-29 y SUBIDO a `main`** (pruebas CI-1…CI-8 de `CLAUDE.md`); falta que lo pruebe él.

Por qué: pidió coherencia. Que el usuario no tenga que aprender una manera de dar color a las
formas y otra a los iconos. Hoy el icono tiene «Color del icono» y un botón de grosor aparte
(components/piezas/BarraPieza.tsx). Salió así por copiar la manera de Phosphor, no por una
decisión pensada.

Lo que se hizo (opción A):
- En la barra del icono: los botones **«Relleno»** y **«Borde»** de la forma, con sus
  **mismas ventanitas**. Después, el candado y «⋯».
- **Borde** = el color de las líneas. Su ventanita lleva el grosor y el color:
  - el grosor, con los 4 del icono (Fino, Ligero, Normal, Grueso), sin barra ni casilla;
  - sin «Estilo», sin «Esquinas» y sin «Sin borde».
- **Relleno** = el color de dentro, con su opacidad. Es la ventanita de la forma sin «Una
  foto». Los iconos nuevos salen **sin relleno**.
- **El interior** es la capa de dentro del grosor «duotone» de Phosphor (el trazo con 0,2 en
  `public/iconos/duotone.json`). Se pinta debajo de las líneas del grosor elegido.
  - 1.432 de 1.434 iconos la tienen.
  - Sin ella: `cell-signal-none` y `wifi-none`. En esos 2, «Relleno» sale apagado y dice por
    qué al pasar el ratón.
- **«Relleno» y «Dos tonos» dejan de ser grosores.** Los iconos ya puestos se pasan solos:
  - «Dos tonos» → Normal, con el relleno de su color al 20 %;
  - «Relleno» → Normal, con el relleno de su color al 100 %.

**Y en los gráficos, a la vez** (sobre una propuesta visual, no una maqueta: «gasta mucho más»):
- **«Progreso» con «Añadir un dato»**: una barra por dato, cada una en su franja y con su
  color, y un solo «De cuánto (para todas)». Al añadir o quitar, el gráfico crece o encoge
  una franja.
- **Paletas propias**: «Guardar como paleta» guarda los colores con un nombre y sale la
  primera, con su × para quitarla. Se guardan en este navegador (`pizarra-paletas-propias`):
  no viajan entre ordenadores.
- **Los colores, DENTRO de «Datos»** (idea suya, sobre propuesta visual: «1 B, 2 sí»,
  2026-09-29). La primera versión, una fila de círculos en «Colores» que había que contar,
  le pareció «bastante poco intuitiva».
  - Ahora cada fila de «Datos» lleva un círculo con el color de ese dato, y sus colores
    salen debajo de la fila. En «Líneas», un solo «Color de la línea».
  - La barra ya NO tiene botón de colores (opción B): las paletas van al final de «Datos».
- Dicho antes, y aceptado: un «Tema de colores» también cambia esos colores.

**Por qué el grosor no lleva barra** (lo preguntó él): Phosphor solo trae esos 4 grosores
dibujados. Con una barra, entre medias no cambiaría nada.
