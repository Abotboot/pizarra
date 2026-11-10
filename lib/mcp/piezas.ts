import type { PiezaGrafico, PiezaTabla } from "./esquemas";

/**
 * Las piezas del Plan 13 que pide el MCP (Plan 18), traducidas a los datos que
 * guarda la Pizarra (`customData.pizarraGrafico` y `.pizarraTabla`: vendor
 * element/pizarraGrafico.ts y pizarraTabla.ts). PURO (solo tipos de
 * esquemas.ts, que node borra): se prueba con node (`npm run probar:mcp`). Lo que sale aún pasa
 * por el limpiador de vendor (`pizarraGraficoDe`, `pizarraTablaDe`) en la pestaña.
 */

/** Un color como lo guardan los gráficos y las tablas: `#rrggbb` en minúsculas (el MCP admite `#rgb`, que ellos tirarían). */
export const colorLargo = (c: string): string => {
  const h = c.trim().toLowerCase();
  return /^#[0-9a-f]{3}$/.test(h) ? `#${[...h.slice(1)].map((x) => x + x).join("")}` : h;
};

/** Los datos de un gráfico (sin letra: el número de familia lo pone la pestaña). */
export function graficoDeMcp(p: Pick<PiezaGrafico, "grafico" | "datos" | "series" | "colores" | "valores" | "maximo" | "tamano">) {
  const series = p.series?.map((s) => ({ nombre: s.nombre, ...(s.color ? { color: colorLargo(s.color) } : {}) }));
  return {
    // el nombre del MCP y el de la Pizarra, iguales salvo este (esquemas.ts GRAFICOS_MCP)
    tipo: p.grafico === "barrasTumbadas" ? "barrasH" : p.grafico,
    datos: p.datos.map((d) => ({ etiqueta: d.etiqueta, valor: d.valor, ...(d.otros?.length ? { otros: d.otros } : {}) })),
    ...(p.colores?.length ? { colores: p.colores.map(colorLargo) } : {}),
    ...(p.valores === false ? { valores: false } : {}),
    ...(p.maximo ? { maximo: p.maximo } : {}),
    ...(series ? { series } : {}),
    ...(p.tamano ? { tam: p.tamano } : {}),
  };
}

type CeldaMcp = PiezaTabla["filas"][number][number];
const ALINEAR = { izquierda: "left", centro: "center", derecha: "right" } as const;

/** Una casilla de la tabla, como la guarda la Pizarra. */
export const celdaDeMcp = (c: CeldaMcp, tamTabla = 16) => {
  if (typeof c === "string") return { texto: c };
  // 2026-11-10, punto 5 B: el tamaño de la casilla y el formato por palabra
  // (el tamaño de un trozo, como proporción del de su casilla, como en la Pizarra)
  const tc = c.tamano ?? tamTabla;
  const rico = c.trozos?.map((t) => ({
    text: t.texto,
    ...(t.negrita ? { bold: true as const } : {}),
    ...(t.cursiva ? { italic: true as const } : {}),
    ...(t.subrayado ? { underline: true as const } : {}),
    ...(t.tachado ? { strike: true as const } : {}),
    ...(t.color ? { color: colorLargo(t.color) } : {}),
    ...(t.tamano && proporcionDeTamano(t.tamano, tc) ? { size: proporcionDeTamano(t.tamano, tc)! } : {}),
  }));
  return {
    // con `trozos`, su texto es el de los trozos (esquemas.ts `textoDeCelda`: aquí sin importarlo, PURO)
    texto: rico ? rico.map((t) => t.text).join("") : (c.texto ?? ""),
    ...(c.tamano ? { tam: c.tamano } : {}),
    ...(rico ? { rico } : {}),
    ...(c.negrita ? { negrita: true } : {}),
    ...(c.cursiva ? { cursiva: true } : {}),
    ...(c.subrayado ? { subrayado: true } : {}),
    ...(c.tachado ? { tachado: true } : {}),
    ...(c.color ? { color: colorLargo(c.color) } : {}),
    ...(c.relleno ? { relleno: colorLargo(c.relleno) } : {}),
    ...(c.alinear ? { alinear: ALINEAR[c.alinear] } : {}),
  };
};

