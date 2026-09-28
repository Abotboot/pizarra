import type { Notas } from "@/lib/apuntes";

/**
 * Guardar los «Apuntes» de una pizarra (Plan 10): aparte del dibujo, en su
 * ruta (`PUT /api/pizarras/<id>/notas`). Como el guardado del dibujo, pero
 * mucho más simple (sin versiones: gana lo último, es una libreta personal):
 *
 * - 1 s después del último cambio (`ESPERA_MS`).
 * - Si falla la red, «Sin conexión» y otra vez cada 5 s hasta que llegue.
 * - Si la pizarra ya no está (papelera, 404), deja de intentarlo.
 * - Al cerrar la pestaña o salir de la pizarra con algo sin subir, un último
 *   envío que el navegador termina aunque la página se vaya (`keepalive`,
 *   hasta 60 KB: lo normal; más, se intenta sin él). Y una COPIA en este
 *   navegador (`copiaApuntes`): al recargar en seguida, la página nueva puede
 *   leer del servidor lo de antes de que llegue ese envío (medido: pasó), y
 *   seguir escribiendo encima lo pisaría. Al abrir, si hay copia, manda ella.
 */

const claveCopia = (pizarraId: string) => `pizarra:apuntes:${pizarraId}`;

/**
 * Cuánto vale la copia: lo que dura esa carrera, de sobra. Una copia más vieja
 * ya llegó con su envío (o no llegará), y podría pisar lo escrito después en
 * otro navegador.
 */
const VIDA_COPIA_MS = 5 * 60 * 1000;

/** Lo que quedó sin subir al cerrar hace poco (o `null`). */
export function copiaApuntes(pizarraId: string): Notas | null {
  try {
    const copia = JSON.parse(localStorage.getItem(claveCopia(pizarraId)) ?? "null");
    const reciente = copia && typeof copia.hora === "number" && Date.now() - copia.hora < VIDA_COPIA_MS;
    if (!reciente) {
      localStorage.removeItem(claveCopia(pizarraId));
      return null;
    }
    return copia.notas?.version === 1 ? (copia.notas as Notas) : null;
  } catch {
    return null;
  }
}

const guardarCopia = (pizarraId: string, notas: Notas | null) => {
  try {
    if (notas) localStorage.setItem(claveCopia(pizarraId), JSON.stringify({ notas, hora: Date.now() }));
    else localStorage.removeItem(claveCopia(pizarraId));
  } catch {
    // sin almacenamiento: queda el envío del cierre
  }
};

export type EstadoApuntes = "guardado" | "pendiente" | "guardando" | "sin-conexion" | "papelera";

const ESPERA_MS = 1000;
const REINTENTO_MS = 5000;
const MAX_KEEPALIVE = 60 * 1024;

export function crearGuardadoApuntes(pizarraId: string, alCambiarEstado: (estado: EstadoApuntes) => void) {
  const url = `/api/pizarras/${pizarraId}/notas`;
  let pendientes: Notas | null = null;
  let temporizador = 0;
  let enviando = false;
  let parado = false;

  const enviar = async () => {
    window.clearTimeout(temporizador);
    if (parado || enviando || !pendientes) return;
    const notas = pendientes;
    enviando = true;
    alCambiarEstado("guardando");
    let siguiente: EstadoApuntes;
    try {
      const r = await fetch(url, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ notas }),
      });
      if (r.ok) siguiente = "guardado";
      else if (r.status === 404) siguiente = "papelera";
      else siguiente = "sin-conexion";
    } catch {
      siguiente = "sin-conexion";
    }
    enviando = false;
    if (siguiente === "papelera") {
      parado = true;
      pendientes = null;
      alCambiarEstado("papelera");
      return;
    }
    if (siguiente === "guardado" && pendientes === notas) {
      pendientes = null;
      guardarCopia(pizarraId, null);
      alCambiarEstado("guardado");
      return;
    }
    if (siguiente === "sin-conexion") {
      alCambiarEstado("sin-conexion");
      temporizador = window.setTimeout(enviar, REINTENTO_MS);
      return;
    }
    // se escribió más mientras se guardaba: otra vez, ya
    alCambiarEstado("pendiente");
    temporizador = window.setTimeout(enviar, ESPERA_MS);
  };

  /** El último intento, cuando la página se va. */
  const alIrse = () => {
    if (parado || !pendientes) return;
    const cuerpo = JSON.stringify({ notas: pendientes });
    guardarCopia(pizarraId, pendientes);
    pendientes = null;
    try {
      void fetch(url, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: cuerpo,
        keepalive: cuerpo.length <= MAX_KEEPALIVE,
      });
    } catch {
      // la página ya se va: no hay nada más que hacer
    }
  };
  window.addEventListener("pagehide", alIrse);

  return {
    /** Unos apuntes nuevos: se guardan 1 s después del último cambio. */
    programar(notas: Notas) {
      if (parado) return;
      pendientes = notas;
      alCambiarEstado("pendiente");
      window.clearTimeout(temporizador);
      temporizador = window.setTimeout(enviar, ESPERA_MS);
    },
    /** Al desmontar (salir de la pizarra sin cerrar la pestaña): lo pendiente, ya. */
    destruir() {
      window.clearTimeout(temporizador);
      window.removeEventListener("pagehide", alIrse);
      alIrse();
      parado = true;
    },
  };
}
