import type { PiezaFlecha, PiezaForma, PiezaSimple, PiezaTexto, TextoRico } from "../mcp/esquemas";
import type { Caja, Hecho, Medir, Nodo } from "./tipos";

/**
 * Plan 19 (plantillas): las piezas sueltas del motor, ya MEDIDAS. Una caja con
 * texto sale del alto que pide su texto (nunca encoge su letra: la IA pide el
 * contenido y la Pizarra le da el sitio) y nunca más estrecha que su palabra
 * más ancha (nunca se parte una palabra). PURO.
 */

/** Entero (las piezas, en px enteros). */
export const ent = (n: number) => Math.round(n);

/** La caja que abarca varias. */
export function cajaDe(cajas: readonly Caja[]): Caja {
  if (!cajas.length) return { x: 0, y: 0, ancho: 0, alto: 0 };
  const x = Math.min(...cajas.map((c) => c.x));
  const y = Math.min(...cajas.map((c) => c.y));
  const x2 = Math.max(...cajas.map((c) => c.x + c.ancho));
  const y2 = Math.max(...cajas.map((c) => c.y + c.alto));
  return { x, y, ancho: x2 - x, alto: y2 - y };
}

export const hecho = (nodos: Nodo[]): Hecho => ({ nodos, caja: cajaDe(nodos.map((n) => n.caja)) });

/** Varios trozos en uno (en el orden dado: lo primero, detrás). */
export const unir = (...trozos: readonly (Hecho | null | undefined)[]): Hecho =>
  hecho(trozos.flatMap((t) => (t ? t.nodos : [])));

const moverPunto = (p: [number, number], dx: number, dy: number): [number, number] => [p[0] + dx, p[1] + dy];

/** Un trozo movido (sus piezas, sus flechas de punto a punto y sus cajas). */
export function mover(h: Hecho, dx: number, dy: number): Hecho {
  if (!dx && !dy) return h;
  const nodos = h.nodos.map((n): Nodo => {
    const p = n.pieza as PiezaSimple & { x?: number; y?: number };
    let pieza: PiezaSimple;
    if (p.tipo === "flecha") {
      const f = p as PiezaFlecha;
      const mv = (e: PiezaFlecha["desde"]) => (typeof e === "string" ? e : { x: e.x + dx, y: e.y + dy });
      pieza = { ...f, desde: mv(f.desde), hasta: mv(f.hasta) };
    } else if (p.tipo === "grupo") pieza = p;
    else pieza = { ...p, x: (p.x ?? 0) + dx, y: (p.y ?? 0) + dy } as PiezaSimple;
    return {
      ...n,
      pieza,
      caja: { ...n.caja, x: n.caja.x + dx, y: n.caja.y + dy },
      ...(n.extremos
        ? {
            extremos: {
              ...n.extremos,
              a: moverPunto(n.extremos.a, dx, dy),
              b: moverPunto(n.extremos.b, dx, dy),
              ...(n.extremos.control ? { control: moverPunto(n.extremos.control, dx, dy) } : {}),
            },
          }
        : {}),
    };
  });
  return { nodos, caja: { ...h.caja, x: h.caja.x + dx, y: h.caja.y + dy } };
}

/** Un trozo movido para que su caja empiece en (x, y). */
export const ponerEn = (h: Hecho, x: number, y: number) => mover(h, x - h.caja.x, y - h.caja.y);

// ── Las referencias ──────────────────────────────────────────────────────────

/** Da nombres propios (`ref`) únicos, de hasta 40 letras. */
export class Refs {
  private usadas = new Set<string>();
  /** Una que ya se usa (una `ref` de la IA): no se inventa otra igual. */
  usar(ref: string) {
    this.usadas.add(ref);
  }
  nueva(base: string): string {
    const limpia = base.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 34) || "p";
    let ref = limpia;
    for (let i = 2; this.usadas.has(ref); i++) ref = `${limpia}-${i}`;
    this.usadas.add(ref);
    return ref;
  }
}

// ── Texto ────────────────────────────────────────────────────────────────────

type TrozoMcp = { texto: string; negrita?: boolean; cursiva?: boolean; color?: string; resaltado?: string; tamano?: number };

/** Un texto con formato: una lista de párrafos, cada uno con sus trozos. */
export const rico = (parrafos: readonly (readonly TrozoMcp[])[]): TextoRico => ({
  parrafos: parrafos.filter((p) => p.length).map((trozos) => ({ trozos: trozos.map((t) => ({ ...t })) })),
});

