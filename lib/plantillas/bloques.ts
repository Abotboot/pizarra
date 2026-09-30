import type { ExtraMcp, PuntoMcp, TextoRico } from "../mcp/esquemas";
import type { Estilo } from "./estilos";
import {
  cajaConTexto,
  columna,
  ent,
  flecha,
  extremoDe,
  formaSola,
  hecho,
  mover,
  rico,
  textoSuelto,
  unir,
  Refs,
} from "./maquetar";
import type { Hecho, Medir, Nodo } from "./tipos";

/**
 * Plan 19 (plantillas): los BLOQUES, las piezas que se repiten en los tableros
 * profesionales (los de Nico): la cifra grande sobre negro, la etiqueta
 * amarilla, la caja blanca y la roja, el remate rosa, los pasos numerados, el
 * círculo, el hueco para una captura, el gráfico pequeño, el calendario, el
 * embudo, el testimonio y la tarjeta de cierre. Los usan las 5 plantillas y la
 * IA suelta (`tipo: "bloque"`). Cada uno se coloca en (x, y) con su ancho y
 * devuelve sus piezas, medidas. PURO.
 */

export type Ctx = { e: Estilo; medir: Medir; refs: Refs; avisos?: string[] };

const negritaTitulo = (e: Estilo) => e.tituloConNegrita;

// ── Etiquetas ────────────────────────────────────────────────────────────────

type Pastilla = "etiqueta" | "roja" | "negra";

/** Una etiqueta de una línea: amarilla (la de una sección), roja o negra. Tan ancha como su texto. */
export function bEtiqueta(c: Ctx, texto: string, x: number, y: number, tipo: Pastilla = "etiqueta", base = "etiqueta", pequena = false): Hecho {
  const { e } = c;
  const colores =
    tipo === "roja" ? { relleno: e.acento, texto: "#ffffff" } : tipo === "negra" ? { relleno: e.tinta, texto: "#ffffff" } : e.etiqueta;
  return hecho([
    cajaConTexto(
      {
        ref: c.refs.nueva(base),
        x,
        y,
        ancho: 900,
        anchoAuto: true,
        texto: texto.toUpperCase(),
        letra: e.letras.cuerpo,
        tamano: pequena ? e.tamanos.detalle : e.tamanos.etiqueta,
        negrita: true,
        relleno: colores.relleno,
        borde: "ninguno",
        margen: pequena ? 5 : 7,
        colorTexto: colores.texto,
        alinear: "izquierda",
      },
      c.medir,
    ),
  ]);
}

// ── Cajas ────────────────────────────────────────────────────────────────────

/** El texto de un punto: «Lo corto · y el detalle», con lo corto en negrita. */
export function textoDePunto(p: PuntoMcp): TextoRico {
  if (typeof p === "string") return p;
  const trozos: { texto: string; negrita?: boolean }[] = [];
  if (p.titulo) trozos.push({ texto: p.titulo, negrita: true });
  if (p.texto) trozos.push({ texto: p.titulo ? ` · ${p.texto}` : p.texto });
  return trozos.length ? rico([trozos]) : " ";
}

/** Qué puntos de una lista van DESTACADOS: los que lo digan o, si ninguno lo dice, el último. */
export function destacados(puntos: readonly PuntoMcp[]): boolean[] {
  const dicen = puntos.some((p) => typeof p !== "string" && p.destacado !== undefined);
  return puntos.map((p, i) => (dicen ? typeof p !== "string" && !!p.destacado : i === puntos.length - 1));
}

/** Una caja blanca (o roja, `destacada`) con su texto a la izquierda. */
export function bPunto(c: Ctx, p: PuntoMcp, x: number, y: number, ancho: number, destacada: boolean, base = "punto", tamano?: number): Hecho {
  const { e } = c;
  const colores = destacada ? e.destacada : { relleno: e.caja.relleno, borde: e.caja.borde };
  return hecho([
    cajaConTexto(
      {
        ref: c.refs.nueva(base),
        x,
        y,
        ancho,
        texto: textoDePunto(p),
        letra: e.letras.cuerpo,
        tamano: tamano ?? e.tamanos.cuerpo,
        relleno: colores.relleno,
        borde: colores.borde,
        grosor: e.caja.grosor,
        margen: e.caja.margen,
        esquinas: e.caja.esquinas,
        colorTexto: e.tinta,
        alinear: "izquierda",
      },
      c.medir,
    ),
  ]);
}

