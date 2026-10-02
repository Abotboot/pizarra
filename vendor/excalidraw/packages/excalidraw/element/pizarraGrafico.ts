/**
 * PIZARRA (Plan 13): los GRÁFICOS de «Más elementos» (4, los que eligió
 * Alejandro: barras, líneas, circular o anillo y barra de progreso).
 *
 * Un gráfico es un rectángulo con `customData.pizarraGrafico` (sus datos); lo
 * que se dibuja sale de aquí: de los datos a trazos dentro de la caja
 * (element/pizarraDibujo.ts), y el pintado los pasa al lienzo y al SVG. Al
 * cambiar un número, el dibujo se pone al día solo (es el mismo cálculo).
 *
 * - Números al estilo español (1.234,5), etiquetas cortadas con «…».
 * - Nada se sale de la caja: la letra y los márgenes van con su tamaño.
 * - El color de los textos y de los ejes es el del elemento (`strokeColor`);
 *   el de las barras, trozos y líneas, `colores` (se repiten si hay más datos).
 *
 * PURO: de pizarraDibujo.ts solo TIPOS (`npm run probar:graficos`).
 */

import type { PizarraLetra, PizarraTrazo } from "./pizarraDibujo";
import {
  PIZARRA_MIN_SOBRE_TEXTO,
  pizarraAjustarTramos,
  pizarraLetrasDe,
  pizarraQuitarTramo,
  pizarraTramoDeRaya,
  pizarraTramosEnTexto,
  pizarraTramosValidos,
  pizarraAplicarTramo,
  pizarraSinEspaciosEnLasPuntas,
  type PizarraLineaTramos,
  type PizarraTramo,
} from "./pizarraTramos";

export const PIZARRA_TIPOS_GRAFICO = [
  "barras",
  "barrasH",
  "lineas",
  "circular",
  "anillo",
  "progreso",
] as const;
export type PizarraTipoGrafico = (typeof PIZARRA_TIPOS_GRAFICO)[number];

export type PizarraDatoGrafico = {
  etiqueta: string;
  valor: number;
  /** PIZARRA (2026-09-29): con varias series, los valores de la 2.ª, 3.ª… */
  otros?: number[];
};

/** Una serie (una línea, o las barras de un color): su nombre y su color. */
export type PizarraSerie = { nombre: string; color: string };
/** Como mucho, 5 líneas (o series de barras). */
export const PIZARRA_GRAFICO_MAX_SERIES = 5;

export type PizarraGrafico = {
  tipo: PizarraTipoGrafico;
  datos: PizarraDatoGrafico[];
  colores: string[];
  /** Enseñar el número de cada dato (sí, si no se dice). */
  valores?: boolean;
  /** La barra de progreso: de cuánto (100, si no se dice: un porcentaje). */
  maximo?: number;
  /**
   * PIZARRA (2026-09-29): VARIAS LÍNEAS (o barras juntas por dato), de 2 a 5.
   * Sin esto, una sola serie, como siempre (y el color, uno por dato). Solo lo
   * usan «Líneas», «Barras» y «Barras horizontales»; los demás, la primera.
   */
  series?: PizarraSerie[];
  /**
   * PIZARRA (2026-09-29, auditoría de coherencia): el TAMAÑO de su letra, en px
   * de la pizarra (el «Tamaño» de su barra, el de los textos). Sin esto, «Auto»:
   * el que le toca por su tamaño (`pizarraTamGrafico`).
   */
  tam?: number;
  /** Y su LETRA (el número de familia; Inter, si no se dice: pizarraPiezas.ts). */
  letra?: number;
  /**
   * PIZARRA (Plan 23): lo que el SUBRAYADOR resaltó, por texto del gráfico (su
   * `clave`: `etiqueta:2`, `leyenda:0`, `valor:1:0`…). Cada uno guarda el texto
   * sobre el que se resaltó, y al dibujar se recoloca sobre el de ahora.
   */
  resaltados?: Record<string, PizarraResaltadoGrafico>;
};

export type PizarraResaltadoGrafico = { texto: string; tramos: PizarraTramo[] };

export const PIZARRA_GRAFICO_MAX_DATOS = 12;
/** El tamaño de letra más grande que se puede poner (el del «Tamaño» de los textos). */
const TAM_MAXIMO = 999;
/** Los colores de fábrica (los fuertes de la paleta de la Pizarra). */
export const PIZARRA_GRAFICO_COLORES = [
  "#1971c2",
  "#2f9e44",
  "#f08c00",
  "#e03131",
  "#7048e8",
  "#0c8599",
  "#e8590c",
  "#c2255c",
];
const GRIS_REJILLA = "#dee2e6";
const GRIS_PISTA = "#e9ecef";
const RE_COLOR = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;
const RE_CLAVE = /^[a-z]{1,12}(:\d{1,3}){0,2}$/;
const MAX_RESALTADOS = 200;

