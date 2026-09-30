/**
 * Plan 21: lo que se PEGA desde Excel o Google Sheets, leído para la Pizarra (y
 * no el gráfico a mano de Excalidraw, que solo entendía 1 o 2 columnas y leía
 * «1,5» como 15). Tres salidas:
 * - GRÁFICO: una columna de nombres y de 1 a 5 de números, de 2 a 12 filas
 *   (con la primera fila de nombres, las series se llaman así); también una sola
 *   columna de números, o al revés (nombres en la primera fila, números debajo).
 *   Se pregunta el tipo antes de ponerlo (components/pegar/CapaPegarDatos.tsx).
 * - TABLA: cualquier otra rejilla con tabuladores, hasta 30 × 30 (lo de más, fuera).
 * - NADA: un texto normal, aunque tenga varias líneas, o una sola casilla: se
 *   pega como siempre.
 *
 * Excel y Sheets copian las casillas separadas por TABULADOR y las filas por
 * salto de línea; una casilla con un salto o un tabulador dentro va entre
 * comillas (y sus comillas, dobladas).
 *
 * PURO (solo `leerNumero`, también puro): `npm run probar:pegar`.
 */

import { leerNumero } from "../components/tabla/datos";

/** Lo que cabe en un gráfico y en una tabla de la Pizarra (vendor pizarraGrafico.ts y pizarraTabla.ts). */
export const MAX_DATOS = 12;
export const MAX_SERIES = 5;
export const MAX_TABLA = 30;

export type DatoPegado = { etiqueta: string; valor: number; otros?: number[] };

export type Pegado =
  | {
      tipo: "grafico";
      datos: DatoPegado[];
      /** con 2 o más columnas de números: el nombre de cada una */
      series: string[] | null;
      /** lo pegado tal cual (por si se elige «Como tabla») */
      filas: string[][];
    }
  | { tipo: "tabla"; filas: string[][]; recortada: boolean };

/** Las filas y casillas de lo pegado (con las comillas de Excel). */
export function rejilla(texto: string): string[][] {
  const t = texto.replace(/\r\n?/g, "\n");
  const filas: string[][] = [];
  let fila: string[] = [];
  let casilla = "";
  let i = 0;
  // una casilla que EMPIEZA por comillas: hasta la comilla que no va doblada
  let entreComillas = false;
  let alEmpezar = true;
  while (i < t.length) {
    const c = t[i];
    if (entreComillas) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          casilla += '"';
          i += 2;
          continue;
        }
        entreComillas = false;
        i++;
        continue;
      }
      casilla += c;
      i++;
      continue;
    }
    if (c === '"' && alEmpezar) {
      entreComillas = true;
      alEmpezar = false;
      i++;
      continue;
    }
    if (c === "\t") {
      fila.push(casilla);
      casilla = "";
      alEmpezar = true;
    } else if (c === "\n") {
      fila.push(casilla);
      filas.push(fila);
      fila = [];
      casilla = "";
      alEmpezar = true;
    } else {
      casilla += c;
      alEmpezar = false;
    }
    i++;
  }
  // la última (Excel y Sheets acaban con un salto: no deja una fila vacía)
  if (casilla !== "" || fila.length) {
    fila.push(casilla);
    filas.push(fila);
  }
  const limpias = filas.map((f) => f.map((x) => x.trim()));
  // las filas vacías del final, fuera; las cortas, rellenas
  while (limpias.length && limpias[limpias.length - 1].every((x) => !x)) limpias.pop();
  const ancho = Math.max(0, ...limpias.map((f) => f.length));
  return limpias.map((f) => (f.length < ancho ? [...f, ...Array(ancho - f.length).fill("")] : f));
}

/** Un número como lo escribe una hoja: el español («1.234,5», «12 %») o el inglés («1,234.5»). */
export function numero(texto: string): number | null {
  const t = texto.trim();
  if (!t) return null;
  // cifras separadas por espacios («600 123 456», un teléfono) no son un número
  if (/\d\s+\d/.test(t)) return null;
  const n = leerNumero(t);
  if (n !== null) return n;
  const ingles = t.replace(/[€$%\s]/g, "").replace(/−/g, "-");
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(ingles)) {
    const v = Number(ingles.replace(/,/g, ""));
    return Number.isFinite(v) ? v : null;
  }
  return null;
}

