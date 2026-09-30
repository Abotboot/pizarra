import type { ContenidoCadena } from "../../mcp/esquemas";
import { bRemate, type Ctx } from "../bloques";
import { abajo, cajaConTexto, columna, ent, extremoDe, flecha, hecho, textoSuelto, unir } from "../maquetar";
import { bCabecera, bCierre, bPanelYPruebas, bRaya, trasRaya } from "../secciones";
import type { Hecho, Nodo } from "../tipos";

/**
 * Plan 19 · E LA CADENA (sistemas con ramas a la vez): carriles paralelos, uno
 * por actor (el cliente, la máquina, tú…), y columnas por momento. Cada carril,
 * con su nombre a la izquierda y lo que hace en cada momento: cajas blancas,
 * rojas («destacado») o huecos discontinuos («vacio»: lo que ya no haces). Los
 * saltos de un carril a otro, con flechas rojas. Medidas de su tablero: la
 * columna del nombre, 250; las de los momentos, iguales, con 16 de hueco.
 */

const NOMBRE = 250;
const HUECO = 16;

export function colocarCadena(c: Ctx, o: ContenidoCadena, x0: number, y0: number): Hecho {
  const { e } = c;
  const W = e.ancho;
  const cab = bCabecera(c, o, x0, y0, W, "lados", o.frase ? (px, py, ancho) => bRemate(c, o.frase!, px, py, ancho, false, "frase") : undefined);
  let y = abajo(cab) + 36;
  const raya = bRaya(c, x0, y, W, true);
  y += 30;
  const lect = trasRaya(c, o.lectura, x0, y, W);
  y = lect.y;
  const T = o.tiempos.length;
  const anchoCol = ent((W - NOMBRE - HUECO * T) / T);
  const xCol = (j: number) => x0 + NOMBRE + HUECO + j * (anchoCol + HUECO);

  // los momentos, arriba
  const cabeceras = o.tiempos.map((t, j) =>
    cajaConTexto(
      {
        ref: c.refs.nueva(`tiempo${j + 1}`),
        x: xCol(j),
        y,
        ancho: anchoCol,
        texto: t.toUpperCase(),
        letra: e.letras.cuerpo,
        tamano: e.tamanos.etiqueta,
        negrita: true,
        relleno: e.apagada.relleno,
        borde: e.apagada.borde,
        grosor: e.caja.grosor,
        margen: 8,
        esquinas: e.caja.esquinas,
        colorTexto: e.tinta,
        alinear: "centro",
      },
      c.medir,
    ),
  );
  const altoCab = Math.max(...cabeceras.map((n) => n.caja.alto));
  y += altoCab + 12;

  // los carriles: la raya de arriba, su nombre y lo de cada momento
  // de cada carril y cada momento, su primera y su última caja (los saltos salen de ahí)
  const primeraDe: (Nodo | undefined)[][] = [];
  const ultimaDe: (Nodo | undefined)[][] = [];
  const carriles: Hecho[] = [];
  const rayas: Nodo[] = [];
  o.carriles.forEach((carril, k) => {
    const yc = y;
    rayas.push(
      flecha({ ref: c.refs.nueva(`carril${k + 1}-raya`), desde: { punto: [x0, yc] }, hasta: { punto: [x0 + W, yc] }, estilo: "linea", color: e.conector.principal, grosor: 2 }),
    );
    const nombre = columna(
      [
        (px, py) =>
          hecho([
            textoSuelto(
              {
                ref: c.refs.nueva(`carril${k + 1}`),
                x: px,
                y: py,
                texto: carril.nombre.toUpperCase(),
                letra: e.letras.titulo,
                tamano: e.tamanos.panel,
                negrita: e.tituloConNegrita,
                color: carril.estilo === "destacado" ? e.acento : e.tinta,
                ancho: NOMBRE - HUECO,
              },
              c.medir,
            ),
          ]),
        (px, py) =>
          carril.sub
            ? hecho([
                textoSuelto(
                  { ref: c.refs.nueva(`carril${k + 1}-sub`), x: px, y: py, texto: carril.sub, letra: e.letras.cuerpo, tamano: e.tamanos.detalle, color: e.gris, ancho: NOMBRE - HUECO },
                  c.medir,
                ),
              ])
            : null,
      ],
      x0,
      yc + 14,
      4,
    );
    const primeras: (Nodo | undefined)[] = [];
    const ultimas: (Nodo | undefined)[] = [];
    if (carril.celdas.length > T) c.avisos?.push(`carril «${carril.nombre}»: tiene ${carril.celdas.length} celdas y hay ${T} momentos: las de más no se ponen`);
    const celdas = o.tiempos.map((_, j) => {
      const items = carril.celdas[j] ?? [];
      const h = columna(
        items.map((texto, m) => (px: number, py: number) => {
          const vacio = carril.estilo === "vacio";
          const rojo = carril.estilo === "destacado";
          return hecho([
            cajaConTexto(
              {
                ref: c.refs.nueva(`c${k + 1}-${j + 1}${items.length > 1 ? `-${m + 1}` : ""}`),
                x: px,
                y: py,
                ancho: anchoCol,
                texto,
                letra: e.letras.cuerpo,
                tamano: e.tamanos.cuerpo - 1,
                relleno: vacio ? e.apagada.relleno : rojo ? e.destacada.relleno : e.caja.relleno,
                borde: vacio ? e.apagada.borde : rojo ? e.destacada.borde : e.caja.borde,
                trazo: vacio ? "discontinuo" : undefined,
                grosor: e.caja.grosor,
                margen: e.caja.margen,
                esquinas: e.caja.esquinas,
                colorTexto: vacio ? e.apagada.texto : e.tinta,
                alinear: vacio ? "centro" : "izquierda",
              },
              c.medir,
            ),
          ]);
        }),
        xCol(j),
        yc + 14,
        8,
      );
      primeras.push(h.nodos[0]);
      ultimas.push(h.nodos[h.nodos.length - 1]);
      return h;
    });
    primeraDe.push(primeras);
    ultimaDe.push(ultimas);
    const h = unir(nombre, ...celdas);
    carriles.push(h);
    y = Math.max(abajo(h), yc + 90) + 14;
  });
  rayas.push(flecha({ ref: c.refs.nueva("carriles-fin"), desde: { punto: [x0, y] }, hasta: { punto: [x0 + W, y] }, estilo: "linea", color: e.conector.principal, grosor: 2 }));
  // los saltos de un carril a otro, en su columna
  const saltos: Nodo[] = [];
  for (const s of o.saltos ?? []) {
    // hacia abajo, de la ÚLTIMA caja de arriba a la primera de abajo (y al revés): así no pasa
    // por encima de las otras cajas de su celda
    const baja = s.hasta > s.desde;
    const a = (baja ? ultimaDe : primeraDe)[s.desde - 1]?.[s.columna - 1];
    const b = (baja ? primeraDe : ultimaDe)[s.hasta - 1]?.[s.columna - 1];
    if (s.desde === s.hasta || s.columna > T || s.desde > o.carriles.length || s.hasta > o.carriles.length) {
      c.avisos?.push(`salto (momento ${s.columna}, carril ${s.desde} → ${s.hasta}): no existe ese momento o carril, o es el mismo: no se pone`);
      continue;
    }
    if (!a || !b) {
      c.avisos?.push(`salto (momento ${s.columna}, carril ${s.desde} → ${s.hasta}): una de las dos celdas está vacía: no se pone`);
      continue;
    }
    const entre = o.carriles.slice(Math.min(s.desde, s.hasta), Math.max(s.desde, s.hasta) - 1).some((k) => (k.celdas[s.columna - 1] ?? []).length);
    if (entre) c.avisos?.push(`salto (momento ${s.columna}, carril ${s.desde} → ${s.hasta}): hay cajas en los carriles de en medio y la flecha pasa por encima`);
    saltos.push(
      flecha({
        ref: c.refs.nueva(`salto${saltos.length + 1}`),
        desde: extremoDe(a),
        hasta: extremoDe(b),
        estilo: "recta",
        color: e.acento,
        grosor: 3,
        puntaFin: "triangulo",
        ...(s.texto ? { texto: s.texto, letra: e.letras.cuerpo as never, tamano: e.tamanos.cuerpo + 1, colorTexto: e.acento } : {}),
      }),
    );
  }
  const rejilla = unir(hecho([...rayas]), hecho(cabeceras), ...carriles, hecho(saltos));
  let yFin = abajo(rejilla) + e.hueco.seccion;
  const panel = bPanelYPruebas(c, o.reglas, o.pruebas, x0, yFin, W, "reglas");
  if (panel) yFin = abajo(panel) + e.hueco.seccion;
  const cierre = bCierre(c, { ...o, pruebas: undefined }, x0, yFin, W);
  return unir(cab, raya, lect.hecho, rejilla, panel, cierre);
}