/** Lo resaltado que llega de un archivo, comprobado (los que no valen, fuera). */
const resaltadosDe = (valor: unknown): Record<string, PizarraResaltadoGrafico> | null => {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) {
    return null;
  }
  const salida: Record<string, PizarraResaltadoGrafico> = {};
  for (const [clave, r] of Object.entries(valor as Record<string, any>).slice(0, MAX_RESALTADOS)) {
    if (!RE_CLAVE.test(clave) || typeof r?.texto !== "string") {
      continue;
    }
    const texto = r.texto.slice(0, 200);
    const tramos = pizarraTramosValidos(r.tramos, texto.length);
    if (tramos.length) {
      salida[clave] = { texto, tramos };
    }
  }
  return Object.keys(salida).length ? salida : null;
};

/** Números al estilo español: 1.234,5 (los de 4 cifras sin punto, como la RAE). */
export const pizarraNumero = (valor: number, decimales = 2) => {
  if (!Number.isFinite(valor)) {
    return "";
  }
  const redondo = Math.round(valor * 10 ** decimales) / 10 ** decimales;
  const [entero, fraccion] = Math.abs(redondo).toString().split(".");
  const conPuntos =
    entero.length > 4 ? entero.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : entero;
  return `${redondo < 0 ? "−" : ""}${conPuntos}${fraccion ? `,${fraccion}` : ""}`;
};

/** El gráfico de un elemento (comprobado), o `null`. */
export const pizarraGraficoDe = (
  elemento:
    | { type: string; customData?: Record<string, any> | null }
    | null
    | undefined,
): PizarraGrafico | null => {
  const g = elemento?.type === "rectangle" ? elemento.customData?.pizarraGrafico : null;
  if (!g || typeof g !== "object" || !PIZARRA_TIPOS_GRAFICO.includes(g.tipo)) {
    return null;
  }
  const numeroOCero = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
  const series: PizarraSerie[] = (Array.isArray(g.series) ? g.series : [])
    .slice(0, PIZARRA_GRAFICO_MAX_SERIES)
    .map((x: any, i: number) => ({
      nombre: typeof x?.nombre === "string" ? x.nombre.slice(0, 40) : `Serie ${i + 1}`,
      color:
        typeof x?.color === "string" && RE_COLOR.test(x.color)
          ? x.color
          : PIZARRA_GRAFICO_COLORES[i % PIZARRA_GRAFICO_COLORES.length],
    }));
  const conSeries = series.length >= 2;
  const datos = (Array.isArray(g.datos) ? g.datos : [])
    .slice(0, PIZARRA_GRAFICO_MAX_DATOS)
    .map((d: any) => ({
      etiqueta: typeof d?.etiqueta === "string" ? d.etiqueta.slice(0, 80) : "",
      valor: numeroOCero(d?.valor),
      ...(conSeries
        ? {
            otros: Array.from({ length: series.length - 1 }, (_, j) =>
              numeroOCero(Array.isArray(d?.otros) ? d.otros[j] : 0),
            ),
          }
        : {}),
    }));
  const colores = (Array.isArray(g.colores) ? g.colores : []).filter(
    (c: unknown): c is string => typeof c === "string" && RE_COLOR.test(c),
  );
  const resaltados = resaltadosDe(g.resaltados);
  return {
    tipo: g.tipo,
    datos,
    colores: colores.length ? colores : PIZARRA_GRAFICO_COLORES,
    valores: g.valores !== false,
    ...(typeof g.maximo === "number" && Number.isFinite(g.maximo) && g.maximo > 0
      ? { maximo: g.maximo }
      : {}),
    ...(conSeries ? { series } : {}),
    ...(typeof g.tam === "number" && g.tam >= 1 && g.tam <= TAM_MAXIMO ? { tam: g.tam } : {}),
    ...(typeof g.letra === "number" && Number.isInteger(g.letra) ? { letra: g.letra } : {}),
    ...(resaltados ? { resaltados } : {}),
  };
};

/** Los valores de un dato, uno por serie (con una serie, solo el suyo). */
export const pizarraValoresDe = (g: Pick<PizarraGrafico, "series">, d: PizarraDatoGrafico) =>
  g.series && g.series.length >= 2 ? [d.valor, ...(d.otros ?? [])].slice(0, g.series.length) : [d.valor];

const entre = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

/** Un paso «bonito» (1, 2, 2,5, 5 o 10 × 10ⁿ) de al menos `v`. */
const pasoBonito = (v: number) => {
  if (!(v > 0)) {
    return 1;
  }
  const e = 10 ** Math.floor(Math.log10(v));
  const f = v / e;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
};

