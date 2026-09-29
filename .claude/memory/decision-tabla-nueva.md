---
name: decision-tabla-nueva
description: La tabla rehecha sobre propuesta visual (2026-09-29): barra con Relleno/Borde/Color del texto y Modo datos con interruptor; elegir casillas; «+» y asas ⋮⋮ como Notion. HECHO sin commit
metadata:
  type: project
---

**Pedido por Alejandro el 2026-09-29.** Lo aprobó sobre una propuesta visual («guay» a los
cuatro puntos) y dijo «dale, impleméntalo». **HECHO y SUBIDO a `main`** (pruebas TC-1…TC-11 de
`CLAUDE.md`); falta que lo pruebe él.

Lo que pidió, punto por punto:
1. **Fuera «Escribir»**: hacía lo mismo que el doble clic.
2. **Fuera «Estilo»** (4 estilos hechos, «bastante básicos»). En su lugar, como en una
   forma, «Relleno» (con opacidad), «Borde» (grosor y color) y «Color del texto»:
   - Se ELIGEN casillas: clic, arrastrar, Mayúsculas + clic y Ctrl + clic. Preguntó si se
     podía con el ratón, y sí: arrastrando.
   - Relleno y color de la letra van a las casillas elegidas o, sin ninguna, a toda la tabla.
   - El borde va a toda la tabla, porque dos casillas comparten la raya. Se lo dije antes y
     lo aceptó.
3. **Fuera «Filas y columnas»**: ahora es como Notion, con los «+» de los bordes (clic y
   arrastrar) y el asa ⋮⋮ de cada fila y columna, con su menú.
4. **«Modo datos» se queda, con un interruptor al lado.** La lista que había la llamó
   «bazofia». Ahora, en la cabecera, el tipo de cada columna y una ▾ con su menú (tipo,
   ordenar y filtrar).

Cómo se eligen casillas sin chocar con mover la tabla (dicho y aceptado, como Miro):
- el primer clic elige la tabla;
- con la tabla ya elegida, un clic o un arrastre dentro elige casillas;
- el doble clic sirve para escribir.

**Y después, el mismo día** (sobre propuesta visual, «1 B, 2 sí», y «impleméntalo»):
- **Bordes por casilla, opción B** (los ocho de Google Sheets): todas, fuera, dentro,
  arriba, abajo, izquierda, derecha y «Sin borde», más grosor y color. Van a lo elegido o, sin
  nada elegido, a toda la tabla. Lo pidió porque, con la primera fila elegida, el borde
  cambiaba en toda la tabla.
- **Varias líneas** en el gráfico de líneas, y barras juntas por dato, hasta 5. Cada línea
  es una columna en «Datos», con su nombre y su color, y abajo sale la leyenda.

**Se pierde:** las filas a rayas y el interruptor «La primera fila es la cabecera», que
estaban en «Estilo». Las rayas se pueden imitar con el relleno de cada fila.

Relacionado: [[decision-piezas-nuevas]], [[decision-iconos-color]] (la misma idea de
coherencia: los botones de las formas en todas partes).
