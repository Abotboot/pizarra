// PIZARRA (2026-10-06): IMÁN para poner recta una flecha o una línea. Pedido por
// Alejandro («al intentar poner recta una flecha o una línea, ¿se puede un tipo
// de imán?»), sin botón de «Enderezar» (lo rechazó, como en el giro). Mismo
// espíritu que `pizarraGiro.ts`: a menos de 5° de horizontal, vertical o
// diagonal (cada 45°), la punta se pega justo ahí y sale una raya azul.
//
// PURO, sin imports: se prueba con node (`npm run probar:iman-recta`). Lo usan
// `components/App.tsx` (al dibujar una línea o flecha nueva) y
// `element/linearElementEditor.ts` (al arrastrar un punto de una que ya está);
// la raya la pinta lo de siempre (`appState.snapLines`, `renderSnaps.ts`).

/** Dónde se pega: horizontal, vertical y diagonal (cada 45°). */
export const PIZARRA_IMAN_RECTA_PASO = Math.PI / 4;
/** Desde cuándo se pega: a menos de 5° de una de esas posiciones. */
export const PIZARRA_IMAN_RECTA_GRADOS = (5 * Math.PI) / 180;

type Punto = readonly [number, number];

/** Las 8 direcciones (y hacia abajo, como la pantalla): 0 = →, 2 = ↓, 4 = ←, 6 = ↑. */
const DIAG = Math.SQRT1_2;
const DIRECCIONES: readonly (readonly [number, number])[] = [
  [1, 0],
  [DIAG, DIAG],
  [0, 1],
  [-DIAG, DIAG],
  [-1, 0],
  [-DIAG, -DIAG],
  [0, -1],
  [DIAG, -DIAG],
];

/** Si es horizontal, vertical o diagonal (de 0 a 7 → 'h' | 'v' | 'd'). */
const eje = (paso: number): "h" | "v" | "d" =>
  paso % 4 === 0 ? "h" : paso % 4 === 2 ? "v" : "d";

/** La dirección más cercana (múltiplo de 45°) y lo que se desvía de ella, en radianes. */
const masCercana = (dx: number, dy: number) => {
  const angulo = Math.atan2(dy, dx);
  const k = Math.round(angulo / PIZARRA_IMAN_RECTA_PASO);
  const falta = Math.abs(k * PIZARRA_IMAN_RECTA_PASO - angulo);
  const paso = ((k % 8) + 8) % 8;
  return { paso, falta };
};

/**
 * ¿El tramo ya cae EXACTO en horizontal, vertical o diagonal? (para pintar la
 * raya: vale también con Mayúsculas a 45°). `null` si no, o si no mide nada.
 */
export const pizarraTramoRecto = (
  desde: Punto,
  hasta: Punto,
  tolerancia = 1e-6,
): { paso: number; eje: "h" | "v" | "d" } | null => {
  const dx = hasta[0] - desde[0];
  const dy = hasta[1] - desde[1];
  if (Math.hypot(dx, dy) < 1e-9) {
    return null;
  }
  const { paso, falta } = masCercana(dx, dy);
  // la tolerancia es de ángulo, pero un tramo muy corto no se mide mejor que
  // la precisión de sus números: se pide al menos 1e-9 de distancia
  if (falta > tolerancia && falta * Math.hypot(dx, dy) > 1e-9) {
    return null;
  }
  return { paso, eje: eje(paso) };
};

type Recta = {
  /** un punto de la recta (la referencia) */
  r: Punto;
  /** su dirección (unitaria) */
  u: readonly [number, number];
  eje: "h" | "v" | "d";
  /** lo que se desvía el destino, en radianes */
  falta: number;
};

