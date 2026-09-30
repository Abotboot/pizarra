import type { ExtraMcp, PuntoMcp } from "../mcp/esquemas";
import { bCifras, bCodigo, bCta, bEtiqueta, bExtra, bLista, bPasos, bPruebas, bRemate, bTestimonio, type Ctx } from "./bloques";
import { abajo, centrarEn, columna, ent, flecha, hecho, mover, textoSuelto, unir } from "./maquetar";
import type { Hecho } from "./tipos";

/**
 * Plan 19 (plantillas): lo que comparten las 5 plantillas: la cabecera (el
 * titular, su subtítulo y sus cifras), la raya entre secciones, la columna de
 * un lado (etiqueta, puntos, pasos, frase y lo de más) y el cierre (la frase de
 * remate grande, la cadena de pruebas, la tarjeta de cierre y el testimonio).
 * Todo OPCIONAL: solo sale lo que viene en el contenido. PURO.
 */

export type ContenidoCabecera = {
  antetitulo?: string;
  titulo: string;
  subtitulo?: string;
  metricas?: readonly { valor: string; etiqueta?: string; heroe?: boolean }[];
};

/** El titular y su subtítulo (sin las cifras), en (x, y), partido a `ancho`. */
export function bTitulares(c: Ctx, h: ContenidoCabecera, x: number, y: number, ancho: number, centrado: boolean): Hecho {
  const { e } = c;
  const partes: ((px: number, py: number) => Hecho | null)[] = [];
  if (h.antetitulo) partes.push((px, py) => bEtiqueta(c, h.antetitulo!, px, py, "negra", "antetitulo"));
  partes.push((px, py) =>
    hecho([
      textoSuelto(
        {
          ref: c.refs.nueva("titulo"),
          x: px,
          y: py,
          texto: h.titulo.toUpperCase(),
          letra: e.letras.titulo,
          tamano: e.tamanos.titulo,
          negrita: e.tituloConNegrita,
          color: e.tinta,
          ancho,
          alinear: centrado ? "centro" : "izquierda",
        },
        c.medir,
      ),
    ]),
  );
  if (h.subtitulo) {
    partes.push((px, py) =>
      hecho([
        textoSuelto(
          {
            ref: c.refs.nueva("subtitulo"),
            x: px,
            y: py,
            texto: h.subtitulo!,
            letra: e.letras.titulo,
            tamano: e.tamanos.subtitulo,
            negrita: e.tituloConNegrita,
            color: e.acento,
            ancho,
            alinear: centrado ? "centro" : "izquierda",
          },
          c.medir,
        ),
      ]),
    );
  }
  const col = columna(partes, x, y, 12);
  // centrado: la etiqueta de encima, también en el medio
  if (!centrado || !h.antetitulo) return col;
  const [etq, ...resto] = col.nodos;
  return unir(centrarEn(hecho([etq]), x + ancho / 2), hecho(resto));
}

/**
 * La cabecera: `centrada` (el titular, el subtítulo y las cifras en fila, en el
 * medio) o `lados` (titular a la izquierda; a la derecha, lo que se pase en
 * `derecha` —una frase, un gráfico— y las cifras debajo).
 */
export function bCabecera(
  c: Ctx,
  h: ContenidoCabecera,
  x: number,
  y: number,
  ancho: number,
  modo: "centrada" | "lados",
  derecha?: (px: number, py: number, ancho: number) => Hecho | null,
): Hecho {
  if (modo === "centrada") {
    const titulares = bTitulares(c, h, x, y, ancho, true);
    const cifras = h.metricas?.length ? centrarEn(bCifras(c, h.metricas, x, abajo(titulares) + 20, "cifra", ancho), x + ancho / 2) : null;
    return unir(titulares, cifras);
  }
  const anchoDer = derecha || h.metricas?.length ? Math.min(1240, ent(ancho * 0.36)) : 0;
  const anchoIzq = anchoDer ? ancho - anchoDer - c.e.hueco.columna * 1.5 : ancho;
  const titulares = bTitulares(c, h, x, y, anchoIzq, false);
  const xd = x + ancho - anchoDer;
  const lado = columna(
    [
      ...(derecha ? [(px: number, py: number) => derecha(px, py, anchoDer)] : []),
      ...(h.metricas?.length ? [(px: number, py: number) => bCifras(c, h.metricas!, px, py, "cifra", anchoDer)] : []),
    ],
    xd,
    y,
    c.e.hueco.bloque,
  );
  // la columna de la derecha, pegada ABAJO del titular (como Nico: `align-items: flex-end`)
  const bajar = lado.nodos.length ? Math.max(0, abajo(titulares) - abajo(lado)) : 0;
  return unir(titulares, mover(lado, 0, bajar));
}

