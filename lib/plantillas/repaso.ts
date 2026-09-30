import type { Estilo } from "./estilos";
import type { Hecho, Nodo } from "./tipos";

/**
 * Plan 19 (plantillas): el REPASO de un trozo ya colocado, antes de ponerlo.
 * Mira lo que haría feo el tablero: piezas que se pisan (menos lo de detrás a
 * propósito: un marco, un carril), letra por debajo de la mínima del estilo,
 * flechas que pasan por encima de otras piezas o que casi no se ven. Dentro de
 * una plantilla casi nada de esto puede pasar (todo sale de lo MEDIDO): si pasa,
 * es un fallo del motor y se avisa. PURO.
 */

const refDe = (n: Nodo) => (n.pieza as { ref?: string }).ref ?? n.pieza.tipo;

const seCruzan = (a: Nodo["caja"], b: Nodo["caja"], margen = 2) =>
  Math.min(a.x + a.ancho, b.x + b.ancho) - Math.max(a.x, b.x) > margen &&
  Math.min(a.y + a.alto, b.y + b.alto) - Math.max(a.y, b.y) > margen;

/** Los puntos por los que pasa una flecha (su curva, en 24 trozos). */
function recorrido(n: Nodo): [number, number][] {
  const x = n.extremos!;
  const puntos: [number, number][] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    if (x.control) {
      // la flecha curva de Excalidraw (3 puntos, redondeada) pasa POR el del medio:
      // su control de Bézier está al doble de lejos
      const k: [number, number] = [2 * x.control[0] - (x.a[0] + x.b[0]) / 2, 2 * x.control[1] - (x.a[1] + x.b[1]) / 2];
      const u = 1 - t;
      puntos.push([u * u * x.a[0] + 2 * u * t * k[0] + t * t * x.b[0], u * u * x.a[1] + 2 * u * t * k[1] + t * t * x.b[1]]);
    } else puntos.push([x.a[0] + (x.b[0] - x.a[0]) * t, x.a[1] + (x.b[1] - x.a[1]) * t]);
  }
  return puntos;
}

const dentro = (p: [number, number], c: Nodo["caja"], margen = 3) =>
  p[0] > c.x + margen && p[0] < c.x + c.ancho - margen && p[1] > c.y + margen && p[1] < c.y + c.alto - margen;

export function repasar(h: Hecho, e: Estilo, maximo = 20): string[] {
  const avisos: string[] = [];
  const piezas = h.nodos.filter((n) => !n.extremos && !n.fondo);
  // se pisan
  for (let i = 0; i < piezas.length; i++) {
    for (let j = i + 1; j < piezas.length; j++) {
      if (seCruzan(piezas[i].caja, piezas[j].caja)) avisos.push(`«${refDe(piezas[i])}» y «${refDe(piezas[j])}» se pisan`);
    }
  }
  // letra que no se lee
  for (const n of h.nodos) {
    const menor = Math.min(...(n.letras ?? []), Infinity);
    if (menor < e.minLegible) avisos.push(`«${refDe(n)}»: letra de ${menor}, por debajo de ${e.minLegible}`);
  }
  // flechas: por encima de otras piezas, o casi sin largo
  // (las de detrás a propósito, como la espina del duelo, no)
  for (const f of h.nodos.filter((n) => n.extremos && !n.fondo)) {
    const x = f.extremos!;
    const largo = Math.hypot(x.b[0] - x.a[0], x.b[1] - x.a[1]);
    if (f.pieza.tipo === "flecha" && (f.pieza.puntaFin ?? "flecha") !== "ninguna" && f.pieza.estilo !== "linea" && largo < 24) {
      avisos.push(`«${refDe(f)}»: la flecha casi no se ve (${Math.round(largo)} px)`);
    }
    const puntos = recorrido(f);
    for (const n of piezas) {
      const ref = refDe(n);
      if (ref === x.desde || ref === x.hasta) continue;
      // lo que toca en sus puntas (el borde de su pieza) no cuenta: solo el medio
      if (puntos.slice(2, -2).some((p) => dentro(p, n.caja))) avisos.push(`«${refDe(f)}» pasa por encima de «${ref}»`);
    }
  }
  return avisos.length > maximo ? [...avisos.slice(0, maximo), `…y ${avisos.length - maximo} más`] : avisos;
}
