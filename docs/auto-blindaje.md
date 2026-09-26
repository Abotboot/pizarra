# 📓 Auto-Blindaje — historial de errores

> **Cuándo leer esto** (regla en `CLAUDE.md`): antes de tocar una zona que ya haya mordido.
> No hace falta leerlo entero: busca las filas de la zona que vas a tocar.
>
> Cada fallo que valga la pena no repetir va aquí. **Una fila por incidente, las nuevas
> arriba.** Las columnas **«Qué se pensaba» vs «Realidad»** son la lección: casi siempre el
> bug no estaba en el código sino en una **creencia falsa** sobre cómo funcionaba algo. Si al
> rellenar una fila las dos columnas dicen lo mismo, o no se ha entendido el fallo, o no
> merecía una fila.
>
> Las lecciones TRANSVERSALES (las que aplican a cualquier tarea) se resumen en `CLAUDE.md`;
> aquí está el caso completo con su diagnóstico y su medición.
>
> **Regla de cierre:** un bug no está cerrado hasta que su fila está escrita. Y una fila sin
> medición (bytes, filas, milisegundos, píxeles) es una anécdota, no una lección.

## Zonas que ya han mordido

- **Gestos del lienzo** (`components/useMoverTablero.ts`, antes `useMoverEnVacio.ts`):
  arrastrar, clic, selección, botón derecho.
- **Guardado** (`components/useGuardado.ts`): cuándo se escribe la copia del navegador.

---

| Fecha | Error | Qué se pensaba | Realidad | Fix |
|---|---|---|---|---|
| 2026-09-26 | Unas pruebas hechas con el guardado BLOQUEADO acabaron guardadas en la base de datos (un rectángulo de prueba en la versión 8) | Que la copia del navegador solo se escribe al DIBUJAR, así que borrándola al final de la prueba no quedaba nada | Se escribía con **cualquier** aviso de Excalidraw mientras hubiera algo sin subir: pasar el ratón, abrir un menú, perder el foco al recargar. Al cerrar la pestaña volvió a escribirse, y al abrir se recuperó y se subió. Medido: la subida salió a los 1.101 ms de cargar la página nueva | La copia solo se reescribe si cambia la huella del DIBUJO (medido: 0 escrituras en 30 movimientos + menú + pérdida de foco), con un intento retrasado para el último trazo y otro al cerrar. **Lección: «bloquear el guardado» no aísla una prueba si hay una red de seguridad que rescata lo pendiente — probar en una pizarra de pruebas** |
| 2026-09-26 | Recién hecho «arrastrar en vacío mueve el tablero», **un clic simple en vacío dejó de deseleccionar** | Que un clic es `pointerdown` + `pointerup`, sin `pointermove` en medio, así que el código del arrastre ni se enteraba | Entre pulsar y soltar llega un `pointermove` **de 0 px**. El hook lo contaba como arrastre y, al soltar, restauraba la selección de antes — deshaciendo el deseleccionar que Excalidraw había hecho al pulsar. Medido con una traza: `updateScene(scrollX,scrollY)` + `updateScene(selectedElementIds…)` en un clic que no movió nada. Y el primer espía **no vio** ese movimiento, porque el propio hook se lo comía con `stopImmediatePropagation` antes de que le llegara | `UMBRAL_ARRASTRE = 4` px: por debajo es un clic y no se toca nada. Verificado: el clic deselecciona (0 seleccionados) y las otras 6 pruebas siguen pasando. **Lección: si algo se decide «al moverse», un clic también se mueve — hace falta umbral** |