/** La raya que separa secciones (a todo el ancho). `gruesa`: la de debajo de la cabecera. */
export function bRaya(c: Ctx, x: number, y: number, ancho: number, gruesa = false): Hecho {
  const { e } = c;
  return hecho([
    flecha({
      ref: c.refs.nueva("raya"),
      desde: { punto: [x, y] },
      hasta: { punto: [x + ancho, y] },
      estilo: "linea",
      color: gruesa ? e.tinta : e.raya,
      grosor: gruesa ? 3 : 1.5,
    }),
  ]);
}

/** Cómo se lee el tablero: una etiqueta amarilla y, al lado, la nota. */
export function bLectura(c: Ctx, texto: string, x: number, y: number, ancho: number): Hecho {
  const [primero, ...resto] = texto.split(/:\s*/);
  const etq = bEtiqueta(c, resto.length ? primero : texto, x, y, "etiqueta", "lectura");
  if (!resto.length) return etq;
  const nota = textoSuelto(
    {
      ref: c.refs.nueva("lectura-nota"),
      x: etq.caja.x + etq.caja.ancho + 14,
      y: etq.caja.y + 4,
      texto: resto.join(": "),
      letra: c.e.letras.cuerpo,
      tamano: c.e.tamanos.cuerpo + 1,
      color: c.e.gris,
      ancho: ancho - etq.caja.ancho - 14,
    },
    c.medir,
  );
  return unir(etq, hecho([nota]));
}

export type ContenidoColumna = {
  etiqueta?: string;
  puntos?: readonly PuntoMcp[];
  pasos?: readonly string[];
  frase?: string;
  extra?: ExtraMcp;
};

/** Una columna de un lado: su etiqueta con sus puntos o sus pasos, su frase y lo de más. */
export function bColumna(c: Ctx, o: ContenidoColumna, x: number, y: number, ancho: number, base: string): Hecho {
  return columna(
    [
      (px, py) =>
        o.puntos?.length
          ? bLista(c, { etiqueta: o.etiqueta, puntos: o.puntos }, px, py, ancho, `${base}-l`)
          : o.pasos?.length
            ? bPasos(c, { etiqueta: o.etiqueta, pasos: o.pasos }, px, py, ancho, `${base}-p`)
            : o.etiqueta
              ? bEtiqueta(c, o.etiqueta, px, py, "etiqueta", `${base}-etq`)
              : null,
      (px, py) => (o.puntos?.length && o.pasos?.length ? bPasos(c, { pasos: o.pasos }, px, py, ancho, `${base}-p`) : null),
      (px, py) => (o.frase ? bRemate(c, o.frase, px, py, ancho, false, `${base}-frase`) : null),
      (px, py) => (o.extra ? bExtra(c, o.extra, px, py, ancho, `${base}-extra`) : null),
    ],
    x,
    y,
    c.e.hueco.bloque,
  );
}

/** Un marco de acento con título y pasos numerados (y su remate): «lo que se rompe», «las reglas». */
export function bMarcoPasos(
  c: Ctx,
  o: { titulo: string; puntos: readonly string[]; remate?: string },
  x: number,
  y: number,
  ancho: number,
  base: string,
): Hecho {
  const { e } = c;
  const pad = 24;
  const dentro = columna(
    [
      (px, py) =>
        hecho([
          textoSuelto(
            {
              ref: c.refs.nueva(`${base}-titulo`),
              x: px,
              y: py,
              texto: o.titulo.toUpperCase(),
              letra: e.letras.titulo,
              tamano: e.tamanos.panel,
              negrita: e.tituloConNegrita,
              color: e.tinta,
              ancho: ancho - 2 * pad,
            },
            c.medir,
          ),
        ]),
      (px, py) => bPasos(c, { pasos: o.puntos }, px, py, ancho - 2 * pad, `${base}-p`),
      (px, py) => (o.remate ? bRemate(c, o.remate, px, py, ancho - 2 * pad, false, `${base}-remate`) : null),
    ],
    x + pad,
    y + pad,
    e.hueco.bloque,
  );
  return unir(marco(c, x, y, ancho, abajo(dentro) + pad - y, base), dentro);
}

