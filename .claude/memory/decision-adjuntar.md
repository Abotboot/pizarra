---
name: decision-adjuntar
description: El botón «Adjuntar» (2026-09-27) — qué eligió Alejandro sobre maqueta, qué decidí yo y por qué, y qué quedó pendiente de ver con la pestaña a la vista
metadata:
  type: project
---

**Pedido (2026-09-27):** que «Adjuntar» de la barra nueva sirva, como Poppy, para imágenes,
vídeos, audios y documentos. Plan aprobado: `~/.claude/plans/jiggly-tinkering-stroustrup.md`.
Hecho en el worktree `adjuntar-button-changes-54d33d` (rama `claude/adjuntar-button-changes-54d33d`),
**sin commit** (no lo pidió).

**Elegido por Alejandro sobre maqueta:** panel **A** («como el estuche»: 4 filas con icono,
nombre y formatos, y «O suéltalos en la pizarra») y documento **D** (una ficha con la portada,
el nombre y «N páginas»). Antes preguntó si se podía y si «ves útil adjuntar algo más»: le
recomendé PDF y enlaces; eligió lo de Poppy (documentos, audio, vídeo, imagen). Los enlaces
(TikTok, YouTube…) quedaron FUERA: en Poppy van en otro botón.

**Decidido por mí y dicho en el plan (lo aprobó sin cambiarlo):**
- Solo adjuntar, sin IA (ni leer documentos ni transcribir). Otra fase.
- Formatos: solo lo que Chrome reproduce (fuera AVI y MPEG). 500 MB por archivo = el tope de
  Supabase para todo el proyecto (mirado en su panel).
- Las cuatro aparecen **en el centro, seleccionadas**; también la imagen, que antes se colocaba
  con un clic. Se le dijo «si prefieres que la imagen siga colocándose con un clic, dímelo».
- Subida **por trozos de 6 MB** (Node corta a los 5 min lo que no ha llegado entero).
- Las fichas no se recortan ni se voltean.

**Por qué fichas-imagen y no los «embebidos» de Excalidraw:** en la miniatura y al exportar, un
embebido sale como una caja con la dirección escrita y hay que hacer clic para activarlo; una
imagen lo hace todo sola (mover, girar, copiar, deshacer, guardar, exportar).

**Coordinación:** otra sesión de Claude trabajaba a la vez en la carpeta principal (Formas,
Flecha). Se avanzó la rama a `main` (sin commit), los estilos van en su propio archivo
(`components/adjuntar/adjuntar.css`, no en `globals.css`), y el índice de la memoria
(`MEMORY.md`) y `project_status.md` se dejaron sin tocar porque la otra sesión los estaba
cambiando: **añadir aquí su línea cuando se junten las dos ramas.**

**Commiteado y juntado con `main` (`028777b`, 2026-09-27, lo pidió él), sin push.** Probado
entero, también con la pestaña a la vista (A-18): fotograma, vídeo y audio sonando y saltando.
La pizarra de pruebas, eliminada para siempre (0 filas, 0 archivos).

**Pendiente:**
- Que Alejandro lo vea con su ratón y diga si cambia algo (y lo de la imagen en el centro).
  Lo único que no se pudo probar desde aquí: que el vídeo arranque SOLO al pulsar el ▶ con un
  clic de verdad (con uno fabricado, Chrome no deja reproducir con sonido).
- La línea de esta nota en `MEMORY.md` (la otra sesión estaba cambiando ese archivo).

**Aprendido al probar:** no tomar el control de la pantalla para poner delante la ventana de
pruebas; basta con la pestaña (lo dijo él). Cada sesión de Claude tiene su propio grupo de
pestañas en Comet: ver [[pestanas-grupo-claude]].

Relacionado: [[project_status]], [[referencia-miro]].
