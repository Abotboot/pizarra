/**
 * «Abrir» en la barra de encima de una FICHA (2026-09-29, barra de la ficha de
 * la maqueta «sin el panel de Excalidraw»): hace lo mismo que el ▶, el doble
 * clic o Enter. Quien sabe abrirla es su capa (components/adjuntar/CapaAdjuntos.tsx
 * para vídeo, audio y documento; components/publicaciones/CapaPublicaciones.tsx
 * para las redes); la barra solo avisa de cuál.
 *
 * Plan 22 (2026-10-01): un PDF se lee «aquí» (encima de la ficha) o «al lado»
 * (el panel de la derecha): el modo va con el aviso. Sin modo, lo de siempre.
 */

const EVENTO = "pizarra-abrir-ficha";

export type ModoAbrir = "aqui" | "lado";

/** Lo llama la barra: abrir la ficha con ese id. */
export function abrirFicha(id: string, modo?: ModoAbrir) {
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: { id, modo } }));
}

/** Para que una capa abra las fichas suyas. Devuelve cómo dejar de escuchar. */
export function alAbrirFicha(abrir: (id: string, modo?: ModoAbrir) => void): () => void {
  const oyente = (e: Event) => {
    const { id, modo } = (e as CustomEvent<{ id: string; modo?: ModoAbrir }>).detail;
    abrir(id, modo);
  };
  window.addEventListener(EVENTO, oyente);
  return () => window.removeEventListener(EVENTO, oyente);
}
