import { ESTILO_FABRICA_PIZARRA, esEstiloPizarra, estiloDeTema, type EstiloPizarra } from "@/lib/estilos/modelo";
import { LETRAS_VALIDAS } from "@/lib/estilos/filas";
import { esTema, TEMA_PIZARRA, type Tema } from "./catalogo";

/**
 * El ESTILO de la pizarra abierta (Plan 20; antes, solo el tema de colores, Plan
 * 13), al alcance de quien lo necesite (como la forma elegida:
 * components/formas/eleccion.ts): el panel «Estilo» lo cambia; las paletas de la
 * barra de encima, los interruptores de las formas nuevas, lo que se pone del
 * «+» (gráficos, tablas), el MCP y la letra de lo nuevo salen con él.
 *
 * Se recuerda en ESTE navegador, POR PIZARRA (`pizarra-tema:<id>`): no viaja a
 * otro ordenador (eso sería guardarlo en la base de datos). Se guarda el estilo
 * ENTERO (colores y letras): así uno propio que luego se borra no rompe nada. Lo
 * que se guardaba antes (un tema suelto) se lee como su estilo.
 */

const CLAVE = (pizarra: string) => `pizarra-tema:${pizarra}`;

let pizarra: string | null = null;
let estilo: EstiloPizarra = ESTILO_FABRICA_PIZARRA;
const oyentes = new Set<() => void>();

const leer = (id: string): EstiloPizarra => {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE(id)) ?? "null");
    if (guardado && typeof guardado === "object" && "estilo" in guardado && esEstiloPizarra(guardado.estilo, LETRAS_VALIDAS)) return guardado.estilo;
    if (esTema(guardado)) return estiloDeTema(guardado);
  } catch {
    // sin almacenamiento o roto: el de siempre
  }
  return ESTILO_FABRICA_PIZARRA;
};

/** La pizarra abierta (la pone Pizarra.tsx al montarse): lee su estilo. */
export const setPizarraDelTema = (id: string) => {
  if (id === pizarra) return;
  pizarra = id;
  estilo = leer(id);
  oyentes.forEach((o) => o());
};

/** El estilo de la pizarra abierta (el de siempre, si no tiene). */
export const estiloElegido = (): EstiloPizarra => estilo;

/** Sus colores (el tema de siempre, si no tiene). */
export const temaElegido = (): Tema => estilo.tema;

/** Los colores, si NO son los de siempre (para lo nuevo: `null` = sus colores de fábrica). */
export const coloresDelTema = (): Tema | null => (estilo.tema.id === TEMA_PIZARRA.id ? null : estilo.tema);

/** Guardar el estilo elegido para la pizarra abierta. */
export const setEstiloElegido = (nuevo: EstiloPizarra) => {
  estilo = nuevo;
  if (pizarra) {
    try {
      if (nuevo.id === ESTILO_FABRICA_PIZARRA.id && !nuevo.propio) localStorage.removeItem(CLAVE(pizarra));
      else localStorage.setItem(CLAVE(pizarra), JSON.stringify({ estilo: nuevo }));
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
