---
name: feedback-zoom-simetrico
description: Al hacer zoom, TODO lo del tablero se encoge y crece por igual (como Miro y Canva); solo los botones y barras se quedan de su tamaño. Y nada de frases de ayuda en la pizarra
metadata:
  type: feedback
---

Al alejar o acercar, todo lo que está EN el tablero (formas, textos, nombres de grupo, etiquetas…)
tiene que encogerse y crecer por igual con el zoom. Nada del tablero puede quedarse del mismo tamaño
en pantalla. Lo único que no se encoge son los mandos: la barra de herramientas, la barra de encima de
lo elegido, los «+», el zoom. Y fuera las frases de ayuda de Excalidraw en la pizarra («Para mover el
lienzo…»): «No tienen que aparecer estas frases».

**Why:** el 2026-09-30, con su pizarra de los péptidos alejada, los nombres de los grupos (14 px fijos
en pantalla) se montaban unos encima de otros. Textual: «que cuando aleje o acerque, que todo se
empequeñezca o agrande de manera simétrica y por igual… que sea igual como en Miro y en Canva».

**How to apply:** algo nuevo que se pinte en HTML encima del lienzo y sea del tablero (una etiqueta, un
letrero de una pieza) se escala con el zoom (`transform: scale(zoom)`, como `renderFrameNames` en
vendor App.tsx). Si algo tiene que leerse SIEMPRE, que sea un botón o un panel, no una etiqueta fija
en el tablero. Ninguna frase de ayuda permanente en el lienzo. Relacionado: [[decision-grupo]],
[[referencia-miro]].