/** Los tamaños que se verán de un texto (su letra y la de cada trozo con tamaño propio). */
export function tamanosDe(t: TextoRico | undefined, base: number): number[] {
  const tam = new Set<number>([base]);
  if (t && typeof t !== "string") for (const p of t.parrafos) for (const x of p.trozos) if (x.tamano) tam.add(x.tamano);
  return [...tam];
}

// ── Piezas ───────────────────────────────────────────────────────────────────

export type OpcCaja = {
  ref: string;
  x: number;
  y: number;
  /** el ancho; con `anchoAuto`, lo más ancha que puede ser */
  ancho: number;
  texto?: TextoRico;
  letra: string;
  tamano: number;
  negrita?: boolean;
  relleno: string;
  borde: string;
  grosor?: number;
  trazo?: "continuo" | "discontinuo" | "punteado";
  margen: number;
  alinear?: "izquierda" | "centro" | "derecha";
  alinearVertical?: "arriba" | "centro" | "abajo";
  colorTexto: string;
  altoMin?: number;
  esquinas?: boolean;
  /** tan ancha como su texto en una línea (si cabe en `ancho`) */
  anchoAuto?: boolean;
  fondo?: boolean;
};

/**
 * Un rectángulo con su texto dentro, del alto que pide el texto (partido a su
 * ancho menos el margen) y nunca más estrecho que su palabra más ancha.
 */
export function cajaConTexto(o: OpcCaja, medir: Medir): Nodo {
  let ancho = o.ancho;
  let alto = o.altoMin ?? 0;
  if (o.texto) {
    const pedir = (a?: number) => medir({ texto: o.texto!, letra: o.letra, tamano: o.tamano, negrita: o.negrita, ancho: a });
    let m = o.anchoAuto ? pedir() : pedir(ancho - 2 * o.margen);
    if (o.anchoAuto) {
      if (m.ancho + 2 * o.margen + 2 <= ancho) ancho = Math.ceil(m.ancho) + 2 * o.margen + 2;
      else m = pedir(ancho - 2 * o.margen);
    }
    if (m.palabra > ancho - 2 * o.margen - 1) {
      ancho = Math.ceil(m.palabra) + 2 * o.margen + 2;
      m = pedir(ancho - 2 * o.margen);
    }
    alto = Math.max(alto, Math.ceil(m.alto) + 2 * o.margen + 2);
  }
  ancho = Math.ceil(ancho);
  alto = Math.ceil(Math.max(alto, 4));
  const pieza: PiezaForma = {
    tipo: "forma",
    ref: o.ref,
    forma: "rectangulo",
    x: ent(o.x),
    y: ent(o.y),
    ancho,
    alto,
    relleno: o.relleno,
    borde: o.borde,
    grosorBorde: o.grosor ?? 1.5,
    ...(o.trazo ? { trazo: o.trazo } : {}),
    esquinas: !!o.esquinas,
    ...(o.texto
      ? {
          texto: o.texto,
          letra: o.letra as PiezaForma["letra"],
          tamano: o.tamano,
          colorTexto: o.colorTexto,
          alinearTexto: o.alinear ?? "izquierda",
          alinearVertical: o.alinearVertical ?? "centro",
          margen: o.margen,
          ...(o.negrita ? { negrita: true } : {}),
        }
      : {}),
  };
  return { pieza, caja: { x: ent(o.x), y: ent(o.y), ancho, alto }, fondo: o.fondo, letras: o.texto ? tamanosDe(o.texto, o.tamano) : [] };
}

export type OpcTexto = {
  ref: string;
  x: number;
  y: number;
  texto: TextoRico;
  letra: string;
  tamano: number;
  color: string;
  negrita?: boolean;
  /** si se da, se parte a este ancho */
  ancho?: number;
  alinear?: "izquierda" | "centro" | "derecha";
};

/** Un texto suelto, medido. */
export function textoSuelto(o: OpcTexto, medir: Medir): Nodo {
  const m = medir({ texto: o.texto, letra: o.letra, tamano: o.tamano, negrita: o.negrita, ancho: o.ancho });
  const ancho = o.ancho ? Math.max(o.ancho, Math.ceil(m.palabra) + 1) : Math.ceil(m.ancho);
  const pieza: PiezaTexto = {
    tipo: "texto",
    ref: o.ref,
    x: ent(o.x),
    y: ent(o.y),
    texto: o.texto,
    letra: o.letra as PiezaTexto["letra"],
    tamano: o.tamano,
    color: o.color,
    ...(o.ancho ? { ancho } : {}),
    ...(o.alinear ? { alinear: o.alinear } : {}),
    ...(o.negrita ? { negrita: true } : {}),
  };
  return { pieza, caja: { x: ent(o.x), y: ent(o.y), ancho, alto: Math.ceil(m.alto) }, letras: tamanosDe(o.texto, o.tamano) };
}