/** Las marcas del eje (de un valor redondo a otro, 3-6 marcas). */
export const pizarraMarcasEje = (minimo: number, maximo: number) => {
  const bajo = Math.min(0, minimo);
  const alto = Math.max(0, maximo);
  const paso = pasoBonito((alto - bajo || 1) / 4);
  const desde = Math.floor(bajo / paso) * paso;
  const hasta = Math.max(desde + paso, Math.ceil(alto / paso) * paso);
  const marcas: number[] = [];
  for (let v = desde; v <= hasta + paso / 1000; v += paso) {
    marcas.push(Math.round(v * 1e6) / 1e6);
  }
  return { desde, hasta, marcas };
};

/** Cuántos decimales enseñar: los de los datos, como mucho 2. */
const decimalesDe = (valores: readonly number[]) =>
  Math.min(
    2,
    Math.max(
      0,
      ...valores.map((v) => {
        const partes = String(Math.round(v * 100) / 100).split(".");
        return partes[1]?.length ?? 0;
      }),
    ),
  );

/**
 * El tamaño de la letra de un gráfico: el elegido o, en «Auto», el que le toca
 * por su tamaño. La barra de progreso es baja por naturaleza: en «Auto» su letra
 * sale de su ANCHO, para que sea la misma que la de un gráfico de barras de ese
 * ancho (360 → 14,4) y no la de su franja (con tres barras salía diminuta).
 */
export const pizarraTamGrafico = (
  g: Pick<PizarraGrafico, "tipo" | "tam">,
  ancho: number,
  alto: number,
) =>
  g.tam ??
  // redondeado a la décima (si no, 240 × 0,06 = 14,399… y 360 × 0,04 = 14,4)
  Math.round(
    (g.tipo === "progreso"
      ? entre(ancho * 0.04, 7, 22)
      : entre(Math.min(ancho, alto) * 0.06, 7, 22)) * 10,
  ) / 10;

/** Lo que mide como poco cada franja de la barra de progreso para que quepa su letrero. */
const franjaProgreso = (tam: number) => Math.ceil(Math.max(36, (tam * 1.9) / 0.7 + tam * 0.6));

/**
 * El alto que necesita una barra de progreso para que el letrero de cada barra
 * quepa con su letra (la Pizarra lo hace crecer hasta aquí al cambiar sus
 * datos, su tipo o su tamaño).
 */
export const pizarraAltoProgreso = (
  g: Pick<PizarraGrafico, "tipo" | "tam" | "datos">,
  ancho: number,
) => franjaProgreso(pizarraTamGrafico(g, ancho, 0)) * Math.max(1, g.datos.length);

/**
 * El dibujo de un gráfico en una caja de `ancho × alto`, SIN el resaltado del
 * subrayador. `tinta`: el color de los textos y los ejes.
 */
