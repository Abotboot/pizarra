import type { ContenidoCerebro } from "../../mcp/esquemas";
import { bEtiqueta, bLista, bNodo, bRemate, type Ctx } from "../bloques";
import { abajo, cajaConTexto, centrarEn, extremoDe, flecha, hecho, Refs, unir } from "../maquetar";
import { bCabecera, bCierre, bColumna, bRaya } from "../secciones";
import type { Hecho, Nodo } from "../tipos";

/**
 * Plan 19 · A EL CEREBRO («todo mi X dentro de Y»): un centro grande del que
 * salen de 3 a 6 ramas (flechas discontinuas), cada una con su círculo, sus
 * puntos y la cifra que sale de ella; las cifras bajan por un «bus» negro hasta
 * la frase de remate. A los lados, lo que entra (izquierda) y cómo se monta
 * (derecha). Medidas de su tablero: columnas de los lados de 600, 40 de hueco,
 * el centro de 250 y las ramas de ~515.
 */

const LADO = 600;

export function colocarCerebro(c: Ctx, o: ContenidoCerebro, x0: number, y0: number): Hecho {
  const { e } = c;
  const W = e.ancho;
  const cab = bCabecera(c, o, x0, y0, W, "centrada");
  let y = abajo(cab) + 40;
  const raya = bRaya(c, x0, y, W);
  y += 34;
  const conIzq = !!o.izquierda;
  const conDer = !!o.derecha;
  const xCentro = x0 + (conIzq ? LADO + e.hueco.columna : 0);
  const anchoCentro = W - (conIzq ? LADO + e.hueco.columna : 0) - (conDer ? LADO + e.hueco.columna : 0);
  const cx = xCentro + anchoCentro / 2;

  // ── los lados
  const izq = o.izquierda ? bColumna(c, o.izquierda, x0, y + 60, LADO, "izq") : null;
  const der = o.derecha ? bColumna(c, o.derecha, x0 + W - LADO, y + 60, LADO, "der") : null;

  // ── el centro: su etiqueta roja y el círculo grande
  const etq = o.centro.etiqueta ? centrarEn(bEtiqueta(c, o.centro.etiqueta, 0, y, "roja", "centro-etq", true), cx) : null;
  const yCentro = etq ? abajo(etq) + 8 : y;
  const centro = centrarEn(
    bNodo(
      c,
      { texto: o.centro.nombre, sub: o.centro.sub, lado: 250, relleno: e.tinta, letra: e.letras.titulo, tamano: 26, negrita: e.tituloConNegrita },
      0,
      yCentro,
      "centro",
    ),
    cx,
  );

  // ── las ramas: su círculo (todos del mismo lado), sus puntos y su cifra
  const n = o.ramas.length;
  const hueco = e.hueco.columna;
  const anchoRama = Math.floor((anchoCentro - hueco * (n - 1)) / n);
  const yRamas = abajo(centro) + 170;
  const circulo = (i: number, lado?: number, medir = false) =>
    bNodo(
      medir ? { ...c, refs: new Refs() } : c,
      { texto: o.ramas[i].nombre.toUpperCase(), lado: lado ?? 96, relleno: i === n - 1 ? e.tinta : e.colores[3] ?? e.acento, tamano: e.tamanos.detalle, negrita: true },
      0,
      yRamas,
      `rama${i + 1}`,
    );
  // el lado de todos, el del más grande (medidos con nombres de usar y tirar: así
  // los de verdad se llaman rama1, rama2…)
  const lado = Math.max(...o.ramas.map((_, i) => circulo(i, undefined, true).caja.ancho));
  const ramas = o.ramas.map((r, i) => {
    const x = xCentro + i * (anchoRama + hueco);
    const circ = centrarEn(circulo(i, lado), x + anchoRama / 2);
    const lista = bLista(c, { puntos: r.puntos }, x, abajo(circ) + e.hueco.bloque, anchoRama, `rama${i + 1}-p`);
    return { x, circ, lista };
  });
  // las cifras de cada rama, todas a la misma altura (debajo de la lista más larga)
  const yCifras = Math.max(...ramas.map((r) => abajo(r.lista))) + e.hueco.bloque;
  const cifras = o.ramas.map((r, i) =>
    r.resultado
      ? centrarEn(
          hecho([
            cajaConTexto(
              {
                ref: c.refs.nueva(`rama${i + 1}-cifra`),
                x: 0,
                y: yCifras,
                ancho: anchoRama,
                anchoAuto: true,
                texto: r.resultado,
                letra: e.letras.titulo,
                tamano: 18,
                negrita: e.tituloConNegrita,
                relleno: e.cifra.relleno,
                borde: "ninguno",
                margen: 9,
                colorTexto: e.cifra.texto,
                alinear: "centro",
              },
              c.medir,
            ),
          ]),
          ramas[i].x + anchoRama / 2,
        )
      : null,
  );
  // las flechas del centro a cada rama (discontinuas); el texto, en la del medio
  const medio = Math.floor((n - 1) / 2);
  const abanico = ramas.map((r, i) =>
    flecha({
      ref: c.refs.nueva(`abanico${i + 1}`),
      desde: extremoDe(centro.nodos[0]),
      hasta: extremoDe(r.circ.nodos[0]),
      estilo: "recta",
      trazo: "discontinuo",
      color: e.conector.contexto,
      grosor: 1.5,
      puntaFin: "triangulo",
      ...(o.etiquetaRamas && i === medio
        ? { texto: o.etiquetaRamas, letra: e.letras.cuerpo as never, tamano: e.tamanos.cuerpo + 1, colorTexto: e.acento }
        : {}),
    }),
  );
  // el «bus»: de cada cifra (o lista) baja una raya, una raya las une y una flecha baja al remate
  const bus: Nodo[] = [];
  let conclusion: Hecho | null = null;
  const bajos = ramas.map((r, i) => (cifras[i] ? abajo(cifras[i]!) : abajo(r.lista)));
  const yBus = Math.max(...bajos) + 40;
  if (o.conclusion) {
    const xs = ramas.map((r) => r.x + anchoRama / 2);
    ramas.forEach((_, i) =>
      bus.push(
        flecha({ ref: c.refs.nueva(`bus${i + 1}`), desde: { punto: [xs[i], bajos[i] + 6] }, hasta: { punto: [xs[i], yBus] }, estilo: "linea", color: e.conector.principal, grosor: 1.6 }),
      ),
    );
    bus.push(
      flecha({ ref: c.refs.nueva("bus"), desde: { punto: [xs[0], yBus] }, hasta: { punto: [xs[n - 1], yBus] }, estilo: "linea", color: e.conector.principal, grosor: 1.6 }),
    );
    conclusion = bRemate(c, o.conclusion, xCentro, yBus + 70, anchoCentro, true, "conclusion");
    bus.push(
      flecha({
        ref: c.refs.nueva("bus-remate"),
        desde: { punto: [cx, yBus] },
        hasta: extremoDe(conclusion.nodos[0]),
        estilo: "recta",
        color: e.conector.principal,
        grosor: 1.6,
        puntaFin: "triangulo",
      }),
    );
  }
  const centroEntero = unir(etq, centro, ...ramas.flatMap((r) => [r.circ, r.lista]), ...cifras, hecho(abanico), hecho(bus), conclusion);
  const banda = unir(izq, centroEntero, der);
  let yFin = abajo(banda) + e.hueco.seccion;
  const raya2 = bRaya(c, x0, yFin, W);
  yFin += e.hueco.seccion;
  const cierre = bCierre(c, o, x0, yFin, W, false);
  return unir(cab, raya, banda, cierre ? unir(raya2, cierre) : null);
}
