/**
 * PIZARRA (Plan 13): la TABLA de «Más elementos» (la de Canva, para enseñar,
 * con el interruptor «Modo datos» de Miro: columnas con tipo, ordenar y
 * filtrar).
 *
 * Una tabla es un rectángulo con `customData.pizarraTabla`: sus casillas, los
 * PESOS de sus columnas y filas (lo que ocupa cada una de la caja: al estirar
 * la tabla, todas crecen igual) y su estilo. Aquí, de eso a trazos dentro de
 * la caja (element/pizarraDibujo.ts); el pintado los pasa al lienzo y al SVG.
 *
 * - El texto de cada casilla se parte en líneas; lo que no cabe se CORTA al
 *   dibujar (con «…»). Dibujar nunca cambia la tabla: la hace crecer el
 *   editor al terminar de escribir (`pizarraTablaAltosNecesarios`).
 * - En «Modo datos», una columna de tipo «estado» sale como etiquetas de
 *   color; una de «número», a la derecha; y las filas que no cuadran con el
 *   filtro, APAGADAS (la tabla no cambia de tamaño).
 *
 * PURO: de pizarraDibujo.ts solo TIPOS (`npm run probar:tabla`).
 */

import type { PizarraLetra, PizarraTrazo } from "./pizarraDibujo";
import {
  PIZARRA_MIN_SOBRE_TEXTO,
  pizarraAjustarTramos,
  pizarraAplicarTramo,
  pizarraLetrasDe,
  pizarraQuitarTramo,
  pizarraSinEspaciosEnLasPuntas,
  pizarraTramoDeRaya,
  pizarraTramosEnTexto,
  pizarraTramosValidos,
  type PizarraLineaTramos,
  type PizarraTramo,
} from "./pizarraTramos";

export type PizarraAlinear = "left" | "center" | "right";

/** Un lado de una casilla. */
export type PizarraLado = "arriba" | "abajo" | "izquierda" | "derecha";
/** Una raya: su color y su grosor (0 = sin raya). */
export type PizarraRaya = { color: string; grosor: number };

export type PizarraCelda = {
  texto: string;
  negrita?: boolean;
  cursiva?: boolean;
  /** PIZARRA (2026-09-29): el «Formato» de la barra entero, como en un texto */
  subrayado?: boolean;
  tachado?: boolean;
  color?: string;
  relleno?: string;
  alinear?: PizarraAlinear;
  /**
   * PIZARRA (2026-09-29, opción B de Alejandro: los bordes de Google Sheets):
   * las rayas propias de esta casilla. Un lado sin nada lleva la de la tabla
   * (`estilo.borde` y `estilo.grosor`). Dos casillas vecinas comparten su raya:
   * quien la cambia pone las dos; si difieren, gana la más gruesa.
   */
  bordes?: Partial<Record<PizarraLado, PizarraRaya>>;
  /**
   * PIZARRA (Plan 23): lo que el SUBRAYADOR resaltó de esta casilla, en unidades
   * de su texto. Se guardan sobre el texto que había al resaltar
   * (`resaltadoTexto`) y al DIBUJAR se recolocan sobre el de ahora
   * (`pizarraResaltadosDeCelda`): así sigue bien aunque el texto se cambie
   * desde donde sea (el editor, el MCP, pegar datos) y al ordenar las filas va
   * con su casilla. Cada cambio que se guarda lo vuelve a poner al día
   * (`pizarraTablaRebasada`).
   */
  resaltados?: PizarraTramo[];
  resaltadoTexto?: string;
  /**
   * PIZARRA (2026-11-10, punto 5 B): el tamaño de la letra de ESTA casilla, en
   * px de la pizarra. Sin él, el de la tabla (`tam`).
   */
  tam?: number;
  /**
   * PIZARRA (2026-11-10, punto 5 B): el formato POR PALABRA, como en un texto:
   * el texto de la casilla en trozos, cada uno con sus marcas. Unidos dan
   * EXACTAMENTE `texto` (que sigue siendo el texto plano: lo usan ordenar y
   * filtrar, pegar, el MCP y el subrayador). Si alguien cambia `texto` sin
   * tocar esto, ya no casa y se ignora (se dibuja como texto llano, con las
   * marcas de la casilla entera). Las marcas de la casilla (negrita, color…)
   * valen para todo su texto; las de un trozo se suman (y su color manda).
   */
  rico?: PizarraTrozoCelda[];
};

/**
 * PIZARRA (2026-11-10, punto 5 B): un trozo de una casilla con su formato. La
 * misma forma que un trozo del texto con formato de la pizarra (`RichTextRun`
 * de element/types.ts), con las marcas que admite una casilla. Un salto de
 * línea va dentro del texto (`\n`).
 */
export type PizarraTrozoCelda = {
  text: string;
  bold?: true;
  italic?: true;
  underline?: true;
  strike?: true;
  color?: string;
  /** el tamaño de estas palabras, como proporción del de la casilla (como `size` en los textos) */
  size?: number;
};

/** Las marcas que se encienden o apagan de un trozo, y su nombre en la casilla entera. */
export const PIZARRA_MARCAS_TROZO = {
  bold: "negrita",
  italic: "cursiva",
  underline: "subrayado",
  strike: "tachado",
} as const;
export type PizarraMarcaTrozo = keyof typeof PIZARRA_MARCAS_TROZO;

const LADOS: readonly PizarraLado[] = ["arriba", "abajo", "izquierda", "derecha"];

export const PIZARRA_TIPOS_COLUMNA = ["texto", "numero", "estado", "fecha"] as const;
export type PizarraTipoColumna = (typeof PIZARRA_TIPOS_COLUMNA)[number];

export type PizarraDatosTabla = {
  /** el tipo de cada columna */
  tipos: PizarraTipoColumna[];
  /** por qué columna está ordenada (lo reordena la Pizarra: components/tabla/datos.ts) */
  orden?: { columna: number; ascendente: boolean };
  /** lo escrito en el filtro de cada columna */
  filtros?: Record<string, string>;
  /** las filas (del cuerpo, contando la cabecera) que no cuadran con el filtro */
  apagadas?: number[];
};

export type PizarraEstiloTabla = {
  cabecera: boolean;
  colorCabecera: string;
  /** filas alternas un poco más oscuras */
  rayas: boolean;
  borde: string;
  /** PIZARRA (2026-09-29): el grosor de las rayas, en px de la pizarra (1, si no se dice) */
  grosor?: number;
};

export type PizarraTabla = {
  columnas: number[];
  filas: number[];
  /** [fila][columna] */
  celdas: PizarraCelda[][];
  estilo: PizarraEstiloTabla;
  /** la letra de las casillas, en px de la pizarra */
  tam: number;
  /**
   * PIZARRA (2026-09-29, auditoría de coherencia): la LETRA de toda la tabla (el
   * número de familia; Inter, si no se dice: pizarraPiezas.ts). La elige su
   * barra, con la misma lista que los textos.
   */
  letra?: number;
  datos?: PizarraDatosTabla;
};

export const PIZARRA_TABLA_MAX = 30;
const RE_COLOR = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;
const ALINEAR: readonly PizarraAlinear[] = ["left", "center", "right"];
const RAYA = "#f1f3f5";
/** El interlineado de las casillas. */
export const PIZARRA_TABLA_INTERLINEADO = 1.3;

export const PIZARRA_ESTILO_TABLA: PizarraEstiloTabla = {
  cabecera: true,
  colorCabecera: "#1b1b1f",
  rayas: false,
  borde: "#ced4da",
};

const color = (v: unknown) =>
  typeof v === "string" && RE_COLOR.test(v) ? v : undefined;
/** Las rayas propias de una casilla que llegan (comprobadas), o nada. */
const rayasDe = (v: any): { bordes?: Partial<Record<PizarraLado, PizarraRaya>> } => {
  if (!v || typeof v !== "object") {
    return {};
  }
  const bordes: Partial<Record<PizarraLado, PizarraRaya>> = {};
  for (const lado of LADOS) {
    const r = v[lado];
    const c = color(r?.color);
    if (c && typeof r.grosor === "number" && r.grosor >= 0 && r.grosor <= 20) {
      bordes[lado] = { color: c, grosor: r.grosor };
    }
  }
  return Object.keys(bordes).length ? { bordes } : {};
};
/** Un tamaño de letra que vale (de 1 a 999, los del «Tamaño» de los textos), o nada. */
const tamValido = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 1 && v <= 999 ? v : undefined);
/** La proporción de un trozo (de 0,05 a 20, con 4 decimales; el 1 no se guarda), o nada. */
const proporcion = (v: unknown) => {
  if (typeof v !== "number" || !Number.isFinite(v)) return undefined;
  const p = Math.round(v * 10000) / 10000;
  return p >= 0.05 && p <= 20 && p !== 1 ? p : undefined;
};