const graficoDibujoBase = (
  g: PizarraGrafico,
  ancho: number,
  alto: number,
  tinta: string,
  letra: PizarraLetra,
): PizarraTrazo[] => {
  if (ancho < 4 || alto < 4) {
    return [];
  }
  const lado = Math.min(ancho, alto);
  const tam = pizarraTamGrafico(g, ancho, alto);
  const margen = entre(lado * 0.05, 3, 24);
  const color = (i: number) => g.colores[i % g.colores.length];
  // los decimales, de TODOS los números (también los de la 2.ª serie y
  // siguientes: si no, un 2,5 de otra línea saldría «3»)
  const decimales = decimalesDe(g.datos.flatMap((d) => pizarraValoresDe(g, d)));
  const numero = (v: number) => pizarraNumero(v, decimales);
  const trazos: PizarraTrazo[] = [];
  const texto = (
    x: number,
    y: number,
    t: string,
    opciones: Partial<Extract<PizarraTrazo, { t: "texto" }>> = {},
  ) =>
    trazos.push({
      t: "texto",
      x,
      y,
      texto: t,
      tam,
      color: tinta,
      alinear: "center",
      base: "middle",
      ...opciones,
      // el texto entero (antes de cortarlo con «…») de los que se pueden subrayar
      ...(opciones.clave && opciones.completo === undefined ? { completo: t } : {}),
    });

  /**
   * PIZARRA (2026-09-29): la leyenda de las series (cuadrado de color y
   * nombre), centrada abajo del todo; si no caben en una fila, en varias.
   * Devuelve el alto que ocupa.
   */
  const leyenda = (series: readonly PizarraSerie[]) => {
    const fila = tam * 1.6;
    const hueco = tam * 1.2;
    const piezas = series.map((x, j) => ({ ...x, j, ancho: tam * 1.3 + letra.medir(x.nombre, tam) }));
    const filas: (typeof piezas)[] = [[]];
    let ocupado = 0;
    for (const p of piezas) {
      const actual = filas[filas.length - 1];
      if (actual.length && ocupado + hueco + p.ancho > ancho - margen) {
        filas.push([p]);
        ocupado = p.ancho;
      } else {
        ocupado += (actual.length ? hueco : 0) + p.ancho;
        actual.push(p);
      }
    }
    const altoTotal = filas.length * fila + margen * 0.3;
    filas.forEach((f, i) => {
      const total = f.reduce((a, p) => a + p.ancho, 0) + hueco * (f.length - 1);
      let x = Math.max(0, (ancho - total) / 2);
      const y = alto - altoTotal + fila * (i + 0.5);
      for (const p of f) {
        trazos.push({ t: "rect", x, y: y - tam * 0.4, ancho: tam * 0.8, alto: tam * 0.8, relleno: p.color, radio: tam * 0.15 });
        texto(x + tam * 1.3, y, letra.cortar(p.nombre, ancho - x - tam * 1.3, tam), {
          alinear: "left",
          clave: `leyenda:${p.j}`,
          completo: p.nombre,
        });
        x += p.ancho + hueco;
      }
    });
    return altoTotal;
  };

  switch (g.tipo) {
    case "progreso": {
      // PIZARRA (2026-09-29): una barra por dato, una debajo de otra, cada una
      // en su franja de la caja y con su color. Con un solo dato, lo de antes.
      const datos = g.datos.length ? g.datos : [{ etiqueta: "", valor: 0 }];
      const maximo = g.maximo ?? 100;
      const franja = alto / datos.length;
      datos.forEach((dato, i) => {
        const y0 = franja * i;
        const fraccion = entre(dato.valor / maximo, 0, 1);
        const cifra =
          maximo === 100
            ? `${pizarraNumero(fraccion * 100, 0)} %`
            : `${numero(dato.valor)} de ${numero(maximo)}`;
        const grueso = entre(franja * 0.3, 4, 32);
        // PIZARRA (2026-09-29): la letra, la del gráfico entero (no la de su
        // franja). Si alguien lo aplasta y no cabe, baja lo justo; por debajo de
        // 7 (o del tamaño elegido, si es menor), sin letrero
        const tamFila = Math.min(tam, (franja - grueso) / 1.9);
        const conLetrero = tamFila >= Math.min(tam, 7);
        const arriba = y0 + (franja - grueso - (conLetrero ? tamFila * 1.9 : 0)) / 2;
        const pista = arriba + (conLetrero ? tamFila * 1.9 : 0);
        if (conLetrero) {
          const anchoCifra = letra.medir(cifra, tamFila, true);
          const y = arriba + tamFila * 0.6;
          texto(
            margen * 0.2,
            y,
            letra.cortar(dato.etiqueta, ancho - anchoCifra - tamFila, tamFila),
            { alinear: "left", tam: tamFila, clave: `progreso:${i}`, completo: dato.etiqueta },
          );
          texto(ancho - margen * 0.2, y, cifra, {
            alinear: "right",
            negrita: true,
            tam: tamFila,
            clave: `cifra:${i}`,
          });
        }
        trazos.push({
          t: "rect",
          x: 0,
          y: pista,
          ancho,
          alto: grueso,
          relleno: GRIS_PISTA,
          radio: grueso / 2,
        });
        if (fraccion > 0) {
          trazos.push({
            t: "rect",
            x: 0,
            y: pista,
            ancho: Math.max(grueso, ancho * fraccion),
            alto: grueso,
            relleno: color(i),
            radio: grueso / 2,
          });
        }
      });
      return trazos;
    }

    case "circular":
    case "anillo": {
      const positivos = g.datos.map((d) => Math.max(0, d.valor));
      const total = positivos.reduce((a, b) => a + b, 0);
      const textoLeyenda = (d: PizarraDatoGrafico) =>
        `${d.etiqueta}${
          g.valores !== false && total > 0
            ? ` · ${pizarraNumero((Math.max(0, d.valor) / total) * 100, 0)} %`
            : ""
        }`;
      // la leyenda, a la derecha si es apaisado (con el ancho que pide, entre
      // el 30 y el 55 % del gráfico); si no, debajo
      const aLaDerecha = ancho >= alto * 1.15;
      const filaLeyenda = tam * 1.5;
      const pideLeyenda =
        Math.max(0, ...g.datos.map((d) => letra.medir(textoLeyenda(d), tam))) + tam * 1.3 + margen;
      const anchoLeyenda = aLaDerecha ? entre(pideLeyenda, ancho * 0.3, ancho * 0.55) : ancho;
      const altoLeyenda = aLaDerecha ? 0 : Math.min(alto * 0.45, g.datos.length * filaLeyenda);
      const zonaAncho = aLaDerecha ? ancho - anchoLeyenda : ancho;
      const zonaAlto = alto - altoLeyenda;
      const r = Math.max(2, Math.min(zonaAncho, zonaAlto) / 2 - margen);
      const cx = zonaAncho / 2;
      const cy = zonaAlto / 2;
      const r0 = g.tipo === "anillo" ? r * 0.58 : 0;
      if (total <= 0) {
        trazos.push({ t: "sector", x: cx, y: cy, r, r0, desde: 0, hasta: Math.PI * 2, relleno: GRIS_PISTA });
      } else {
        let angulo = 0;
        positivos.forEach((v, i) => {
          if (v <= 0) {
            return;
          }
          const paso = (v / total) * Math.PI * 2;
          trazos.push({
            t: "sector",
            x: cx,
            y: cy,
            r,
            r0,
            desde: angulo,
            hasta: angulo + paso,
            relleno: color(i),
            // una raya blanca entre trozos (como en Canva)
            borde: positivos.filter((p) => p > 0).length > 1 ? "#ffffff" : undefined,
          });
          angulo += paso;
        });
      }
      // la leyenda: cuadrado de color, nombre y porcentaje
      const filas = Math.max(
        0,
        Math.min(
          g.datos.length,
          Math.floor((aLaDerecha ? alto - margen * 2 : altoLeyenda) / filaLeyenda),
        ),
      );
      const x0 = aLaDerecha ? zonaAncho : margen;
      const y0 = aLaDerecha ? (alto - filas * filaLeyenda) / 2 : zonaAlto;
      const anchoFila = (aLaDerecha ? anchoLeyenda - margen : ancho - margen * 2) - tam * 1.5;
      for (let i = 0; i < filas; i++) {
        const d = g.datos[i];
        const y = y0 + i * filaLeyenda + filaLeyenda / 2;
        trazos.push({ t: "rect", x: x0, y: y - tam * 0.4, ancho: tam * 0.8, alto: tam * 0.8, relleno: color(i), radio: tam * 0.15 });
        texto(x0 + tam * 1.3, y, letra.cortar(textoLeyenda(d), anchoFila, tam), {
          alinear: "left",
          clave: `circular:${i}`,
          completo: textoLeyenda(d),
        });
      }
      return trazos;
    }

    case "barrasH": {
      const n = Math.max(1, g.datos.length);
      const series = g.series && g.series.length >= 2 ? g.series : null;
      const k = series ? series.length : 1;
      const zonaAlto = alto - (series ? leyenda(series) : 0);
      const valoresDe = (d: PizarraDatoGrafico) => pizarraValoresDe(g, d);
      const etiquetas = g.datos.map((d) => d.etiqueta);
      const anchoEtiquetas = Math.min(
        ancho * 0.35,
        Math.max(0, ...etiquetas.map((e) => letra.medir(e, tam))) + tam * 0.6,
      );
      const anchoValores = g.valores !== false
        ? Math.max(0, ...g.datos.flatMap((d) => valoresDe(d).map((v) => letra.medir(numero(v), tam)))) + tam * 0.6
        : 0;
      const x0 = anchoEtiquetas;
      const zona = Math.max(1, ancho - x0 - anchoValores - margen * 0.5);
      const hueco = (zonaAlto - margen) / n;
      const grueso = hueco * 0.62;
      const unaBarra = grueso / k;
      const maximo = Math.max(0, ...g.datos.flatMap(valoresDe)) || 1;
      // la raya del cero
      trazos.push({ t: "linea", puntos: [[x0, margen / 2], [x0, zonaAlto - margen / 2]], color: GRIS_REJILLA, grosor: 1 });
      g.datos.forEach((d, i) => {
        const y = margen / 2 + hueco * i + (hueco - grueso) / 2;
        texto(x0 - tam * 0.4, y + grueso / 2, letra.cortar(d.etiqueta, anchoEtiquetas - tam * 0.6, tam), {
          alinear: "right",
          clave: `etiqueta:${i}`,
          completo: d.etiqueta,
        });
        valoresDe(d).forEach((v, j) => {
          const yb = y + unaBarra * j;
          const largo = (Math.max(0, v) / maximo) * zona;
          const hb = series ? unaBarra * 0.88 : unaBarra;
          if (largo > 0) {
            trazos.push({
              t: "rect",
              x: x0,
              y: yb,
              ancho: largo,
              alto: hb,
              relleno: series ? series[j].color : color(i),
              radio: Math.min(4, hb / 4),
            });
          }
          if (g.valores !== false) {
            texto(x0 + largo + tam * 0.4, yb + hb / 2, numero(v), {
              alinear: "left",
              tam: series ? tam * 0.85 : tam,
              clave: `valor:${i}:${j}`,
            });
          }
        });
      });
      return trazos;
    }

    case "barras":
    case "lineas": {
      const n = Math.max(1, g.datos.length);
      const series = g.series && g.series.length >= 2 ? g.series : null;
      const k = series ? series.length : 1;
      const valoresDe = (d: PizarraDatoGrafico) => pizarraValoresDe(g, d);
      const todos = g.datos.flatMap(valoresDe);
      const eje = pizarraMarcasEje(Math.min(0, ...todos), Math.max(0, ...todos));
      const marcasTexto = eje.marcas.map((v) => pizarraNumero(v, 2));
      const anchoEje = Math.max(0, ...marcasTexto.map((t) => letra.medir(t, tam * 0.9))) + tam * 0.6;
      const abajo = tam * 1.8 + (series ? leyenda(series) : 0);
      const arriba = g.valores !== false ? tam * 1.5 : margen;
      const x0 = anchoEje;
      const x1 = ancho - margen * 0.5;
      const y0 = arriba;
      const y1 = alto - abajo;
      if (x1 - x0 < 4 || y1 - y0 < 4) {
        return trazos;
      }
      const yDe = (v: number) => y1 - ((v - eje.desde) / (eje.hasta - eje.desde)) * (y1 - y0);
      // la rejilla y sus números
      eje.marcas.forEach((v, i) => {
        const y = yDe(v);
        trazos.push({ t: "linea", puntos: [[x0, y], [x1, y]], color: GRIS_REJILLA, grosor: 1 });
        texto(x0 - tam * 0.4, y, marcasTexto[i], {
          alinear: "right",
          tam: tam * 0.9,
          opacidad: 0.65,
          clave: `eje:${i}`,
        });
      });
      const hueco = (x1 - x0) / n;
      const cero = yDe(0);
      if (g.tipo === "barras") {
        const grueso = hueco * 0.62;
        const unaBarra = grueso / k;
        g.datos.forEach((d, i) => {
          valoresDe(d).forEach((v, j) => {
            const wb = series ? unaBarra * 0.88 : unaBarra;
            const x = x0 + hueco * i + (hueco - grueso) / 2 + unaBarra * j;
            const y = yDe(v);
            const top = Math.min(y, cero);
            const altoBarra = Math.abs(cero - y);
            if (altoBarra > 0) {
              trazos.push({
                t: "rect",
                x,
                y: top,
                ancho: wb,
                alto: altoBarra,
                relleno: series ? series[j].color : color(i),
                radio: Math.min(4, wb / 4),
              });
            }
            if (g.valores !== false) {
              texto(x + wb / 2, v >= 0 ? top - tam * 0.7 : top + altoBarra + tam * 0.7, numero(v), {
                tam: series ? tam * 0.8 : tam,
                clave: `valor:${i}:${j}`,
              });
            }
          });
        });
      } else {
        const grueso = entre(lado * 0.012, 1.5, 4);
        for (let j = 0; j < k; j++) {
          const colorLinea = series ? series[j].color : color(0);
          const puntos = g.datos.map((d, i) => [x0 + hueco * (i + 0.5), yDe(valoresDe(d)[j] ?? 0)] as const);
          trazos.push({ t: "linea", puntos, color: colorLinea, grosor: grueso });
          puntos.forEach(([x, y], i) => {
            trazos.push({ t: "circulo", x, y, r: grueso * 1.6, relleno: "#ffffff", borde: colorLinea, grosor: grueso });
            if (g.valores !== false) {
              texto(x, y - tam * 0.9, numero(valoresDe(g.datos[i])[j] ?? 0), {
                tam: series ? tam * 0.8 : tam,
                clave: `valor:${i}:${j}`,
              });
            }
          });
        }
      }
      // las etiquetas de abajo
      g.datos.forEach((d, i) => {
        texto(x0 + hueco * (i + 0.5), y1 + (tam * 1.8) / 2, letra.cortar(d.etiqueta, hueco - tam * 0.3, tam), {
          opacidad: 0.8,
          clave: `etiqueta:${i}`,
          completo: d.etiqueta,
        });
      });
      return trazos;
    }
  }
};

