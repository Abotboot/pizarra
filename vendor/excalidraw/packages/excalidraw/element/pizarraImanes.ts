/**
 * PIZARRA (2026-11-10, punto 10 de Alejandro: «10 A, B, C, D»; y la cruz del punto
 * 3): las cuentas de los imanes NUEVOS, PURAS (sin imports: `npm run probar:imanes`).
 * Lo que se mueve o se estira y las piezas de alrededor son CAJAS
 * `[minX, minY, maxX, maxY]` en unidades de la pizarra; `snapping.ts` las usa y
 * `renderer/renderSnaps.ts` pinta las rayas.
 *
 * - A · DISTANCIAS: hasta la pieza más cercana de cada lado (que se solape con lo
 *   que se mueve en el otro eje), con su número.
 * - B · MISMO HUECO EN CRUZ: el hueco de lo que se mueve con su vecina de un lado
 *   se pega a un hueco ya hecho en la OTRA dirección (los 4 rombos en cruz).
 * - C · MISMO TAMAÑO al estirar: el ancho o el alto se pega al de otra pieza.
 * - La CRUZ: lo que se mueve, centrado en la forma que lo contiene (un texto
 *   encima de un rectángulo): las dos rayas cruzan la forma.
 * (La D, las piezas de fuera de la pantalla, es en `snapping.ts`: qué piezas mira.)
 */

export type PizarraCaja = readonly [number, number, number, number];

export type PizarraLado = "izquierda" | "derecha" | "arriba" | "abajo";

/** Una medida para pintar: una raya de `desde` a `hasta` con su número. */
export type PizarraMedida = {
  desde: readonly [number, number];
  hasta: readonly [number, number];
  direccion: "horizontal" | "vertical";
  valor: number;
};

const solapan = (a1: number, a2: number, b1: number, b2: number) => a1 < b2 && b1 < a2;

/** El tramo común de dos rangos (o el punto medio entre ellos si no se tocan). */
const enMedio = (a1: number, a2: number, b1: number, b2: number) => {
  const desde = Math.max(a1, b1);
  const hasta = Math.min(a2, b2);
  return (desde + hasta) / 2;
};

/**
 * La pieza más cercana de cada LADO de `caja` que se solapa con ella en el otro
 * eje, y el hueco hasta ella. Las que la tocan o se meten dentro, no (hueco ≤ 0).
 */
export function pizarraVecinos(
  caja: PizarraCaja,
  refs: readonly PizarraCaja[],
): Partial<Record<PizarraLado, { caja: PizarraCaja; hueco: number }>> {
  const [x1, y1, x2, y2] = caja;
  const vecinos: Partial<Record<PizarraLado, { caja: PizarraCaja; hueco: number }>> = {};
  const quedarse = (lado: PizarraLado, ref: PizarraCaja, hueco: number) => {
    if (hueco <= 0.001) return;
    const antes = vecinos[lado];
    if (!antes || hueco < antes.hueco) vecinos[lado] = { caja: ref, hueco };
  };
  for (const ref of refs) {
    const [rx1, ry1, rx2, ry2] = ref;
    if (solapan(y1, y2, ry1, ry2)) {
      if (rx2 <= x1) quedarse("izquierda", ref, x1 - rx2);
      if (rx1 >= x2) quedarse("derecha", ref, rx1 - x2);
    }
    if (solapan(x1, x2, rx1, rx2)) {
      if (ry2 <= y1) quedarse("arriba", ref, y1 - ry2);
      if (ry1 >= y2) quedarse("abajo", ref, ry1 - y2);
    }
  }
  return vecinos;
}

/** La raya de la distancia entre `caja` y su vecina de un `lado`, a media altura (o anchura) de lo que comparten. */
export function pizarraMedidaHasta(caja: PizarraCaja, lado: PizarraLado, vecina: PizarraCaja): PizarraMedida {
  const [x1, y1, x2, y2] = caja;
  const [rx1, ry1, rx2, ry2] = vecina;
  if (lado === "izquierda" || lado === "derecha") {
    const y = enMedio(y1, y2, ry1, ry2);
    const [a, b] = lado === "izquierda" ? [rx2, x1] : [x2, rx1];
    return { desde: [a, y], hasta: [b, y], direccion: "horizontal", valor: b - a };
  }
  const x = enMedio(x1, x2, rx1, rx2);
  const [a, b] = lado === "arriba" ? [ry2, y1] : [y2, ry1];
  return { desde: [x, a], hasta: [x, b], direccion: "vertical", valor: b - a };
}

/** Las medidas de la A: hasta la vecina de cada lado. */
export function pizarraDistancias(caja: PizarraCaja, refs: readonly PizarraCaja[]): PizarraMedida[] {
  const vecinos = pizarraVecinos(caja, refs);
  return (Object.keys(vecinos) as PizarraLado[]).map((lado) => pizarraMedidaHasta(caja, lado, vecinos[lado]!.caja));
}

/**
 * La distancia entre DOS piezas (mantener Alt y pasar por otra, como en Figma): en
 * horizontal si una está a un lado de la otra, en vertical si está encima o debajo.
 */
