---
name: decision-notas
description: El botón «Notas» (2026-09-27) — qué eligió Alejandro sobre maqueta (panel B, letra que se encoge D, Tab y «+»), qué decidí yo y por qué, qué hacen Miro y Canva, y cómo se coordinó con la otra sesión
metadata:
  type: project
---

**Pedido (2026-09-27):** que «Notas» de la barra nueva ponga notas adhesivas, mirando cómo lo
tienen Miro y Canva y mejorándolo si se puede. Plan aprobado:
`~/.claude/plans/jiggly-tinkering-stroustrup.md`. Hecho en el worktree
`adjuntar-button-changes-54d33d`; **commiteado, juntado con el Plan 7 de la otra sesión y subido
el 2026-09-28** (lo pidió él).

**Lo que hacen los otros (medido en sus tableros y su ayuda, 2026-09-27):** Miro, 16 colores
fijos, letra que se encoge (opcional), «Pila» y un «modo masivo» en otra ventana; Canva, 6
colores y el nombre del autor. Excalidraw no tiene notas.

**Elegido por Alejandro sobre maqueta:**
- Panel **B**: solo los 12 colores. Quitó «Tamaño» y la línea «Clic en la pizarra»: «Nota y a
  escribir». Elegir color = la nota en el centro de la vista, ya escribiendo.
- Texto largo **D**: la nota NO crece nunca, la letra se encoge (y vuelve a crecer al borrar o
  estirar la nota).
- Seguir añadiendo: **las dos** — Tab mientras escribes (otra a la derecha, mismo color) y los
  «+» de los lados (otra unida con flecha).
- El borrador se queda como está (2026-09-27): «si borro algo accidentalmente con el control Z
  lo devuelvo».
- **Tamaño de la letra (2026-09-27, después de probarlas): A + E** sobre maqueta. Preguntó
  «¿desde dónde puedo seleccionar el tamaño del texto?» y dijo «a mí interesar me interesa
  elegirlo». A = el mismo Tamaño que las Formas con «Auto» arriba (de fábrica); E = lo elegido
  es un TOPE: si no cabe, la letra baja lo justo y la nota no cambia. Descartadas: B (4
  tamaños con nombre), C (botones A−/A+), D (barra deslizante) y F (la nota crece). El tamaño
  es para TODO el texto de la nota, no por palabra (como en las Formas).
- Decidido por mí al hacerlo: la letra baja también para **no cortar una palabra por la
  mitad** («Segun-da» a 64 px); solo si una palabra sola no cabe ni con la mínima, se corta.

**Decidido por mí y dicho en el plan (lo aprobó sin cambiarlo):**
- Una nota es un **rectángulo normal de Excalidraw** con `customData.pizarraNota`: mover,
  copiar, deshacer, guardar y exportar salen solos. Fuera de la Pizarra se ve como una caja con
  texto.
- 200 × 200 px en pantalla con el zoom que haya; sin borde, `roughness 0`, esquinas 6 px;
  letra negra (#1b1b1f) y opaca aunque se tenga elegido otro color; margen del 7 %; letra de
  12 % a 2,5 % del lado.
- La flecha de los «+» sale **negra**: la de las Formas copia el color del borde, y una nota
  no tiene (saldría invisible).
- Tras un «+» o Ctrl + flecha, la nota nueva queda **escribiendo** (las Formas no). Se le dijo
  «si la quieres igual que las Formas, dímelo».
- La barra de encima de una nota: Relleno = los 12 colores de las notas; fuera Cambiar forma,
  Borde y Tamaño.

**Por qué por DENTRO de Excalidraw (autorizado al aprobar el plan):** encoger la letra desde
fuera hacía crecer y encoger la nota a cada tecla y ensuciaba el deshacer. La letra que cabe
se busca con la misma medida de Excalidraw (texto con formato incluido) y **sin mirar la letra
que tenía**: así deshacer, rehacer y recargar no la cambian (medido: misma versión al recargar).

**Coordinación:** la otra sesión cambiaba Excalidraw por dentro a la vez en la carpeta
principal (`flowchart.ts`, `App.tsx`, `types.ts`, `BarraForma.tsx`, `Pizarra.tsx`…). Alejandro
dijo «tú sigue por tu lado»: se editó y compiló en el worktree. **Al juntar las ramas:** mezclar
las FUENTES (conflictos pequeños esperables en esos archivos) y compilar Excalidraw UNA vez
encima de las dos; el `dist/` no se mezcla nunca a mano. Después, reiniciar el servidor del
3000 (por el puerto).

**Estado:** probado entero (NT-1…NT-10) en pizarras de pruebas con la pestaña oculta, también
después de juntarlo con el Plan 7; las pizarras, eliminadas para siempre (0 filas, 0 archivos).
Alejandro las probó con su ratón («Lo de la nota me parece guay») y pidió el tamaño.

**Al juntar con el Plan 7 (2026-09-28):** el «+» de la otra sesión ya deja escribiendo en
CUALQUIER forma nueva (`escribirDentro`), así que el de las notas sobraba; la copia del
`customData` de la nota se pasó a su `pizarraNuevoNodo` (flowchart.ts), y su «unir arrastrando»
(`pizarraFlechaEntre`, pizarraUnir.ts) también saca la flecha negra desde algo sin borde.

Relacionado: [[decision-adjuntar]], [[referencia-miro]], [[referencia-canva]], [[project_status]].
