/**
 * El aviso de «CAMBIO DE PÁGINA» (2026-09-28): lo que trabaja por detrás
 * (leer lo escrito a mano, meter un adjunto, unir formas, el letrerito de un
 * enlace, las formas perfectas) se entera de que la escena va a cambiar
 * entera y suelta lo que tenía a medias, para que nada caiga en la página
 * equivocada. Valor del módulo, como components/formas/gestoUnir.ts.
 *
 * `epocaPagina()` sube en cada cambio: una tarea larga la apunta al empezar y,
 * antes de meter nada en la escena, comprueba que sigue siendo la misma.
 */

type Oyente = () => void;

const oyentes = new Set<Oyente>();
let epoca = 0;

/** Escucha los cambios de página. Devuelve cómo dejar de escuchar. */
export function alCambiarDePagina(oyente: Oyente): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

/** Lo llama quien cambia de página, JUSTO ANTES de cambiar la escena. */
export function avisarCambioDePagina() {
  epoca += 1;
  for (const oyente of [...oyentes]) {
    try {
      oyente();
    } catch (error) {
      console.warn("[páginas] un oyente del cambio de página falló", error);
    }
  }
}

/** Cuántos cambios de página van: si cambió, la escena ya no es la de antes. */
export const epocaPagina = () => epoca;

/**
 * Un número por cada petición que trae la lista de páginas, contado AL
 * ENVIARLA: una respuesta de una petición más vieja que la última aplicada no
 * deshace lo de después (el orden, un título, el candado).
 */
let peticiones = 0;
export const numeroPeticion = () => ++peticiones;

/**
 * ¿Se puede cambiar la escena desde fuera ahora mismo? `false` si la página
 * está bloqueada (solo mirar): soltar o pegar archivos no debe entrar en ella.
 */
let bloqueada = false;
export const paginaBloqueada = () => bloqueada;
export const ponerPaginaBloqueada = (valor: boolean) => {
  bloqueada = valor;
};