export function pizarraDistanciasEntre(a: PizarraCaja, b: PizarraCaja): PizarraMedida[] {
  const medidas: PizarraMedida[] = [];
  const [ax1, ay1, ax2, ay2] = a;
  const [bx1, by1, bx2, by2] = b;
  const y = solapan(ay1, ay2, by1, by2) ? enMedio(ay1, ay2, by1, by2) : (ay1 + ay2) / 2;
  const x = solapan(ax1, ax2, bx1, bx2) ? enMedio(ax1, ax2, bx1, bx2) : (ax1 + ax2) / 2;
  if (bx1 >= ax2) medidas.push({ desde: [ax2, y], hasta: [bx1, y], direccion: "horizontal", valor: bx1 - ax2 });
  else if (bx2 <= ax1) medidas.push({ desde: [bx2, y], hasta: [ax1, y], direccion: "horizontal", valor: ax1 - bx2 });
  if (by1 >= ay2) medidas.push({ desde: [x, ay2], hasta: [x, by1], direccion: "vertical", valor: by1 - ay2 });
  else if (by2 <= ay1) medidas.push({ desde: [x, by2], hasta: [x, ay1], direccion: "vertical", valor: ay1 - by2 });
  return medidas;
}

/** Un hueco ya hecho entre dos piezas (de `getVisibleGaps`): su largo y su raya. */
export type PizarraHueco = { largo: number; medida: PizarraMedida };

/**
 * B · MISMO HUECO EN CRUZ. Para el eje `x` (mover en horizontal): el hueco de
 * `caja` con su vecina de la izquierda o la derecha, comparado con los huecos
 * VERTICALES ya hechos (`huecosOtroEje`); para el eje `y`, al revés. Devuelve el
 * más cercano a `distancia` o menos: cuánto mover (`desplazar`) y lo que se pinta
 * (el hueco nuevo y el de referencia, con el mismo número).
 */
export function pizarraHuecoCruzado(
  caja: PizarraCaja,
  refs: readonly PizarraCaja[],
  huecosOtroEje: readonly PizarraHueco[],
  eje: "x" | "y",
  distancia: number,
): { desplazar: number; medidas: PizarraMedida[] } | null {
  const vecinos = pizarraVecinos(caja, refs);
  const lados: PizarraLado[] = eje === "x" ? ["izquierda", "derecha"] : ["arriba", "abajo"];
  let mejor: { desplazar: number; medidas: PizarraMedida[] } | null = null;
  for (const lado of lados) {
    const v = vecinos[lado];
    if (!v) continue;
    for (const h of huecosOtroEje) {
      if (h.largo <= 0.001) continue;
      // izquierda/arriba: mover hacia fuera de la vecina agranda el hueco
      const signo = lado === "izquierda" || lado === "arriba" ? 1 : -1;
      const desplazar = signo * (h.largo - v.hueco);
      if (Math.abs(desplazar) > distancia) continue;
      if (mejor && Math.abs(desplazar) >= Math.abs(mejor.desplazar)) continue;
      const movida: PizarraCaja =
        eje === "x"
          ? [caja[0] + desplazar, caja[1], caja[2] + desplazar, caja[3]]
          : [caja[0], caja[1] + desplazar, caja[2], caja[3] + desplazar];
      mejor = { desplazar, medidas: [pizarraMedidaHasta(movida, lado, v.caja), h.medida] };
    }
  }
  return mejor;
}

/**
 * C · MISMO TAMAÑO al estirar. `ancho` y `alto` de lo que se estira y los de las
 * piezas de alrededor: cuánto cambiar el ancho (o el alto) para ser igual que el
 * más cercano a `distancia` o menos, y a qué pieza se iguala.
 */
export function pizarraMismoTamano(
  medida: number,
  medidasRefs: readonly number[],
  distancia: number,
): { cambio: number; igualA: number } | null {
  let mejor: { cambio: number; igualA: number } | null = null;
  for (const m of medidasRefs) {
    if (m <= 0.001) continue;
    const cambio = m - medida;
    if (Math.abs(cambio) > distancia) continue;
    if (!mejor || Math.abs(cambio) < Math.abs(mejor.cambio)) mejor = { cambio, igualA: m };
  }
  return mejor;
}

/** La pieza MÁS PEQUEÑA de `refs` que contiene entera a `caja` (la forma de debajo de un texto). */
export function pizarraContenedor(caja: PizarraCaja, refs: readonly PizarraCaja[]): PizarraCaja | null {
  const [x1, y1, x2, y2] = caja;
  let mejor: PizarraCaja | null = null;
  for (const r of refs) {
    if (r[0] <= x1 && r[1] <= y1 && r[2] >= x2 && r[3] >= y2) {
      const area = (r[2] - r[0]) * (r[3] - r[1]);
      if (!mejor || area < (mejor[2] - mejor[0]) * (mejor[3] - mejor[1])) mejor = r;
    }
  }
  return mejor;
}

/**
 * La CRUZ (punto 3): si el centro de `caja` coincide con el de la forma que la
 * contiene (en x, en y o en los dos), las rayas que la cruzan de lado a lado.
 */
export function pizarraCruzCentrado(
  caja: PizarraCaja,
  refs: readonly PizarraCaja[],
  margen = 0.01,
): { vertical: [readonly [number, number], readonly [number, number]] | null; horizontal: [readonly [number, number], readonly [number, number]] | null } {
  const cont = pizarraContenedor(caja, refs);
  if (!cont) return { vertical: null, horizontal: null };
  const cx = (caja[0] + caja[2]) / 2;
  const cy = (caja[1] + caja[3]) / 2;
  const rcx = (cont[0] + cont[2]) / 2;
  const rcy = (cont[1] + cont[3]) / 2;
  return {
    vertical: Math.abs(cx - rcx) <= margen ? [[rcx, cont[1]], [rcx, cont[3]]] : null,
    horizontal: Math.abs(cy - rcy) <= margen ? [[cont[0], rcy], [cont[2], rcy]] : null,
  };
}
