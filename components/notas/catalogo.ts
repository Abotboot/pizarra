import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";

/**
 * Las NOTAS adhesivas (botón «Notas» de la barra nueva; maqueta aprobada por
 * Alejandro el 2026-09-27: panel B, letra que se encoge, Tab y «+»).
 *
 * Una nota es un RECTÁNGULO normal de Excalidraw con `customData.pizarraNota`
 * y su texto dentro: moverla, copiarla, deshacer, guardar y exportar son los de
 * siempre. Lo propio de las notas (que la letra se encoja y la caja no crezca)
 * vive en nuestra copia de Excalidraw: vendor/…/element/pizarraNota.ts.
 */

/** Los 12 colores del panel (los de la maqueta), con su nombre. */
export const COLORES_NOTA: readonly { color: string; nombre: string }[] = [
  { color: "#fff3a3", nombre: "Amarillo" },
  { color: "#ffe27a", nombre: "Amarillo fuerte" },
  { color: "#ffc98f", nombre: "Naranja" },
  { color: "#ffa99e", nombre: "Coral" },
  { color: "#ffc7e8", nombre: "Rosa" },
  { color: "#d8cbff", nombre: "Lila" },
  { color: "#c4deff", nombre: "Azul claro" },
  { color: "#9fc9ff", nombre: "Azul" },
  { color: "#a9ede3", nombre: "Turquesa" },
  { color: "#b5e8a5", nombre: "Verde" },
  { color: "#ddf5a8", nombre: "Lima" },
  { color: "#eeeff3", nombre: "Gris" },
];

/** Lado de una nota nueva, en px de PANTALLA: con cualquier zoom sale igual. */
export const LADO_NOTA = 200;
/** Hueco entre una nota y la siguiente (Tab), en px de pantalla. */
export const HUECO_NOTA = 16;
/** Esquinas un poco redondeadas, en px de pantalla. */
export const ESQUINA_NOTA = 6;
/** El texto de una nota: negro y opaco, pase lo que pase con los de fábrica. */
export const TINTA_NOTA = "#1b1b1f";

/** ¿Es una nota? (un rectángulo con `customData.pizarraNota`) */
export const esNota = (e: ExcalidrawElement | null | undefined) =>
  !!e && e.type === "rectangle" && !e.isDeleted && !!(e.customData as { pizarraNota?: unknown } | undefined)?.pizarraNota;
