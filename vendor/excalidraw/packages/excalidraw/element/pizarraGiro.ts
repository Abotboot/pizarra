// PIZARRA (2026-09-28): girar con IMÁN, como Canva. Pedido por Alejandro («si lo
// muevo y le cambio el ángulo no sé cómo volver a ponerlo recto») y elegido
// sobre maqueta: 1 C (los grados junto al ratón y, al quedar recto, la línea
// azul), sin botón de «Enderezar», y 3 B (se pega también en diagonal).
//
// PURO, sin imports: se prueba con node (`npm run probar:giro`). Lo usan
// `resizeElements.ts` (el imán, al girar) y `renderer/renderSnaps.ts` (lo que
// se pinta mientras se gira: los grados y la línea).

/** Dónde se pega: recto, de lado, boca abajo y en diagonal (cada 45°). */
export const PIZARRA_GIRO_PASO = Math.PI / 4;
/** Desde cuándo se pega: a menos de 5° de una de esas posiciones. */
export const PIZARRA_GIRO_IMAN = (5 * Math.PI) / 180;

const VUELTA = 2 * Math.PI;
const EXACTO = 1e-6;

const normalizar = (angulo: number) => {
  const resto = angulo % VUELTA;
  return resto < 0 ? resto + VUELTA : resto;
};

/**
 * El ángulo al girar, con imán: a menos de 5° de un múltiplo de 45°, se queda
 * justo en él. `referencia` se suma para comparar (girando VARIAS cosas, el
 * ángulo es lo que se ha girado y la referencia, el que tenían todas antes).
 * Con Mayúsculas (`discreto`) el giro ya va a saltos de 15°: no se mueve, solo
 * se dice si ha caído en uno de 45° (para pintar la línea).
 */
export const pizarraImanGiro = (
  angulo: number,
  referencia = 0,
  discreto = false,
): { angulo: number; pegado: boolean } => {
  const absoluto = normalizar(angulo + referencia);
  const cercano = Math.round(absoluto / PIZARRA_GIRO_PASO) * PIZARRA_GIRO_PASO;
  const falta = cercano - absoluto;
  if (Math.abs(falta) > (discreto ? EXACTO : PIZARRA_GIRO_IMAN)) {
    return { angulo, pegado: false };
  }
  return { angulo: angulo + falta, pegado: true };
};

/**
 * El ángulo que tienen TODAS las cosas que se giran juntas, o 0 si cada una
 * tiene el suyo (entonces el imán cuenta lo girado: vuelve a como estaban).
 */
export const pizarraAnguloComun = (angulos: readonly number[]) => {
  if (!angulos.length) {
    return 0;
  }
  const primero = normalizar(angulos[0]);
  const iguales = angulos.every((angulo) => {
    const diferencia = normalizar(angulo - primero);
    return diferencia < EXACTO || diferencia > VUELTA - EXACTO;
  });
  return iguales ? primero : 0;
};

/** Los grados que se enseñan junto al ratón: de 0 a 359, sin decimales. */
export const pizarraGradosGiro = (angulo: number) =>
  Math.round((normalizar(angulo) * 180) / Math.PI) % 360;

/** Lo que se está girando AHORA, para pintarlo (coordenadas de la pizarra). */
export type PizarraGiro = {
  /** el centro del giro */
  cx: number;
  cy: number;
  /** el ángulo de lo girado (el de la cosa, o el común de varias) */
  angulo: number;
  /** si ha quedado en una de las posiciones del imán: se pinta la línea */
  pegado: boolean;
  /** lo que mide lo girado, sin girar: hasta dónde llega la línea */
  ancho: number;
  alto: number;
  /** el ratón: los grados van a su lado */
  px: number;
  py: number;
};

let giro: PizarraGiro | null = null;

export const setPizarraGiro = (nuevo: PizarraGiro | null) => {
  giro = nuevo;
};

/** Solo vale mientras `appState.isRotating`: al acabar se queda el último. */
export const getPizarraGiro = () => giro;
