---
name: decision-nada-a-mano
description: Alejandro no quiere nada «dibujado a mano» ni nada de Excalidraw a la vista. HECHO el 2026-09-30 (sin commit): flechas rectas, sin «Explorar bibliotecas» y el Plan 21 (barra de las piezas en el móvil, opción B; pegar Excel/Sheets → gráfico o tabla de la Pizarra)
metadata:
  type: project
---

**Lo dijo el 2026-09-30:** «lo que esté como hecho a mano y no sea recto no me gusta» y «me
quiero desligar de Excalidraw… no quiero que aparezca nada de Excalidraw».

**Por qué salía a mano:** Excalidraw da a todo lo nuevo `roughness` 1 («artista»); las formas
lo corregían al nacer, las flechas y líneas no (se notaba en la punta).

**HECHO (sin commit, «haz lo que no necesita plan»):**
- Flechas y líneas rectas: vendor `DEFAULT_ELEMENT_PROPS.roughness` 0, `element/pizarraRecto.ts`
  y `restore.ts` (las de antes se enderezan al abrir sin guardar). Prueba FL-9 de `CLAUDE.md`.
- «Explorar bibliotecas» fuera (CSS en `globals.css`) y el texto de la biblioteca vacía cambiado.

**HECHO también (Plan 21, 2026-09-30, sin commit; pruebas MV- y PD- de `CLAUDE.md`).** Decisiones suyas en el plan: ventanitas del móvil como HOJA a todo el ancho (A), los «+» también en el móvil, lo que no encaja en un gráfico → tabla, y PREGUNTAR el tipo de gráfico antes («Elige el gráfico»; el revisor añadió «Como texto» para no perder lo pegado). Lo que era el plan:
1. La barra de encima de las piezas, en el MÓVIL, opción **B** (abajo, en el sitio de la barra
   de herramientas; misma barra que el PC, solo cambia el sitio). Al acabar, quitar el panel de
   Excalidraw del móvil (la paleta de arriba: rayado, «Estilo de trazo», letra de mano).
2. Pegar datos de Excel/Sheets → el gráfico de la Pizarra (opción A), no el de Excalidraw
   (`charts.ts`, rayado y a mano). Sin ver aún en pantalla que ese gráfico aparezca. Falta
   decidir qué pasa con una tabla de muchas columnas (quizá tabla de la Pizarra).

**FUERA por decisión suya:** la letra de mano por defecto de los textos nuevos (Excalifont,
`DEFAULT_FONT_FAMILY`): «solamente te dije de meter lo de las flechas». No volver a meterla sin
que lo pida. Tampoco toca lápices, «Pasar a texto → Como lo escribo» ni las letras a mano de la
lista (las elige él).

**Recomendé** (sin respuesta aún): una revisión de TODO lo que queda de Excalidraw a la vista
(Biblioteca, «Publicar» en su «⋯», el ☰…) antes del plan.

Relacionado: [[decision-sin-panel-excalidraw]], [[decision-barra]]

**Pendiente de él:** probarlo en su teléfono de verdad (teclado, dedo; en iPhone, las hojas con el teclado abierto: posible fallo, avisado por el revisor) y el «Pegar» del clic derecho con datos (no se pudo probar desde aquí). Un aviso del comprobador en 1366 × 657 sin atribuir: la barrita de «Varias cosas» en la esquina de arriba a la izquierda, tapada por la columna del ☰.
