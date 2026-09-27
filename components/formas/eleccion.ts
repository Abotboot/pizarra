import { esIdForma, type IdForma } from "./catalogo";

/**
 * La forma elegida en la cuadrícula de «Formas» (Plan 6), al alcance de quien
 * la necesite: la cuadrícula la cambia, la herramienta la lee al poner una
 * forma y el botón «Formas» de la barra vuelve a ella. Como el interruptor de
 * «Pasar a texto» (pasarATexto/interruptor.ts): un valor del módulo, sin
 * contexto de React.
 *
 * Se recuerda en ESTE navegador (localStorage), como los lápices.
 */

const CLAVE = "pizarra-formas";

let elegida: IdForma | null = null;
const oyentes = new Set<() => void>();

const leerGuardada = (): IdForma => {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? "null");
    if (guardado && esIdForma(guardado.elegida)) return guardado.elegida;
  } catch {
    // sin almacenamiento o con algo roto: la de fábrica
  }
  return "rectangulo";
};

export const getFormaElegida = (): IdForma => (elegida ??= leerGuardada());

export const setFormaElegida = (id: IdForma) => {
  if (id === getFormaElegida()) return;
  elegida = id;
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ elegida: id }));
  } catch {
    // sin almacenamiento: dura lo que la pestaña
  }
  oyentes.forEach((oyente) => oyente());
};

/** Para `useSyncExternalStore`. */
export const suscribirFormaElegida = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};
