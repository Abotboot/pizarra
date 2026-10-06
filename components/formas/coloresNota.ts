/**
 * Los 12 COLORES DE NOTA (los de la maqueta de las notas del 2026-09-27). Desde
 * el Plan 17 (2026-09-30) ya no hay botón «Notas»: una forma cualquiera hace de
 * nota (su letra se encoge: vendor/…/element/pizarraAjuste.ts). Plan 27: ya NO
 * salen en el «Relleno» (la fila «Colores de nota» se quitó: no hay notas); se
 * quedan para el MCP (su pieza `nota`), el Estilo (components/temas/recolorear.ts
 * recolorea las formas ya pintadas con ellos) y los nombres de color.
 */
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

/** Las esquinas de una «nota» del MCP, en px de pantalla (a 200 de lado). */
export const ESQUINA_NOTA = 6;
/** El negro de la Pizarra (el texto de las notas de antes). */
export const TINTA_NOTA = "#1b1b1f";
