/**
 * Plan 19 (plantillas): los ESTILOS, aparte de las estructuras. Cualquier
 * plantilla con cualquier estilo. Solo datos (sin imports): lo leen el motor,
 * la pestaña y, en la tanda 2, los estilos propios del cliente.
 *
 * - «nico»: el de su guía de estilo (base.md del kit MIRO NICO) y sus 5
 *   tableros: fondo #F4F4F4, cajas blancas con borde #bdbdbd de 1,5, lo que
 *   duele en rojo, etiquetas amarillas RECTAS y el remate rosa en RECTÁNGULO
 *   (elegido por Alejandro sobre dibujo, 1 A y 2 A, 2026-09-30), Archivo Black
 *   para los titulares y Archivo para el cuerpo.
 * - «pizarra»: el sobrio de la Pizarra (blanco, Inter, #1b1b1f y azul).
 */

export type Estilo = {
  id: string;
  nombre: string;
  /** el fondo de la página (se pone si la página está vacía) */
  fondo: string;
  tinta: string;
  /** el texto de ayuda (un kicker, un subtítulo de carril) */
  gris: string;
  /** las rayas de separar secciones */
  raya: string;
  letras: { titulo: string; cuerpo: string; codigo: string };
  /** «Archivo Black» no tiene negrita: el titular va sin ella */
  tituloConNegrita: boolean;
  tamanos: {
    titulo: number;
    subtitulo: number;
    palabra: number;
    panel: number;
    remate: number;
    cuerpo: number;
    fuerte: number;
    detalle: number;
    etiqueta: number;
    cifra: number;
    gigante: number;
  };
  caja: { relleno: string; borde: string; grosor: number; margen: number; esquinas: boolean };
  destacada: { relleno: string; borde: string };
  etiqueta: { relleno: string; texto: string };
  remate: { relleno: string; texto: string };
  cifra: { relleno: string; texto: string; etiqueta: string };
  acento: string;
  /** el marco de una captura, de un panel y de la tarjeta de cierre */
  marco: string;
  /** la caja apagada (la cabecera del «antes», un día vacío) */
  apagada: { relleno: string; borde: string; texto: string };
  conector: { contexto: string; principal: string };
  /** los colores de las fases, las ramas… (se repiten) */
  colores: string[];
  /** los de un gráfico pequeño */
  grafico: string[];
  /** ninguna letra por debajo de esto (el repaso lo mira) */
  minLegible: number;
  hueco: { item: number; bloque: number; columna: number; seccion: number };
  /** el ancho de todo el tablero (sin su margen) */
  ancho: number;
};

export const ESTILO_NICO: Estilo = {
  id: "nico",
  nombre: "Nico",
  fondo: "#f4f4f4",
  tinta: "#0c0c0c",
  gris: "#666666",
  raya: "#c9c9c9",
  letras: { titulo: "Archivo Black", cuerpo: "Archivo", codigo: "Courier Prime" },
  tituloConNegrita: false,
  tamanos: {
    titulo: 104,
    subtitulo: 50,
    palabra: 110,
    panel: 30,
    remate: 30,
    cuerpo: 15,
    fuerte: 20,
    detalle: 13,
    etiqueta: 14,
    cifra: 26,
    gigante: 120,
  },
  caja: { relleno: "#ffffff", borde: "#bdbdbd", grosor: 1.5, margen: 11, esquinas: false },
  destacada: { relleno: "#fdefef", borde: "#f05a5a" },
  etiqueta: { relleno: "#ffe95c", texto: "#0c0c0c" },
  remate: { relleno: "#f5bec0", texto: "#0c0c0c" },
  cifra: { relleno: "#0c0c0c", texto: "#ffffff", etiqueta: "#9a9a9a" },
  acento: "#e03a2f",
  marco: "#f05a5a",
  apagada: { relleno: "#ededed", borde: "#bdbdbd", texto: "#666666" },
  conector: { contexto: "#9a9a9a", principal: "#0c0c0c" },
  colores: ["#9bc7e4", "#a8dcc0", "#f5bec0", "#d97757", "#ffe95c", "#c9c9c9"],
  grafico: ["#c9c9c9", "#0c0c0c", "#e03a2f"],
  minLegible: 12,
  hueco: { item: 10, bloque: 16, columna: 40, seccion: 64 },
  ancho: 3460,
};

export const ESTILO_PIZARRA: Estilo = {
  id: "pizarra",
  nombre: "Pizarra",
  fondo: "#ffffff",
  tinta: "#1b1b1f",
  gris: "#6b6b75",
  raya: "#ced4da",
  letras: { titulo: "Inter", cuerpo: "Inter", codigo: "IBM Plex Mono" },
  tituloConNegrita: true,
  tamanos: {
    titulo: 72,
    subtitulo: 36,
    palabra: 88,
    panel: 28,
    remate: 26,
    cuerpo: 16,
    fuerte: 20,
    detalle: 14,
    etiqueta: 14,
    cifra: 28,
    gigante: 96,
  },
  caja: { relleno: "#ffffff", borde: "#ced4da", grosor: 1.5, margen: 12, esquinas: true },
  destacada: { relleno: "#e7f5ff", borde: "#1971c2" },
  etiqueta: { relleno: "#fff3bf", texto: "#1b1b1f" },
  remate: { relleno: "#d0ebff", texto: "#1b1b1f" },
  cifra: { relleno: "#1b1b1f", texto: "#ffffff", etiqueta: "#adb5bd" },
  acento: "#1971c2",
  marco: "#74c0fc",
  apagada: { relleno: "#f1f3f5", borde: "#ced4da", texto: "#6b6b75" },
  conector: { contexto: "#868e96", principal: "#1b1b1f" },
  colores: ["#a5d8ff", "#b2f2bb", "#ffd8a8", "#d0bfff", "#fcc2d7", "#99e9f2"],
  grafico: ["#adb5bd", "#1b1b1f", "#1971c2"],
  minLegible: 12,
  hueco: { item: 10, bloque: 16, columna: 40, seccion: 64 },
  ancho: 3460,
};

export const ESTILOS: Readonly<Record<string, Estilo>> = { nico: ESTILO_NICO, pizarra: ESTILO_PIZARRA };

/** El estilo por su id (si no existe, el de la Pizarra). */
export const estiloDe = (id: string | undefined): Estilo => (id && ESTILOS[id]) || ESTILO_PIZARRA;