/** Una etiqueta y una columna de cajas (la última, o las que lo digan, en rojo). */
export function bLista(c: Ctx, o: { etiqueta?: string; puntos: readonly PuntoMcp[] }, x: number, y: number, ancho: number, base = "lista"): Hecho {
  const rojas = destacados(o.puntos);
  return columna(
    [
      ...(o.etiqueta ? [(px: number, py: number) => bEtiqueta(c, o.etiqueta!, px, py, "etiqueta", `${base}-etq`)] : []),
      ...o.puntos.map((p, i) => (px: number, py: number) => bPunto(c, p, px, py, ancho, rojas[i], `${base}-${i + 1}`)),
    ],
    x,
    y,
    c.e.hueco.item,
  );
}

/** La frase de remate, en rosa. `grande`: el titular de remate (con la letra de los títulos, centrado). */
export function bRemate(c: Ctx, texto: string, x: number, y: number, ancho: number, grande = false, base = "remate"): Hecho {
  const { e } = c;
  return hecho([
    cajaConTexto(
      {
        ref: c.refs.nueva(base),
        x,
        y,
        ancho,
        texto,
        letra: grande ? e.letras.titulo : e.letras.cuerpo,
        tamano: grande ? e.tamanos.remate : e.tamanos.cuerpo + 2,
        negrita: grande ? negritaTitulo(e) : true,
        relleno: e.remate.relleno,
        borde: "ninguno",
        margen: grande ? 18 : 14,
        esquinas: e.caja.esquinas,
        colorTexto: e.remate.texto,
        alinear: grande ? "centro" : "izquierda",
      },
      c.medir,
    ),
  ]);
}

/** Un texto «tal cual» (un encargo, un prompt), en letra de máquina sobre rosa. */
export function bCodigo(c: Ctx, texto: string, x: number, y: number, ancho: number, base = "codigo"): Hecho {
  const { e } = c;
  return hecho([
    cajaConTexto(
      {
        ref: c.refs.nueva(base),
        x,
        y,
        ancho,
        texto: `“${texto}”`,
        letra: e.letras.codigo,
        tamano: e.tamanos.cuerpo - 1,
        relleno: e.remate.relleno,
        borde: "ninguno",
        margen: 14,
        esquinas: e.caja.esquinas,
        colorTexto: e.tinta,
        alinear: "izquierda",
      },
      c.medir,
    ),
  ]);
}

// ── Cifras ───────────────────────────────────────────────────────────────────

/** Una cifra grande sobre negro, con su etiqueta pequeña encima. La `heroe`, con borde de acento. */
export function bCifra(
  c: Ctx,
  m: { valor: string; etiqueta?: string; heroe?: boolean },
  x: number,
  y: number,
  ancho = 420,
  base = "cifra",
  anchoFijo = false,
): Hecho {
  const { e } = c;
  const parrafos = [
    ...(m.etiqueta ? [[{ texto: m.etiqueta.toUpperCase(), tamano: e.minLegible, color: e.cifra.etiqueta }]] : []),
    [{ texto: m.valor, ...(e.tituloConNegrita ? { negrita: true } : {}) }],
  ];
  return hecho([
    cajaConTexto(
      {
        ref: c.refs.nueva(base),
        x,
        y,
        ancho,
        anchoAuto: !anchoFijo,
        texto: rico(parrafos),
        letra: e.letras.titulo,
        tamano: e.tamanos.cifra,
        relleno: e.cifra.relleno,
        borde: m.heroe ? e.acento : "ninguno",
        grosor: 2,
        margen: 12,
        esquinas: e.caja.esquinas,
        colorTexto: e.cifra.texto,
        alinear: "izquierda",
      },
      c.medir,
    ),
  ]);
}

