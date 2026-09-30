/**
 * PIZARRA (Plan 17, 2026-09-30): las cuentas del borrador «A trozos»
 * (pizarraBorrador.ts): qué parte de un trazo a mano se lleva la goma y qué
 * trozos quedan. PURO y sin imports (se prueba con node:
 * `npm run probar:goma`).
 *
 * Cómo: el trazo se pasa a puntos ABSOLUTOS (girados si el trazo lo estaba) y
 * se DENSIFICA (ningún hueco mayor que `paso`), para que el corte caiga justo
 * donde pasa la goma y no en el punto siguiente. Cada tramo de la goma marca
 * los puntos a menos de `radio` de él (`pizarraGomaMarcar`, acumulando: así
 * cada movimiento solo mira su tramo). Lo que queda son las rachas de puntos sin
 * marcar de 2 o más (`pizarraGomaTrozos`); los sueltos se van.
 */

export type PuntoGoma = readonly [number, number];

/** Distancia del punto p al segmento a-b. */
const distanciaASegmento = (p: PuntoGoma, a: PuntoGoma, b: PuntoGoma) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const largo2 = dx * dx + dy * dy;
  const t =
    largo2 === 0
      ? 0
      : Math.max(
          0,
          Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / largo2),
        );
  const x = a[0] + t * dx - p[0];
  const y = a[1] + t * dy - p[1];
  return Math.sqrt(x * x + y * y);
};

/**
 * Los puntos ABSOLUTOS de un trazo (sus `points` son relativos a x, y), girados
 * `angulo` alrededor de su centro (cx, cy), como los pinta Excalidraw.
 */
export const pizarraGomaAbsolutos = (
  x: number,
  y: number,
  puntos: readonly PuntoGoma[],
  angulo: number,
  cx: number,
  cy: number,
): PuntoGoma[] => {
  const cos = Math.cos(angulo);
  const sin = Math.sin(angulo);
  return puntos.map(([px, py]) => {
    const ax = x + px;
    const ay = y + py;
    if (!angulo) {
      return [ax, ay] as const;
    }
    return [
      cx + (ax - cx) * cos - (ay - cy) * sin,
      cy + (ax - cx) * sin + (ay - cy) * cos,
    ] as const;
  });
};

/**
 * Los mismos puntos sin ningún hueco mayor que `paso` (se añaden los de en
 * medio, en línea recta), con sus presiones (si las hay) repartidas igual, y
 * cuáles son los del trazo de verdad (`original`): los trozos llevan esos y
 * solo los añadidos de sus puntas (así lo que no se borra se dibuja igual).
 */
export const pizarraGomaDensificar = (
  puntos: readonly PuntoGoma[],
  presiones: readonly number[] | null,
  paso: number,
): { puntos: PuntoGoma[]; presiones: number[] | null; original: Uint8Array } => {
  const salida: PuntoGoma[] = [];
  const salidaP: number[] | null = presiones ? [] : null;
  const esOriginal: number[] = [];
  for (let i = 0; i < puntos.length; i++) {
    const p = puntos[i];
    if (i > 0) {
      const q = puntos[i - 1];
      const largo = Math.hypot(p[0] - q[0], p[1] - q[1]);
      // los justos para que ningún hueco pase de `paso`
      const n = paso > 0 ? Math.max(0, Math.ceil(largo / paso - 1e-9) - 1) : 0;
      for (let k = 1; k <= n; k++) {
        const t = k / (n + 1);
        salida.push([q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t]);
        esOriginal.push(0);
        if (salidaP && presiones) {
          const a = presiones[i - 1] ?? 0.5;
          const b = presiones[i] ?? a;
          salidaP.push(a + (b - a) * t);
        }
      }
    }
    salida.push(p);
    esOriginal.push(1);
    if (salidaP && presiones) {
      salidaP.push(presiones[i] ?? 0.5);
    }
  }
  return {
    puntos: salida,
    presiones: salidaP,
    original: Uint8Array.from(esOriginal),
  };
};

/**
 * Marca (en `quitar`) los puntos a menos de `radio` del tramo a-b de la goma.
 * Devuelve si ha marcado alguno nuevo.
 */
export const pizarraGomaMarcar = (
  puntos: readonly PuntoGoma[],
  quitar: Uint8Array,
  a: PuntoGoma,
  b: PuntoGoma,
  radio: number,
): boolean => {
  let cambio = false;
  const minX = Math.min(a[0], b[0]) - radio;
  const maxX = Math.max(a[0], b[0]) + radio;
  const minY = Math.min(a[1], b[1]) - radio;
  const maxY = Math.max(a[1], b[1]) + radio;
  for (let i = 0; i < puntos.length; i++) {
    if (quitar[i]) {
      continue;
    }
    const p = puntos[i];
    if (p[0] < minX || p[0] > maxX || p[1] < minY || p[1] > maxY) {
      continue;
    }
    if (distanciaASegmento(p, a, b) <= radio) {
      quitar[i] = 1;
      cambio = true;
    }
  }
  return cambio;
};

/**
 * Los TROZOS que quedan: [desde, hasta] (incluidos) de cada racha de 2 o más
 * puntos sin marcar. Un punto suelto no es un trazo: se va.
 */
export const pizarraGomaTrozos = (
  quitar: Uint8Array,
): Array<readonly [number, number]> => {
  const trozos: Array<readonly [number, number]> = [];
  let desde = -1;
  for (let i = 0; i <= quitar.length; i++) {
    const queda = i < quitar.length && !quitar[i];
    if (queda && desde < 0) {
      desde = i;
    } else if (!queda && desde >= 0) {
      if (i - 1 > desde) {
        trozos.push([desde, i - 1]);
      }
      desde = -1;
    }
  }
  return trozos;
};

/**
 * Los puntos (sus posiciones en la lista densificada) de un trozo [desde,
 * hasta]: sus dos puntas y, entre medias, solo los del trazo de verdad.
 */
export const pizarraGomaIndices = (
  desde: number,
  hasta: number,
  original: Uint8Array,
): number[] => {
  const indices = [desde];
  for (let i = desde + 1; i < hasta; i++) {
    if (original[i]) {
      indices.push(i);
    }
  }
  indices.push(hasta);
  return indices;
};