/** Las marcas de un trozo, limpias (sin `text`). */
const marcasDe = (v: any): Omit<PizarraTrozoCelda, "text"> => ({
  ...(v?.bold === true ? { bold: true as const } : {}),
  ...(v?.italic === true ? { italic: true as const } : {}),
  ...(v?.underline === true ? { underline: true as const } : {}),
  ...(v?.strike === true ? { strike: true as const } : {}),
  ...(color(v?.color) ? { color: v.color as string } : {}),
  ...(proporcion(v?.size) ? { size: proporcion(v?.size) } : {}),
});
const mismasMarcas = (a: Omit<PizarraTrozoCelda, "text">, b: Omit<PizarraTrozoCelda, "text">) =>
  a.bold === b.bold &&
  a.italic === b.italic &&
  a.underline === b.underline &&
  a.strike === b.strike &&
  a.color === b.color &&
  a.size === b.size;

/**
 * Los trozos de una casilla, limpios: sin trozos vacíos, los seguidos con las
 * mismas marcas en uno, y solo si unidos dan `texto` y alguno lleva algo (si
 * no, `undefined`: la casilla es texto llano).
 */
export const pizarraTrozosLimpios = (v: unknown, texto: string): PizarraTrozoCelda[] | undefined => {
  if (!Array.isArray(v) || !texto) return undefined;
  const salida: PizarraTrozoCelda[] = [];
  for (const crudo of v) {
    if (typeof crudo?.text !== "string" || !crudo.text) continue;
    const marcas = marcasDe(crudo);
    const ultimo = salida[salida.length - 1];
    if (ultimo && mismasMarcas(ultimo, marcas)) {
      ultimo.text += crudo.text;
    } else {
      salida.push({ text: crudo.text, ...marcas });
    }
  }
  if (salida.map((t) => t.text).join("") !== texto) return undefined;
  return salida.some((t) => Object.keys(t).length > 1) ? salida : undefined;
};

/** Las claves que conoce una casilla (las demás se conservan tal cual: Golden Rule #3). */
const CLAVES_CELDA = new Set([
  "texto",
  "negrita",
  "cursiva",
  "subrayado",
  "tachado",
  "color",
  "relleno",
  "alinear",
  "bordes",
  "resaltados",
  "resaltadoTexto",
  "tam",
  "rico",
]);
const CLAVES_TABLA = new Set(["columnas", "filas", "celdas", "estilo", "tam", "letra", "datos"]);
/** Lo que trae un objeto que esta versión no conoce (para no borrarlo al guardar). */
const desconocidas = (v: unknown, conocidas: ReadonlySet<string>): Record<string, unknown> => {
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  const fuera: Record<string, unknown> = {};
  for (const [k, valor] of Object.entries(v)) {
    if (!conocidas.has(k)) fuera[k] = valor;
  }
  return fuera;
};

const pesos = (v: unknown, n: number) => {
  const lista = Array.isArray(v) ? v.slice(0, PIZARRA_TABLA_MAX) : [];
  const limpios = lista.map((p) => (typeof p === "number" && Number.isFinite(p) && p > 0 ? p : 1));
  while (limpios.length < n) {
    limpios.push(1);
  }
  return limpios;
};

/** La tabla de un elemento (comprobada: sin casillas de más ni de menos), o `null`. */
export const pizarraTablaDe = (
  elemento:
    | { type: string; customData?: Record<string, any> | null }
    | null
    | undefined,
): PizarraTabla | null => {
  const t = elemento?.type === "rectangle" ? elemento.customData?.pizarraTabla : null;
  if (!t || typeof t !== "object" || !Array.isArray(t.celdas)) {
    return null;
  }
  const filasCrudas: unknown[] = t.celdas.slice(0, PIZARRA_TABLA_MAX);
  const nFilas = Math.max(1, filasCrudas.length);
  // tantas columnas como pesos; sin pesos, las de la fila más larga
  const nColumnas = Math.max(
    1,
    Math.min(
      PIZARRA_TABLA_MAX,
      Array.isArray(t.columnas) && t.columnas.length
        ? t.columnas.length
        : Math.max(1, ...filasCrudas.map((f) => (Array.isArray(f) ? f.length : 0))),
    ),
  );
  const celdas: PizarraCelda[][] = [];
  for (let f = 0; f < nFilas; f++) {
    const cruda = Array.isArray(filasCrudas[f]) ? (filasCrudas[f] as any[]) : [];
    const fila: PizarraCelda[] = [];
    for (let c = 0; c < nColumnas; c++) {
      const d = cruda[c];
      const textoCelda: string = typeof d?.texto === "string" ? d.texto.slice(0, 2000) : "";
      // lo resaltado, sobre el texto en que se resaltó (que puede no ser ya el de ahora)
      const textoBase: string = typeof d?.resaltadoTexto === "string" ? d.resaltadoTexto.slice(0, 2000) : textoCelda;
      const tramos = pizarraTramosValidos(d?.resaltados, textoBase.length);
      const tamCelda = tamValido(d?.tam);
      const rico = pizarraTrozosLimpios(d?.rico, textoCelda);
      fila.push({
        // lo que esta versión no conoce, tal cual (Golden Rule #3)
        ...desconocidas(d, CLAVES_CELDA),
        texto: textoCelda,
        ...(d?.negrita === true ? { negrita: true } : {}),
        ...(d?.cursiva === true ? { cursiva: true } : {}),
        ...(d?.subrayado === true ? { subrayado: true } : {}),
        ...(d?.tachado === true ? { tachado: true } : {}),
        ...(color(d?.color) ? { color: d.color } : {}),
        ...(color(d?.relleno) ? { relleno: d.relleno } : {}),
        ...(ALINEAR.includes(d?.alinear) ? { alinear: d.alinear } : {}),
        ...rayasDe(d?.bordes),
        // SIEMPRE con el texto sobre el que se resaltó: quien cambia solo el `texto`
        // (el editor, el MCP, pegar) deja ese dato como estaba y el dibujo recoloca
        ...(tramos.length ? { resaltados: tramos, resaltadoTexto: textoBase } : {}),
        // PIZARRA (2026-11-10, punto 5 B): tamaño y formato por palabra
        ...(tamCelda !== undefined ? { tam: tamCelda } : {}),
        ...(rico ? { rico } : {}),
      });
    }
    celdas.push(fila);
  }
  const e = t.estilo ?? {};
  const tipos = Array.isArray(t.datos?.tipos)
    ? Array.from({ length: nColumnas }, (_, i) =>
        PIZARRA_TIPOS_COLUMNA.includes(t.datos.tipos[i]) ? t.datos.tipos[i] : "texto",
      )
    : null;
  return {
    ...desconocidas(t, CLAVES_TABLA),
    columnas: pesos(t.columnas, nColumnas).slice(0, nColumnas),
    filas: pesos(t.filas, nFilas).slice(0, nFilas),
    celdas,
    estilo: {
      cabecera: e.cabecera !== false,
      colorCabecera: color(e.colorCabecera) ?? PIZARRA_ESTILO_TABLA.colorCabecera,
      rayas: e.rayas === true,
      borde: color(e.borde) ?? PIZARRA_ESTILO_TABLA.borde,
      ...(typeof e.grosor === "number" && e.grosor > 0 && e.grosor <= 20 ? { grosor: e.grosor } : {}),
    },
    // de 1 a 999, los del «Tamaño» de los textos (antes, de 4 a 200)
    tam: typeof t.tam === "number" && t.tam >= 1 && t.tam <= 999 ? t.tam : 16,
    ...(typeof t.letra === "number" && Number.isInteger(t.letra) ? { letra: t.letra } : {}),
    ...(tipos
      ? {
          datos: {
            tipos,
            ...(t.datos.orden && Number.isInteger(t.datos.orden.columna)
              ? { orden: { columna: t.datos.orden.columna, ascendente: t.datos.orden.ascendente !== false } }
              : {}),
            ...(t.datos.filtros && typeof t.datos.filtros === "object" ? { filtros: t.datos.filtros } : {}),
            ...(Array.isArray(t.datos.apagadas)
              ? { apagadas: t.datos.apagadas.filter((n: unknown) => Number.isInteger(n)) }
              : {}),
          },
        }
      : {}),
  };
};

