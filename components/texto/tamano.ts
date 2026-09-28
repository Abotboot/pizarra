/**
 * El tamaño de un texto NUEVO (botón «Texto», 2026-09-28, opción 3 B elegida
 * por Alejandro sobre maqueta): se ve igual de grande en pantalla con
 * cualquier zoom, como las notas y las fichas de Adjuntar. El número se
 * redondea al tamaño más cercano de la lista (los 12 de Miro), para que la
 * barra enseñe uno de los suyos: a zoom 100 % sale 24; a 50 %, 48; a 25 %, 80.
 *
 * PURO (sin imports: se prueba con node, `npm run probar:texto`). Lo usa
 * Excalidraw al nacer un texto suelto (vendor `element/pizarraTexto.ts`).
 */

/** Lo que mide en PANTALLA la letra de un texto nuevo. */
export const LETRA_EN_PANTALLA = 24;

/**
 * El tamaño de la lista más cercano a `enPantalla ÷ zoom`. «Cercano» en
 * proporción, no en píxeles: entre 80 y 144, 110 queda más cerca de 144.
 */
export function tamanoTextoNuevo(
  zoom: number,
  tamanos: readonly number[],
  enPantalla: number = LETRA_EN_PANTALLA,
): number {
  const buscado = enPantalla / (zoom > 0 && Number.isFinite(zoom) ? zoom : 1);
  let mejor = tamanos[0] ?? enPantalla;
  for (const t of tamanos) {
    if (Math.abs(Math.log(t / buscado)) < Math.abs(Math.log(mejor / buscado))) mejor = t;
  }
  return mejor;
}
