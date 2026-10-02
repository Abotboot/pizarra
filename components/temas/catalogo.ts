/**
 * Los TEMAS DE COLOR (Plan 13: «Tema de colores», en el menú ☰ encima de
 * «Fondo del lienzo»). Un tema cambia los colores de todo el tablero de golpe
 * (components/temas/recolorear.ts) y lo nuevo sale con él.
 *
 * Cada tema da un color a cada PAPEL: el fondo del lienzo, la «superficie» (el
 * blanco de las formas y las tablas), la tinta (textos y bordes), dos grises y
 * seis tonos, en el mismo orden en todos (amarillo, naranja, rojo, verde, azul,
 * lila), cada uno en claro (rellenos y notas), medio (rellenos fuertes) y
 * fuerte (bordes, textos de color, gráficos). Al cambiar de tema, cada color
 * pasa al de su mismo papel en el tema nuevo.
 *
 * El primero, «Pizarra», son los colores de siempre (los de las paletas de la
 * barra de encima: components/formas/BarraForma.tsx).
 *
 * PURO y sin imports: `npm run probar:temas`.
 */

export type Seis = readonly [string, string, string, string, string, string];

export type Tema = {
  id: string;
  nombre: string;
  fondo: string;
  superficie: string;
  tinta: string;
  gris: string;
  grisClaro: string;
  claros: Seis;
  medios: Seis;
  fuertes: Seis;
};

export const TONOS = ["Amarillo", "Naranja", "Rojo", "Verde", "Azul", "Lila"] as const;

export const TEMA_PIZARRA: Tema = {
  id: "pizarra",
  nombre: "Pizarra",
  fondo: "#ffffff",
  superficie: "#ffffff",
  tinta: "#1b1b1f",
  gris: "#8a8a93",
  grisClaro: "#e7e7e7",
  claros: ["#fff6b6", "#f8d3af", "#ffc6c6", "#adf0c7", "#c6dcff", "#dcd6ff"],
  medios: ["#ffdc4a", "#fe9f4d", "#ff6464", "#2fb86c", "#5b8def", "#8f75ff"],
  fuertes: ["#f59f00", "#f76707", "#e03131", "#2f9e44", "#1971c2", "#7048e8"],
};

export const TEMAS: readonly Tema[] = [
  TEMA_PIZARRA,
  {
    id: "pastel",
    nombre: "Pastel",
    fondo: "#fdfbf7",
    superficie: "#ffffff",
    tinta: "#3d3a4b",
    gris: "#9a96a8",
    grisClaro: "#ece9f1",
    claros: ["#fff4cc", "#ffe3cc", "#ffd9de", "#d6f5e3", "#d9ecff", "#ebe1ff"],
    medios: ["#ffe28a", "#ffc49b", "#ffabb6", "#a3e4bf", "#a9d1ff", "#cdb8ff"],
    fuertes: ["#d9a400", "#e0803a", "#d9546a", "#3fa872", "#4a8fd9", "#8a6ad9"],
  },
  {
    id: "oceano",
    nombre: "Océano",
    fondo: "#f5fafc",
    superficie: "#ffffff",
    tinta: "#0b2537",
    gris: "#7c93a3",
    grisClaro: "#e3edf2",
    claros: ["#fff1c1", "#ffe0c7", "#ffd4d1", "#c9f0e6", "#cce6f7", "#d9dcf7"],
    medios: ["#ffd36b", "#ffae7a", "#ff8a80", "#4fd1b5", "#5bb3e8", "#8a93e6"],
    fuertes: ["#c98a00", "#d9622b", "#d64545", "#0f9e82", "#0b6fa8", "#4c56c7"],
  },
  {
    id: "bosque",
    nombre: "Bosque",
    fondo: "#f7f8f3",
    superficie: "#ffffff",
    tinta: "#1f2a1f",
    gris: "#858f82",
    grisClaro: "#e7ebe2",
    claros: ["#f6efc4", "#f3dcc0", "#f2cfc6", "#d3ead0", "#d0e4e6", "#e2dcea"],
    medios: ["#e8d36a", "#e3a869", "#d98c77", "#8dc486", "#7fb3b8", "#a893bf"],
    fuertes: ["#a88d12", "#b86b2a", "#a8473a", "#3f7d3a", "#2f6f75", "#6b4f8a"],
  },
  {
    id: "atardecer",
    nombre: "Atardecer",
    fondo: "#fffaf6",
    superficie: "#ffffff",
    tinta: "#35202a",
    gris: "#a08c94",
    grisClaro: "#f3e8e6",
    claros: ["#ffefc2", "#ffdcc2", "#ffd0d6", "#e3f0c8", "#d6e0f5", "#f1d6ee"],
    medios: ["#ffcc5c", "#ff9f5a", "#ff7a8a", "#b8d98a", "#90aee6", "#e08fd4"],
    fuertes: ["#e09a00", "#f06a1d", "#e0335a", "#6a9a2a", "#4a6fc2", "#b03fa0"],
  },
  {
    id: "corporativo",
    nombre: "Corporativo",
    fondo: "#f6f7f9",
    superficie: "#ffffff",
    tinta: "#14213d",
    gris: "#8793a6",
    grisClaro: "#e6e9ef",
    claros: ["#fdf1cf", "#fde3cf", "#f9d6d8", "#d5eee6", "#d6e2f5", "#e2def3"],
    medios: ["#f7cf60", "#f5a26a", "#ea7d85", "#6cc4a8", "#6a92d9", "#9a8ad6"],
    fuertes: ["#c79a12", "#d9722e", "#c8414e", "#1f8a6d", "#1d4e9e", "#5a48a8"],
  },
  {
    id: "lavanda",
    nombre: "Lavanda",
    fondo: "#faf8fd",
    superficie: "#ffffff",
    tinta: "#2a2340",
    gris: "#968fab",
    grisClaro: "#ece8f4",
    claros: ["#fbf0cd", "#fbe0d2", "#f8d5e2", "#d9efe2", "#d8e2fa", "#e6dcfb"],
    medios: ["#f3d273", "#f2a888", "#ee8fb3", "#8fd1ab", "#8fa9f0", "#b196f2"],
    fuertes: ["#b98f14", "#cf6a3f", "#c9437a", "#2f8f5d", "#3c5fc7", "#7440c9"],
  },
  {
    id: "tierra",
    nombre: "Tierra",
    fondo: "#faf7f2",
    superficie: "#fffdf9",
    tinta: "#2e241c",
    gris: "#9a8f84",
    grisClaro: "#efe8de",
    claros: ["#f7ecc6", "#f5dcc4", "#f1d2c7", "#dce8cc", "#d6e1e4", "#e5dae3"],
    medios: ["#e6c65e", "#e0a066", "#d58468", "#a3bf7c", "#89a9b3", "#b395ad"],
    fuertes: ["#a67f0c", "#b8622a", "#a8442a", "#5e7d34", "#3f6a78", "#7d4f72"],
  },
  // Minimalistas (2026-10-02, pedidos por Alejandro). «Blanco y negro» es SOLO
  // blanco y negro: los claros son blancos y los medios y fuertes, negros, pero
  // con un escalón mínimo (casi invisible) para que cada papel siga siendo
  // distinto: así las paletas no repiten colores, ir y volver de tema no pierde
  // nada y los nombres salen «Blanco 1», «Blanco 2»… (los claros, de 2 en 2: las
  // paletas de 9 grupos necesitan 9 casi-blancos distintos).
  {
    id: "blancoynegro",
    nombre: "Blanco y negro",
    fondo: "#ffffff",
    superficie: "#ffffff",
    tinta: "#000000",
    gris: "#070707",
    grisClaro: "#080808",
    claros: ["#fefefe", "#fcfcfc", "#fafafa", "#f8f8f8", "#f6f6f6", "#f4f4f4"],
    medios: ["#0a0a0a", "#0c0c0c", "#0e0e0e", "#101010", "#121212", "#141414"],
    fuertes: ["#010101", "#020202", "#030303", "#040404", "#050505", "#060606"],
  },
  {
    id: "grises",
    nombre: "Blanco, negro y grises",
    fondo: "#ffffff",
    superficie: "#ffffff",
    tinta: "#111111",
    gris: "#6b6b6b",
    grisClaro: "#d0d0d0",
    claros: ["#f7f7f7", "#efefef", "#e7e7e7", "#dfdfdf", "#d7d7d7", "#cfcfcf"],
    medios: ["#bdbdbd", "#adadad", "#9d9d9d", "#8d8d8d", "#7d7d7d", "#6d6d6d"],
    fuertes: ["#555555", "#4a4a4a", "#3f3f3f", "#343434", "#292929", "#1e1e1e"],
  },
];

