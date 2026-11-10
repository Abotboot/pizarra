/**
 * El tamaño de un texto NUEVO (botón «Texto»): el MISMO con cualquier zoom.
 * Decisión de Alejandro del 2026-10-06 («B»), tras medir su Miro y su Canva: allí
 * el texto nuevo no cambia de tamaño con el zoom (Miro 14, Canva 12 o 34). Antes
 * (opción 3 B del 2026-09-28) se calculaba con el zoom, 24 ÷ zoom.
 *
 * Y desde el 2026-11-10 (punto 13, opción B): sale a 36 de fábrica (antes 24: medido,
 * Alejandro trabaja al 29-47 % de zoom y a 24 se veía de 7-11 px) y, si cambia el
 * tamaño de un texto suelto en su barra, los siguientes salen de ESE tamaño (lo
 * recuerda texto/ultimoTamano.ts, en el navegador), como la Pizarra ya hacía con la
 * letra y la alineación.
 *
 * El número de fábrica es el de la lista que más se acerca (los 12 de Miro): para
 * que la barra enseñe uno de los suyos. 36 está en la lista.
 *
 * PURO (sin imports: se prueba con node, `npm run probar:texto`). Lo usa
 * Excalidraw al nacer un texto suelto (vendor `element/pizarraTexto.ts`) y el
 * texto que se pega de una hoja de cálculo (components/pegar).
 */

/** La letra de fábrica de un texto nuevo, en unidades de la pizarra. */
export const LETRA_NUEVA = 36;

/**
 * El tamaño de la lista más cercano a `base` (36). «Cercano» en proporción, no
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

/**
 * El tamaño de un texto nuevo: el último elegido en un texto suelto (`ultimo`, tal
 * cual: puede ser uno escrito a mano, 30) o, si no hay o no vale, el de fábrica.
 */
export function tamanoDeTextoNuevo(ultimo: number | null | undefined, tamanos: readonly number[]): number {
  if (typeof ultimo === "number" && Number.isFinite(ultimo) && ultimo >= 1 && ultimo <= 999) return ultimo;
  return tamanoTextoNuevo(tamanos);
}