/** Varias cifras en fila, del mismo alto. */
export function bCifras(
  c: Ctx,
  cifras: readonly { valor: string; etiqueta?: string; heroe?: boolean }[],
  x: number,
  y: number,
  base = "cifra",
  maxAncho = Infinity,
): Hecho {
  // en filas: la que no cabe en `maxAncho`, a la siguiente (cada fila, del mismo alto)
  const filas: Hecho[] = [];
  let fila: Hecho[] = [];
  let cursor = x;
  let yFila = y;
  cifras.forEach((m, i) => {
    let h = bCifra(c, m, cursor, yFila, Math.min(420, maxAncho), `${base}${i + 1}`);
    if (fila.length && h.caja.x + h.caja.ancho > x + maxAncho) {
      const hecha = igualarAltos(fila);
      filas.push(hecha);
      yFila = hecha.caja.y + hecha.caja.alto + 12;
      fila = [];
      h = mover(h, x - h.caja.x, yFila - h.caja.y);
    }
    fila.push(h);
    cursor = h.caja.x + h.caja.ancho + 12;
  });
  if (fila.length) filas.push(igualarAltos(fila));
  return unir(...filas);
}

/** Las cajas de una fila, todas del alto de la más alta (lo de dentro, centrado en vertical). */
export function igualarAltos(hechos: readonly Hecho[]): Hecho {
  const alto = Math.max(0, ...hechos.map((h) => h.caja.alto));
  return unir(
    ...hechos.map((h) => {
      if (h.nodos.length !== 1 || h.caja.alto === alto) return h;
      const n = h.nodos[0];
      const pieza = { ...n.pieza, alto } as Nodo["pieza"];
      return hecho([{ ...n, pieza, caja: { ...n.caja, alto } }]);
    }),
  );
}

// ── Pasos numerados ──────────────────────────────────────────────────────────

/** Pasos numerados: un cuadrado negro con su número (el último, del color de acento) y el texto al lado. */
export function bPasos(c: Ctx, o: { etiqueta?: string; pasos: readonly string[] }, x: number, y: number, ancho: number, base = "pasos"): Hecho {
  const { e } = c;
  const lado = 30;
  const filas = o.pasos.map((texto, i) => (px: number, py: number) => {
    const ultimo = i === o.pasos.length - 1 && o.pasos.length > 1;
    const cuadrado = cajaConTexto(
      {
        ref: c.refs.nueva(`${base}-n${i + 1}`),
        x: px,
        y: py,
        ancho: lado,
        altoMin: lado,
        texto: String(i + 1),
        letra: e.letras.cuerpo,
        tamano: e.tamanos.etiqueta,
        negrita: true,
        relleno: ultimo ? e.acento : e.tinta,
        borde: "ninguno",
        margen: 3,
        colorTexto: "#ffffff",
        alinear: "centro",
      },
      c.medir,
    );
    const t = textoSuelto(
      {
        ref: c.refs.nueva(`${base}-${i + 1}`),
        x: px + cuadrado.caja.ancho + 12,
        y: py + 4,
        texto,
        letra: e.letras.cuerpo,
        tamano: e.tamanos.cuerpo,
        color: e.tinta,
        ancho: ancho - cuadrado.caja.ancho - 12,
      },
      c.medir,
    );
    return hecho([cuadrado, t]);
  });
  return columna(
    [...(o.etiqueta ? [(px: number, py: number) => bEtiqueta(c, o.etiqueta!, px, py, "etiqueta", `${base}-etq`)] : []), ...filas],
    x,
    y,
    e.hueco.item + 2,
  );
}

// ── Círculo ──────────────────────────────────────────────────────────────────

/**
 * Un círculo relleno con su texto (y un segundo renglón pequeño). Crece hasta
 * que su texto cabe en el rectángulo de dentro del círculo (el de Excalidraw:
 * lado · √2 / 2, menos 5 px por lado).
 */
