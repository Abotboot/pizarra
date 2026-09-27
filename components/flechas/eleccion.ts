import { esIdFlecha, type IdFlecha } from "./catalogo";

/**
 * La flecha elegida en el panel de «Flecha», al alcance de quien la necesite:
 * el panel la cambia y el botón «Flecha» de la barra vuelve a ella. Como la
 * forma elegida (formas/eleccion.ts): un valor del módulo, recordado en ESTE
 * navegador (localStorage).
 */

const CLAVE = "pizarra-flechas";

let elegida: IdFlecha | null = null;
const oyentes = new Set<() => void>();

const leerGuardada = (): IdFlecha => {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? "null");
    if (guardado && esIdFlecha(guardado.elegida)) return guardado.elegida;
  } catch {
    // sin almacenamiento o con algo roto: la de fábrica
  }
  return "recta";
};

export const getFlechaElegida = (): IdFlecha => (elegida ??= leerGuardada());

export const setFlechaElegida = (id: IdFlecha) => {
  if (id === getFlechaElegida()) return;
  elegida = id;
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ elegida: id }));
  } catch {
    // sin almacenamiento: dura lo que la pestaña
  }
  oyentes.forEach((oyente) => oyente());
};

/** Para `useSyncExternalStore`. */
export const suscribirFlechaElegida = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};
