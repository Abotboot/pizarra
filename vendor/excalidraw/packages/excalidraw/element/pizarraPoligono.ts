// PIZARRA (Plan 7): la geometría de un polígono cerrado, PURA (sin imports ni
// `enum`) para poder probarla con node (`npm run probar:enganche`). Es lo que
// deja enganchar flechas a las 8 formas de dibujo por su CONTORNO de verdad (la
// punta de la estrella, el borde del corazón), no por la caja que las rodea.

export type PizarraPunto = readonly [number, number];

const CASI_CERO = 1e-9;

/** El contorno sin puntos repetidos seguidos ni el del final (igual al primero). */
export const pizarraSinRepetidos = (
  puntos: readonly PizarraPunto[],
): PizarraPunto[] => {
  const limpio: PizarraPunto[] = [];
  for (const p of puntos) {
    const ultimo = limpio[limpio.length - 1];
    if (
      !ultimo ||
      Math.abs(ultimo[0] - p[0]) > CASI_CERO ||
      Math.abs(ultimo[1] - p[1]) > CASI_CERO
    ) {
      limpio.push(p);
    }
  }
  while (limpio.length > 1) {
    const [a, b] = [limpio[0], limpio[limpio.length - 1]];
    if (
      Math.abs(a[0] - b[0]) > CASI_CERO ||
      Math.abs(a[1] - b[1]) > CASI_CERO
    ) {
      break;
    }
    limpio.pop();
  }
  return limpio;
};

/** El área con signo (fórmula del cordón): su signo dice hacia dónde gira. */
export const pizarraAreaConSigno = (puntos: readonly PizarraPunto[]) => {
  let doble = 0;
  for (let i = 0; i < puntos.length; i++) {
    const [x1, y1] = puntos[i];
    const [x2, y2] = puntos[(i + 1) % puntos.length];
    doble += x1 * y2 - x2 * y1;
  }
  return doble / 2;
};

/**
 * El contorno ensanchado `d` hacia fuera: cada lado se aparta `d` y las
 * esquinas se juntan donde se cortan, con un límite (`limite × d`) para que una
 * punta muy aguda (la estrella) no salga disparada.
 */
export const pizarraEnsancharPoligono = (
  puntos: readonly PizarraPunto[],
  d: number,
  limite = 2,
): PizarraPunto[] => {
  const pts = pizarraSinRepetidos(puntos);
  if (!d || pts.length < 3) {
    return pts;
  }
  const signo = pizarraAreaConSigno(pts) >= 0 ? 1 : -1;
  const n = pts.length;
  // la normal hacia fuera de cada lado i (de pts[i] a pts[i+1])
  const normales = pts.map((p, i) => {
    const q = pts[(i + 1) % n];
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const largo = Math.hypot(dx, dy) || 1;
    return [(signo * dy) / largo, (-signo * dx) / largo] as const;
  });
  return pts.map((p, i) => {
    const antes = normales[(i - 1 + n) % n];
    const despues = normales[i];
    let mx = antes[0] + despues[0];
    let my = antes[1] + despues[1];
    const largo = Math.hypot(mx, my);
    if (largo < CASI_CERO) {
      // una vuelta de 180°: se aparta por la normal del lado siguiente
      return [p[0] + despues[0] * d, p[1] + despues[1] * d] as const;
    }
    mx /= largo;
    my /= largo;
    const coseno = mx * despues[0] + my * despues[1];
    const cuanto = d / Math.max(coseno, 1 / limite);
    return [p[0] + mx * cuanto, p[1] + my * cuanto] as const;
  });
};

/** La distancia de un punto a un segmento. */
export const pizarraDistanciaASegmento = (
  p: PizarraPunto,
  a: PizarraPunto,
  b: PizarraPunto,
) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const largo2 = dx * dx + dy * dy;
  const t =
    largo2 < CASI_CERO
      ? 0
      : Math.max(
          0,
          Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / largo2),
        );
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
};

/** La distancia de un punto al CONTORNO (dentro o fuera, da igual). */
export const pizarraDistanciaAPoligono = (
  puntos: readonly PizarraPunto[],
  p: PizarraPunto,
) => {
  const pts = pizarraSinRepetidos(puntos);
  let minima = Infinity;
  for (let i = 0; i < pts.length; i++) {
    minima = Math.min(
      minima,
      pizarraDistanciaASegmento(p, pts[i], pts[(i + 1) % pts.length]),
    );
  }
  return minima;
};