export function bNodo(
  c: Ctx,
  o: { texto: string; sub?: string; lado?: number; relleno?: string; colorTexto?: string; tamano?: number; letra?: string; negrita?: boolean },
  x: number,
  y: number,
  base = "nodo",
): Hecho {
  const { e } = c;
  const tamano = o.tamano ?? e.tamanos.fuerte;
  const letra = o.letra ?? e.letras.cuerpo;
  const negrita = o.negrita ?? true;
  const texto = rico([[{ texto: o.texto, ...(negrita ? { negrita: true } : {}) }], ...(o.sub ? [[{ texto: o.sub, tamano: e.minLegible }]] : [])]);
  let lado = o.lado ?? 120;
  for (let i = 0; i < 4; i++) {
    const dentro = Math.round((lado / 2) * Math.SQRT2) - 10;
    const m = c.medir({ texto, letra, tamano, ancho: dentro });
    const palabra = Math.ceil((m.palabra + 11) * Math.SQRT2) + 2;
    const porAlto = Math.ceil(((m.alto + 12) / Math.SQRT2) * 2) + 2;
    const necesita = Math.max(lado, palabra, porAlto);
    if (necesita <= lado) break;
    lado = necesita;
  }
  const n: Nodo = {
    pieza: {
      tipo: "forma",
      ref: c.refs.nueva(base),
      forma: "circulo",
      x: ent(x),
      y: ent(y),
      ancho: lado,
      alto: lado,
      relleno: o.relleno ?? e.tinta,
      borde: "ninguno",
      texto,
      letra: letra as never,
      tamano,
      colorTexto: o.colorTexto ?? "#ffffff",
      alinearTexto: "centro",
    },
    caja: { x: ent(x), y: ent(y), ancho: lado, alto: lado },
    letras: [tamano, ...(o.sub ? [e.minLegible] : [])],
  };
  return hecho([n]);
}

// ── Capturas ─────────────────────────────────────────────────────────────────

type FotoMcp = "hueco" | { archivo?: string; url?: string };

/** Un hueco para una captura (o la foto), con marco de acento y su pie debajo. */
export function bCaptura(c: Ctx, o: { pie?: string; foto?: FotoMcp }, x: number, y: number, ancho: number, alto: number, base = "captura"): Hecho {
  const { e } = c;
  const marco = formaSola({
    ref: c.refs.nueva(base),
    x,
    y,
    ancho,
    alto,
    relleno: "ninguno",
    borde: e.marco,
    grosor: 1.5,
    foto: o.foto ?? "hueco",
  });
  const pie = o.pie
    ? textoSuelto(
        {
          ref: c.refs.nueva(`${base}-pie`),
          x,
          y: y + alto + 6,
          texto: o.pie,
          letra: e.letras.cuerpo,
          tamano: e.tamanos.detalle,
          negrita: true,
          color: e.tinta,
          ancho,
        },
        c.medir,
      )
    : null;
  return hecho([marco, ...(pie ? [pie] : [])]);
}

/** Las capturas en fila, unidas con flechas de acento (la «cadena de pruebas»). */
export function bPruebas(
  c: Ctx,
  o: { etiqueta?: string; capturas: readonly { pie?: string; foto?: FotoMcp }[] },
  x: number,
  y: number,
  ancho: number,
  base = "prueba",
): Hecho {
  const { e } = c;
  const etq = o.etiqueta ? bEtiqueta(c, o.etiqueta, x, y, "etiqueta", `${base}-etq`) : null;
  const y0 = etq ? etq.caja.y + etq.caja.alto + e.hueco.bloque : y;
  const n = o.capturas.length;
  const hueco = n > 1 ? 72 : 0;
  const anchoCaptura = ent((ancho - hueco * (n - 1)) / n);
  const alto = ent(Math.min(260, Math.max(180, anchoCaptura * 0.62)));
  const capturas = o.capturas.map((cap, i) => bCaptura(c, cap, x + i * (anchoCaptura + hueco), y0, anchoCaptura, alto, `${base}${i + 1}`));
  const flechas = capturas.slice(1).map((h, i) =>
    flecha({
      desde: extremoDe(capturas[i].nodos[0]),
      hasta: extremoDe(h.nodos[0]),
      estilo: "recta",
      color: e.acento,
      grosor: 2.5,
      puntaFin: "triangulo",
    }),
  );
  return unir(etq, ...capturas, hecho(flechas));
}

// ── Gráfico, calendario y embudo ─────────────────────────────────────────────

/** El alto de un «progreso» (vendor `pizarraAltoProgreso`: una franja por dato). */
const altoProgreso = (ancho: number, datos: number) => {
  const tam = Math.round(Math.min(22, Math.max(7, ancho * 0.04)) * 10) / 10;
  return Math.ceil(Math.max(36, (tam * 1.9) / 0.7 + tam * 0.6)) * Math.max(1, datos);
};

