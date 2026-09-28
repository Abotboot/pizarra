// PIZARRA: el tamaño de un texto SUELTO nuevo (botón «Texto» de la barra nueva,
// 2026-09-28, opción 3 B elegida por Alejandro sobre maqueta). La Pizarra dice
// cómo calcularlo con el zoom (`setPizarraTamanoTextoNuevo`), para que se vea
// igual de grande en pantalla con cualquier zoom. Vale al hacer clic con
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
