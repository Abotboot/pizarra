import type { ContenidoFases } from "../../mcp/esquemas";
import { bEtiqueta, bExtra, bLista, bRemate, type Ctx } from "../bloques";
import { abajo, cajaConTexto, centrarEn, ent, flecha, formaSola, hecho, mover, textoSuelto, unir } from "../maquetar";
import { bCabecera, bCierre, bRaya, trasRaya } from "../secciones";
import type { Hecho } from "../tipos";

/**
 * Plan 19 · B LAS FASES (roadmaps y progresiones): las fases en tarjetas de 2
 * en 2 que se leen en Z (la 1 a la izquierda, la 2 a la derecha, abajo la 3…),
 * con su número gigante por fuera. Cada tarjeta: su nombre en una pastilla de
 * color, cuándo, una alerta, sus puntos (el último en rojo), lo de más (un
 * gráfico, un embudo…) y su entregable. Las dos de una fila, del mismo alto.
 * Medidas de su tablero: columna del número 150, hueco 26, tarjetas de ~1541.
 */

const NUMERO = 150;
const HUECO = 26;
const PAD = 24;

function tarjeta(c: Ctx, f: ContenidoFases["fases"][number], i: number, x: number, y: number, ancho: number): { dentro: Hecho; alto: number } {
  const { e } = c;
  const base = `fase${i + 1}`;
  const dentroX = x + PAD;
  const dentroAncho = ancho - 2 * PAD;
  // la cabecera: la pastilla con su nombre, cuándo, la alerta y una raya fina hasta el borde
  const pastilla = cajaConTexto(
    {
      ref: c.refs.nueva(base),
      x: dentroX,
      y: y + PAD,
      ancho: dentroAncho,
      anchoAuto: true,
      texto: f.nombre.toUpperCase(),
      letra: e.letras.titulo,
      tamano: 22,
      negrita: e.tituloConNegrita,
      relleno: e.colores[Math.floor(i / 2) % e.colores.length],
      borde: "ninguno",
      margen: 10,
      colorTexto: e.tinta,
      alinear: "izquierda",
    },
    c.medir,
  );
  const medio = pastilla.caja.y + pastilla.caja.alto / 2;
  let cursor = pastilla.caja.x + pastilla.caja.ancho + 14;
  const cabecera = [pastilla];
  if (f.rango) {
    const t = textoSuelto(
      { ref: c.refs.nueva(`${base}-rango`), x: cursor, y: 0, texto: f.rango, letra: e.letras.cuerpo, tamano: e.tamanos.cuerpo, negrita: true, color: e.gris },
      c.medir,
    );
    const puesto = mover(hecho([t]), 0, ent(medio - t.caja.alto / 2)).nodos[0];
    cabecera.push(puesto);
    cursor = puesto.caja.x + puesto.caja.ancho + 14;
  }
  if (f.alerta) {
    const a = bEtiqueta(c, f.alerta, cursor, 0, "roja", `${base}-alerta`, true);
    const puesta = mover(a, 0, ent(medio - a.caja.alto / 2));
    cabecera.push(...puesta.nodos);
    cursor = puesta.caja.x + puesta.caja.ancho + 14;
  }
  const finRaya = dentroX + dentroAncho;
  if (finRaya - cursor > 40) {
    cabecera.push(
      flecha({ ref: c.refs.nueva(`${base}-raya`), desde: { punto: [cursor, medio] }, hasta: { punto: [finRaya, medio] }, estilo: "linea", color: e.raya, grosor: 1.5 }),
    );
  }
  const cab = hecho(cabecera);
  // el cuerpo: los puntos y, al lado, lo de más
  const yCuerpo = abajo(cab) + 14;
  const anchoExtra = f.extra ? Math.min(360, ent(dentroAncho * 0.3)) : 0;
  const anchoLista = f.extra ? dentroAncho - anchoExtra - e.hueco.bloque : dentroAncho;
  const lista = bLista(c, { puntos: f.puntos }, dentroX, yCuerpo, anchoLista, `${base}-p`);
  const extra = f.extra ? bExtra(c, f.extra, dentroX + anchoLista + e.hueco.bloque, yCuerpo, anchoExtra, `${base}-extra`) : null;
  const cuerpo = unir(lista, extra);
  const entregable = f.entregable ? bRemate(c, `ENTREGABLE · ${f.entregable}`, dentroX, abajo(cuerpo) + 14, dentroAncho, false, `${base}-entregable`) : null;
  const dentro = unir(cab, cuerpo, entregable);
  return { dentro, alto: abajo(dentro) + PAD - y };
}

/** El número gigante de una fase, con «FASE» encima, centrado en su columna. */
function numero(c: Ctx, i: number, x: number, y: number): Hecho {
  const { e } = c;
  const fase = textoSuelto(
    { ref: c.refs.nueva(`fase${i + 1}-fase`), x, y, texto: "FASE", letra: e.letras.cuerpo, tamano: e.tamanos.etiqueta + 2, negrita: true, color: e.tinta },
    c.medir,
  );
  const n = textoSuelto(
    {
      ref: c.refs.nueva(`fase${i + 1}-num`),
      x,
      y: abajo(hecho([fase])) + 4,
      texto: String(i + 1),
      letra: e.letras.titulo,
      tamano: e.tamanos.gigante,
      negrita: e.tituloConNegrita,
      color: e.tinta,
    },
    c.medir,
  );
  const cx = x + NUMERO / 2;
  return unir(centrarEn(hecho([fase]), cx), centrarEn(hecho([n]), cx));
}

export function colocarFases(c: Ctx, o: ContenidoFases, x0: number, y0: number): Hecho {
  const { e } = c;
  const W = e.ancho;
  const cab = bCabecera(c, o, x0, y0, W, "lados");
  let y = abajo(cab) + 36;
  const raya = bRaya(c, x0, y, W, true);
  y += 30;
  const lect = trasRaya(c, o.lectura, x0, y, W);
  y = lect.y;
  const anchoTarjeta = ent((W - 2 * NUMERO - 3 * HUECO) / 2);
  const xIzq = x0 + NUMERO + HUECO;
  const xDer = xIzq + anchoTarjeta + HUECO;
  const filas: Hecho[] = [];
  for (let r = 0; r * 2 < o.fases.length; r++) {
    const pares = [0, 1].map((k) => r * 2 + k).filter((i) => i < o.fases.length);
    const hechas = pares.map((i) => ({ i, ...tarjeta(c, o.fases[i], i, i % 2 === 0 ? xIzq : xDer, y, anchoTarjeta) }));
    // las dos, del alto de la más alta
    const alto = Math.max(...hechas.map((h) => h.alto));
    const piezas = hechas.map((h) =>
      unir(
        hecho([
          formaSola(
            {
              ref: c.refs.nueva(`fase${h.i + 1}-tarjeta`),
              x: h.i % 2 === 0 ? xIzq : xDer,
              y,
              ancho: anchoTarjeta,
              alto,
              relleno: "ninguno",
              borde: e.tinta,
              grosor: 2,
              trazo: "discontinuo",
              esquinas: e.caja.esquinas,
            },
            true,
          ),
        ]),
        h.dentro,
        numero(c, h.i, h.i % 2 === 0 ? x0 : x0 + W - NUMERO, y),
      ),
    );
    filas.push(unir(...piezas));
    y += alto + 34;
  }
  const rejilla = unir(...filas);
  const cierre = bCierre(c, o, x0, abajo(rejilla) + e.hueco.seccion, W);
  return unir(cab, raya, lect.hecho, rejilla, cierre);
}
