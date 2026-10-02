import { PANELES_LATERALES } from "../panelesIzquierda";

/**
 * El foco, de vuelta a la pizarra (2026-09-29, auditoría 3, AU-26): después
 * de arrastrar una barra (grosor, opacidad, duración del láser) o de confirmar
 * una casilla de número, el foco se quedaba en ella: Escape no cerraba nada,
 * los atajos no llegaban y las flechas del teclado movían la barra.
 *
 * Nunca mientras se escribe (un texto de la pizarra, los Apuntes o el Contexto): quitarle el
 * foco terminaría de escribir.
 */
export function devolverFocoALaPizarra() {
  const activo = document.activeElement;
  if (activo instanceof HTMLElement) {
    if (activo.closest(PANELES_LATERALES)) return;
    if (activo.isContentEditable && activo.closest(".excalidraw")) return;
    activo.blur();
  }
  if (document.querySelector(".excalidraw-rich-text-editor, .excalidraw-wysiwyg")) return;
  document.querySelector<HTMLElement>(".excalidraw")?.focus({ preventScroll: true });
}