/** Un gráfico pequeño en su caja, con su título. */
export function bGrafico(
  c: Ctx,
  g: { titulo?: string; grafico: string; datos: readonly { etiqueta: string; valor: number }[]; maximo?: number },
  x: number,
  y: number,
  ancho: number,
  base = "grafico",
): Hecho {
  const { e } = c;
  const pad = 14;
  const titulo = g.titulo
    ? textoSuelto(
        {
          ref: c.refs.nueva(`${base}-tit`),
          x: x + pad,
          y: y + pad,
          texto: g.titulo.toUpperCase(),
          letra: e.letras.cuerpo,
          tamano: e.minLegible,
          negrita: true,
          color: e.gris,
          ancho: ancho - 2 * pad,
        },
        c.medir,
      )
    : null;
  const gy = titulo ? titulo.caja.y + titulo.caja.alto + 8 : y + pad;
  const ga = ancho - 2 * pad;
  const galto =
    g.grafico === "progreso"
      ? altoProgreso(ga, g.datos.length)
      : g.grafico === "barrasTumbadas"
        ? Math.max(120, 30 * g.datos.length + 20)
        : g.grafico === "circular" || g.grafico === "anillo"
          ? 200
          : 170;
  const grafico: Nodo = {
    pieza: {
      tipo: "grafico",
      ref: c.refs.nueva(base),
      grafico: g.grafico as never,
      datos: g.datos.map((d) => ({ etiqueta: d.etiqueta, valor: d.valor })),
      colores: e.grafico,
      letra: e.letras.cuerpo as never,
      ...(g.maximo ? { maximo: g.maximo } : {}),
      x: ent(x + pad),
      y: ent(gy),
      ancho: ent(ga),
      alto: galto,
    },
    caja: { x: ent(x + pad), y: ent(gy), ancho: ent(ga), alto: galto },
    letras: [],
  };
  const fondo = formaSola(
    {
      ref: c.refs.nueva(`${base}-caja`),
      x,
      y,
      ancho,
      alto: gy + galto + pad - y,
      relleno: e.caja.relleno,
      borde: e.caja.borde,
      grosor: e.caja.grosor,
      esquinas: e.caja.esquinas,
    },
    true,
  );
  return hecho([fondo, ...(titulo ? [titulo] : []), grafico]);
}

/** Una rejilla de días: los llenos (tinta), los destacados (acento) y los vacíos. */
export function bCalendario(
  c: Ctx,
  o: { dias: number; marcados?: readonly number[]; destacados?: readonly number[]; titulo?: string },
  x: number,
  y: number,
  ancho: number,
  base = "cal",
): Hecho {
  const { e } = c;
  const titulo = o.titulo
    ? textoSuelto(
        {
          ref: c.refs.nueva(`${base}-tit`),
          x,
          y,
          texto: o.titulo.toUpperCase(),
          letra: e.letras.cuerpo,
          tamano: e.minLegible,
          negrita: true,
          color: e.gris,
          ancho,
        },
        c.medir,
      )
    : null;
  const y0 = titulo ? titulo.caja.y + titulo.caja.alto + 8 : y;
  const columnas = o.dias <= 7 ? o.dias : o.dias <= 14 ? 7 : Math.ceil(o.dias / 2);
  const hueco = 4;
  const lado = Math.max(12, Math.min(40, Math.floor((ancho - hueco * (columnas - 1)) / columnas)));
  const llenos = new Set(o.marcados ?? []);
  const rojos = new Set(o.destacados ?? []);
  const celdas: Nodo[] = [];
  for (let d = 1; d <= o.dias; d++) {
    const i = d - 1;
    const col = i % columnas;
    const fila = Math.floor(i / columnas);
    const color = rojos.has(d) ? { relleno: e.acento, borde: "ninguno" } : llenos.has(d) ? { relleno: e.tinta, borde: "ninguno" } : e.apagada;
    celdas.push(
      formaSola({
        ref: c.refs.nueva(`${base}-d${d}`),
        x: x + col * (lado + hueco),
        y: y0 + fila * (lado + hueco),
        ancho: lado,
        alto: lado,
        relleno: color.relleno,
        borde: color.borde,
        grosor: 1,
      }),
    );
  }
  return hecho([...(titulo ? [titulo] : []), ...celdas]);
}