/** Un marco de acento (detrás: un panel, una tarjeta). */
export function marco(c: Ctx, x: number, y: number, ancho: number, alto: number, base: string): Hecho {
  const n = {
    pieza: {
      tipo: "forma" as const,
      ref: c.refs.nueva(`${base}-marco`),
      forma: "rectangulo" as const,
      x: ent(x),
      y: ent(y),
      ancho: ent(ancho),
      alto: Math.ceil(alto),
      relleno: "ninguno",
      borde: c.e.marco,
      grosorBorde: 1.5,
      esquinas: c.e.caja.esquinas,
    },
    caja: { x: ent(x), y: ent(y), ancho: ent(ancho), alto: Math.ceil(alto) },
    fondo: true,
    letras: [],
  };
  return hecho([n]);
}

export type ContenidoCierre = {
  conclusion?: string;
  pruebas?: { etiqueta?: string; capturas: readonly { pie?: string; foto?: "hueco" | { archivo?: string; url?: string } }[] };
  cta?: Parameters<typeof bCta>[1];
  testimonio?: Parameters<typeof bTestimonio>[1];
};

/**
 * El cierre: la frase de remate grande (si `conConclusion`), y en una fila la
 * cadena de pruebas y la tarjeta de cierre (con el testimonio dentro). Si solo
 * hay una, a todo el ancho.
 */
export function bCierre(c: Ctx, o: ContenidoCierre, x: number, y: number, ancho: number, conConclusion = true): Hecho | null {
  const { e } = c;
  const conclusion = conConclusion && o.conclusion ? bRemate(c, o.conclusion, x, y, ancho, true, "conclusion") : null;
  const y1 = conclusion ? abajo(conclusion) + e.hueco.seccion : y;
  const hayPruebas = !!o.pruebas?.capturas.length;
  const hayCta = !!o.cta;
  const soloTestimonio = !hayCta && !!o.testimonio;
  if (!hayPruebas && !hayCta && !soloTestimonio) return conclusion;
  const anchoCta = hayPruebas && (hayCta || soloTestimonio) ? Math.min(1100, ent(ancho * 0.34)) : ancho;
  const anchoPruebas = hayCta || soloTestimonio ? ancho - anchoCta - e.hueco.columna : ancho;
  const pruebas = hayPruebas ? bPruebas(c, o.pruebas!, x, y1, anchoPruebas) : null;
  const xd = hayPruebas ? x + ancho - anchoCta : x;
  const cta = hayCta ? bCta(c, o.cta!, xd, y1, anchoCta, o.testimonio) : soloTestimonio ? bTestimonio(c, o.testimonio!, xd, y1, anchoCta) : null;
  return unir(conclusion, pruebas, cta);
}

/**
 * Un panel de pasos (a la izquierda) junto a la cadena de pruebas (a la
 * derecha), en una fila: «lo que se rompe», «las reglas». Si falta uno, el
 * otro a todo el ancho.
 */
export function bPanelYPruebas(
  c: Ctx,
  panel: { titulo: string; puntos: readonly string[]; remate?: string } | undefined,
  pruebas: ContenidoCierre["pruebas"],
  x: number,
  y: number,
  ancho: number,
  base: string,
): Hecho | null {
  const hayPruebas = !!pruebas?.capturas.length;
  if (!panel && !hayPruebas) return null;
  // solo, no a todo el ancho (quedaría vacío a la derecha): como mucho 1600
  const anchoPanel = panel ? (hayPruebas ? Math.min(1300, ent(ancho * 0.38)) : Math.min(ancho, 1600)) : 0;
  const p = panel ? bMarcoPasos(c, panel, x, y, anchoPanel, base) : null;
  const xp = panel ? x + anchoPanel + c.e.hueco.columna : x;
  const pr = hayPruebas ? bPruebas(c, pruebas!, xp, y, x + ancho - xp) : null;
  return unir(p, pr);
}

/** Lo que se pinta a lo ancho después de la raya: la línea de lectura y su hueco. */
export function trasRaya(c: Ctx, lectura: string | undefined, x: number, y: number, ancho: number): { hecho: Hecho | null; y: number } {
  if (!lectura) return { hecho: null, y };
  const h = bLectura(c, lectura, x, y, ancho);
  return { hecho: h, y: abajo(h) + c.e.hueco.bloque * 2 };
}

export { bCodigo };