/** La recta (horizontal, vertical o diagonal) por `referencia` si `destino` está a menos de `umbral`. */
const rectaCercana = (destino: Punto, referencia: Punto, umbral: number): Recta | null => {
  const dx = destino[0] - referencia[0];
  const dy = destino[1] - referencia[1];
  if (Math.hypot(dx, dy) < 1e-9) {
    return null;
  }
  const { paso, falta } = masCercana(dx, dy);
  if (falta > umbral) {
    return null;
  }
  return { r: referencia, u: DIRECCIONES[paso], eje: eje(paso), falta };
};

/** El punto de la recta más cercano a `p` (la proyección). H y V, exactos. */
const proyectar = (recta: Recta, p: Punto): [number, number] => {
  if (recta.eje === "h") {
    return [p[0], recta.r[1]];
  }
  if (recta.eje === "v") {
    return [recta.r[0], p[1]];
  }
  const t = (p[0] - recta.r[0]) * recta.u[0] + (p[1] - recta.r[1]) * recta.u[1];
  return [recta.r[0] + recta.u[0] * t, recta.r[1] + recta.u[1] * t];
};

/** Dónde se cruzan dos rectas que NO son paralelas (H y V, exactos). */
const cruzar = (a: Recta, b: Recta): [number, number] | null => {
  if (a.eje === "h" && b.eje === "v") {
    return [b.r[0], a.r[1]];
  }
  if (a.eje === "v" && b.eje === "h") {
    return [a.r[0], b.r[1]];
  }
  if (a.eje === "h" && b.eje === "d") {
    const s = (a.r[1] - b.r[1]) / b.u[1];
    return [b.r[0] + b.u[0] * s, a.r[1]];
  }
  if (a.eje === "d" && b.eje === "h") {
    return cruzar(b, a);
  }
  if (a.eje === "v" && b.eje === "d") {
    const s = (a.r[0] - b.r[0]) / b.u[0];
    return [a.r[0], b.r[1] + b.u[1] * s];
  }
  if (a.eje === "d" && b.eje === "v") {
    return cruzar(b, a);
  }
  // dos diagonales
  const denom = a.u[0] * b.u[1] - a.u[1] * b.u[0];
  if (Math.abs(denom) < 1e-9) {
    return null;
  }
  const t = ((b.r[0] - a.r[0]) * b.u[1] - (b.r[1] - a.r[1]) * b.u[0]) / denom;
  return [a.r[0] + a.u[0] * t, a.r[1] + a.u[1] * t];
};

const paralelas = (a: Recta, b: Recta) =>
  Math.abs(a.u[0] * b.u[1] - a.u[1] * b.u[0]) < 1e-9;

/**
 * El imán: lleva `destino` a la recta (horizontal, vertical o diagonal) que pasa
 * por una de las `referencias` (el punto de antes, o los dos vecinos si es uno
 * del medio) cuando está a menos de `umbral` de ella.
 *
 * - Con una referencia: proyecta el destino sobre la recta (no lo gira: queda
 *   donde el ratón, en la recta).
 * - Con dos: si solo una vale, esa; si valen las dos y NO son paralelas, donde se
 *   cruzan (las dos quedan rectas); si son paralelas, la de menos desvío.
 * - Horizontal y vertical, EXACTOS (la misma `y` o la misma `x`, sin restos).
 */
export const pizarraImanRecta = (
  destino: Punto,
  referencias: readonly Punto[],
  umbral = PIZARRA_IMAN_RECTA_GRADOS,
): { punto: [number, number]; pegado: boolean } => {
  const rectas = referencias
    .map((r) => rectaCercana(destino, r, umbral))
    .filter((r): r is Recta => r !== null);
  if (!rectas.length) {
    return { punto: [destino[0], destino[1]], pegado: false };
  }
  rectas.sort((a, b) => a.falta - b.falta);
  const mejor = rectas[0];
  const otra = rectas.find((r, i) => i > 0 && !paralelas(mejor, r));
  if (otra) {
    const cruce = cruzar(mejor, otra);
    if (cruce) {
      return { punto: cruce, pegado: true };
    }
  }
  return { punto: proyectar(mejor, destino), pegado: true };
};