/** Dónde empieza cada columna y cada fila (y donde acaba la última), por sus pesos. */
export const pizarraTablaMedidas = (
  tabla: Pick<PizarraTabla, "columnas" | "filas">,
  ancho: number,
  alto: number,
) => {
  const bordes = (lista: readonly number[], total: number) => {
    const suma = lista.reduce((a, b) => a + b, 0) || 1;
    const salida = [0];
    let acumulado = 0;
    for (const p of lista) {
      acumulado += p;
      salida.push((acumulado / suma) * total);
    }
    return salida;
  };
  return { xs: bordes(tabla.columnas, ancho), ys: bordes(tabla.filas, alto) };
};

/**
 * La raya que se ve en un borde de la rejilla. `h`: la de ARRIBA de la fila
 * `f` (f = número de filas: la de abajo del todo) en la columna `c`; `v`: la
 * de la IZQUIERDA de la columna `c` (c = número de columnas: la de la derecha
 * del todo) en la fila `f`. Si las dos casillas de un borde dicen cosas
 * distintas, gana la más gruesa (y, a igual grosor, la de abajo o la de la
 * derecha); si ninguna dice nada, la de la tabla.
 */
export const pizarraTablaRaya = (
  tabla: Pick<PizarraTabla, "celdas" | "estilo">,
  que: "h" | "v",
  f: number,
  c: number,
): PizarraRaya => {
  const antes =
    que === "h" ? tabla.celdas[f - 1]?.[c]?.bordes?.abajo : tabla.celdas[f]?.[c - 1]?.bordes?.derecha;
  const despues =
    que === "h" ? tabla.celdas[f]?.[c]?.bordes?.arriba : tabla.celdas[f]?.[c]?.bordes?.izquierda;
  if (antes && despues) {
    return antes.grosor > despues.grosor ? antes : despues;
  }
  return antes ?? despues ?? { color: tabla.estilo.borde, grosor: tabla.estilo.grosor ?? 1 };
};

/** ¿Tiene alguna casilla rayas propias? */
const conRayasPropias = (tabla: Pick<PizarraTabla, "celdas">) =>
  tabla.celdas.some((fila) => fila.some((c) => !!c.bordes));

/** El relleno de las casillas: la mitad de la letra. */
export const pizarraTablaRelleno = (tam: number) => tam * 0.5;

/** Las líneas de un texto en un ancho (por palabras; una palabra enorme, por letras). */
export const pizarraPartir = (
  texto: string,
  ancho: number,
  medir: (t: string) => number,
): string[] => {
  const lineas: string[] = [];
  for (const parrafo of texto.split("\n")) {
    const palabras = parrafo.split(/(\s+)/).filter((p) => p !== "");
    let linea = "";
    for (const palabra of palabras) {
      const candidata = linea + palabra;
      if (!linea || medir(candidata.trimEnd()) <= ancho) {
        if (!linea && medir(palabra) > ancho && !/^\s+$/.test(palabra)) {
          // la palabra sola no cabe: por letras
          let trozo = "";
          for (const letra of Array.from(palabra)) {
            if (trozo && medir(trozo + letra) > ancho) {
              lineas.push(trozo);
              trozo = letra;
            } else {
              trozo += letra;
            }
          }
          linea = trozo;
        } else {
          linea = candidata;
        }
      } else {
        lineas.push(linea.trimEnd());
        linea = /^\s+$/.test(palabra) ? "" : palabra;
      }
    }
    lineas.push(linea.trimEnd());
  }
  return lineas;
};

/** El color de una etiqueta de estado (los de siempre en español; otros, fijos por su nombre). */
export const pizarraColorEstado = (texto: string) => {
  const t = texto
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
  if (/^(hecho|hecha|completad[oa]|terminad[oa]|listo|lista|ok|si)$/.test(t)) {
    return "#2f9e44";
  }
  if (/^(en curso|en progreso|haciendo|en marcha|activo|activa)$/.test(t)) {
    return "#1971c2";
  }
  if (/^(pendiente|por hacer|sin empezar|nuevo|nueva|no)$/.test(t)) {
    return "#868e96";
  }
  if (/^(bloquead[oa]|atascad[oa]|urgente|error|cancelad[oa])$/.test(t)) {
    return "#e03131";
  }
  if (/^(en revision|revision|revisar|en espera|pausad[oa])$/.test(t)) {
    return "#f08c00";
  }
  const paleta = ["#7048e8", "#0c8599", "#e8590c", "#c2255c", "#5c940d", "#1864ab"];
  let h = 0;
  for (const c of t) {
    h = (h * 31 + c.charCodeAt(0)) >>> 0;
  }
  return paleta[h % paleta.length];
};

/**
 * ¿Es oscuro un color? (para poner la letra blanca encima). Con opacidad
 * (`#rrggbbaa`), mezclado con el blanco de debajo: un negro al 10 % es claro.
 */