/** Una forma sin texto (un marco, un cuadrado de un calendario, una raya gruesa). */
export function formaSola(
  o: {
    ref: string;
    x: number;
    y: number;
    ancho: number;
    alto: number;
    relleno: string;
    borde: string;
    grosor?: number;
    trazo?: "continuo" | "discontinuo" | "punteado";
    forma?: PiezaForma["forma"];
    esquinas?: boolean;
    foto?: PiezaForma["foto"];
  },
  fondo = false,
): Nodo {
  const pieza: PiezaForma = {
    tipo: "forma",
    ref: o.ref,
    forma: o.forma ?? "rectangulo",
    x: ent(o.x),
    y: ent(o.y),
    ancho: ent(o.ancho),
    alto: ent(o.alto),
    relleno: o.relleno,
    borde: o.borde,
    grosorBorde: o.grosor ?? 1.5,
    ...(o.trazo ? { trazo: o.trazo } : {}),
    esquinas: !!o.esquinas,
    ...(o.foto ? { foto: o.foto } : {}),
  };
  return { pieza, caja: { x: ent(o.x), y: ent(o.y), ancho: ent(o.ancho), alto: ent(o.alto) }, fondo, letras: [] };
}

type Extremo = { ref: string; caja: Caja } | { punto: [number, number] };

const centroDe = (c: Caja): [number, number] => [c.x + c.ancho / 2, c.y + c.alto / 2];

/**
 * Una flecha (o una línea) entre dos piezas (enganchada: si se mueven, las
 * sigue) o entre dos puntos. `control`: el punto del medio de una curva (para
 * que el repaso mire por dónde pasa).
 */
export function flecha(
  o: Omit<PiezaFlecha, "tipo" | "desde" | "hasta"> & { desde: Extremo; hasta: Extremo },
): Nodo {
  const punto = (e: Extremo): [number, number] => ("punto" in e ? e.punto : centroDe(e.caja));
  const a = punto(o.desde);
  const b = punto(o.hasta);
  const k = o.curvatura ?? 0.15;
  const control: [number, number] | undefined =
    o.estilo === "curva" ? [(a[0] + b[0]) / 2 - (b[1] - a[1]) * k, (a[1] + b[1]) / 2 + (b[0] - a[0]) * k] : undefined;
  const { desde, hasta, ...resto } = o;
  const pieza: PiezaFlecha = {
    tipo: "flecha",
    ...resto,
    desde: "punto" in desde ? { x: ent(desde.punto[0]), y: ent(desde.punto[1]) } : desde.ref,
    hasta: "punto" in hasta ? { x: ent(hasta.punto[0]), y: ent(hasta.punto[1]) } : hasta.ref,
  };
  const xs = [a[0], b[0], ...(control ? [control[0]] : [])];
  const ys = [a[1], b[1], ...(control ? [control[1]] : [])];
  const caja = { x: Math.min(...xs), y: Math.min(...ys), ancho: Math.max(...xs) - Math.min(...xs), alto: Math.max(...ys) - Math.min(...ys) };
  return {
    pieza,
    caja,
    letras: o.texto ? [o.tamano ?? 16] : [],
    extremos: {
      a,
      b,
      ...(control ? { control } : {}),
      ...("ref" in desde ? { desde: desde.ref } : {}),
      ...("ref" in hasta ? { hasta: hasta.ref } : {}),
    },
  };
}

/** La `ref` y la caja de una pieza colocada (para unirla con una flecha). */
export const extremoDe = (n: Nodo): Extremo => ({ ref: (n.pieza as { ref?: string }).ref!, caja: n.caja });

// ── Colocar en fila y en columna ─────────────────────────────────────────────

/** Trozos uno debajo de otro, desde (x, y), con `hueco` entre ellos. */
export function columna(trozos: readonly ((x: number, y: number) => Hecho | null)[], x: number, y: number, hueco: number): Hecho {
  const hechos: Hecho[] = [];
  let cursor = y;
  for (const t of trozos) {
    const h = t(x, cursor);
    if (!h || !h.nodos.length) continue;
    hechos.push(h);
    cursor = h.caja.y + h.caja.alto + hueco;
  }
  return unir(...hechos);
}

/** Un trozo centrado en horizontal en `cx`. */
export const centrarEn = (h: Hecho, cx: number) => mover(h, ent(cx - (h.caja.x + h.caja.ancho / 2)), 0);

/** El borde de abajo de un trozo. */
export const abajo = (h: Hecho) => h.caja.y + h.caja.alto;