// ── El subrayador en un gráfico (Plan 23) ─────────────────────────────────────

type TrazoTexto = Extract<PizarraTrazo, { t: "texto" }>;

/** Lo que enseña un texto: sin el «…» con que se cortó. */
const visibleDe = (t: TrazoTexto) => (t.completo !== undefined && t.texto !== t.completo && t.texto.endsWith("…") ? t.texto.slice(0, -1) : t.texto);

/** El renglón de un texto de gráfico: su caja (alto = 1,2 veces la letra, centrada en `y`). */
const bandaDe = (t: TrazoTexto) => ({ top: t.y - t.tam * 0.6, alto: t.tam * 1.2 });

const inicioDeTexto = (t: TrazoTexto, ancho: number) => (t.alinear === "left" ? t.x : t.alinear === "right" ? t.x - ancho : t.x - ancho / 2);

/** Los tramos de un texto del gráfico (por su clave), recolocados sobre el texto que tiene ahora. */
export const pizarraResaltadoDeClave = (g: Pick<PizarraGrafico, "resaltados">, clave: string, textoActual: string): PizarraTramo[] => {
  const r = g.resaltados?.[clave];
  return r ? pizarraTramosEnTexto(pizarraAjustarTramos(r.tramos, r.texto, textoActual), textoActual.length) : [];
};