export const pizarraTablaOscuro = (hex: string) => {
  const v = parseInt(hex.slice(1, 7), 16);
  const a = hex.length === 9 ? parseInt(hex.slice(7, 9), 16) / 255 : 1;
  const mezcla = (c: number) => c * a + 255 * (1 - a);
  const r = mezcla((v >> 16) & 255);
  const g = mezcla((v >> 8) & 255);
  const b = mezcla(v & 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 140;
};
const oscuro = pizarraTablaOscuro;

// ── El resaltado de una casilla (Plan 23) ─────────────────────────────────────

/** Lo resaltado de una casilla, recolocado sobre el texto que tiene AHORA. */
export const pizarraResaltadosDeCelda = (celda: Pick<PizarraCelda, "texto" | "resaltados" | "resaltadoTexto">): PizarraTramo[] =>
  celda.resaltados?.length
    ? pizarraTramosEnTexto(pizarraAjustarTramos(celda.resaltados, celda.resaltadoTexto ?? celda.texto, celda.texto), celda.texto.length)
    : [];

/** Una casilla con un resaltado más encima (sin espacios en las puntas), ya sobre su texto de ahora. */
export const pizarraCeldaConResaltado = (celda: PizarraCelda, desde: number, hasta: number, color: string): PizarraCelda => {
  const limpio = pizarraSinEspaciosEnLasPuntas(celda.texto, desde, hasta);
  const { resaltados: _a, resaltadoTexto: _b, ...resto } = celda;
  const tramos = limpio
    ? pizarraAplicarTramo(pizarraResaltadosDeCelda(celda), limpio.desde, limpio.hasta, color)
    : pizarraResaltadosDeCelda(celda);
  return tramos.length ? { ...resto, resaltados: tramos, resaltadoTexto: celda.texto } : resto;
};

/** Una casilla sin resaltado (o sin el de ese tramo). */
export const pizarraCeldaSinResaltado = (celda: PizarraCelda, desde = 0, hasta = Infinity): PizarraCelda => {
  const { resaltados: _a, resaltadoTexto: _b, ...resto } = celda;
  const tramos = pizarraQuitarTramo(pizarraResaltadosDeCelda(celda), desde, hasta);
  return tramos.length ? { ...resto, resaltados: tramos, resaltadoTexto: celda.texto } : resto;
};

/**
 * La tabla con lo resaltado de cada casilla puesto al día sobre su texto de
 * AHORA (`resaltadoTexto` = `texto`). Lo hace cada cambio que se guarda, para
 * que las ediciones sucesivas se vayan recolocando de una en una (y no todas
 * juntas desde el texto de la primera vez).
 */
export const pizarraTablaRebasada = (tabla: PizarraTabla): PizarraTabla => {
  if (!pizarraTablaConResaltado(tabla) && !tabla.celdas.some((fila) => fila.some((c) => c.resaltados || c.resaltadoTexto))) {
    return tabla;
  }
  return {
    ...tabla,
    celdas: tabla.celdas.map((fila) =>
      fila.map((c) => {
        if (!c.resaltados && !c.resaltadoTexto) {
          return c;
        }
        return pizarraCeldaSinResaltado(c, 0, 0); // sin quitar nada: solo recoloca
      }),
    ),
  };
};

// ── Tamaño y formato por palabra (2026-11-10, punto 5 B) ─────────────────────

/** El tamaño de la letra de una casilla: el suyo o, si no tiene, el de la tabla. */
export const pizarraTamDeCelda = (tabla: Pick<PizarraTabla, "tam">, celda: Pick<PizarraCelda, "tam">) =>
  celda.tam ?? tabla.tam;

/** Los trozos de una casilla que valen AHORA (casan con su texto), o `null`: texto llano. */
const ricoVigente = (celda: Pick<PizarraCelda, "texto" | "rico">): PizarraTrozoCelda[] | null =>
  celda.rico?.length && celda.texto && celda.rico.map((t) => t.text).join("") === celda.texto ? celda.rico : null;

/** El texto de una casilla en trozos (uno solo, sin marcas, si es texto llano; ninguno si está vacía). */
export const pizarraTrozosDeCelda = (celda: Pick<PizarraCelda, "texto" | "rico">): PizarraTrozoCelda[] =>
  ricoVigente(celda) ?? (celda.texto ? [{ text: celda.texto }] : []);

/**
 * La casilla con estos trozos: su `texto` pasa a ser el de los trozos, y sin
 * `rico` si ninguno lleva marcas. Lo resaltado se recoloca solo al guardar
 * (`pizarraTablaRebasada`).
 */
export const pizarraCeldaConTrozos = (celda: PizarraCelda, trozos: readonly PizarraTrozoCelda[]): PizarraCelda => {
  const texto = trozos.map((t) => t.text).join("");
  const { rico: _r, ...resto } = celda;
  const limpios = pizarraTrozosLimpios(trozos, texto);
  return limpios ? { ...resto, texto, rico: limpios } : { ...resto, texto };
};

/**
 * La casilla sin estas marcas en sus trozos: lo que se hace al cambiarlas a la
 * casilla ENTERA desde la barra (poner o quitar la negrita de toda la casilla
 * quita la de sus palabras, como en un texto).
 */
export const pizarraCeldaSinMarcasDeTrozo = (
  celda: PizarraCelda,
  marcas: readonly (PizarraMarcaTrozo | "color" | "size")[],
): PizarraCelda => {
  const trozos = ricoVigente(celda);
  if (!trozos) {
    if (!celda.rico) return celda;
    const { rico: _r, ...resto } = celda;
    return resto;
  }
  return pizarraCeldaConTrozos(
    celda,
    trozos.map((t) => {
      const copia = { ...t };
      for (const m of marcas) delete copia[m];
      return copia;
    }),
  );
};

/** ¿Tiene TODO el texto de la casilla esta marca? (la casilla entera, o todos sus trozos con letras) */
export const pizarraCeldaConMarca = (celda: PizarraCelda, marca: PizarraMarcaTrozo) => {
  if (celda[PIZARRA_MARCAS_TROZO[marca]]) return true;
  const trozos = ricoVigente(celda);
  return !!trozos && trozos.every((t) => !t.text.trim() || !!t[marca]);
};

/**
 * El tamaño que se ve en una casilla (px), o `null` si sus palabras tienen
 * varios. Una casilla vacía, el suyo.
 */
export const pizarraTamVistoDeCelda = (tabla: Pick<PizarraTabla, "tam">, celda: PizarraCelda): number | null => {
  const tc = pizarraTamDeCelda(tabla, celda);
  const trozos = ricoVigente(celda)?.filter((t) => t.text.trim());
  if (!trozos?.length) return tc;
  const primero = trozos[0].size ?? 1;
  return trozos.every((t) => (t.size ?? 1) === primero) ? Math.round(tc * primero * 100) / 100 : null;
};

/**
 * Las líneas de un texto en un ancho, como `pizarraPartir` (la MISMA regla),
 * pero midiendo TRAMOS del texto (`medir(desde, hasta)`): para una casilla con
 * palabras de distinto formato. Devuelve dónde empieza y acaba cada línea
 * (sin los espacios del final).
 */
export const pizarraPartirTramos = (
  texto: string,
  ancho: number,
  medir: (desde: number, hasta: number) => number,
): { desde: number; hasta: number }[] => {
  const lineas: { desde: number; hasta: number }[] = [];
  const sinEspacios = (a: number, b: number) => {
    let fin = b;
    while (fin > a && /\s/.test(texto[fin - 1])) fin--;
    return fin;
  };
  let inicio = 0;
  for (const parrafo of texto.split("\n")) {
    const fin = inicio + parrafo.length;
    let ld = -1;
    let lh = -1;
    const re = /\s+|\S+/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(parrafo))) {
      const a = inicio + m.index;
      const b = a + m[0].length;
      const espacio = /^\s+$/.test(m[0]);
      if (ld < 0 || medir(ld, sinEspacios(ld, b)) <= ancho) {
        if (ld < 0 && !espacio && medir(a, b) > ancho) {
          // la palabra sola no cabe: por letras
          let td = a;
          let p = a;
          for (const letra of Array.from(m[0])) {
            const q = p + letra.length;
            if (p > td && medir(td, q) > ancho) {
              lineas.push({ desde: td, hasta: p });
              td = p;
            }
            p = q;
          }
          ld = td;
          lh = b;
        } else {
          if (ld < 0) ld = a;
          lh = b;
        }
      } else {
        lineas.push({ desde: ld, hasta: sinEspacios(ld, lh) });
        ld = espacio ? -1 : a;
        lh = espacio ? -1 : b;
      }
    }
    lineas.push(ld < 0 ? { desde: fin, hasta: fin } : { desde: ld, hasta: sinEspacios(ld, lh) });
    inicio = fin + 1;
  }
  return lineas;
};

/** Un tramo seguido del texto de una casilla con UN mismo formato (ya sumadas las marcas de la casilla). */
type TramoRico = {
  desde: number;
  hasta: number;
  px: number;
  negrita: boolean;
  cursiva: boolean;
  subrayado: boolean;
  tachado: boolean;
  color?: string;
};

/** Una línea de una casilla con formato. */
type LineaRica = {
  desde: number;
  /** hasta dónde se VEN sus letras (la última, cortada, sin las que no caben) */
  hasta: number;
  /** ¿lleva «…» detrás? */
  elipsis: boolean;
  top: number;
  alto: number;
  /** la letra más grande de la línea (las demás se apoyan en su renglón) */
  maxPx: number;
  x0: number;
  ancho: number;
};

type DisposicionRica = {
  alinear: PizarraAlinear;
  desdeX: number;
  hastaX: number;
  enCabecera: boolean;
  lineas: LineaRica[];
  tramos: TramoRico[];
  medir: (desde: number, hasta: number) => number;
  /** el tramo de la letra que hay en `pos` (o el último) */
  tramoEn: (pos: number) => TramoRico;
};

/** ¿Tiene alguna casilla de la tabla algo resaltado? */
export const pizarraTablaConResaltado = (tabla: Pick<PizarraTabla, "celdas">) =>
  tabla.celdas.some((fila) => fila.some((c) => pizarraResaltadosDeCelda(c).length > 0));

/**
 * Dónde empieza y acaba cada línea (que `pizarraPartir` dio) en el texto de la
 * casilla: se saltan los espacios en que se cortó la línea. Una línea que no
 * casa (no debería pasar) se queda sin tramo.
 */
export const pizarraDesdeLineas = (texto: string, lineas: readonly string[]): { desde: number; hasta: number }[] => {
  const salida: { desde: number; hasta: number }[] = [];
  let pos = 0;
  for (const linea of lineas) {
    if (linea === "") {
      while (pos < texto.length && /\s/.test(texto[pos])) pos++;
      salida.push({ desde: pos, hasta: pos });
      continue;
    }
    let p = pos;
    while (p < texto.length && !texto.startsWith(linea, p) && /\s/.test(texto[p])) p++;
    if (!texto.startsWith(linea, p)) {
      salida.push({ desde: pos, hasta: pos });
      continue;
    }
    salida.push({ desde: p, hasta: p + linea.length });
    pos = p + linea.length;
  }
  return salida;
};

