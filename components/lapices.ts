import type { PizarraTipoLapiz } from "@excalidraw/excalidraw";

/**
 * Los 3 lápices del estuche de Dibujo (components/EstucheDibujo.tsx): sus
 * colores, sus 4 grosores y cómo vienen de fábrica. Aparte para que la barra de
 * ENCIMA de un trazo (components/formas/BarraForma.tsx, 2026-09-29) enseñe
 * exactamente los mismos.
 */

export type AjustesLapiz = { color: string; grosor: number; opacidad: number };

export const LAPICES: readonly {
  tipo: PizarraTipoLapiz;
  nombre: string;
  colores: readonly string[];
  grosores: readonly number[];
  inicial: AjustesLapiz;
}[] = [
  {
    tipo: "boligrafo",
    nombre: "Bolígrafo",
    colores: ["#1d4ed8", "#1b1b1f", "#d42f2f", "#1f8a4c", "#6d3fd8", "#8a5a2b"],
    grosores: [2, 4, 6, 10],
    inicial: { color: "#1d4ed8", grosor: 4, opacidad: 100 },
  },
  {
    tipo: "rotulador",
    nombre: "Rotulador",
    colores: ["#1b1b1f", "#e03131", "#f76707", "#2f9e44", "#1971c2", "#7048e8"],
    grosores: [12, 24, 36, 48],
    inicial: { color: "#1b1b1f", grosor: 24, opacidad: 100 },
  },
  {
    tipo: "subrayador",
    nombre: "Subrayador",
    colores: ["#ffe14d", "#9bf06b", "#ff8fd8", "#ffb454", "#7fd6ff", "#c2a5ff"],
    grosores: [20, 36, 48, 64],
    inicial: { color: "#ffe14d", grosor: 36, opacidad: 50 },
  },
];

/** Tamaño de los puntos de los 4 grosores (px), de menor a mayor. */
export const PUNTOS_GROSOR = [5, 8, 11, 15];
