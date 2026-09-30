/**
 * PIZARRA (Plan 17, 2026-09-30): el BORRADOR con los ajustes de su panel (botón
 * «Borrador» de la barra nueva, maqueta A aprobada por Alejandro):
 *
 * - «Entero» (de fábrica, lo de Excalidraw): lo que toca, se borra entero.
 * - «A trozos»: como una goma, solo borra el TROZO de un dibujo a mano por donde
 *   pasa (element/pizarraGoma.ts), del tamaño elegido. Formas, textos e
 *   imágenes no se tocan.
 *
 * Los pone la Pizarra desde fuera (`setPizarraBorrador`, como `setPizarraLaser`)
 * y los lee App.tsx al EMPEZAR cada pasada.
 */
export type PizarraBorrador = {
  modo: "entero" | "trozos";
  /** Ancho de la goma en la PANTALLA, en px (con cualquier zoom). */
  tamano: number;
};

let borrador: PizarraBorrador = { modo: "entero", tamano: 24 };

export const setPizarraBorrador = (cambio: Partial<PizarraBorrador>) => {
  borrador = { ...borrador, ...cambio };
};

export const getPizarraBorrador = (): PizarraBorrador => borrador;