/**
 * Cómo se coloca el texto de una casilla (no «estado»): sus líneas, dónde
 * empiezan y su renglón. Lo usan el DIBUJO y el SUBRAYADOR (`pizarraTablaTramoDeRaya`),
 * para que lo que se resalta sea justo lo que se ve.
 */
type DisposicionCelda = {
  alinear: PizarraAlinear;
  desdeX: number;
  hastaX: number;
  negrita: boolean;
  lineaAlto: number;
  arriba: number;
  /** lo que se dibuja (la última, con «…» si sobra) */
  lineas: string[];
  /** las líneas enteras, antes de cortar la última */
  completas: string[];
  /** ¿la última se cortó con «…»? */
  cortada: boolean;
  enCabecera: boolean;
  ordenada: boolean;
  medir: (t: string) => number;
};

const pizarraDisposicion = (
  tabla: PizarraTabla,
  f: number,
  c: number,
  xs: readonly number[],
  ys: readonly number[],
  letra: PizarraLetra,
): DisposicionCelda | null => {
  const celda = tabla.celdas[f][c];
  const cabecera = tabla.estilo.cabecera;
  const enCabecera = cabecera && f === 0;
  const x = xs[c];
  const y = ys[f];
  const w = xs[c + 1] - x;
  const h = ys[f + 1] - y;
  const relleno = pizarraTablaRelleno(tabla.tam);
  // PIZARRA (2026-11-10, punto 5 B): con el tamaño de ESTA casilla (sin el suyo, el de la tabla)
  const tc = pizarraTamDeCelda(tabla, celda);
  const lineaAlto = tc * PIZARRA_TABLA_INTERLINEADO;
  const tipo = tabla.datos?.tipos[c] ?? "texto";
  if (!celda.texto || (tipo === "estado" && !enCabecera)) {
    return null;
  }
  const negrita = !!celda.negrita || enCabecera;
  // la marca del tipo de la columna en la cabecera de «Modo datos»
  const marca = tabla.datos && enCabecera ? tabla.tam * 1.35 : 0;
  const alinear: PizarraAlinear =
    celda.alinear ?? (tipo === "numero" && !enCabecera ? "right" : "left");
  // y a la derecha, el sitio de la ▾ que abre su menú (components/tabla/CapaTabla.tsx)
  const hueco = tabla.datos && enCabecera ? tabla.tam * 1.3 : 0;
  // y, si se ordenó por esta columna, el sitio de su flecha (detrás del nombre)
  const ordenada = enCabecera && tabla.datos?.orden?.columna === c;
  const sitioFlecha = ordenada ? tabla.tam * 1.1 : 0;
  const disponible = Math.max(1, w - relleno * 2 - marca - hueco - sitioFlecha);
  // dónde empieza y acaba el texto (entre la marca del tipo y la ▾)
  const desdeX = x + relleno + marca;
  const hastaX = x + w - relleno - hueco - sitioFlecha;
  const medir = (t: string) => letra.medir(t, tc, negrita, celda.cursiva);
  const completas = pizarraPartir(celda.texto, disponible, medir);
  let lineas = completas;
  // las que caben; la última, con «…» si sobra
  const caben = Math.max(1, Math.floor((h - relleno * 2) / lineaAlto + 0.01));
  let cortada = false;
  if (lineas.length > caben) {
    lineas = lineas.slice(0, caben);
    lineas[caben - 1] = letra.cortar(`${lineas[caben - 1]}…`, disponible, tc, negrita);
    cortada = true;
  }
  const bloque = lineas.length * lineaAlto;
  const arriba = y + Math.max(relleno, (h - bloque) / 2);
  return { alinear, desdeX, hastaX, negrita, lineaAlto, arriba, lineas, completas, cortada, enCabecera, ordenada, medir };
};

/** Los tramos de formato de una casilla con trozos (las marcas de la casilla, sumadas). */
const tramosDe = (
  celda: PizarraCelda,
  trozos: readonly PizarraTrozoCelda[],
  tc: number,
  enCabecera: boolean,
): TramoRico[] => {
  let pos = 0;
  return trozos.map((t) => {
    const desde = pos;
    pos += t.text.length;
    return {
      desde,
      hasta: pos,
      px: tc * (t.size ?? 1),
      negrita: !!celda.negrita || !!t.bold || enCabecera,
      cursiva: !!celda.cursiva || !!t.italic,
      subrayado: !!celda.subrayado || !!t.underline,
      tachado: !!celda.tachado || !!t.strike,
      ...(t.color ? { color: t.color } : {}),
    };
  });
};

/**
 * Cómo se coloca el texto de una casilla CON FORMATO POR PALABRA (2026-11-10,
 * punto 5 B): las mismas reglas que `pizarraDisposicion` (relleno, sitio de la
 * marca del tipo y de la ▾, partir por palabras, cortar la última con «…»),
 * midiendo cada trozo con su letra. Cada línea mide lo que su letra más
 * grande. `null` si la casilla no tiene trozos que valgan (o es un «estado»).
 */
const pizarraDisposicionRica = (
  tabla: PizarraTabla,
  f: number,
  c: number,
  xs: readonly number[],
  ys: readonly number[],
  letra: PizarraLetra,
): DisposicionRica | null => {
  const celda = tabla.celdas[f][c];
  const trozos = ricoVigente(celda);
  const enCabecera = tabla.estilo.cabecera && f === 0;
  const tipo = tabla.datos?.tipos[c] ?? "texto";
  if (!trozos || (tipo === "estado" && !enCabecera)) {
    return null;
  }
  const x = xs[c];
  const y = ys[f];
  const w = xs[c + 1] - x;
  const h = ys[f + 1] - y;
  const relleno = pizarraTablaRelleno(tabla.tam);
  const tc = pizarraTamDeCelda(tabla, celda);
  const marca = tabla.datos && enCabecera ? tabla.tam * 1.35 : 0;
  const alinear: PizarraAlinear = celda.alinear ?? (tipo === "numero" && !enCabecera ? "right" : "left");
  const hueco = tabla.datos && enCabecera ? tabla.tam * 1.3 : 0;
  const sitioFlecha = enCabecera && tabla.datos?.orden?.columna === c ? tabla.tam * 1.1 : 0;
  const disponible = Math.max(1, w - relleno * 2 - marca - hueco - sitioFlecha);
  const desdeX = x + relleno + marca;
  const hastaX = x + w - relleno - hueco - sitioFlecha;
  const tramos = tramosDe(celda, trozos, tc, enCabecera);
  const tramoEn = (pos: number) => tramos.find((t) => pos >= t.desde && pos < t.hasta) ?? tramos[tramos.length - 1];
  const medir = (a: number, b: number) => {
    let total = 0;
    for (const t of tramos) {
      const desde = Math.max(a, t.desde);
      const hasta = Math.min(b, t.hasta);
      if (hasta > desde) total += letra.medir(celda.texto.slice(desde, hasta), t.px, t.negrita, t.cursiva);
    }
    return total;
  };
  const altoDe = (a: number, b: number) => {
    const dentro = tramos.filter((t) => t.hasta > a && t.desde < b && celda.texto.slice(Math.max(a, t.desde), Math.min(b, t.hasta)).trim());
    const maxPx = dentro.length ? Math.max(...dentro.map((t) => t.px)) : tramoEn(Math.max(0, a - (a >= celda.texto.length ? 1 : 0))).px;
    return { maxPx, alto: maxPx * PIZARRA_TABLA_INTERLINEADO };
  };
  const completas = pizarraPartirTramos(celda.texto, disponible, medir);
  // las que caben (al menos una); la última, con «…» si sobra
  const libre = h - relleno * 2;
  const lineas: LineaRica[] = [];
  let ocupado = 0;
  for (const l of completas) {
    const { maxPx, alto } = altoDe(l.desde, l.hasta);
    if (lineas.length && ocupado + alto > libre + alto * 0.01) {
      break;
    }
    lineas.push({ desde: l.desde, hasta: l.hasta, elipsis: false, top: 0, alto, maxPx, x0: 0, ancho: 0 });
    ocupado += alto;
  }
  const anchoElipsis = (pos: number) => {
    const t = tramoEn(pos);
    return letra.medir("…", t.px, t.negrita, t.cursiva);
  };
  if (lineas.length < completas.length) {
    // como `letra.cortar(«línea…»)`: lo más largo de la línea que quepa con «…» detrás
    const u = lineas[lineas.length - 1];
    const cortes = [u.desde];
    for (const letraU of Array.from(celda.texto.slice(u.desde, u.hasta))) {
      cortes.push(cortes[cortes.length - 1] + letraU.length);
    }
    const sinEspacios = (b: number) => {
      let fin = b;
      while (fin > u.desde && /\s/.test(celda.texto[fin - 1])) fin--;
      return fin;
    };
    const cabe = (k: number) => {
      const fin = sinEspacios(cortes[k]);
      return medir(u.desde, fin) + anchoElipsis(Math.max(u.desde, fin - 1)) <= disponible;
    };
    let bajo = 0;
    let alto = cortes.length - 1;
    while (bajo < alto) {
      const medio = Math.ceil((bajo + alto) / 2);
      if (cabe(medio)) bajo = medio;
      else alto = medio - 1;
    }
    u.hasta = sinEspacios(cortes[bajo]);
    u.elipsis = bajo > 0 || cabe(0);
  }
  const bloque = lineas.reduce((a, l) => a + l.alto, 0);
  let top = y + Math.max(relleno, (h - bloque) / 2);
  for (const l of lineas) {
    l.top = top;
    top += l.alto;
    l.ancho = medir(l.desde, l.hasta) + (l.elipsis ? anchoElipsis(Math.max(l.desde, l.hasta - 1)) : 0);
    l.x0 = inicioDeLinea({ alinear, desdeX, hastaX }, l.ancho);
  }
  return { alinear, desdeX, hastaX, enCabecera, lineas, tramos, medir, tramoEn };
};

