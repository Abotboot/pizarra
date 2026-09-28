---
name: decision-minimapa
description: Minimapa y «Encajar todo» traídos de AI Studio (2026-09-28) — qué eligió Alejandro (A, junto al zoom), qué decidí yo (recordarlo, esconderlo en zen, dibujo sencillo) y el techo
metadata:
  type: project
---

**Pedido (2026-09-28):** «En AI Studio hay dos funcionalidades en la barra de abajo a la
derecha… mostrar minimapa y encajar todo. Analízalo y dime si sería interesante». Le dije que
sí (Encajar casi gratis; el minimapa, más trabajo) y, sobre maqueta, eligió **A: los dos
botones junto al zoom de la franja** (− % + ▱ ⛶, el orden de AI Studio) y el mapa abajo a la
izquierda. Luego: «1. hazlos 2. A». Hecho en el worktree `adjuntar-button-changes-54d33d`
(puerto 3200) y **subido** a main (`e49b8a6` + `174cf2a`) cuando él lo pidió.

**Mías (dichas al entregar):**
- El minimapa se **recuerda** al recargar (`pizarra-minimapa`), como «Páginas»; en AI Studio no.
- En **modo zen** se esconden el mapa y su botón (como Apuntes y Grupos); «Encajar» se queda.
- Dibujo **sencillo** (formas con su color, textos como raya, imágenes en gris), no la imagen
  exportada de Excalidraw: con 1.855 cosas, exportar paraba la pizarra 0,6 s por cambio; así
  son 2-8 ms. Es lo que hace el de AI Studio (React Flow pinta rectángulos).
- **Pinchar** en el mapa lleva la vista ahí (en AI Studio solo se arrastra); rueda encima = zoom.
- «Encajar todo» = Mayús+1 animado 200 ms, nunca por encima del 100 % (como AI Studio).

**De paso (raíz):** Mayús+1 ya existía y dejaba vacía la mitad de arriba (Excalidraw medía su
barra como si estuviera arriba). Arreglado en vendor (`pizarraMargenes`): al 66 % en vez del
31 %, y lo nuevo que se ponga fijo a la izquierda se marca con `data-pizarra-izquierda`.

**El techo:** el mapa enseña solo la página actual; en el móvil no hay ni mapa ni botones (la
fila 2 está escondida); un panel de herramienta abierto lo tapa mientras está abierto.

**Encontrado probando (pendiente de que decida):** en `npm run dev`, una pestaña VIEJA de la
misma pizarra sube su dibujo al recargarse el código (reproducido: 3 cosas → 0). Detalle en
`docs/auto-blindaje.md`. Relacionado: [[decision-paginas]], [[pestanas-grupo-claude]].
