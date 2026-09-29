import type { PizarraTipoGrafico } from "@excalidraw/excalidraw";

/**
 * Los tipos de gráfico (Plan 13) con su nombre y su dibujo (hechos aquí, a
 * trazo de 1,5 como los iconos de la barra).
 */
export const TIPOS_GRAFICO: readonly { id: PizarraTipoGrafico; nombre: string; d: string }[] = [
  { id: "barras", nombre: "Barras", d: "M4.5 19.5h15M7.5 16.5v-5M12 16.5V7M16.5 16.5v-8" },
  { id: "barrasH", nombre: "Barras tumbadas", d: "M4.5 4.5v15M7.5 7.5h6M7.5 12h10M7.5 16.5h4" },
  { id: "lineas", nombre: "Líneas", d: "M4.5 19.5h15M5.5 15.5l4-5 4 3 5-7" },
  { id: "circular", nombre: "Circular", d: "M12 4.5a7.5 7.5 0 1 0 7.5 7.5H12z M14 3v7h7a7 7 0 0 0-7-7z" },
  { id: "anillo", nombre: "Anillo", d: "M12 4.5a7.5 7.5 0 1 0 7.5 7.5M12 4.5v4a3.5 3.5 0 1 0 3.5 3.5h4" },
  { id: "progreso", nombre: "Progreso", d: "M4.5 12h15M4.5 12h9M6 9.5h12a2.5 2.5 0 0 1 0 5H6a2.5 2.5 0 0 1 0-5z" },
];

export function IconoGrafico({ tipo }: { tipo: PizarraTipoGrafico }) {
  const d = TIPOS_GRAFICO.find((t) => t.id === tipo)?.d ?? TIPOS_GRAFICO[0].d;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}