/** Dónde empieza (x) una línea de ancho `w` según su alineación. */
const inicioDeLinea = (d: Pick<DisposicionCelda, "alinear" | "desdeX" | "hastaX">, w: number) =>
  d.alinear === "left" ? d.desdeX : d.alinear === "right" ? d.hastaX - w : (d.desdeX + d.hastaX) / 2 - w / 2;

/**
 * Lo que mide cada fila como poco para que quepa su texto (con su relleno),
 * en px de la pizarra: el editor hace crecer la tabla con esto.
 */
export const pizarraTablaAltosNecesarios = (
  tabla: PizarraTabla,
  ancho: number,
  letra: PizarraLetra,
) => {
  const { xs } = pizarraTablaMedidas(tabla, ancho, 1);
  const relleno = pizarraTablaRelleno(tabla.tam);
  const linea = tabla.tam * PIZARRA_TABLA_INTERLINEADO;
  // filas «sin fondo» para medir lo que pide el texto con formato sin cortarlo
  const sinFondo = tabla.celdas.map((_, i) => i * 1e9).concat(tabla.celdas.length * 1e9);
  return tabla.celdas.map((fila, f) =>
    Math.max(
      linea + relleno * 2,
      ...fila.map((celda, c) => {
        // PIZARRA (2026-11-10, punto 5 B): con formato por palabra, cada línea lo
        // que su letra más grande (lo mismo que se dibuja)
        if (ricoVigente(celda)) {
          const rica = pizarraDisposicionRica(tabla, f, c, xs, sinFondo, letra);
          // (en una fila sin fondo: así no corta ninguna línea)
          if (rica) return rica.lineas.reduce((a, l) => a + l.alto, 0) + relleno * 2;
        }
        const disponible = Math.max(1, xs[c + 1] - xs[c] - relleno * 2);
        const negrita = celda.negrita || (tabla.estilo.cabecera && f === 0);
        // con el tamaño de ESTA casilla (2026-11-10, punto 5 B)
        const tc = pizarraTamDeCelda(tabla, celda);
        const n = pizarraPartir(celda.texto, disponible, (t) =>
          letra.medir(t, tc, negrita, celda.cursiva),
        ).length;
        return n * (tc * PIZARRA_TABLA_INTERLINEADO) + relleno * 2;
      }),
    ),
  );
};

/**
 * El dibujo de una tabla en una caja de `ancho × alto`. `tinta`: el color de
 * la letra; `fondo`: el de las casillas (el relleno del elemento).
 */