/** Los resaltados con un tramo más (sin espacios en las puntas), sobre el texto de ahora. */
export const pizarraResaltadosConTramo = (
  resaltados: PizarraGrafico["resaltados"],
  clave: string,
  textoActual: string,
  desde: number,
  hasta: number,
  color: string,
): Record<string, PizarraResaltadoGrafico> => {
  const salida = { ...resaltados };
  const limpio = pizarraSinEspaciosEnLasPuntas(textoActual, desde, hasta);
  const previos = pizarraResaltadoDeClave({ resaltados }, clave, textoActual);
  const tramos = limpio ? pizarraAplicarTramo(previos, limpio.desde, limpio.hasta, color) : previos;
  if (tramos.length) {
    salida[clave] = { texto: textoActual, tramos };
  } else {
    delete salida[clave];
  }
  return salida;
};

/**
 * Los resaltados sin el de ese tramo de ese texto; sin `clave`, todos. `textos`
 * dice qué texto tiene cada clave ahora (para recolocar lo que se queda).
 */
export const pizarraResaltadosSin = (
  resaltados: PizarraGrafico["resaltados"],
  clave?: string,
  textoActual?: string,
  desde = 0,
  hasta = Infinity,
): Record<string, PizarraResaltadoGrafico> => {
  if (clave === undefined) {
    return {};
  }
  const salida = { ...resaltados };
  const tramos = pizarraQuitarTramo(pizarraResaltadoDeClave({ resaltados }, clave, textoActual ?? ""), desde, hasta);
  if (tramos.length) {
    salida[clave] = { texto: textoActual ?? "", tramos };
  } else {
    delete salida[clave];
  }
  return salida;
};

