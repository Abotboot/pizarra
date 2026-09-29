---
name: decision-sin-panel-excalidraw
description: Fuera el panel de estilo de Excalidraw (Trazo, Fondo, Rellenar…) en el ordenador; barrita A para las mezclas (con color solo a formas, notas, flechas y líneas) y barras propias para trazo, imagen y ficha. Elegido sobre maqueta el 2026-09-29, HECHO sin commit
metadata:
  type: project
---

**Elegido por Alejandro el 2026-09-29 sobre maqueta** («1. A, 2. ok», y «dale»). Lo encontró
probando el Plan 13 ([[decision-piezas-nuevas]]): el panel viejo salía al elegir un rombo y una
tabla, y al hacer doble clic en la tabla («suele aparecer bastante a menudo»).

- **El panel, fuera en el ordenador, siempre** (una regla en `globals.css`). En el MÓVIL se
  queda: allí no hay barras encima y es la paleta de la fila de arriba.
- **Mezcla → barrita A**: Relleno, Borde | Agrupar, Alinear y repartir | candado, «⋯»
  (Duplicar, Traer al frente, Enviar al fondo, Eliminar). El color SOLO a formas, notas,
  flechas y líneas; tabla, gráfico e icono cambian de color en su propia barra (corrección
  suya a mi primera propuesta, que era incoherente). La B (sin color) la descartó.
- **Trazo a mano**: Color, Grosor, Opacidad, los MISMOS del estuche de Dibujo (otra corrección:
  mi primera maqueta le ponía el «Estilo y grosor» de la flecha). **Imagen**: Recortar.
  **Ficha** (Adjuntar, Redes, web): Abrir.
- **Nada** al mover, estirar, girar, con el clic derecho, escribiendo en la tabla, con las
  herramientas Grupo e Imagen.
- Añadido por mí y dicho al acabar: escribiendo el texto de una FLECHA sale su barra con la
  letra, el tamaño, el formato y el color (si no, se perdía lo único que el panel daba ahí).

**Lo que se pierde, dicho antes de hacerlo:** cambiar de golpe la letra o la transparencia
entera de varias cosas distintas a la vez; va una por una.

**Estado:** hecho y probado desde aquí (pruebas SP-1…SP-8 de `CLAUDE.md`) y SUBIDO
a `main` el 2026-09-29; pendiente de que lo pruebe él.
