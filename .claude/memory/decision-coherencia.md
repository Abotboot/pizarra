---
name: decision-coherencia
description: Plan 15 (2026-09-29) — que todo lo que hace lo mismo se vea y funcione igual; las 4 decisiones de gusto (todas A) y la regla de reutilizar controles
metadata:
  type: project
---

**Qué pidió Alejandro (2026-09-29):** al ver que el «Tamaño» de la tabla era distinto del de los
textos: «busco coherencia». Una auditoría (ficha 2 de `docs/auditorias.md`) encontró 47
incoherencias, todas por lo mismo: cada pieza nueva (tabla, gráfico, icono) se hizo con sus
propios controles en vez de reutilizar los que ya había.

**Decidido por él («1. A 2. A 3. A 4. A 5. sí»):**
1. El interruptor, la palanca del estuche en todas partes.
2. «Eliminar» en rojo y al final en todos los menús «⋯».
3. «Automático» con su muestra propia: una «A» mitad negra y mitad blanca (en «Color del texto»
   de textos, formas, notas y tabla).
4. Lo que no se puede usar, APAGADO y con su motivo al pasar el ratón (no escondido).
5. Lo demás se unifica a lo que ya existe, en un solo plan con lo pendiente (la letra automática
   del progreso y el «Tamaño» en el gráfico y la tabla).

**La regla que queda (va en `CLAUDE.md`, Convenciones):** un control que ya existe se
reutiliza (`components/comunes/`, `formas/SelectorTamano.tsx`, `formas/Colores.tsx`, las clases
comunes de `globals.css`). Si una pieza lo necesita distinto, se le añade una opción a la común;
si de verdad es otra cosa, el motivo va escrito en su comentario.

**Why:** cada pieza con sus propios controles acaba en cinco casillas, tres interruptores y
Escape de cinco maneras, y él no quiere ser quien descubra esas diferencias
([[feedback-revisar-incoherencias]]).

**How to apply:** antes de hacer un control, buscar el común; antes de entregar una pieza
nueva, repasar las pruebas CO- de `CLAUDE.md`. Lo que NO se unificó, a propósito: el «Auto» de
las notas (tope), los 4 grosores del icono, las paletas cerradas de notas y grupos, el láser sin
«Ya usados», la flecha sin «Sin color» y el icono sin «Sin borde», los 8 botones de rayas de la
tabla, los Apuntes, el grosor del trazo a mano y el «⋯» del grupo (solo Duplicar y Eliminar).

**Techo dicho:** «Automático» en textos, formas y notas pone UNA VEZ la letra que se lee sobre
su relleno (no se queda «enganchado»: si luego cambia el relleno, la letra no cambia sola); en
la tabla sí es un estado (la casilla sin color propio). Con otro tema, dos notas o grupos que
caerían en el mismo color toman otro libre de la paleta.

Relacionado: [[decision-tabla-nueva]], [[decision-iconos-color]], [[decision-piezas-nuevas]].

**2026-09-30 (Plan 20), lo mismo en el PANEL:** el apartado «Plantillas» salió primero con tarjetas
propias (descripción larga y botón negro «Usar esta plantilla») y Alejandro lo paró con una captura
de «Tus pizarras»: «La pestaña de plantillas tiene que ser coherente». Rehecho con la MISMA tarjeta
(miniatura, nombre, una línea y «⋯» con el menú flotante del panel), medida igual que la de Inicio,
y la lista de «Estilo» con el `selector` de «Recientes».
**Cómo aplicarlo:** antes de diseñar una vista nueva del panel (o de la pizarra), buscar la vista
hermana que ya existe y calcarla; lo distinto, solo si hace falta y con su motivo.
