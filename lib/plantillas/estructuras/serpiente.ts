import type { ContenidoSerpiente } from "../../mcp/esquemas";
import { bEtiqueta, bExtra, bLista, bNodo, bRemate, type Ctx } from "../bloques";
import { abajo, centrarEn, columna, ent, extremoDe, flecha, hecho, unir } from "../maquetar";
import { bCabecera, bCierre, bPanelYPruebas, bRaya, trasRaya } from "../secciones";
import type { Hecho } from "../tipos";

/**
 * Plan 19 · C LA SERPIENTE (procesos paso a paso): los pasos en columnas que
 * suben y bajan (el 1 arriba, el 2 abajo, el 3 arriba…), cada uno con su
 * círculo numerado (el último, del color de acento), su etiqueta de cuánto
 * cuesta, sus puntos y lo de más, unidos por flechas curvas discontinuas con su
 * texto. Medidas de su tablero: columnas de 620 cada 692, 460 de bajada.
 */

const HUECO_COLUMNA = 72;
const BAJADA = 460;
const CIRCULO = 120;

export function colocarSerpiente(c: Ctx, o: ContenidoSerpiente, x0: number, y0: number): Hecho {
  const { e } = c;
  const W = e.ancho;
  const cab = bCabecera(c, o, x0, y0, W, "lados", o.frase ? (px, py, ancho) => bRemate(c, o.frase!, px, py, ancho, false, "frase") : undefined);
  let y = abajo(cab) + 36;
  const raya = bRaya(c, x0, y, W, true);
  y += 30;
  const lect = trasRaya(c, o.lectura, x0, y, W);
  y = lect.y;
  const n = o.pasos.length;
  const anchoCol = Math.min(620, Math.floor((W - HUECO_COLUMNA * (n - 1)) / n));
  const total = n * anchoCol + (n - 1) * HUECO_COLUMNA;
  const xInicio = x0 + ent((W - total) / 2);
  const circulos: Hecho[] = [];
  const pasos = o.pasos.map((p, i) => {
    const x = xInicio + i * (anchoCol + HUECO_COLUMNA);
    const arriba = y + (i % 2 ? BAJADA : 0);
    const cx = x + anchoCol / 2;
    const ultimo = i === n - 1;
    const circulo = centrarEn(
      bNodo(
        c,
        {
          texto: String(i + 1),
          sub: p.nombre.toUpperCase(),
          lado: CIRCULO,
          relleno: ultimo ? e.acento : e.tinta,
          letra: e.letras.titulo,
          tamano: 44,
          negrita: e.tituloConNegrita,
        },
        x,
        arriba,
        `paso${i + 1}`,
      ),
      cx,
    );
    circulos.push(circulo);
    const resto = columna(
      [
        (px, py) => (p.etiqueta ? centrarEn(bEtiqueta(c, p.etiqueta, px, py, "etiqueta", `paso${i + 1}-etq`, true), cx) : null),
        (px, py) => bLista(c, { puntos: p.puntos }, px, py, anchoCol, `paso${i + 1}-p`),
        (px, py) => (p.extra ? bExtra(c, p.extra, px, py, anchoCol, `paso${i + 1}-extra`) : null),
      ],
      x,
      abajo(circulo) + 12,
      e.hueco.bloque - 4,
    );
    return unir(circulo, resto);
  });
  // las flechas curvas: siempre abombadas hacia ARRIBA (por encima de las columnas)
  const flechas = circulos.slice(1).map((h, i) =>
    flecha({
      ref: c.refs.nueva(`union${i + 1}`),
      desde: extremoDe(circulos[i].nodos[0]),
      hasta: extremoDe(h.nodos[0]),
      estilo: "curva",
      curvatura: -0.3,
      trazo: "discontinuo",
      color: e.conector.contexto,
      grosor: 2,
      puntaFin: "triangulo",
      ...(o.uniones?.[i]
        ? { texto: o.uniones[i], letra: e.letras.cuerpo as never, tamano: e.tamanos.cuerpo + 2, colorTexto: e.acento }
        : {}),
    }),
  );
  if ((o.uniones?.length ?? 0) > n - 1) c.avisos?.push(`uniones: hay ${o.uniones!.length} textos y solo ${n - 1} flechas: los de más no se ponen`);
  const zona = unir(...pasos, hecho(flechas));
  let yFin = abajo(zona) + e.hueco.seccion;
  const panel = bPanelYPruebas(c, o.fallos, o.pruebas, x0, yFin, W, "fallos");
  if (panel) yFin = abajo(panel) + e.hueco.seccion;
  const cierre = bCierre(c, { ...o, pruebas: undefined }, x0, yFin, W);
  return unir(cab, raya, lect.hecho, zona, panel, cierre);
}
