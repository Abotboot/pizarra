import type { ContenidoDuelo } from "../../mcp/esquemas";
import { bEtiqueta, igualarAltos, type Ctx } from "../bloques";
import { abajo, cajaConTexto, centrarEn, ent, flecha, formaSola, hecho, mover, rico, textoSuelto, unir, type OpcCaja } from "../maquetar";
import { bCierre, bColumna, marco } from "../secciones";
import type { Hecho, Nodo } from "../tipos";

/**
 * Plan 19 · D EL DUELO (antes / después): el tablero partido en dos mitades
 * enfrentadas. Arriba, la palabra de cada lado (la de antes, apagada; la de
 * después, del color de acento) con «VS» en medio y la tesis en una barra
 * negra. Debajo, fila a fila: lo de antes (a la derecha de su columna, en
 * gris), qué se compara (en amarillo, sobre la espina negra) y lo de después
 * (en rojo). Luego el marcador, «la única diferencia» y cómo pasarse de lado.
 * Medidas de su tablero: columnas `1fr 340 1fr` con 40 de hueco.
 */

const ESPINA = 340;
const HUECO = 40;

export function colocarDuelo(c: Ctx, o: ContenidoDuelo, x0: number, y0: number): Hecho {
  const { e } = c;
  const W = e.ancho;
  const lado = ent((W - ESPINA - 2 * HUECO) / 2);
  const xIzq = x0;
  const xEsp = x0 + lado + HUECO;
  const xDer = xEsp + ESPINA + HUECO;
  const cx = xEsp + ESPINA / 2;

  // ── la cabecera: las dos palabras y «VS»
  const palabra = (l: ContenidoDuelo["antes"], color: string, base: string, derecha: boolean): Hecho => {
    const ante = l.antetitulo
      ? textoSuelto(
          { ref: c.refs.nueva(`${base}-ante`), x: 0, y: 0, texto: l.antetitulo.toUpperCase(), letra: e.letras.cuerpo, tamano: e.tamanos.etiqueta, negrita: true, color: e.gris },
          c.medir,
        )
      : null;
    // del tamaño de siempre si cabe en su mitad; si no, más pequeña (hasta 40)
    const natural = c.medir({ texto: l.palabra.toUpperCase(), letra: e.letras.titulo, tamano: e.tamanos.palabra, negrita: e.tituloConNegrita });
    const tamano = natural.ancho <= lado ? e.tamanos.palabra : Math.max(40, Math.floor((e.tamanos.palabra * lado) / natural.ancho));
    if (tamano === 40 && natural.ancho * (40 / e.tamanos.palabra) > lado) c.avisos?.push(`«${l.palabra}» es muy larga: no cabe en su mitad ni a 40`);
    const p = textoSuelto(
      {
        ref: c.refs.nueva(base),
        x: 0,
        y: ante ? ante.caja.alto + 4 : 0,
        texto: l.palabra.toUpperCase(),
        letra: e.letras.titulo,
        tamano,
        negrita: e.tituloConNegrita,
        color,
      },
      c.medir,
    );
    const partes = [...(ante ? [hecho([ante])] : []), hecho([p])];
    // cada renglón, pegado a su lado (a la derecha la de antes, a la izquierda la de después)
    const ancho = Math.max(...partes.map((h) => h.caja.ancho));
    return unir(...partes.map((h) => mover(h, derecha ? ancho - h.caja.ancho : 0, 0)));
  };
  const antes = palabra(o.antes, e.apagada.texto, "antes", true);
  const despues = palabra(o.despues, e.acento, "despues", false);
  const altoCab = Math.max(antes.caja.alto, despues.caja.alto);
  const antesPuesta = mover(antes, xIzq + lado - antes.caja.ancho - antes.caja.x, y0 + altoCab - antes.caja.alto - antes.caja.y);
  const despuesPuesta = mover(despues, xDer - despues.caja.x, y0 + altoCab - despues.caja.alto - despues.caja.y);
  const vsTexto = textoSuelto(
    { ref: c.refs.nueva("vs"), x: 0, y: 0, texto: "VS", letra: e.letras.titulo, tamano: 52, negrita: e.tituloConNegrita, color: e.tinta },
    c.medir,
  );
  const vs = mover(centrarEn(hecho([vsTexto]), cx), 0, y0 + altoCab - vsTexto.caja.alto - 10);
  let y = y0 + altoCab + 28;

  // ── la tesis, en una barra negra entre dos rayas
  let tesis: Hecho | null = null;
  if (o.tesis) {
    const barra = centrarEn(
      hecho([
        cajaConTexto(
          {
            ref: c.refs.nueva("tesis"),
            x: 0,
            y,
            ancho: Math.min(1600, W - 400),
            anchoAuto: true,
            texto: o.tesis,
            letra: e.letras.cuerpo,
            tamano: e.tamanos.cuerpo + 2,
            negrita: true,
            relleno: e.tinta,
            borde: "ninguno",
            margen: 10,
            colorTexto: "#ffffff",
            alinear: "centro",
          },
          c.medir,
        ),
      ]),
      cx,
    );
    const medio = barra.caja.y + barra.caja.alto / 2;
    const raya = (a: number, b: number) =>
      flecha({ ref: c.refs.nueva("tesis-raya"), desde: { punto: [a, medio] }, hasta: { punto: [b, medio] }, estilo: "linea", color: e.raya, grosor: 1.5 });
    tesis = unir(hecho([raya(x0, barra.caja.x - 16), raya(barra.caja.x + barra.caja.ancho + 16, x0 + W)]), barra);
    y = abajo(tesis) + 32;
  }

  // ── la rejilla: cada fila, sus tres cajas del mismo alto
  const yRejilla = y;
  const caja = (o2: Omit<OpcCaja, "letra" | "margen" | "grosor"> & { margen?: number }): Nodo =>
    cajaConTexto({ letra: e.letras.cuerpo, margen: e.caja.margen + 3, grosor: e.caja.grosor, esquinas: e.caja.esquinas, ...o2 }, c.medir);
  const fila = (izq: Omit<OpcCaja, "x" | "y" | "ancho" | "letra" | "margen" | "grosor">, medio: Omit<OpcCaja, "x" | "y" | "ancho" | "letra" | "margen" | "grosor">, der: Omit<OpcCaja, "x" | "y" | "ancho" | "letra" | "margen" | "grosor">) => {
    const hacer = (altoMin?: number) => [
      caja({ ...izq, x: xIzq, y, ancho: lado, altoMin }),
      caja({ ...medio, x: xEsp, y, ancho: ESPINA, altoMin, margen: 8 }),
      caja({ ...der, x: xDer, y, ancho: lado, altoMin }),
    ];
    const primera = hacer();
    const alto = Math.max(...primera.map((n) => n.caja.alto));
    const h = hecho(hacer(alto));
    y = abajo(h) + 14;
    return h;
  };
  const filas: Hecho[] = [];
  const cab = o.cabeceras;
  if (cab && (cab.antes || cab.eje || cab.despues)) {
    filas.push(
      fila(
        { ref: c.refs.nueva("cab-antes"), texto: (cab.antes || " ").toUpperCase(), tamano: e.tamanos.detalle, negrita: true, relleno: e.apagada.relleno, borde: e.apagada.borde, colorTexto: e.apagada.texto, alinear: "derecha" },
        { ref: c.refs.nueva("cab-eje"), texto: (cab.eje || " ").toUpperCase(), tamano: e.tamanos.detalle, negrita: true, relleno: e.tinta, borde: "ninguno", colorTexto: "#ffffff", alinear: "centro" },
        { ref: c.refs.nueva("cab-despues"), texto: (cab.despues || " ").toUpperCase(), tamano: e.tamanos.detalle, negrita: true, relleno: e.destacada.relleno, borde: e.destacada.borde, colorTexto: e.acento, alinear: "izquierda" },
      ),
    );
  }
  o.filas.forEach((f, i) => {
    const lado2 = (t: { titulo: string; detalle?: string }, color: string) =>
      rico([[{ texto: t.titulo, negrita: true, tamano: e.tamanos.fuerte + 2, color }], ...(t.detalle ? [[{ texto: t.detalle, color: e.gris }]] : [])]);
    filas.push(
      fila(
        { ref: c.refs.nueva(`antes${i + 1}`), texto: lado2(f.antes, e.apagada.texto), tamano: e.tamanos.cuerpo, relleno: e.caja.relleno, borde: e.caja.borde, colorTexto: e.tinta, alinear: "derecha" },
        { ref: c.refs.nueva(`eje${i + 1}`), texto: f.eje.toUpperCase(), tamano: e.tamanos.cuerpo + 1, negrita: true, relleno: e.etiqueta.relleno, borde: "ninguno", colorTexto: e.etiqueta.texto, alinear: "centro" },
        { ref: c.refs.nueva(`despues${i + 1}`), texto: lado2(f.despues, e.tinta), tamano: e.tamanos.cuerpo, relleno: e.destacada.relleno, borde: e.destacada.borde, colorTexto: e.tinta, alinear: "izquierda" },
      ),
    );
  });
  // el marcador: las cifras de cada lado
  if (o.marcador?.length) {
    const cifras = (lado3: "antes" | "despues") =>
      o.marcador!.map((m) =>
        rico([[{ texto: m.etiqueta.toUpperCase(), tamano: e.minLegible, color: e.gris }], [{ texto: m[lado3], ...(e.tituloConNegrita ? { negrita: true } : {}) }]]),
      );
    const fichas = (textos: ReturnType<typeof cifras>, x: number, derecha: boolean, destacada: boolean, base: string) => {
      const hechas = textos.map((t, i) =>
        hecho([
          cajaConTexto(
            {
              ref: c.refs.nueva(`${base}${i + 1}`),
              x: 0,
              y,
              ancho: 400,
              anchoAuto: true,
              texto: t,
              letra: e.letras.titulo,
              tamano: e.tamanos.panel,
              relleno: destacada ? e.destacada.relleno : e.caja.relleno,
              borde: destacada ? e.destacada.borde : e.caja.borde,
              grosor: e.caja.grosor,
              margen: 10,
              esquinas: e.caja.esquinas,
              colorTexto: destacada ? e.acento : e.apagada.texto,
              alinear: "izquierda",
            },
            c.medir,
          ),
        ]),
      );
      const fila2 = igualarAltos(hechas.map((h, i) => mover(h, hechas.slice(0, i).reduce((s, q) => s + q.caja.ancho + 12, 0), 0)));
      return mover(fila2, derecha ? x + lado - fila2.caja.ancho : x, 0);
    };
    const izq = fichas(cifras("antes"), xIzq, true, false, "marcador-antes");
    const der = fichas(cifras("despues"), xDer, false, true, "marcador-despues");
    const alto = Math.max(izq.caja.alto, der.caja.alto);
    const medio = cajaConTexto(
      { ref: c.refs.nueva("marcador"), x: xEsp, y, ancho: ESPINA, altoMin: alto, texto: "EL MARCADOR", letra: e.letras.cuerpo, tamano: e.tamanos.detalle, negrita: true, relleno: e.tinta, borde: "ninguno", margen: 8, colorTexto: "#ffffff", alinear: "centro" },
      c.medir,
    );
    const h = unir(izq, hecho([medio]), der);
    filas.push(h);
    y = abajo(h) + 14;
  }
  const rejilla = unir(...filas);
  // la espina: la raya negra por el medio, DETRÁS de las etiquetas amarillas.
  // Un rectángulo de 3 de ancho, no una línea: las flechas y las líneas se ponen
  // después de las formas (encima), y esta tiene que quedar debajo
  const espina: Nodo = formaSola(
    { ref: c.refs.nueva("espina"), x: cx - 1.5, y: yRejilla - 12, ancho: 3, alto: abajo(rejilla) + 24 - yRejilla, relleno: e.conector.principal, borde: "ninguno" },
    true,
  );

  // ── la diferencia (un marco de acento) y cómo pasarse de lado (tarjetas numeradas)
  let yAbajo = abajo(rejilla) + e.hueco.seccion;
  const partes: Hecho[] = [];
  // sola, no a todo el ancho (el gráfico de dentro saldría estirado)
  const anchoDif = o.pasos ? Math.min(1500, ent(W * 0.43)) : Math.min(W, 1600);
  if (o.diferencia) {
    const pad = 24;
    const titulo = textoSuelto(
      { ref: c.refs.nueva("dif-titulo"), x: xIzq + pad, y: yAbajo + pad, texto: o.diferencia.titulo.toUpperCase(), letra: e.letras.titulo, tamano: e.tamanos.panel, negrita: e.tituloConNegrita, color: e.tinta, ancho: anchoDif - 2 * pad },
      c.medir,
    );
    const resto = bColumna(c, o.diferencia, xIzq + pad, abajo(hecho([titulo])) + e.hueco.bloque, anchoDif - 2 * pad, "dif");
    const dentro = unir(hecho([titulo]), resto);
    partes.push(unir(marco(c, xIzq, yAbajo, anchoDif, abajo(dentro) + pad - yAbajo, "dif"), dentro));
  }
  if (o.pasos) {
    const xp = o.diferencia ? xIzq + anchoDif + e.hueco.columna : xIzq;
    const anchoP = x0 + W - xp;
    const etq = o.pasos.etiqueta ? bEtiqueta(c, o.pasos.etiqueta, xp, yAbajo, "etiqueta", "pasos-etq") : null;
    const yp = etq ? abajo(etq) + e.hueco.bloque : yAbajo;
    const n = o.pasos.items.length;
    const anchoT = ent((anchoP - 12 * (n - 1)) / n);
    const tarjetas = (altoMin?: number) =>
      o.pasos!.items.map((p, i) =>
        cajaConTexto(
          {
            ref: `paso${i + 1}`,
            x: xp + i * (anchoT + 12),
            y: yp,
            ancho: anchoT,
            altoMin,
            texto: rico([[{ texto: `${i + 1}. ${p.titulo}`, negrita: true, tamano: e.tamanos.fuerte }], ...(p.detalle ? [[{ texto: p.detalle }]] : [])]),
            letra: e.letras.cuerpo,
            tamano: e.tamanos.cuerpo,
            relleno: i === n - 1 ? e.destacada.relleno : e.caja.relleno,
            borde: i === n - 1 ? e.destacada.borde : e.caja.borde,
            grosor: e.caja.grosor,
            margen: e.caja.margen + 2,
            esquinas: e.caja.esquinas,
            colorTexto: e.tinta,
            alinear: "izquierda",
            alinearVertical: "arriba",
          },
          c.medir,
        ),
      );
    const alto = Math.max(...tarjetas().map((t) => t.caja.alto));
    const hechas = tarjetas(alto).map((t) => ({ ...t, pieza: { ...t.pieza, ref: c.refs.nueva((t.pieza as { ref: string }).ref) } as Nodo["pieza"] }));
    partes.push(unir(etq, hecho(hechas)));
  }
  const medio = unir(...partes);
  if (medio.nodos.length) yAbajo = abajo(medio) + e.hueco.seccion;
  const cierre = bCierre(c, o, x0, yAbajo, W);
  return unir(hecho([espina]), antesPuesta, vs, despuesPuesta, tesis, rejilla, medio, cierre);
}
