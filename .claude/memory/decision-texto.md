---
name: decision-texto
description: El botón «Texto» (2026-09-28) — qué eligió Alejandro sobre maqueta (1 A clic donde quieras, 2 A la barra de las Formas, 3 B igual de grande en pantalla — CAMBIADO el 2026-10-06 a «siempre 24», ver decision-plan-24), qué hace Miro, qué decidí yo y por qué
metadata:
  type: project
---

**Pedido (2026-09-28):** «hacer contigo la función de texto», coherente con la Pizarra y
parecida a la de Miro, con propuesta visual. Plan aprobado:
`~/.claude/plans/jiggly-tinkering-stroustrup.md`. Hecho en el worktree
`adjuntar-button-changes-54d33d`, guardado en git en `76c72bd` y subido con las páginas (`baea2d3`).

**Qué hace Miro (su ayuda y su animación, 2026-09-28; su tablero no se dejó probar con la
pestaña detrás):** T o el botón, clic donde quieras y a escribir; arrastrar el borde izquierdo o
derecho = ancho fijo; el punto de la esquina = tamaño; letra y tamaño para todo el cuadro;
negrita, cursiva, subrayado por palabras; barra encima con B, alinear, lista, color, resaltado,
letra, tamaño con flechitas, enlace, candado y «⋯». Límite: 6.000 caracteres.

**Elegido por Alejandro sobre maqueta («1 A, 2 A, 3 B»):**
- **1 A — clic donde quieras** (como Miro). Descartadas: B (sale en el centro, como las Notas) y
  C (panel con Título / Subtítulo / Texto normal, como Canva). **Ya lo hacía Excalidraw**, y
  también arrastrar = caja de ancho fijo (más de 36 px en horizontal).
- **2 A — la MISMA barra que las Formas y las Notas** (Letra, Tamaño, Formato, Alinear, Color
  del texto, candado, «⋯»). Descartadas: B (la de Miro, todo suelto: el doble de larga) y C (A
  + «Fondo» detrás del texto: habría que tocar Excalidraw, que no dibuja fondo en los textos).
- **3 B — un texto nuevo se ve igual de grande en pantalla** *(CAMBIADO el 2026-10-06: ahora sale
  SIEMPRE de 24 con cualquier zoom, como Miro y Canva: ver [[decision-plan-24]])* (24 ÷ zoom, redondeado a la lista
  de tamaños), como las notas. Descartada: A (el último tamaño elegido: de lejos, diminuto).

**Después, sobre maqueta (2026-09-28, «B»):** el botón «Insertar enlace» A LA VISTA en la
barra, como Miro (captura suya: lista · eslabón · color), entre Alinear y Color del texto, **en
las tres barras** (textos, formas y notas: son la misma) y FUERA de «Formato» para no repetirlo.
Descartada: A (solo en los textos). Ctrl+K sigue abriéndolo.

**Y el enlace sin atajos (2026-09-28, maqueta, «A»):** él: «¿realmente piensas que todo el
mundo va a recordar los atajos?». Al pasar el ratón por una palabra con enlace sale un
LETRERITO con la dirección y «Abrir» (como Google Docs); un clic en el texto lo sigue eligiendo
y Ctrl+clic sigue abriendo. En táctil, al tocar el enlace de un texto ya elegido. Descartadas: B
(segundo clic abre: no se ve y se abre sin querer) y C («Abrir enlace» en la barra: dos clics y
líos con dos enlaces). **Lección: nada que solo funcione con un atajo; si se pone un atajo, que
haya también un camino a la vista.**

**Decidido por mí (dicho en el plan, lo aprobó sin cambiarlo):**
- Alinear en un texto suelto, sin «Vertical» (no hace nada ahí).
- Con «Texto» elegido, el panel de Excalidraw se esconde: su tamaño ya no mandaría (3 B).
- 3 B vale también para el doble clic en vacío y para pegar texto; NO para el texto de dentro
  de una forma nueva (sigue con el último tamaño elegido: si lo quiere igual, es otro paso).
- La cuenta del tamaño va FUERA (`components/texto/tamano.ts`, con pruebas de node); dentro de
  Excalidraw solo un setter, como el del lápiz del estuche.

**Consecuencias que conviene saber:** la letra y la alineación elegidas en la barra SÍ se
recuerdan para el siguiente texto (como en las Formas); el tamaño, no (manda el zoom). La barra
se desliza un poco al escribir un texto alineado a la izquierda (va centrada sobre él).

Relacionado: [[decision-notas]] (la misma barra), [[referencia-miro]].
