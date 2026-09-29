/**
 * LA regla de Escape de la Pizarra (2026-09-29, auditoría de coherencia):
 * - En una casilla (escribiendo un número, un nombre, un filtro…): Enter o
 *   salir de ella APLICA lo escrito; Escape lo DESHACE y sale de ella.
 * - Fuera de una casilla, Escape cierra la ventanita o el menú abierto (el de
 *   más arriba primero) y, si no hay ninguno, suelta lo elegido.
 *
 * `esCasillaDe`: ¿la tecla viene de una casilla de esa ventanita o barra? Si
 * es así, la barra deja pasar Escape (lo atiende la casilla).
 */
export const esCasillaDe = (objetivo: EventTarget | null, dentroDe: Element | null | undefined): boolean =>
  objetivo instanceof Element &&
  !!dentroDe?.contains(objetivo) &&
  // una barra deslizante (grosor, opacidad) o una casilla de marcar no se
  // escriben: con el foco ahí, Escape sigue cerrando la ventanita
  !!objetivo.closest('input:not([type="range"]):not([type="checkbox"]), textarea');

/**
 * ¿El clic abre una lista de la barra (Letra, Tamaño)? Entonces la ventanita
 * que hubiera abierta se cierra (antes quedaban las dos, una encima de otra):
 * en la barra, una sola cosa abierta a la vez. Lo de DENTRO de una ventanita
 * no cuenta.
 */
export const abreUnaLista = (objetivo: EventTarget | null): boolean =>
  objetivo instanceof Element && !!objetivo.closest(".pizarra-tamano") && !objetivo.closest("[role=dialog]");
