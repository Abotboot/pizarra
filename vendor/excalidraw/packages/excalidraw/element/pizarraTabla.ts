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
};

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
      fila.push({
        texto: typeof d?.texto === "string" ? d.texto.slice(0, 2000) : "",
        ...(d?.negrita === true ? { negrita: true } : {}),
        ...(d?.cursiva === true ? { cursiva: true } : {}),
        ...(d?.subrayado === true ? { subrayado: true } : {}),
        ...(d?.tachado === true ? { tachado: true } : {}),
        ...(color(d?.color) ? { color: d.color } : {}),
        ...(color(d?.relleno) ? { relleno: d.relleno } : {}),
        ...(ALINEAR.includes(d?.alinear) ? { alinear: d.alinear } : {}),
        ...rayasDe(d?.bordes),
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
  return tabla.celdas.map((fila, f) =>
    Math.max(
      linea + relleno * 2,
      ...fila.map((celda, c) => {
        const disponible = Math.max(1, xs[c + 1] - xs[c] - relleno * 2);
        const negrita = celda.negrita || (tabla.estilo.cabecera && f === 0);
        const n = pizarraPartir(celda.texto, disponible, (t) =>
          letra.medir(t, tabla.tam, negrita, celda.cursiva),
        ).length;
        return n * linea + relleno * 2;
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
  const lineaAlto = tabla.tam * PIZARRA_TABLA_INTERLINEADO;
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
        const tam = tabla.tam * 0.9;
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
      let marca = 0;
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
        marca = t * 1.35;
      }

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
      const medir = (t: string) => letra.medir(t, tabla.tam, negrita, celda.cursiva);
      let lineas = pizarraPartir(celda.texto, disponible, medir);
      // las que caben; la última, con «…» si sobra
      const caben = Math.max(1, Math.floor((h - relleno * 2) / lineaAlto + 0.01));
      if (lineas.length > caben) {
        lineas = lineas.slice(0, caben);
        lineas[caben - 1] = letra.cortar(`${lineas[caben - 1]}…`, disponible, tabla.tam, negrita);
      }
      const bloque = lineas.length * lineaAlto;
      const arriba = y + Math.max(relleno, (h - bloque) / 2);
      lineas.forEach((texto, i) => {
        const tx = alinear === "left" ? desdeX : alinear === "right" ? hastaX : (desdeX + hastaX) / 2;
        const ty = arriba + lineaAlto * (i + 0.5);
        trazos.push({
          t: "texto",
          x: tx,
          y: ty,
          texto,
          tam: tabla.tam,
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
          const w = letra.medir(texto, tabla.tam, negrita, celda.cursiva);
          const x0 = alinear === "left" ? tx : alinear === "right" ? tx - w : tx - w / 2;
          const grosor = Math.max(1, tabla.tam * 0.07);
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
            raya(tabla.tam * 0.5);
          }
          if (celda.tachado) {
            raya(tabla.tam * 0.06);
          }
        }
      });
      const orden = tabla.datos?.orden;
      if (enCabecera && orden && orden.columna === c && lineas.length) {
        const t = tabla.tam;
        // justo detrás del final del nombre, sin pisar la ▾
        const anchoNombre = letra.medir(lineas[0], t, negrita, celda.cursiva);
        const finNombre =
          alinear === "left" ? desdeX + anchoNombre : alinear === "right" ? hastaX : (desdeX + hastaX) / 2 + anchoNombre / 2;
        const fin = finNombre + t * 0.55;
        const cy = arriba + lineaAlto * 0.5;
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
      }
    });
  });
  return trazos;
};