/** Una rejilla con los NOMBRES en la primera columna y los números en las demás, como gráfico (o `null`). */
function comoGrafico(filas: string[][]): { datos: DatoPegado[]; series: string[] | null } | null {
  const columnas = filas[0]?.length ?? 0;
  if (!columnas) return null;
  // una sola columna: todo números (con un título arriba, si lo hay)
  if (columnas === 1) {
    const conTitulo = numero(filas[0][0]) === null;
    const cuerpo = conTitulo ? filas.slice(1) : filas;
    if (cuerpo.length < 2 || cuerpo.length > MAX_DATOS) return null;
    const valores = cuerpo.map((f) => numero(f[0]));
    if (valores.some((v) => v === null)) return null;
    return { datos: valores.map((v, i) => ({ etiqueta: String(i + 1), valor: v as number })), series: null };
  }
  const nSeries = columnas - 1;
  if (nSeries > MAX_SERIES) return null;
  // la primera fila es de nombres si sus casillas de números no lo son, o si son
  // AÑOS («Producto · 2023 · 2024») con la primera casilla vacía o de texto y
  // debajo otras cifras
  const esAno = (c: string) => /^(19|20)\d{2}$/.test(c.trim());
  const deAnos =
    filas[0].slice(1).every(esAno) &&
    (filas[0][0] === "" || numero(filas[0][0]) === null) &&
    filas.slice(1).some((f) => f.slice(1).some((c) => !esAno(c)));
  const conTitulo = deAnos || filas[0].slice(1).every((c) => numero(c) === null);
  const cuerpo = conTitulo ? filas.slice(1) : filas;
  if (cuerpo.length < 2 || cuerpo.length > MAX_DATOS) return null;
  const datos: DatoPegado[] = [];
  for (const f of cuerpo) {
    const valores = f.slice(1).map(numero);
    if (valores.some((v) => v === null) || !f[0]) return null;
    const [valor, ...otros] = valores as number[];
    datos.push({ etiqueta: f[0], valor, ...(otros.length ? { otros } : {}) });
  }
  const series =
    nSeries >= 2 ? filas[0].slice(1).map((c, i) => (conTitulo && c ? c : `Serie ${i + 1}`)) : null;
  return { datos, series };
}

const trasponer = (filas: string[][]) => filas[0].map((_, c) => filas.map((f) => f[c]));

/** Lo pegado, leído: gráfico, tabla o nada (`null`: se pega como siempre). */
export function leerPegado(texto: string): Pegado | null {
  if (!texto || texto.length > 200_000) return null;
  const filas = rejilla(texto);
  if (!filas.length) return null;
  const columnas = filas[0].length;
  const conTabuladores = texto.includes("\t");
  // sin tabuladores: una sola columna; solo vale como gráfico (un párrafo con
  // varias líneas es texto)
  if (!conTabuladores) {
    const g = comoGrafico(filas);
    return g ? { tipo: "grafico", ...g, filas } : null;
  }
  // una sola casilla con algo (aunque lleve un tabulador de más): texto
  if (filas.flat().filter((c) => c !== "").length < 2) return null;
  // una rejilla de verdad: casi todas las filas con 2 o más casillas con algo
  // (un código o un esquema con sangrías de tabulador tiene una por fila: texto)
  const conVarias = filas.filter((f) => f.filter((c) => c !== "").length >= 2).length;
  if (filas.length > 1 && (conVarias < 2 || conVarias < filas.length * 0.6)) return null;
  // de arriba abajo o, si no, al revés (nombres en la primera fila)
  const g = comoGrafico(filas) ?? (filas.length <= MAX_SERIES + 1 ? comoGrafico(trasponer(filas)) : null);
  if (g) return { tipo: "grafico", ...g, filas };
  const recortada = filas.length > MAX_TABLA || columnas > MAX_TABLA;
  return {
    tipo: "tabla",
    filas: filas.slice(0, MAX_TABLA).map((f) => f.slice(0, MAX_TABLA)),
    recortada,
  };
}