/**
 * Un embudo: trapecios dados la vuelta (anchos arriba), cada uno más estrecho,
 * con su texto. El alto de cada nivel sale de su texto en el hueco de dentro
 * del trapecio (vendor `pizarraSiluetaInterior`: `m = min(w · 0,22, h · 0,6)`,
 * dentro `w − 1,4 m`, menos 5 px por lado).
 */
export function bEmbudo(c: Ctx, niveles: readonly string[], x: number, y: number, ancho: number, base = "embudo"): Hecho {
  const { e } = c;
  const colores = [e.tinta, e.colores[3] ?? e.acento, e.acento, e.etiqueta.relleno, e.colores[0], e.colores[1]];
  const n = niveles.length;
  // lo que se estrecha: hasta el 60 % abajo, menos si la palabra más ancha de un
  // nivel no cabría en su hueco (dentro = w · (1 − 0,22 · 1,4) − 10, con m = w · 0,22)
  const medidas = niveles.map((texto) => c.medir({ texto, letra: e.letras.cuerpo, tamano: e.tamanos.cuerpo, negrita: true }));
  const necesita = medidas.map((m) => Math.ceil((m.palabra + 12) / (1 - 0.22 * 1.4)));
  let estrecha = 0.6;
  for (let i = 1; i < n; i++) estrecha = Math.min(estrecha, ((1 - necesita[i] / ancho) * (n - 1)) / i);
  estrecha = Math.max(0, estrecha);
  // si ni sin estrecharse cabe una palabra, el embudo se ensancha
  const anchoReal = Math.max(ancho, ...necesita);
  let cursor = y;
  const nodos = niveles.map((texto, i) => {
    const w = ent(anchoReal * (1 - (i * estrecha) / Math.max(1, n - 1)));
    const px = ent(x + (anchoReal - w) / 2);
    let h = 52;
    for (let k = 0; k < 4; k++) {
      const m = Math.min(w * 0.22, h * 0.6);
      const dentro = w - m * 1.4 - 10;
      const med = c.medir({ texto, letra: e.letras.cuerpo, tamano: e.tamanos.cuerpo, negrita: true, ancho: dentro });
      if (med.alto + 12 <= h) break;
      // solo crece (antes podía bajar de 52)
      h = Math.max(h, Math.ceil(med.alto + 20));
    }
    const nodo: Nodo = {
      pieza: {
        tipo: "forma",
        ref: c.refs.nueva(`${base}${i + 1}`),
        forma: "trapecio",
        volteo: { v: true },
        x: px,
        y: ent(cursor),
        ancho: w,
        alto: h,
        relleno: colores[i % colores.length],
        borde: "ninguno",
        texto,
        letra: e.letras.cuerpo as never,
        tamano: e.tamanos.cuerpo,
        negrita: true,
        alinearTexto: "centro",
      },
      caja: { x: px, y: ent(cursor), ancho: w, alto: h },
      letras: [e.tamanos.cuerpo],
    };
    cursor += h + 4;
    return nodo;
  });
  return hecho(nodos);
}

// ── Testimonio y tarjeta de cierre ───────────────────────────────────────────