export const pizarraTablaDibujo = (
  tabla: PizarraTabla,
  ancho: number,
  alto: number,
  tinta: string,
  fondo: string,
  letra: PizarraLetra,
): PizarraTrazo[] => {
  const trazos: PizarraTrazo[] = [];
  const { xs, ys } = pizarraTablaMedidas(tabla, ancho, alto);
  const relleno = pizarraTablaRelleno(tabla.tam);
  const apagadas = new Set(tabla.datos?.apagadas ?? []);
  const cabecera = tabla.estilo.cabecera;

  // los fondos: la tabla en blanco, la cabecera, las rayas y cada casilla
  trazos.push({ t: "rect", x: 0, y: 0, ancho, alto, relleno: fondo });
  tabla.celdas.forEach((fila, f) => {
    const y = ys[f];
    const h = ys[f + 1] - y;
    if (cabecera && f === 0) {
      trazos.push({ t: "rect", x: 0, y, ancho, alto: h, relleno: tabla.estilo.colorCabecera });
    } else if (tabla.estilo.rayas && (f - (cabecera ? 1 : 0)) % 2 === 1) {
      trazos.push({ t: "rect", x: 0, y, ancho, alto: h, relleno: RAYA });
    }
    fila.forEach((celda, c) => {
      if (celda.relleno) {
        trazos.push({ t: "rect", x: xs[c], y, ancho: xs[c + 1] - xs[c], alto: h, relleno: celda.relleno });
      }
    });
  });

  // las rayas de la rejilla y el borde de fuera (con su grosor, 2026-09-29)
  const grosor = tabla.estilo.grosor ?? 1;
  if (!conRayasPropias(tabla)) {
    // todas las de la tabla: como siempre (rayas enteras y el rectángulo de fuera)
    for (let c = 1; c < xs.length - 1; c++) {
      trazos.push({ t: "linea", puntos: [[xs[c], 0], [xs[c], alto]], color: tabla.estilo.borde, grosor });
    }
    for (let f = 1; f < ys.length - 1; f++) {
      trazos.push({ t: "linea", puntos: [[0, ys[f]], [ancho, ys[f]]], color: tabla.estilo.borde, grosor });
    }
    trazos.push({ t: "rect", x: 0, y: 0, ancho, alto, borde: tabla.estilo.borde, grosor });
  } else {
    // con rayas por casilla: cada borde con la suya; los trozos seguidos
    // iguales, en una sola raya (sin cortes en las esquinas)
    const seguidas = (
      n: number,
      raya: (i: number) => PizarraRaya,
      punto: (i: number) => readonly [number, number],
    ) => {
      let desde = 0;
      for (let i = 1; i <= n; i++) {
        const a = raya(desde);
        const b = i < n ? raya(i) : null;
        if (!b || b.color !== a.color || b.grosor !== a.grosor) {
          if (a.grosor > 0) {
            trazos.push({ t: "linea", puntos: [punto(desde), punto(i)], color: a.color, grosor: a.grosor });
          }
          desde = i;
        }
      }
    };
    for (let f = 0; f < ys.length; f++) {
      seguidas(
        xs.length - 1,
        (c) => pizarraTablaRaya(tabla, "h", f, c),
        (c) => [xs[c], ys[f]],
      );
    }
    for (let c = 0; c < xs.length; c++) {
      seguidas(
        ys.length - 1,
        (f) => pizarraTablaRaya(tabla, "v", f, c),
        (f) => [xs[c], ys[f]],
      );
    }
  }

  // los textos
  tabla.celdas.forEach((fila, f) => {
    const enCabecera = cabecera && f === 0;
    const y = ys[f];
    const h = ys[f + 1] - y;
    fila.forEach((celda, c) => {
      if (!celda.texto) {
        return;
      }
      const x = xs[c];
      const w = xs[c + 1] - x;
      const tipo = tabla.datos?.tipos[c] ?? "texto";
      const negrita = !!celda.negrita || enCabecera;
      // la letra, blanca sobre un fondo oscuro: el relleno de la casilla (que
      // tapa el de la cabecera) o, si no tiene, el de la cabecera
      const fondoCasilla = celda.relleno ?? (enCabecera ? tabla.estilo.colorCabecera : undefined);
      const colorTexto = celda.color ?? (fondoCasilla && oscuro(fondoCasilla) ? "#ffffff" : tinta);
      const opacidad = !enCabecera && apagadas.has(f) ? 0.3 : undefined;
      const recorte = { x, y, ancho: w, alto: h };

      // «estado» en Modo datos: una etiqueta de color, en una línea
      if (tipo === "estado" && !enCabecera) {
        const tono = pizarraColorEstado(celda.texto);
        const tam = pizarraTamDeCelda(tabla, celda) * 0.9;
        const texto = letra.cortar(celda.texto, Math.max(1, w - relleno * 2 - tam), tam, true);
        const anchoEtiqueta = letra.medir(texto, tam, true) + tam;
        const altoEtiqueta = tam * 1.5;
        const ex = x + relleno;
        const ey = y + (h - altoEtiqueta) / 2;
        trazos.push({
          t: "rect",
          x: ex,
          y: ey,
          ancho: Math.min(anchoEtiqueta, w - relleno * 2),
          alto: altoEtiqueta,
          relleno: `${tono}24`,
          radio: altoEtiqueta / 2,
          opacidad,
        });
        trazos.push({
          t: "texto",
          x: ex + tam * 0.5,
          y: ey + altoEtiqueta / 2,
          texto,
          tam,
          color: tono,
          alinear: "left",
          base: "middle",
          negrita: true,
          recorte,
          opacidad,
        });
        return;
      }

      // PIZARRA (2026-09-29): en Modo datos, la cabecera enseña el TIPO de su
      // columna delante del nombre (Aa texto, # número, ● estado, un
      // calendario la fecha) y, si se ordenó por ella, una flecha detrás
      if (tabla.datos && enCabecera) {
        const t = tabla.tam;
        const cx = x + relleno + t * 0.45;
        const cy = y + h / 2;
        const tenue = { opacidad: 0.6 };
        if (tipo === "texto" || tipo === "numero") {
          trazos.push({
            t: "texto",
            x: x + relleno,
            y: cy,
            texto: tipo === "texto" ? "Aa" : "#",
            tam: t * 0.8,
            color: colorTexto,
            alinear: "left",
            base: "middle",
            negrita: true,
            recorte,
            ...tenue,
          });
        } else if (tipo === "estado") {
          trazos.push({ t: "circulo", x: cx, y: cy, r: t * 0.28, relleno: colorTexto });
        } else {
          trazos.push({
            t: "rect",
            x: cx - t * 0.35,
            y: cy - t * 0.3,
            ancho: t * 0.7,
            alto: t * 0.62,
            borde: colorTexto,
            grosor: Math.max(1, t * 0.08),
            radio: t * 0.1,
            ...tenue,
          });
          trazos.push({
            t: "linea",
            puntos: [
              [cx - t * 0.35, cy - t * 0.1],
              [cx + t * 0.35, cy - t * 0.1],
            ],
            color: colorTexto,
            grosor: Math.max(1, t * 0.08),
          });
        }
      }

      // la flecha del orden, justo detrás del final del nombre, sin pisar la ▾
      const flechaOrden = (finNombre: number, cy: number) => {
        const orden = tabla.datos?.orden;
        if (!enCabecera || !orden || orden.columna !== c) {
          return;
        }
        const t = tabla.tam;
        const fin = finNombre + t * 0.55;
        const d = t * 0.28;
        trazos.push({
          t: "linea",
          puntos: orden.ascendente
            ? [
                [fin - d, cy + d * 0.5],
                [fin, cy - d * 0.5],
                [fin + d, cy + d * 0.5],
              ]
            : [
                [fin - d, cy - d * 0.5],
                [fin, cy + d * 0.5],
                [fin + d, cy - d * 0.5],
              ],
          color: colorTexto,
          grosor: Math.max(1.2, t * 0.1),
        });
      };

      // PIZARRA (2026-11-10, punto 5 B): con formato POR PALABRA, cada trozo con
      // su letra, su tamaño y su color, uno detrás de otro
      const rica = pizarraDisposicionRica(tabla, f, c, xs, ys, letra);
      if (rica) {
        dibujarRica(trazos, celda, rica, colorTexto, recorte, opacidad, letra);
        if (rica.lineas.length) {
          const l = rica.lineas[0];
          flechaOrden(l.x0 + l.ancho, l.top + l.alto / 2);
        }
        return;
      }

      // dónde va el texto (lo comparte el subrayador: `pizarraTablaTramoDeRaya`)
      const disp = pizarraDisposicion(tabla, f, c, xs, ys, letra);
      if (!disp) {
        return;
      }
      const { alinear, desdeX, hastaX, lineas, arriba, lineaAlto } = disp;
      // el tamaño de ESTA casilla (2026-11-10, punto 5 B)
      const tc = pizarraTamDeCelda(tabla, celda);
      // PIZARRA (Plan 23): lo que resaltó el subrayador, detrás de las letras
      const resaltados = pizarraResaltadosDeCelda(celda);
      const desdeLineas = resaltados.length ? pizarraDesdeLineas(celda.texto, disp.completas) : null;
      lineas.forEach((texto, i) => {
        const tx = alinear === "left" ? desdeX : alinear === "right" ? hastaX : (desdeX + hastaX) / 2;
        const ty = arriba + lineaAlto * (i + 0.5);
        if (desdeLineas) {
          const { desde } = desdeLineas[i];
          // la última línea, si se cortó con «…», solo enseña las letras que quedan
          const visibles = disp.cortada && i === lineas.length - 1 ? texto.length - 1 : texto.length;
          const x0 = inicioDeLinea(disp, disp.medir(texto));
          for (const t of resaltados) {
            const a = Math.max(t.desde, desde) - desde;
            const b = Math.min(t.hasta, desde + visibles) - desde;
            if (b <= a) {
              continue;
            }
            const xa = x0 + disp.medir(texto.slice(0, a));
            trazos.push({
              t: "rect",
              x: xa,
              y: ty - lineaAlto / 2,
              ancho: x0 + disp.medir(texto.slice(0, b)) - xa,
              alto: lineaAlto,
              relleno: t.color,
              opacidad,
            });
          }
        }
        trazos.push({
          t: "texto",
          x: tx,
          y: ty,
          texto,
          tam: tc,
          color: colorTexto,
          alinear,
          base: "middle",
          negrita,
          cursiva: celda.cursiva,
          recorte,
          opacidad,
        });
        // PIZARRA (2026-09-29): subrayado y tachado, una raya del ancho de la
        // línea (`y` es el medio de la letra: el renglón queda ~0,35 más abajo)
        if ((celda.subrayado || celda.tachado) && texto) {
          const w = letra.medir(texto, tc, negrita, celda.cursiva);
          const x0 = alinear === "left" ? tx : alinear === "right" ? tx - w : tx - w / 2;
          const grosor = Math.max(1, tc * 0.07);
          const raya = (dy: number) =>
            trazos.push({
              t: "linea",
              puntos: [
                [x0, ty + dy],
                [x0 + w, ty + dy],
              ],
              color: colorTexto,
              grosor,
              opacidad,
            });
          if (celda.subrayado) {
            raya(tc * 0.5);
          }
          if (celda.tachado) {
            raya(tc * 0.06);
          }
        }
      });
      if (lineas.length) {
        const anchoNombre = letra.medir(lineas[0], tc, negrita, celda.cursiva);
        const finNombre =
          alinear === "left" ? desdeX + anchoNombre : alinear === "right" ? hastaX : (desdeX + hastaX) / 2 + anchoNombre / 2;
        flechaOrden(finNombre, arriba + lineaAlto * 0.5);
      }
    });
  });
  return trazos;
};

/**
 * Dibuja el texto de una casilla con formato por palabra (2026-11-10, punto
 * 5 B): lo resaltado detrás, cada trozo con su letra, y su subrayado y su
 * tachado. Todas las letras de una línea se apoyan en el MISMO renglón (el de
 * la más grande); una línea de un solo tamaño queda igual que sin formato.
 */