/** ¿Está el punto dentro? (regla par-impar: vale para las cóncavas). */
export const pizarraDentroDePoligono = (
  puntos: readonly PizarraPunto[],
  p: PizarraPunto,
) => {
  const pts = pizarraSinRepetidos(puntos);
  let dentro = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (
      yi > p[1] !== yj > p[1] &&
      p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi
    ) {
      dentro = !dentro;
    }
  }
  return dentro;
};

/** Dónde se cortan dos segmentos (o `null`), extremos incluidos. */
export const pizarraCorteDeSegmentos = (
  a: PizarraPunto,
  b: PizarraPunto,
  c: PizarraPunto,
  d: PizarraPunto,
): PizarraPunto | null => {
  const rx = b[0] - a[0];
  const ry = b[1] - a[1];
  const sx = d[0] - c[0];
  const sy = d[1] - c[1];
  const cruz = rx * sy - ry * sx;
  if (Math.abs(cruz) < CASI_CERO) {
    return null; // paralelos
  }
  const qx = c[0] - a[0];
  const qy = c[1] - a[1];
  const t = (qx * sy - qy * sx) / cruz;
  const u = (qx * ry - qy * rx) / cruz;
  const margen = 1e-9;
  if (t < -margen || t > 1 + margen || u < -margen || u > 1 + margen) {
    return null;
  }
  return [a[0] + t * rx, a[1] + t * ry];
};

/**
 * Los puntos donde el segmento a→b cruza el contorno, del más cercano a `a` al
 * más lejano y sin repetidos (un vértice cortado cuenta una vez).
 */
export const pizarraCortesConPoligono = (
  puntos: readonly PizarraPunto[],
  a: PizarraPunto,
  b: PizarraPunto,
): PizarraPunto[] => {
  const pts = pizarraSinRepetidos(puntos);
  const cortes: PizarraPunto[] = [];
  for (let i = 0; i < pts.length; i++) {
    const corte = pizarraCorteDeSegmentos(
      a,
      b,
      pts[i],
      pts[(i + 1) % pts.length],
    );
    if (
      corte &&
      !cortes.some(
        (c) => Math.abs(c[0] - corte[0]) < 1e-6 && Math.abs(c[1] - corte[1]) < 1e-6,
      )
    ) {
      cortes.push(corte);
    }
  }
  return cortes.sort(
    (p, q) =>
      Math.hypot(p[0] - a[0], p[1] - a[1]) -
      Math.hypot(q[0] - a[0], q[1] - a[1]),
  );
};

/**
 * El borde en una dirección: donde el rayo que sale de `centro` hacia
 * (`dx`, `dy`) deja la forma por ÚLTIMA vez (el más exterior). `null` si no la
 * cruza (un centro fuera de una forma rara).
 */
export const pizarraBordeEnRayo = (
  puntos: readonly PizarraPunto[],
  centro: PizarraPunto,
  dx: number,
  dy: number,
): PizarraPunto | null => {
  const pts = pizarraSinRepetidos(puntos);
  const largo = Math.hypot(dx, dy);
  if (largo < CASI_CERO || pts.length < 2) {
    return null;
  }
  let lejos = 0;
  for (const p of pts) {
    lejos = Math.max(lejos, Math.hypot(p[0] - centro[0], p[1] - centro[1]));
  }
  lejos = lejos * 2 + 1;
  const fin: PizarraPunto = [
    centro[0] + (dx / largo) * lejos,
    centro[1] + (dy / largo) * lejos,
  ];
  const cortes = pizarraCortesConPoligono(pts, centro, fin);
  return cortes.length ? cortes[cortes.length - 1] : null;
};

/** De unos puntos, el más cercano a `p` (o `null` si no hay ninguno). */
export const pizarraMasCercano = (
  puntos: readonly PizarraPunto[],
  p: PizarraPunto,
): PizarraPunto | null => {
  let mejor: PizarraPunto | null = null;
  let distancia = Infinity;
  for (const q of puntos) {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (d < distancia) {
      distancia = d;
      mejor = q;
    }
  }
  return mejor;
};