/**
 * El dibujo de un gráfico en una caja de `ancho × alto`: el de siempre y, detrás
 * de cada texto que el subrayador resaltó, el color de sus letras. Un gráfico sin
 * nada resaltado sale idéntico (el mismo arreglo de trazos).
 */
export const pizarraGraficoDibujo = (
  g: PizarraGrafico,
  ancho: number,
  alto: number,
  tinta: string,
  letra: PizarraLetra,
): PizarraTrazo[] => {
  const base = graficoDibujoBase(g, ancho, alto, tinta, letra);
  if (!g.resaltados) {
    return base;
  }
  const salida: PizarraTrazo[] = [];
  for (const t of base) {
    if (t.t === "texto" && t.clave && g.resaltados[t.clave]) {
      const completo = t.completo ?? t.texto;
      const visible = visibleDe(t);
      const tramos = pizarraResaltadoDeClave(g, t.clave, completo);
      const negrita = !!t.negrita;
      const medir = (x: string) => letra.medir(x, t.tam, negrita, t.cursiva);
      const x0 = inicioDeTexto(t, medir(t.texto));
      const { top, alto: altoLinea } = bandaDe(t);
      for (const tr of tramos) {
        const a = Math.min(tr.desde, visible.length);
        const b = Math.min(tr.hasta, visible.length);
        if (b <= a) {
          continue;
        }
        const xa = x0 + medir(visible.slice(0, a));
        salida.push({
          t: "rect",
          x: xa,
          y: top,
          ancho: x0 + medir(visible.slice(0, b)) - xa,
          alto: altoLinea,
          relleno: tr.color,
          ...(t.opacidad !== undefined ? { opacidad: t.opacidad } : {}),
        });
      }
    }
    salida.push(t);
  }
  return salida;
};

/**
 * Qué letras de qué textos de un gráfico cubre una raya del subrayador.
 * `puntos`: la línea central de la raya, en las coordenadas de la caja del
 * gráfico (0, 0 arriba a la izquierda, sin girar). Cuenta si va por UN renglón
 * (al menos el 70 % de sus puntos: un barrido en vertical no es subrayar) y,
 * dentro de él, por cada texto que cruza vale la misma cuenta que en un texto.
 * Devuelve el tramo de cada texto, en su texto ENTERO (`texto`), con su `clave`.
 */
