---
name: feedback-revisar-incoherencias
description: Antes de entregar algo con varios tipos o botones, revisar la matriz entera (y con un revisor aparte); Alejandro no quiere encontrar él los fallos pequeños
metadata:
  type: feedback
---

Cuando se añade algo a una pieza que tiene varios tipos o varios botones (un gráfico: barras,
líneas, circular, progreso; una tabla: cabecera, casillas elegidas, girada…), **antes de
dárselo a Alejandro** hay que repasar la matriz entera, no solo el caso nuevo:
- cada tipo;
- cada botón y cada ventanita;
- con varias piezas elegidas;
- girada;
- deshacer;
- lo tecleado sin salir de la casilla.

Si el cambio es grande, además, un revisor aparte (un agente) que lea el código buscando
incoherencias antes de entregar.

**Why:** el 2026-09-29 descubrió él mismo, uno tras otro, fallos pequeños en lo que se le
acababa de entregar: las columnas de las líneas en «Progreso», las líneas repetidas… Textual:
«estos son pequeños fallos que estoy descubriendo yo por mi cuenta cuando yo esperaba que al tú
crearme todo esto ya lo tenías previsto». Un revisor aparte encontró 11 más del mismo tipo.

**How to apply:**
- En el informe de «hecho», decir qué casos de la matriz se probaron.
- Lo que no se pudo probar, decirlo.
- Relacionado: [[decision-tabla-nueva]], [[decision-iconos-color]].