export const TEMA_POR_ID = new Map(TEMAS.map((t) => [t.id, t]));

const hex = (c: string) => {
  const v = parseInt(c.slice(1, 7), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255] as const;
};
const aHex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;

/** Mezclar un color con otro: `t` = cuánto del segundo (0 a 1). */
export const mezclar = (a: string, b: string, t: number) => {
  const [r1, g1, b1] = hex(a);
  const [r2, g2, b2] = hex(b);
  return aHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
};

const RE_HEX = /^#[0-9a-f]{6}$/i;

/**
 * «Crear el tuyo»: fondo, tinta y los 6 colores fuertes; lo demás (claros,
 * medios, grises) sale solo, mezclándolos con el blanco.
 */
export const temaPropio = (fondo: string, tinta: string, fuertes: readonly string[]): Tema | null => {
  if (!RE_HEX.test(fondo) || !RE_HEX.test(tinta) || fuertes.length !== 6 || !fuertes.every((c) => RE_HEX.test(c))) {
    return null;
  }
  const seis = (f: (c: string) => string) => fuertes.map(f) as unknown as Seis;
  return {
    id: "propio",
    nombre: "El tuyo",
    fondo,
    superficie: "#ffffff",
    tinta,
    gris: mezclar(tinta, "#ffffff", 0.5),
    grisClaro: mezclar(tinta, "#ffffff", 0.88),
    claros: seis((c) => mezclar(c, "#ffffff", 0.75)),
    medios: seis((c) => mezclar(c, "#ffffff", 0.3)),
    fuertes: seis((c) => c.toLowerCase()),
  };
};

/** ¿Es un tema de verdad (lo que se lee del navegador puede venir roto)? */
export const esTema = (v: unknown): v is Tema => {
  if (!v || typeof v !== "object") return false;
  const t = v as Record<string, unknown>;
  const seis = (x: unknown) => Array.isArray(x) && x.length === 6 && x.every((c) => typeof c === "string" && RE_HEX.test(c));
  return (
    typeof t.id === "string" &&
    typeof t.nombre === "string" &&
    ["fondo", "superficie", "tinta", "gris", "grisClaro"].every((k) => typeof t[k] === "string" && RE_HEX.test(t[k] as string)) &&
    seis(t.claros) &&
    seis(t.medios) &&
    seis(t.fuertes)
  );
};
