import { esTema, TEMA_PIZARRA, type Tema } from "./catalogo";

/**
 * El TEMA de la pizarra abierta (Plan 13), al alcance de quien lo necesite
 * (como la forma elegida: components/formas/eleccion.ts): el menú lo cambia; las
 * paletas de la barra de encima, los interruptores de las formas nuevas y lo
 * que se pone del «+» (gráficos, tablas) salen con sus colores.
 *
 * Se recuerda en ESTE navegador, POR PIZARRA (`pizarra-tema:<id>`): no viaja a
 * otro ordenador (eso sería guardarlo en la base de datos: una migración que
 * solo se hace si Alejandro la pide).
 */

const CLAVE = (pizarra: string) => `pizarra-tema:${pizarra}`;

let pizarra: string | null = null;
let tema: Tema = TEMA_PIZARRA;
const oyentes = new Set<() => void>();

const leer = (id: string): Tema => {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE(id)) ?? "null");
    if (esTema(guardado)) return guardado;
  } catch {
    // sin almacenamiento o roto: el de siempre
  }
  return TEMA_PIZARRA;
};

/** La pizarra abierta (la pone Pizarra.tsx al montarse): lee su tema. */
export const setPizarraDelTema = (id: string) => {
  if (id === pizarra) return;
  pizarra = id;
  tema = leer(id);
  oyentes.forEach((o) => o());
};

/** El tema de la pizarra abierta (el de siempre, si no tiene). */
export const temaElegido = (): Tema => tema;

/** El tema, si NO es el de siempre (para lo nuevo: `null` = sus colores de fábrica). */
export const coloresDelTema = (): Tema | null => (tema.id === TEMA_PIZARRA.id ? null : tema);

/** Guardar el tema elegido para la pizarra abierta. */
export const setTemaElegido = (nuevo: Tema) => {
  tema = nuevo;
  if (pizarra) {
    try {
      if (nuevo.id === TEMA_PIZARRA.id) localStorage.removeItem(CLAVE(pizarra));
      else localStorage.setItem(CLAVE(pizarra), JSON.stringify(nuevo));
    } catch {
      // sin almacenamiento: dura lo que la pestaña
    }
  }
  oyentes.forEach((o) => o());
};

/** Para `useSyncExternalStore`. */
export const suscribirTema = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};
