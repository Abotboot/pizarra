/**
 * El NOMBRE de un color, para enseñarlo al pasar el ratón («Rojo claro» en vez
 * de «#ffc6c6»). Pedido por Alejandro el 2026-09-27, como hace Miro.
 *
 * Los de nuestras paletas (formas, estuche, resaltado) tienen su nombre puesto;
 * cualquier otro (un «Otro color…») se nombra por su tono y su luz.
 */

const NOMBRES: Record<string, string> = {
  // relleno de las formas
  "#fff6b6": "Amarillo claro",
  "#f8d3af": "Naranja claro",
  "#ffc6c6": "Rojo claro",
  "#adf0c7": "Verde claro",
  "#c6dcff": "Azul claro",
  "#dcd6ff": "Lila claro",
  "#ffffff": "Blanco",
  "#ffdc4a": "Amarillo",
  "#fe9f4d": "Naranja",
  "#ff6464": "Rojo",
  "#2fb86c": "Verde",
  "#5b8def": "Azul",
  "#8f75ff": "Lila",
  "#e7e7e7": "Gris claro",
  "#1b1b1f": "Negro",
  "#1e1e1e": "Negro",
  "#000000": "Negro",
  // borde y texto (y el rotulador)
  "#8a8a93": "Gris",
  "#e03131": "Rojo",
  "#f76707": "Naranja",
  "#2f9e44": "Verde",
  "#1971c2": "Azul",
  "#7048e8": "Morado",
  // bolígrafo
  "#1d4ed8": "Azul intenso",
  "#d42f2f": "Rojo",
  "#1f8a4c": "Verde oscuro",
  "#6d3fd8": "Morado",
  "#8a5a2b": "Marrón",
  // subrayador
  "#ffe14d": "Amarillo fosforito",
  "#9bf06b": "Verde fosforito",
  "#ff8fd8": "Rosa fosforito",
  "#ffb454": "Naranja fosforito",
  "#7fd6ff": "Azul fosforito",
  "#c2a5ff": "Lila fosforito",
  // las notas (components/notas/catalogo.ts)
  "#fff3a3": "Amarillo",
  "#ffe27a": "Amarillo fuerte",
  "#ffc98f": "Naranja",
  "#ffa99e": "Coral",
  "#ffc7e8": "Rosa",
  "#d8cbff": "Lila",
  "#c4deff": "Azul claro",
  "#9fc9ff": "Azul",
  "#a9ede3": "Turquesa",
  "#b5e8a5": "Verde",
  "#ddf5a8": "Lima",
  "#eeeff3": "Gris",
  // los grupos (components/grupos/catalogo.ts; el blanco ya está)
  "#f1efe8": "Gris arena",
  "#fcebeb": "Rojo muy claro",
  "#faeeda": "Naranja muy claro",
  "#eaf3de": "Verde muy claro",
  "#e1f5ee": "Turquesa muy claro",
  "#e6f1fb": "Azul muy claro",
  "#eeedfe": "Lila muy claro",
  "#fbeaf0": "Rosa muy claro",
  // resaltado del texto
  "#ffec99": "Amarillo",
  "#b2f2bb": "Verde",
  "#a5d8ff": "Azul",
  "#ffc9c9": "Rosa",
};

/** Un color cualquiera, por su tono (rueda de colores) y su luz. */
const nombrePorTono = (hex: string) => {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const luz = (max + min) / 2;
  const d = max - min;
  const saturacion = d === 0 ? 0 : d / (1 - Math.abs(2 * luz - 1));
  if (luz > 0.93) return "Blanco";
  if (luz < 0.12) return "Negro";
  const matiz = luz > 0.72 ? " claro" : luz < 0.3 ? " oscuro" : "";
  if (saturacion < 0.14) return `Gris${matiz}`;
  let tono = 0;
  if (max === r) tono = ((g - b) / d) % 6;
  else if (max === g) tono = (b - r) / d + 2;
  else tono = (r - g) / d + 4;
  const grados = (tono * 60 + 360) % 360;
  const nombre =
    grados < 15
      ? "Rojo"
      : grados < 45
        ? "Naranja"
        : grados < 66
          ? "Amarillo"
          : grados < 165
            ? "Verde"
            : grados < 195
              ? "Turquesa"
              : grados < 250
                ? "Azul"
                : grados < 290
                  ? "Morado"
                  : grados < 335
                    ? "Rosa"
                    : "Rojo";
  return nombre + matiz;
};

/** El nombre de un color `#rrggbb` (o `#rrggbbaa`: la transparencia no cuenta). */
export const nombreColor = (color: string) => {
  if (!/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(color)) return color;
  const base = color.slice(0, 7).toLowerCase();
  return NOMBRES[base] ?? nombrePorTono(base);
};