/** Lo que mide de ancho cada columna si no se dice (como la tabla de «Más elementos»: 360 / 3). */
export const ANCHO_COLUMNA = 120;
/** El alto de una fila vacía, por su letra (el de una fila nueva: components/tabla/cambios.ts). */
export const altoDeFila = (tam: number) => tam * 2.4;

/**
 * Una tabla: las filas con el mismo número de casillas (las cortas, con casillas
 * vacías), los anchos de las columnas (los pedidos, o iguales) y cada fila del
 * alto de una vacía: la pestaña la hace crecer con su texto. Devuelve también su
 * caja (ancho y alto).
 */
export function tablaDeMcp(
  p: Pick<PiezaTabla, "filas" | "cabecera" | "colorCabecera" | "rayas" | "borde" | "anchos" | "tamano" | "ancho">,
  estiloBase: { cabecera: boolean; colorCabecera: string; rayas: boolean; borde: string },
) {
  const columnas = Math.max(...p.filas.map((f) => f.length));
  const tam = p.tamano ?? 16;
  const celdas = p.filas.map((f) => Array.from({ length: columnas }, (_, c) => (f[c] !== undefined ? celdaDeMcp(f[c], tam) : { texto: "" })));
  const pedidos = p.anchos?.slice(0, columnas) ?? [];
  const sinAncho = columnas - pedidos.length;
  // lo que queda del ancho pedido, repartido entre las que no dicen el suyo
  const resto = p.ancho !== undefined ? p.ancho - pedidos.reduce((a, b) => a + b, 0) : undefined;
  const porColumna = sinAncho > 0 && resto !== undefined && resto > 0 ? resto / sinAncho : ANCHO_COLUMNA;
  let anchos = [...pedidos, ...Array.from({ length: sinAncho }, () => porColumna)];
  const total = anchos.reduce((a, b) => a + b, 0);
  // con `ancho` y `anchos` a la vez, manda `ancho` (en proporción)
  if (p.ancho !== undefined && Math.abs(total - p.ancho) > 0.5) anchos = anchos.map((a) => (a / total) * p.ancho!);
  const ancho = anchos.reduce((a, b) => a + b, 0);
  const filas = celdas.map(() => altoDeFila(tam));
  return {
    tabla: {
      columnas: anchos,
      filas,
      celdas,
      estilo: {
        cabecera: p.cabecera ?? estiloBase.cabecera,
        colorCabecera: p.colorCabecera ? colorLargo(p.colorCabecera) : estiloBase.colorCabecera,
        rayas: p.rayas ?? estiloBase.rayas,
        borde: p.borde ? colorLargo(p.borde) : estiloBase.borde,
      },
      tam,
    },
    ancho,
    alto: filas.reduce((a, b) => a + b, 0),
  };
}

/**
 * El tamaño de una imagen en la pizarra: el pedido; con uno solo, el otro en
 * proporción; sin ninguno, el suyo, hasta `maximo` de ancho.
 */
export function cajaDeImagen(natural: { ancho: number; alto: number }, pedido: { ancho?: number; alto?: number }, maximo = 480) {
  const w = natural.ancho > 0 ? natural.ancho : 300;
  const h = natural.alto > 0 ? natural.alto : 150;
  if (pedido.ancho && pedido.alto) return { ancho: pedido.ancho, alto: pedido.alto };
  if (pedido.ancho) return { ancho: pedido.ancho, alto: (pedido.ancho * h) / w };
  if (pedido.alto) return { ancho: (pedido.alto * w) / h, alto: pedido.alto };
  const escala = Math.min(1, maximo / w);
  return { ancho: w * escala, alto: h * escala };
}

/**
 * El `size` de un trozo de texto (vendor `RichTextMarks.size`): su tamaño como
 * proporción de la letra de la caja, con 4 decimales, entre 0,05 y 20. `null`
 * si es el mismo (1 no se guarda).
 */
export function proporcionDeTamano(tamano: number, letra: number): number | null {
  if (!(letra > 0) || !(tamano > 0)) return null;
  const p = Math.round(Math.min(20, Math.max(0.05, tamano / letra)) * 10000) / 10000;
  return p === 1 ? null : p;
}