const dibujarRica = (
  trazos: PizarraTrazo[],
  celda: PizarraCelda,
  rica: DisposicionRica,
  colorTexto: string,
  recorte: { x: number; y: number; ancho: number; alto: number },
  opacidad: number | undefined,
  letra: PizarraLetra,
) => {
  const resaltados = pizarraResaltadosDeCelda(celda);
  for (const l of rica.lineas) {
    const medio = l.top + l.alto / 2;
    // lo que resaltó el subrayador (Plan 23), detrás de las letras
    for (const t of resaltados) {
      const a = Math.max(t.desde, l.desde);
      const b = Math.min(t.hasta, l.hasta);
      if (b <= a) continue;
      trazos.push({
        t: "rect",
        x: l.x0 + rica.medir(l.desde, a),
        y: l.top,
        ancho: rica.medir(a, b),
        alto: l.alto,
        relleno: t.color,
        opacidad,
      });
    }
    let x = l.x0;
    const trozo = (texto: string, tr: TramoRico) => {
      const w = letra.medir(texto, tr.px, tr.negrita, tr.cursiva);
      // `y` es el medio de la letra: la pequeña, más abajo, en el renglón de la grande
      const y = medio + (l.maxPx - tr.px) * 0.35;
      const color = tr.color ?? colorTexto;
      trazos.push({
        t: "texto",
        x,
        y,
        texto,
        tam: tr.px,
        color,
        alinear: "left",
        base: "middle",
        negrita: tr.negrita,
        cursiva: tr.cursiva,
        recorte,
        opacidad,
      });
      const grosor = Math.max(1, tr.px * 0.07);
      const raya = (dy: number) =>
        trazos.push({
          t: "linea",
          puntos: [
            [x, y + dy],
            [x + w, y + dy],
          ],
          color,
          grosor,
          opacidad,
        });
      if (tr.subrayado && texto.trim()) raya(tr.px * 0.5);
      if (tr.tachado && texto.trim()) raya(tr.px * 0.06);
      x += w;
    };
    for (const tr of rica.tramos) {
      const a = Math.max(tr.desde, l.desde);
      const b = Math.min(tr.hasta, l.hasta);
      if (b > a) trozo(celda.texto.slice(a, b), tr);
    }
    if (l.elipsis) trozo("…", rica.tramoEn(Math.max(l.desde, l.hasta - 1)));
  }
};

// ── El subrayador sobre una tabla (Plan 23) ───────────────────────────────────

/**
 * Qué letras de qué casillas cubre una raya del subrayador.
 *
 * `puntos`: la línea central de la raya, en las coordenadas de la caja de la
 * tabla (0, 0 arriba a la izquierda; sin girar). La raya cuenta si va por UNA
 * fila (al menos el 70 % de sus puntos: un barrido en vertical por varias filas
 * no es subrayar); dentro de ella, por cada casilla que cruza se aplica la
 * misma cuenta que a un texto (`pizarraTramoDeRaya`) con la casilla como zona:
 * pasarse un poco del texto, o por arriba y por abajo, no la anula.
 *
 * Devuelve, por casilla, el tramo de su texto (`desde`/`hasta` sin quitar los
 * espacios de las puntas: eso lo hace `pizarraCeldaConResaltado`), o `null`.
 */
export const pizarraTablaTramoDeRaya = (
  tabla: PizarraTabla,
  ancho: number,
  alto: number,
  puntos: readonly (readonly [number, number])[],
  letra: PizarraLetra,
): { f: number; c: number; desde: number; hasta: number }[] | null => {
  if (!puntos.length) {
    return null;
  }
  const { xs, ys } = pizarraTablaMedidas(tabla, ancho, alto);
  // con puntos cada cuarto de letra, y UNO exacto donde la raya cruza cada raya vertical
  // de la rejilla: así lo que cae en una casilla llega hasta su borde
  const paso = Math.max(1, tabla.tam / 4);
  const densos: [number, number][] = [[puntos[0][0], puntos[0][1]]];
  for (let i = 1; i < puntos.length; i++) {
    const [ax, ay] = puntos[i - 1];
    const [bx, by] = puntos[i];
    const cortes = xs
      .filter((x) => (x > Math.min(ax, bx) && x < Math.max(ax, bx)))
      .map((x) => (x - ax) / (bx - ax || 1))
      .sort((p, q) => (bx >= ax ? p - q : q - p));
    const marcas = [...cortes, 1];
    let desde = 0;
    for (const hasta of marcas) {
      const n = Math.max(1, Math.ceil((Math.hypot(bx - ax, by - ay) * (hasta - desde)) / paso));
      for (let k = 1; k <= n; k++) {
        const t = desde + ((hasta - desde) * k) / n;
        densos.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
      }
      desde = hasta;
    }
  }

  // la fila por la que va
  const holgura = tabla.tam;
  const porFila = new Array<number>(ys.length - 1).fill(0);
  for (const [x, y] of densos) {
    if (x < -holgura || x > ancho + holgura) {
      continue;
    }
    const f = ys.findIndex((v, i) => i < ys.length - 1 && y >= v && y < ys[i + 1]);
    if (f >= 0) {
      porFila[f]++;
    }
  }
  const fila = porFila.indexOf(Math.max(...porFila));
  if (fila < 0 || porFila[fila] / densos.length < PIZARRA_MIN_SOBRE_TEXTO) {
    return null;
  }
  const enFila = densos.filter(([, y]) => y >= ys[fila] && y < ys[fila + 1]);

  const salida: { f: number; c: number; desde: number; hasta: number }[] = [];
  for (let c = 0; c < xs.length - 1; c++) {
    const ultima = c === xs.length - 2;
    const enCelda = enFila.filter(([x]) => x >= xs[c] && (x < xs[c + 1] || (ultima && x <= xs[c + 1])));
    if (!enCelda.length) {
      continue;
    }
    const zona = { x: xs[c], y: ys[fila], ancho: xs[c + 1] - xs[c], alto: ys[fila + 1] - ys[fila] };
    // PIZARRA (2026-11-10, punto 5 B): con formato por palabra, sus líneas medidas trozo a trozo
    const rica = pizarraDisposicionRica(tabla, fila, c, xs, ys, letra);
    if (rica) {
      const texto = tabla.celdas[fila][c].texto;
      const lineasRicas: PizarraLineaTramos[] = rica.lineas.map((l) => ({
        top: l.top,
        alto: l.alto,
        x: l.x0,
        ancho: l.ancho,
        celdas: () =>
          pizarraLetrasDe(texto.slice(l.desde, l.hasta)).map(([a, b]) => ({
            desde: l.desde + a,
            hasta: l.desde + b,
            x0: l.x0 + rica.medir(l.desde, l.desde + a),
            x1: l.x0 + rica.medir(l.desde, l.desde + b),
          })),
      }));
      const tramoRico = pizarraTramoDeRaya(lineasRicas, enCelda, zona);
      if (tramoRico) {
        salida.push({ f: fila, c, ...tramoRico });
      }
      continue;
    }
    const disp = pizarraDisposicion(tabla, fila, c, xs, ys, letra);
    if (!disp) {
      continue;
    }
    const celda = tabla.celdas[fila][c];
    const desdeLineas = pizarraDesdeLineas(celda.texto, disp.completas);
    const lineas: PizarraLineaTramos[] = disp.lineas.map((texto, i) => {
      const ancho = disp.medir(texto);
      const x0 = inicioDeLinea(disp, ancho);
      const visibles = disp.cortada && i === disp.lineas.length - 1 ? texto.length - 1 : texto.length;
      return {
        top: disp.arriba + disp.lineaAlto * i,
        alto: disp.lineaAlto,
        x: x0,
        ancho,
        celdas: () =>
          pizarraLetrasDe(texto.slice(0, visibles)).map(([a, b]) => ({
            desde: desdeLineas[i].desde + a,
            hasta: desdeLineas[i].desde + b,
            x0: x0 + disp.medir(texto.slice(0, a)),
            x1: x0 + disp.medir(texto.slice(0, b)),
          })),
      };
    });
    const tramo = pizarraTramoDeRaya(lineas, enCelda, zona);
    if (tramo) {
      salida.push({ f: fila, c, ...tramo });
    }
  }
  return salida.length ? salida : null;
};