export const pizarraGraficoTramoDeRaya = (
  g: PizarraGrafico,
  ancho: number,
  alto: number,
  tinta: string,
  letra: PizarraLetra,
  puntos: readonly (readonly [number, number])[],
): { clave: string; texto: string; desde: number; hasta: number }[] | null => {
  if (!puntos.length) {
    return null;
  }
  const candidatos = graficoDibujoBase(g, ancho, alto, tinta, letra).filter(
    (t): t is TrazoTexto => t.t === "texto" && !!t.clave && t.texto !== "",
  );
  if (!candidatos.length) {
    return null;
  }
  // puntos cada cuarto de letra
  const paso = Math.max(1, Math.min(...candidatos.map((t) => t.tam)) / 4);
  const densos: [number, number][] = [[puntos[0][0], puntos[0][1]]];
  for (let i = 1; i < puntos.length; i++) {
    const [ax, ay] = puntos[i - 1];
    const [bx, by] = puntos[i];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / paso));
    for (let k = 1; k <= n; k++) {
      densos.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
    }
  }
  // el renglón (los textos que están a la misma altura) por el que más pasa
  const enBanda = (t: TrazoTexto, y: number) => {
    const { top, alto: a } = bandaDe(t);
    return y >= top && y < top + a;
  };
  let mejor: TrazoTexto | null = null;
  let mejorCuenta = 0;
  for (const t of candidatos) {
    const cuenta = densos.filter(([, y]) => enBanda(t, y)).length;
    if (cuenta > mejorCuenta) {
      mejorCuenta = cuenta;
      mejor = t;
    }
  }
  if (!mejor || mejorCuenta / densos.length < PIZARRA_MIN_SOBRE_TEXTO) {
    return null;
  }
  const renglon = candidatos.filter((t) => Math.abs(t.y - mejor!.y) < mejor!.tam * 0.3);
  const salida: { clave: string; texto: string; desde: number; hasta: number }[] = [];
  for (const t of renglon) {
    const visible = visibleDe(t);
    const medir = (x: string) => letra.medir(x, t.tam, !!t.negrita, t.cursiva);
    const anchoTexto = medir(t.texto);
    const x0 = inicioDeTexto(t, anchoTexto);
    const { top, alto: altoLinea } = bandaDe(t);
    const hold = t.tam;
    const suyos = densos.filter(([x, y]) => enBanda(t, y) && x >= x0 - hold && x <= x0 + anchoTexto + hold);
    if (!suyos.length) {
      continue;
    }
    const linea: PizarraLineaTramos = {
      top,
      alto: altoLinea,
      x: x0,
      ancho: anchoTexto,
      celdas: () =>
        pizarraLetrasDe(visible).map(([a, b]) => ({
          desde: a,
          hasta: b,
          x0: x0 + medir(visible.slice(0, a)),
          x1: x0 + medir(visible.slice(0, b)),
        })),
    };
    const tramo = pizarraTramoDeRaya([linea], suyos);
    if (tramo) {
      salida.push({ clave: t.clave!, texto: t.completo ?? t.texto, ...tramo });
    }
  }
  return salida.length ? salida : null;
};

/** ¿Tiene algo resaltado el gráfico? */
export const pizarraGraficoConResaltado = (g: Pick<PizarraGrafico, "resaltados">) => !!g.resaltados && Object.keys(g.resaltados).length > 0;

/**
 * Los resaltados al quitar un DATO del gráfico: se va el de ese dato y los de
 * los siguientes bajan un puesto (sus claves llevan el número del dato).
 */
export const pizarraResaltadosSinDato = (
  resaltados: PizarraGrafico["resaltados"],
  i: number,
): Record<string, PizarraResaltadoGrafico> | undefined =>
  remapear(resaltados, (nombre, a, b) => {
    const dato = nombre === "leyenda" || nombre === "eje" ? null : a;
    if (dato === null) {
      return [a, b];
    }
    return dato === i ? null : [dato > i ? dato - 1 : dato, b];
  });

/**
 * Los resaltados al quitar una SERIE (una línea o las barras de un color): se va
 * el de esa serie y los de las siguientes bajan un puesto.
 */
export const pizarraResaltadosSinSerie = (
  resaltados: PizarraGrafico["resaltados"],
  j: number,
): Record<string, PizarraResaltadoGrafico> | undefined =>
  remapear(resaltados, (nombre, a, b) => {
    const serie = nombre === "leyenda" ? a : nombre === "valor" ? b : null;
    if (serie === null || serie === undefined) {
      return [a, b];
    }
    if (serie === j) {
      return null;
    }
    const nueva = serie > j ? serie - 1 : serie;
    return nombre === "leyenda" ? [nueva, b] : [a, nueva];
  });

/** Cambia el número de cada clave (`nombre:a` o `nombre:a:b`); `null` la quita. Sin nada que guardar, `undefined`. */
const remapear = (
  resaltados: PizarraGrafico["resaltados"],
  nuevo: (nombre: string, a: number, b: number | undefined) => [number, number | undefined] | null,
): Record<string, PizarraResaltadoGrafico> | undefined => {
  if (!resaltados) {
    return undefined;
  }
  const salida: Record<string, PizarraResaltadoGrafico> = {};
  for (const [clave, r] of Object.entries(resaltados)) {
    const [nombre, a, b] = clave.split(":");
    if (a === undefined) {
      salida[clave] = r;
      continue;
    }
    const hecho = nuevo(nombre, Number(a), b === undefined ? undefined : Number(b));
    if (hecho) {
      salida[hecho[1] === undefined ? `${nombre}:${hecho[0]}` : `${nombre}:${hecho[0]}:${hecho[1]}`] = r;
    }
  }
  return Object.keys(salida).length ? salida : undefined;
};
