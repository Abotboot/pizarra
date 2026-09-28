/** Del zoom (1 = 100 %) al tamaño de letra del texto nuevo. */
export type PizarraTamanoTextoNuevo = (zoom: number) => number;
export declare const setPizarraTamanoTextoNuevo: (calcular: PizarraTamanoTextoNuevo | null) => void;
export declare const getPizarraTamanoTextoNuevo: () => PizarraTamanoTextoNuevo | null;
