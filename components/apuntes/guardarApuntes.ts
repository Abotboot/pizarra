import { comoNotas, mismosApuntes, revDe, type Notas } from "@/lib/apuntes";

/**
 * Cargar y guardar los «Apuntes» de una pizarra (Plan 10): aparte del dibujo,
 * en su ruta (`/api/pizarras/<id>/notas`).
 *
 * CON VERSIÓN desde el 2026-09-29 (auditoría 3, AU-27, AU-28 y AU-41): antes
 * ganaba lo último guardado, y los apuntes que venían con la página (viejos al
 * volver con «Atrás», o los de al abrir tras pasar por el tamaño móvil) pisaban
 * los buenos con la primera tecla. Ahora:
 *
 * - Al abrir, se PIDEN al servidor, sin caché (`cargarApuntes`).
 * - Cada guardado dice sobre qué versión escribió (`base`); si otra pestaña
 *   guardó entre medias, el servidor no pisa (409) y aquí sale «Cambiados en
 *   otra pestaña»: lo de aquí se queda en el navegador y, al recargar, se
 *   pregunta con cuáles quedarse (la opción B de Alejandro, la del dibujo).
 * - 1 s después del último cambio; sin red, «Sin conexión» y otra vez cada 5 s;
 *   en la papelera, otra vez cada 15 s (al restaurarla, sigue: AU-29, como el
 *   dibujo).
 * - Al cerrar o salir con algo sin subir: un último envío que el navegador
 *   termina aunque la página se vaya (`keepalive`, hasta 60 KB) y una COPIA en
 *   este navegador (`copiaApuntes`), con su versión.
 * - Lo último de cada pizarra se recuerda también en esta pestaña
 *   (`ultimasApuntes`): el panel lo usa al volver a crearse (AU-28).
 */

const claveCopia = (pizarraId: string) => `pizarra:apuntes:${pizarraId}`;

/** Una copia más vieja que esto ya no se ofrece (como las del dibujo). */
const COPIA_VIEJA_MS = 30 * 24 * 60 * 60 * 1000;

const VACIAS: Notas = { version: 1, general: null };

export type CopiaApuntes = { notas: Notas; base: number; hora: number };

/** Lo que quedó sin subir en este navegador (o `null`). */
export function copiaApuntes(pizarraId: string): CopiaApuntes | null {
  try {
    const copia = JSON.parse(localStorage.getItem(claveCopia(pizarraId)) ?? "null");
    if (!copia || typeof copia.hora !== "number" || Date.now() - copia.hora > COPIA_VIEJA_MS) {
      localStorage.removeItem(claveCopia(pizarraId));
      return null;
    }
    const notas = comoNotas(copia.notas);
    if (!notas) return null;
    // las de antes de las versiones no la llevan: la de su nota, o 0
    return { notas, base: typeof copia.base === "number" ? copia.base : revDe(notas), hora: copia.hora };
  } catch {
    return null;
  }
}

const guardarCopia = (pizarraId: string, copia: { notas: Notas; base: number } | null) => {
  try {
    if (copia) localStorage.setItem(claveCopia(pizarraId), JSON.stringify({ ...copia, hora: Date.now() }));
    else localStorage.removeItem(claveCopia(pizarraId));
  } catch {
    // sin almacenamiento: queda lo recordado en la pestaña y el envío del cierre
  }
};

/** Lo último de cada pizarra en ESTA pestaña (sobrevive a que el panel se desmonte). */
const ultimas = new Map<string, { notas: Notas; base: number; sinSubir: boolean }>();

export type Carga = {
  notas: Notas;
  base: number;
  /** lo de aquí va por delante del servidor: hay que subirlo */
  subir: boolean;
  /** lo de aquí va por DETRÁS de otra pestaña: se pregunta (AU-41, opción B) */
  duda?: { mias: Notas; hora: number };
};

/**
 * Los apuntes con los que abrir el panel: los del servidor, pedidos ahora; o
 * lo de este navegador si va por delante (sin subir); o, sin conexión, lo más
 * nuevo que haya aquí. `iniciales` (los que trae la página) solo cuentan sin
 * conexión.
 */
