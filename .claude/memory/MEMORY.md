# Pizarra — Memory Index

Conocimiento persistente del proyecto. Una línea por entrada: `- [Título](archivo.md) — gancho`.

**Qué va aquí y qué no.** Solo lo REUTILIZABLE: principios, decisiones **con su porqué**,
datos del entorno que costó averiguar. No la crónica de una conversación, ni lo que ya dice
el código, ni lo que ya está en `CLAUDE.md`.

⚠️ **Una PREGUNTA de Alejandro no se anota como decisión.** Solo se registra lo que diga
explícitamente («hazlo», «decidido», «anótalo»). Ante la duda, preguntar antes de guardar.

## Project (estado, decisiones, en curso)
- [Project Status](project_status.md) — 2026-09-28: Plan 8 («Grupo») HECHO y probado desde aquí, SIN commitear; fondo de puntitos (Canva), guías de alineación (Miro) y carpeta del grupo plegado (Plan 9) HECHOS sin commitear, falta que él los pruebe; antes, todo en main y subido (las dos carpetas al día); Plan 7 (unir formas como Miro y Canva: 4 «+», arrastrar para unir, menú, asa abajo, flechas en las formas de dibujo, texto de flecha deslizable) HECHO y subido (7daae45), probado por él el 2026-09-28 («está bien hecho»), juntado con las notas (cb76f57); cuadrado el primero y sin «Redondeado» (598e3f2); «Formas» como Miro (Plan 6) HECHO y subido (de947eb); candado (un clic elige lo bloqueado) y grosor en directo HECHOS; botón «Flecha» como Formas HECHO y subido (5b28760; Línea DENTRO de Flecha, sin su botón); hay un worktree en paralelo (.claude/worktrees/, puerto 3200: esa sesión sube a main ella misma y esta junta después; el dist de Excalidraw se recompila, nunca se junta a mano); recompilar Excalidraw con la página abierta sube un dibujo viejo: parar el servidor ANTES (decidió: sin más arreglo, «modo pruebas»); PENDIENTE que elija A, B o C para que el estuche de Dibujo quepa en un portátil (830 px contra 590); Plan 5 HECHO y subido (1b39a56) (formas perfectas, subrayado inteligente, bolígrafo como antes, estuche que se esconde A PRUEBA) y probado por él; «Pasar a texto» HECHO con Gemini 3.1 Flash-Lite y la clave de ViralFeed (temporal), probado por él, con «Como lo escribo» / «A mi gusto»; EN CURSO barra de herramientas nueva bajo la de Excalidraw (iconos redibujados, en negro), Alejandro la define botón a botón; texto como en Miro (plan 4) HECHO y subido, con copia propia de Excalidraw en vendor/ (actualizar desde npm lo borraría); 2026-09-26: guardado en Supabase HECHO; plan 2 (panel Inicio/Favoritos/Carpetas/Papelera, blanco y negro, también en móvil) HECHO y commiteado (8f8a805), esperando que Alejandro revise el diseño; falso conflicto al recargar, arreglado; sin mano y barra de herramientas vertical a la izquierda como Miro (opción A), hechas; Excalidraw CONGELADO en 0.18.1
- [«Pasar a texto»: IA y clave](decision-pasar-a-texto.md) — Gemini 3.1 Flash-Lite; clave de ViralFeed TEMPORAL (de pago, Nivel 1); 0,00034 $/lectura medidos; cómo cambiarla por la propia sin pegarla en el chat (y reiniciando)
- [Por qué Excalidraw y no las otras](base-excalidraw.md) — sfmap es nativo de macOS (26k líneas Swift, no se convierte); tldraw cuesta 6.000 $/año; la colocación de diagramas ya la resuelven dos paquetes oficiales
- [«Adjuntar» como Poppy](decision-adjuntar.md) — 2026-09-27, subido (028777b): imágenes, vídeos, audios y documentos; panel A y ficha D elegidos sobre maqueta; fichas-imagen y no embebidos (por la miniatura); subida por trozos de 6 MB
- [«Grupo» (Plan 8)](decision-grupo.md) — 2026-09-28, hecho y probado, SIN commitear: el Marco de Excalidraw con color, nombre, plegar, crecer solo y lista junto al zoom; icono B, «Agrupar» encima (1 A), Ctrl+G (3 B), 9 colores (4 A), borrar = todo; clic en hueco elige, arrastrar mueve el tablero
- [«Notas» adhesivas](decision-notas.md) — 2026-09-28, subido y juntado con el Plan 7: panel B (12 colores, nota y a escribir), la letra se encoge (D), Tab y «+», Tamaño con «Auto» como tope (A + E); una nota = rectángulo con `customData.pizarraNota`; hecho por DENTRO de Excalidraw; al juntar ramas, el dist se RECOMPILA, nunca se mezcla a mano

## Feedback (preferencias del usuario y correcciones)
*(Las preferencias generales de Alejandro viven en `Proyectos/CLAUDE.md`, que se hereda
solo. Aquí solo va el feedback que sea ESPECÍFICO de Pizarra.)*
- [Pestañas del grupo de Claude](pestanas-grupo-claude.md) — su pizarra, Miro, Canva («el Canvas») y Poppy viven en el grupo del plugin; NO se cierran sin su permiso

## Reference (dónde encontrar qué)
- [Canva: el botón Dibujo, medido](referencia-canva.md) — su «Sección» (recuadro con título y color que se lleva lo de dentro; como el Marco de Excalidraw); 3 lápices con su color, grosor y transparencia propios; cómo une formas (4 botoncitos al elegirla, asa de girar abajo) (bolígrafo 4, rotulador 24, subrayador 36 al 50 %), qué se puede cambiar después y cómo probar en su editor
- [Miro, el competidor](referencia-miro.md) — su patrón medido (izquierdo selecciona, derecho mueve, rueda = zoom, detecta ratón/trackpad), sus FORMAS medidas (menú, barra encima de la forma botón a botón, «+» de los lados), cómo UNE formas (puntitos solo con la forma elegida, menú al soltar en un hueco) y cómo probar en su cuenta sin romper nada (plan gratis en el límite: no crear tableros; probar en «Project Tasks» y deshacer)
