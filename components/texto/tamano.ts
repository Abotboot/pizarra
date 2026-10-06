/**
 * El tamaño de un texto NUEVO (botón «Texto»): el MISMO con cualquier zoom, 24.
 * Decisión de Alejandro del 2026-10-06 («B»), tras medir su Miro y su Canva: allí
 * el texto nuevo no cambia de tamaño con el zoom (Miro 14, Canva 12 o 34). Antes
 * (opción 3 B del 2026-09-28) se calculaba con el zoom, 24 ÷ zoom, para que se
 * viera igual de grande en pantalla: a 50 % salía 48 y a 25 %, 80.
 *
 * El número es el de la lista que más se acerca (los 12 de Miro): para que la
 * barra enseñe uno de los suyos. 24 está en la lista.
 *
 * PURO (sin imports: se prueba con node, `npm run probar:texto`). Lo usa
 * Excalidraw al nacer un texto suelto (vendor `element/pizarraTexto.ts`) y el
 * texto que se pega de una hoja de cálculo (components/pegar).
 */

/** La letra de un texto nuevo, en unidades de la pizarra. */
export const LETRA_NUEVA = 24;

/**
 * El tamaño de la lista más cercano a `base` (24). «Cercano» en proporción, no
 * en píxeles: entre 80 y 144, 110 queda más cerca de 144.
 */
export function tamanoTextoNuevo(
  tamanos: readonly number[],
  base: number = LETRA_NUEVA,
): number {
  let mejor = tamanos[0] ?? base;
  for (const t of tamanos) {
    if (Math.abs(Math.log(t / base)) < Math.abs(Math.log(mejor / base))) mejor = t;
  }
  return mejor;
}