/** Una cita: la comilla de acento, el texto, el avatar redondo, el nombre y el cargo. */
export function bTestimonio(
  c: Ctx,
  t: { cita: string; nombre: string; rol?: string; foto?: FotoMcp },
  x: number,
  y: number,
  ancho: number,
  base = "testimonio",
): Hecho {
  const { e } = c;
  const pad = 16;
  const comilla = textoSuelto(
    { ref: c.refs.nueva(`${base}-comilla`), x: x + pad, y: y + pad - 4, texto: "“", letra: e.letras.titulo, tamano: 40, color: e.acento },
    c.medir,
  );
  const tx = comilla.caja.x + comilla.caja.ancho + 12;
  const cita = textoSuelto(
    {
      ref: c.refs.nueva(`${base}-cita`),
      x: tx,
      y: y + pad,
      texto: t.cita,
      letra: e.letras.cuerpo,
      tamano: e.tamanos.cuerpo + 1,
      negrita: true,
      color: e.tinta,
      ancho: x + ancho - pad - tx,
    },
    c.medir,
  );
  const ay = cita.caja.y + cita.caja.alto + 12;
  const avatar = formaSola({ ref: c.refs.nueva(`${base}-avatar`), x: tx, y: ay, ancho: 56, alto: 56, forma: "circulo", relleno: "ninguno", borde: e.caja.borde, grosor: 1, foto: t.foto ?? "hueco" });
  const nombre = textoSuelto(
    { ref: c.refs.nueva(`${base}-nombre`), x: tx + 56 + 12, y: ay + 6, texto: t.nombre, letra: e.letras.cuerpo, tamano: e.tamanos.cuerpo, negrita: true, color: e.tinta },
    c.medir,
  );
  const rol = t.rol
    ? textoSuelto(
        { ref: c.refs.nueva(`${base}-rol`), x: tx + 56 + 12, y: nombre.caja.y + nombre.caja.alto + 2, texto: t.rol, letra: e.letras.cuerpo, tamano: e.tamanos.detalle, color: e.gris },
        c.medir,
      )
    : null;
  const dentro = hecho([comilla, cita, avatar, nombre, ...(rol ? [rol] : [])]);
  const caja = formaSola(
    {
      ref: c.refs.nueva(base),
      x,
      y,
      ancho,
      alto: dentro.caja.y + dentro.caja.alto + pad - y,
      relleno: e.caja.relleno,
      borde: e.caja.borde,
      grosor: e.caja.grosor,
      esquinas: e.caja.esquinas,
    },
    true,
  );
  return unir(hecho([caja]), dentro);
}

/**
 * La tarjeta de cierre: marco de acento con el título (y su etiqueta
 * amarilla), lo que se lleva (cajas; la palabra clave en la roja, resaltada en
 * amarillo), el testimonio y, a la derecha, la captura de lo que se lleva.
 */
