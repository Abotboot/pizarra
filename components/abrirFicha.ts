/**
 * «Abrir» en la barra de encima de una FICHA (2026-09-29, barra de la ficha de
 * la maqueta «sin el panel de Excalidraw»): hace lo mismo que el ▶, el doble
 * clic o Enter. Quien sabe abrirla es su capa (components/adjuntar/CapaAdjuntos.tsx
 * para vídeo, audio y documento; components/publicaciones/CapaPublicaciones.tsx
 * para las redes); la barra solo avisa de cuál.
 */

const EVENTO = "pizarra-abrir-ficha";

/** Lo llama la barra: abrir la ficha con ese id. */
export function abrirFicha(id: string) {
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: id }));
}

/** Para que una capa abra las fichas suyas. Devuelve cómo dejar de escuchar. */
export function alAbrirFicha(abrir: (id: string) => void): () => void {
  const oyente = (e: Event) => abrir((e as CustomEvent<string>).detail);
  window.addEventListener(EVENTO, oyente);
  return () => window.removeEventListener(EVENTO, oyente);
}
