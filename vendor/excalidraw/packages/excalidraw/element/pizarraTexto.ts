// PIZARRA: el tamaño de un texto SUELTO nuevo (botón «Texto» de la barra nueva,
// 2026-09-28). La Pizarra dice cuál es con `setPizarraTamanoTextoNuevo`.
// Desde el 2026-10-06 (decisión de Alejandro, «B», medido en Miro y Canva) es
// SIEMPRE el mismo con cualquier zoom (24): antes se calculaba con el zoom para
// que se viera igual de grande en pantalla (opción 3 B del 2026-09-28). El zoom
// se sigue pasando, pero la Pizarra ya no lo usa. Vale al hacer clic con
// «Texto», con doble clic en vacío y al pegar texto. Los textos de dentro de una
// forma, de una flecha o de una nota, sin cambios. Sin nada puesto (la Pizarra
// no lo usa), como en el Excalidraw original: el último tamaño elegido.

/** Del zoom (1 = 100 %) al tamaño de letra del texto nuevo. */
export type PizarraTamanoTextoNuevo = (zoom: number) => number;

let tamanoNuevo: PizarraTamanoTextoNuevo | null = null;

export const setPizarraTamanoTextoNuevo = (
  calcular: PizarraTamanoTextoNuevo | null,
) => {
  tamanoNuevo = calcular;
};

export const getPizarraTamanoTextoNuevo = () => tamanoNuevo;