export function bCta(
  c: Ctx,
  o: {
    titulo: string;
    etiqueta?: string;
    entregables: readonly PuntoMcp[];
    palabra?: string;
    captura?: { pie?: string; foto?: FotoMcp };
  },
  x: number,
  y: number,
  ancho: number,
  testimonio?: { cita: string; nombre: string; rol?: string; foto?: FotoMcp },
  base = "cta",
): Hecho {
  const { e } = c;
  const pad = 22;
  const conCaptura = !!o.captura && ancho >= 900;
  const anchoCaptura = conCaptura ? Math.min(420, ent(ancho * 0.36)) : 0;
  const anchoIzq = ancho - 2 * pad - (conCaptura ? anchoCaptura + 24 : 0);
  // la etiqueta, medida antes: el título se parte a lo que ella deja (antes no se partía y
  // se metía encima de la captura)
  const etq0 = o.etiqueta ? bEtiqueta({ ...c, refs: new Refs() }, o.etiqueta, 0, 0, "etiqueta", "x", true) : null;
  const anchoTitulo = etq0 && anchoIzq - etq0.caja.ancho - 14 >= 200 ? anchoIzq - etq0.caja.ancho - 14 : anchoIzq;
  // en una línea si cabe (así la etiqueta va justo detrás); si no, partido
  const natural = c.medir({ texto: o.titulo.toUpperCase(), letra: e.letras.titulo, tamano: e.tamanos.panel - 2, negrita: e.tituloConNegrita });
  const titulo = textoSuelto(
    {
      ref: c.refs.nueva(`${base}-titulo`),
      x: x + pad,
      y: y + pad,
      texto: o.titulo.toUpperCase(),
      letra: e.letras.titulo,
      tamano: e.tamanos.panel - 2,
      negrita: e.tituloConNegrita,
      color: e.tinta,
      ancho: natural.ancho <= anchoTitulo ? undefined : anchoTitulo,
    },
    c.medir,
  );
  const etq = o.etiqueta ? mover(bEtiqueta(c, o.etiqueta, 0, 0, "etiqueta", `${base}-etq`, true), 0, 0) : null;
  // la etiqueta, al lado del título si cabe; si no, debajo
  const alLado = !!etq && anchoTitulo < anchoIzq;
  const cabecera = etq
    ? alLado
      ? unir(hecho([titulo]), mover(etq, titulo.caja.x + Math.min(titulo.caja.ancho, anchoTitulo) + 14, titulo.caja.y + 6))
      : unir(hecho([titulo]), mover(etq, titulo.caja.x, titulo.caja.y + titulo.caja.alto + 8))
    : hecho([titulo]);
  // lo que se lleva: la palabra clave, en la última (la roja)
  const entregables: PuntoMcp[] = [...o.entregables];
  const rojas = destacados(entregables);
  const lista = columna(
    entregables.map((p, i) => (px: number, py: number) => {
      const h = bPunto(c, p, px, py, anchoIzq, rojas[i], `${base}-${i + 1}`);
      if (!(o.palabra && i === entregables.length - 1)) return h;
      // la palabra clave, resaltada, en la última caja
      const n = h.nodos[0];
      const pieza = n.pieza as { texto?: TextoRico };
      const antes = pieza.texto ?? "";
      const conPalabra = rico([
        ...(typeof antes === "string" ? [[{ texto: antes }]] : antes.parrafos.map((q) => q.trozos)),
        [{ texto: `comenta ` }, { texto: o.palabra!.toUpperCase(), negrita: true, resaltado: e.etiqueta.relleno }],
      ]);
      return bPuntoRico(c, conPalabra, px, py, anchoIzq, true, `${base}-${i + 1}-p`);
    }),
    x + pad,
    cabecera.caja.y + cabecera.caja.alto + e.hueco.bloque,
    e.hueco.item,
  );
  const test = testimonio ? bTestimonio(c, testimonio, x + pad, lista.caja.y + lista.caja.alto + e.hueco.bloque, anchoIzq, `${base}-test`) : null;
  const izquierda = unir(cabecera, lista, test);
  const captura = conCaptura
    ? bCaptura(c, o.captura!, x + ancho - pad - anchoCaptura, y + pad, anchoCaptura, Math.max(220, ent(anchoCaptura * 0.6)), `${base}-captura`)
    : null;
  const dentro = unir(izquierda, captura);
  const marco = formaSola(
    { ref: c.refs.nueva(base), x, y, ancho, alto: dentro.caja.y + dentro.caja.alto + pad - y, relleno: "ninguno", borde: e.marco, grosor: 1.5, esquinas: e.caja.esquinas },
    true,
  );
  return unir(hecho([marco]), dentro);
}

/** Una caja con un texto ya con formato. */
function bPuntoRico(c: Ctx, texto: TextoRico, x: number, y: number, ancho: number, destacada: boolean, base: string): Hecho {
  const { e } = c;
  const colores = destacada ? e.destacada : { relleno: e.caja.relleno, borde: e.caja.borde };
  return hecho([
    cajaConTexto(
      {
        ref: c.refs.nueva(base),
        x,
        y,
        ancho,
        texto,
        letra: e.letras.cuerpo,
        tamano: e.tamanos.cuerpo,
        relleno: colores.relleno,
        borde: colores.borde,
        grosor: e.caja.grosor,
        margen: e.caja.margen,
        esquinas: e.caja.esquinas,
        colorTexto: e.tinta,
        alinear: "izquierda",
      },
      c.medir,
    ),
  ]);
}

// ── Lo de más (en una fase, un paso, una columna) ────────────────────────────

/** Lo de más de una fase, un paso o una columna, en (x, y) con su ancho. */
export function bExtra(c: Ctx, x0: ExtraMcp, x: number, y: number, ancho: number, base = "extra"): Hecho {
  if ("grafico" in x0) return bGrafico(c, x0.grafico, x, y, ancho, base);
  if ("embudo" in x0) return bEmbudo(c, x0.embudo, x, y, ancho, base);
  if ("calendario" in x0) return bCalendario(c, x0.calendario, x, y, ancho, base);
  if ("cifra" in x0) return bCifra(c, x0.cifra, x, y, ancho, base);
  if ("codigo" in x0) return bCodigo(c, x0.codigo, x, y, ancho, base);
  return bCaptura(c, x0.captura, x, y, ancho, Math.max(160, ent(ancho * 0.55)), base);
}