export async function cargarApuntes(pizarraId: string, iniciales: Notas | null): Promise<Carga> {
  const copia = copiaApuntes(pizarraId);
  const enPestana = ultimas.get(pizarraId);
  const deAqui = copia ?? (enPestana?.sinSubir ? { ...enPestana, hora: Date.now() } : null);

  let servidor: Notas | null | undefined; // undefined: no se pudo leer
  try {
    const r = await fetch(`/api/pizarras/${pizarraId}/notas`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (r.ok) servidor = comoNotas(((await r.json()) as { notas?: unknown }).notas);
  } catch {
    // sin conexión
  }

  if (servidor === undefined) {
    const local = deAqui ?? enPestana ?? { notas: iniciales ?? VACIAS, base: revDe(iniciales) };
    return { notas: local.notas, base: local.base, subir: !!deAqui };
  }
  const rev = revDe(servidor);
  const notasServidor = servidor ?? VACIAS;
  if (!deAqui || mismosApuntes(deAqui.notas, notasServidor)) {
    guardarCopia(pizarraId, null);
    ultimas.set(pizarraId, { notas: notasServidor, base: rev, sinSubir: false });
    return { notas: notasServidor, base: rev, subir: false };
  }
  // nadie guardó desde que se escribió esto: se sube encima
  if (deAqui.base >= rev) return { notas: deAqui.notas, base: rev, subir: true };
  return { notas: notasServidor, base: rev, subir: false, duda: { mias: deAqui.notas, hora: deAqui.hora } };
}

/** «Los de la otra pestaña»: lo de aquí se tira. */
export function descartarApuntesDeAqui(pizarraId: string) {
  guardarCopia(pizarraId, null);
  const e = ultimas.get(pizarraId);
  if (e) e.sinSubir = false;
}

export type EstadoApuntes = "guardado" | "pendiente" | "guardando" | "sin-conexion" | "papelera" | "conflicto";

const ESPERA_MS = 1000;
const REINTENTO_MS = 5000;
/** En la papelera: cada cuánto se mira si la han restaurado (como el dibujo). */
const MIRAR_PAPELERA_MS = 15_000;
const TIEMPO_MAX_MS = 20_000;
const MAX_KEEPALIVE = 60 * 1024;

export function crearGuardadoApuntes(
  pizarraId: string,
  baseInicial: number,
  alCambiarEstado: (estado: EstadoApuntes) => void,
) {
  const url = `/api/pizarras/${pizarraId}/notas`;
  let base = baseInicial;
  let pendientes: Notas | null = null;
  let temporizador = 0;
  let enviando = false;
  let conflicto = false;
  let destruido = false;

  const recordar = (notas: Notas, sinSubir: boolean) => ultimas.set(pizarraId, { notas, base, sinSubir });

  const enviar = async () => {
    window.clearTimeout(temporizador);
    if (destruido || conflicto || enviando || !pendientes) return;
    const notas = pendientes;
    enviando = true;
    alCambiarEstado("guardando");
    let siguiente: EstadoApuntes;
    let rev: number | undefined;
    try {
      const r = await fetch(url, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ notas, base }),
        signal: AbortSignal.timeout(TIEMPO_MAX_MS),
      });
      if (r.ok) {
        rev = ((await r.json().catch(() => ({}))) as { rev?: number }).rev;
        siguiente = "guardado";
      } else if (r.status === 404) siguiente = "papelera";
      else if (r.status === 409) siguiente = "conflicto";
      else siguiente = "sin-conexion";
    } catch {
      siguiente = "sin-conexion";
    }
    enviando = false;
    if (destruido) return;

    if (siguiente === "guardado") {
      base = typeof rev === "number" ? rev : base + 1;
      if (pendientes === notas) {
        pendientes = null;
        guardarCopia(pizarraId, null);
        recordar(notas, false);
        alCambiarEstado("guardado");
        return;
      }
      // se escribió más mientras se guardaba: otra vez, ya
      recordar(pendientes, true);
      alCambiarEstado("pendiente");
      temporizador = window.setTimeout(enviar, ESPERA_MS);
      return;
    }
    // lo de aquí, a salvo en el navegador mientras no llegue
    guardarCopia(pizarraId, { notas: pendientes, base });
    if (siguiente === "conflicto") {
      // no se pisa lo de la otra pestaña: al recargar se pregunta
      conflicto = true;
      alCambiarEstado("conflicto");
      return;
    }
    alCambiarEstado(siguiente);
    temporizador = window.setTimeout(enviar, siguiente === "papelera" ? MIRAR_PAPELERA_MS : REINTENTO_MS);
  };

  /** El último intento, cuando la página se va (la copia, por si no llega). */
  const alIrse = () => {
    if (!pendientes) return;
    guardarCopia(pizarraId, { notas: pendientes, base });
    if (conflicto) return; // daría 409: se pregunta al volver
    const cuerpo = JSON.stringify({ notas: pendientes, base });
    try {
      void fetch(url, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: cuerpo,
        keepalive: cuerpo.length <= MAX_KEEPALIVE,
      });
    } catch {
      // la página ya se va: queda la copia
    }
  };
  // si la página vuelve de la caché del navegador (Atrás), lo pendiente se
  // manda otra vez: si ya llegó, el servidor dice «ya lo tengo» y su versión
  const alVolver = (e: PageTransitionEvent) => {
    if (e.persisted && pendientes) void enviar();
  };
  window.addEventListener("pagehide", alIrse);
  window.addEventListener("pageshow", alVolver);

  return {
    /** Unos apuntes nuevos: se guardan 1 s después del último cambio. */
    programar(notas: Notas) {
      if (destruido) return;
      pendientes = notas;
      recordar(notas, true);
      if (conflicto) {
        guardarCopia(pizarraId, { notas, base });
        return;
      }
      alCambiarEstado("pendiente");
      window.clearTimeout(temporizador);
      temporizador = window.setTimeout(enviar, ESPERA_MS);
    },
    /** Al desmontar (salir de la pizarra sin cerrar la pestaña): lo pendiente, ya. */
    destruir() {
      window.clearTimeout(temporizador);
      window.removeEventListener("pagehide", alIrse);
      window.removeEventListener("pageshow", alVolver);
      alIrse();
      destruido = true;
    },
  };
}
