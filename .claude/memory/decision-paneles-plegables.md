---
name: decision-paneles-plegables
description: 2026-10-06 (Plan 25) — en el ordenador, el panel de Láser, Dibujo y Borrador se pliega al tocar la pizarra y se abre pulsando otra vez su botón; Formas y Flecha no
metadata:
  type: project
---

**Hecho el 2026-10-06 (Plan 25), a petición de Alejandro:** en el ordenador, el panel de **Láser, Dibujo y Borrador**
se pliega (se esconde, sin desmontarse) en cuanto se toca la pizarra, y vuelve pulsando otra vez el botón de la
herramienta. Con el panel abierto, su botón sigue soltando la herramienta, como siempre. Textual: «cuando selecciono
el láser o dibujo, esta ventana se mantiene quieta y me entorpece».

- **Why:** esos tres paneles se quedaban fijos mientras la herramienta seguía puesta y tapaban lo que se dibuja. Formas
  y Flecha no hacen falta: su panel se va solo al poner una pieza (la herramienta vuelve a Selección). Adjuntar,
  Redes sociales y «+» ya se cerraban al tocar la pizarra. Apuntes y el lector de PDF se quedan fijos a propósito.
- **How to apply:** la lista de herramientas está en `PLEGABLES_EN_ORDENADOR` (`components/BarraHerramientas.tsx`); el
  esconder es el `data-plegada` de `app/globals.css`, el mismo del móvil (donde ya existía, incluidas Formas y Flecha).
  Si Alejandro quiere lo mismo para Formas o Flecha con el candado puesto, se añade ahí. Las pruebas son PL-1…PL-4 de CLAUDE.md.
- Arreglo de paso (también en el móvil): al cambiar de herramienta, su panel sale abierto. Antes, Dibujo → Selección → Dibujo
  sin tocar la pizarra en medio lo dejaba plegado.
- Relacionado: [[decision-plan-24]].
