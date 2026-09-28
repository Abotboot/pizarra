/**
 * UNA sola cosa sonando a la vez (Plan 11): el vídeo o el audio de una ficha
 * de «Adjuntar» (components/adjuntar/CapaAdjuntos.tsx) y el reproductor de una
 * publicación (components/publicaciones/CapaPublicaciones.tsx) se avisan: al
 * empezar uno, el otro se para.
 */

const EVENTO = "pizarra-reproduce";

/** Lo llama quien empieza a sonar (`quien`: «adjuntos», «publicaciones»). */
export function avisarQueSuena(quien: string) {
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: quien }));
}

/** Para `parar` cuando empieza a sonar OTRO. Devuelve cómo dejar de escuchar. */
export function alSonarOtro(quien: string, parar: () => void): () => void {
  const oyente = (e: Event) => {
    if ((e as CustomEvent<string>).detail !== quien) parar();
  };
  window.addEventListener(EVENTO, oyente);
  return () => window.removeEventListener(EVENTO, oyente);
}
