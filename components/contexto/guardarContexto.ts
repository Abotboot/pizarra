import { comoContexto, contextoVacio, LIMITES, mismoContenido, revDeContexto, type Contexto } from "@/lib/contexto";

/**
 * Cargar y guardar el «Contexto» de una pizarra (Plan 23): aparte del dibujo y
 * de los Apuntes, en su ruta (`/api/pizarras/<id>/contexto`).
 *
 * Copia el patrón de `components/apuntes/guardarApuntes.ts` (con versión, sin
 * pisar a otra pestaña, copia en el navegador, 1 s de espera, sin conexión y
 * papelera) EN UN ARCHIVO APARTE a propósito: así no se arriesga el guardado de
 * los Apuntes. Lo que cambia:
 *
 * - Al guardar, el servidor devuelve el Contexto con SUS fechas y su versión:
 *   `alGuardar` las recibe para ponerlas (quién y cuándo), sin tocar lo que se
 *   haya escrito mientras.
 * - Lo más probable es que quien guarda a la vez sea la IA (por el MCP), con el
 *   panel abierto: en un 409 se pregunta AL MOMENTO (`alConflicto`) con cuál
 *   quedarse, no al recargar.
 * - Una copia en el navegador (localStorage) solo si cabe en `LIMITES.copiaLocal`:
 *   con textos de 200.000 caracteres la copia podría llenar el sitio que
 *   también necesita la red de seguridad del dibujo (que solo libera las suyas).
 * - El último envío al cerrar (`keepalive`) solo hasta 60 KB; más grande, queda
 *   la copia del navegador.
 * - Sin la columna (migración 0006 sin aplicar) y pasarse de los límites NO se
 *   reintentan: no se arreglan solos.
 */

const claveCopia = (pizarraId: string) => `pizarra:contexto:${pizarraId}`;

/** Una copia más vieja que esto ya no se ofrece (como las del dibujo y los Apuntes). */
const COPIA_VIEJA_MS = 30 * 24 * 60 * 60 * 1000;

export type CopiaContexto = { contexto: Contexto; base: number; hora: number };

/** Lo que quedó sin subir en este navegador (o `null`). */
export function copiaContexto(pizarraId: string): CopiaContexto | null {
  try {
    const copia = JSON.parse(localStorage.getItem(claveCopia(pizarraId)) ?? "null");
    if (!copia || typeof copia.hora !== "number" || Date.now() - copia.hora > COPIA_VIEJA_MS) {
      localStorage.removeItem(claveCopia(pizarraId));
      return null;
    }
    const contexto = comoContexto(copia.contexto);
    if (!contexto) return null;
    return { contexto, base: typeof copia.base === "number" ? copia.base : revDeContexto(contexto), hora: copia.hora };
  } catch {
    return null;
  }
}

const guardarCopia = (pizarraId: string, copia: { contexto: Contexto; base: number } | null) => {
  try {
    if (!copia) {
      localStorage.removeItem(claveCopia(pizarraId));
      return;
    }
    const texto = JSON.stringify({ ...copia, hora: Date.now() });
    if (texto.length > LIMITES.copiaLocal) {
      // demasiado grande para el navegador: no se guarda (y se quita la anterior, que ya no es lo último)
      localStorage.removeItem(claveCopia(pizarraId));
      return;
    }
    localStorage.setItem(claveCopia(pizarraId), texto);
  } catch {
    // sin almacenamiento: queda lo recordado en la pestaña y el envío del cierre
  }
};

/** Lo último de cada pizarra en ESTA pestaña (sobrevive a que el panel se desmonte). */
const ultimas = new Map<string, { contexto: Contexto; base: number; sinSubir: boolean }>();

export type Carga =
  | {
      ok: true;
      contexto: Contexto;
      base: number;
      /** la fecha del último dibujo guardado: con ella, el aviso de «cambió después» */
      ultimoDibujo: string | null;
      /** lo de aquí va por delante del servidor: hay que subirlo */
      subir: boolean;
      /** lo de aquí va por DETRÁS de otra escritura (la IA, otra pestaña): se pregunta */
      duda?: { mio: Contexto; hora: number };
    }
  | { ok: false; motivo: "migracion" | "papelera" | "sin-conexion" };

/**
 * El Contexto con el que abrir el panel: el del servidor, pedido ahora (sin
 * caché); o lo de este navegador si va por delante (sin subir). Se pide cada
 * vez que se abre el panel: lo que la IA escribió entre medias aparece.
 */
export async function cargarContexto(pizarraId: string): Promise<Carga> {
  const copia = copiaContexto(pizarraId);
  const enPestana = ultimas.get(pizarraId);
  const deAqui = copia ?? (enPestana?.sinSubir ? { ...enPestana, hora: Date.now() } : null);

  let r: Response;
  try {
    r = await fetch(`/api/pizarras/${pizarraId}/contexto`, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
  } catch {
    return { ok: false, motivo: "sin-conexion" };
  }
  if (r.status === 404) return { ok: false, motivo: "papelera" };
  if (!r.ok) {
    const error = ((await r.json().catch(() => ({}))) as { error?: string }).error;
    return { ok: false, motivo: error === "migracion" ? "migracion" : "sin-conexion" };
  }
  const datos = (await r.json().catch(() => ({}))) as { contexto?: unknown; ultimoDibujo?: unknown };
  const servidor = comoContexto(datos.contexto);
  const ultimoDibujo = typeof datos.ultimoDibujo === "string" ? datos.ultimoDibujo : null;
  const delServidor = servidor ?? contextoVacio();
  const rev = revDeContexto(servidor);

  if (!deAqui || mismoContenido(deAqui.contexto, delServidor)) {
    guardarCopia(pizarraId, null);
    ultimas.set(pizarraId, { contexto: delServidor, base: rev, sinSubir: false });
    return { ok: true, contexto: delServidor, base: rev, ultimoDibujo, subir: false };
  }
  // nadie guardó desde que se escribió esto: se sube encima
  if (deAqui.base >= rev) return { ok: true, contexto: deAqui.contexto, base: rev, ultimoDibujo, subir: true };
  return { ok: true, contexto: delServidor, base: rev, ultimoDibujo, subir: false, duda: { mio: deAqui.contexto, hora: deAqui.hora } };
}

/** «El guardado»: lo de aquí se tira. */
export function descartarContextoDeAqui(pizarraId: string) {
  guardarCopia(pizarraId, null);
  const e = ultimas.get(pizarraId);
  if (e) e.sinSubir = false;
}

export type EstadoContexto = "guardado" | "pendiente" | "guardando" | "sin-conexion" | "papelera" | "conflicto" | "migracion" | "grande";

const ESPERA_MS = 1000;
const REINTENTO_MS = 5000;
/** En la papelera: cada cuánto se mira si la han restaurado. */
const MIRAR_PAPELERA_MS = 15_000;
const TIEMPO_MAX_MS = 30_000;
const MAX_KEEPALIVE = 60 * 1024;

export type AvisosGuardado = {
  alCambiarEstado: (estado: EstadoContexto, detalle?: string) => void;
  /** guardado: el Contexto como lo dejó el servidor (con su versión y sus fechas) */
  alGuardar: (guardado: Contexto) => void;
  /** otra escritura (la IA, otra pestaña) se adelantó: lo que hay ahora en el servidor */
  alConflicto: (servidor: Contexto | null) => void;
};

export function crearGuardadoContexto(pizarraId: string, baseInicial: number, avisos: AvisosGuardado) {
  const url = `/api/pizarras/${pizarraId}/contexto`;
  let base = baseInicial;
  let pendiente: Contexto | null = null;
  let temporizador = 0;
  let enviando = false;
  // Por qué no se envía: un conflicto espera a que se elija (`reanudar`); sin la
  // columna o pasado de los límites, a la siguiente edición (se vuelve a probar)
  let parado: "conflicto" | "migracion" | "grande" | null = null;
  let destruido = false;

  const recordar = (contexto: Contexto, sinSubir: boolean) => ultimas.set(pizarraId, { contexto, base, sinSubir });

  const enviar = async () => {
    window.clearTimeout(temporizador);
    if (destruido || parado || enviando || !pendiente) return;
    const contexto = pendiente;
    enviando = true;
    avisos.alCambiarEstado("guardando");
    let siguiente: EstadoContexto;
    let detalle: string | undefined;
    let guardado: Contexto | null = null;
    let servidor: Contexto | null = null;
    try {
      const r = await fetch(url, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ contexto, base }),
        signal: AbortSignal.timeout(TIEMPO_MAX_MS),
      });
      const cuerpo = (await r.json().catch(() => ({}))) as { contexto?: unknown; error?: string; detalle?: string };
      if (r.ok) {
        guardado = comoContexto(cuerpo.contexto);
        siguiente = "guardado";
      } else if (r.status === 404) siguiente = "papelera";
      else if (r.status === 409) {
        servidor = comoContexto(cuerpo.contexto);
        siguiente = "conflicto";
      } else if (r.status === 413) {
        siguiente = "grande";
        detalle = cuerpo.detalle;
      } else if (r.status === 502 && cuerpo.error === "migracion") siguiente = "migracion";
      else siguiente = "sin-conexion";
    } catch {
      siguiente = "sin-conexion";
    }
    enviando = false;
    if (destruido) return;

    if (siguiente === "guardado") {
      base = guardado?.rev ?? base + 1;
      if (guardado) avisos.alGuardar(guardado);
      if (pendiente === contexto) {
        pendiente = null;
        guardarCopia(pizarraId, null);
        recordar(contexto, false);
        avisos.alCambiarEstado("guardado");
        return;
      }
      // se escribió más mientras se guardaba: otra vez, ya
      recordar(pendiente!, true);
      avisos.alCambiarEstado("pendiente");
      temporizador = window.setTimeout(enviar, ESPERA_MS);
      return;
    }
    // lo de aquí, a salvo en el navegador mientras no llegue
    guardarCopia(pizarraId, { contexto: pendiente!, base });
    if (siguiente === "conflicto") {
      // no se pisa lo del otro: se pregunta ahora
      parado = "conflicto";
      avisos.alCambiarEstado("conflicto");
      avisos.alConflicto(servidor);
      return;
    }
    if (siguiente === "migracion" || siguiente === "grande") {
      parado = siguiente;
      avisos.alCambiarEstado(siguiente, detalle);
      return;
    }
    avisos.alCambiarEstado(siguiente);
    temporizador = window.setTimeout(enviar, siguiente === "papelera" ? MIRAR_PAPELERA_MS : REINTENTO_MS);
  };

  /** El último intento, cuando la página se va (la copia, por si no llega). */
  const alIrse = () => {
    if (!pendiente) return;
    guardarCopia(pizarraId, { contexto: pendiente, base });
    if (parado) return; // daría 409 o error (no cabe, sin la columna): se decide al volver
    const cuerpo = JSON.stringify({ contexto: pendiente, base });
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
  // si la página vuelve de la caché del navegador (Atrás), lo pendiente se manda otra vez
  const alVolver = (e: PageTransitionEvent) => {
    if (e.persisted && pendiente) void enviar();
  };
  window.addEventListener("pagehide", alIrse);
  window.addEventListener("pageshow", alVolver);

  return {
    /** Un Contexto nuevo: se guarda 1 s después del último cambio. */
    programar(contexto: Contexto) {
      if (destruido) return;
      pendiente = contexto;
      recordar(contexto, true);
      if (parado === "conflicto") {
        guardarCopia(pizarraId, { contexto, base });
        return;
      }
      parado = null; // otra edición: puede que ya quepa o que ya esté la columna
      avisos.alCambiarEstado("pendiente");
      window.clearTimeout(temporizador);
      temporizador = window.setTimeout(enviar, ESPERA_MS);
    },
    /** ¿Hay algo sin subir? (el panel no recarga encima de lo que se está escribiendo). */
    hayPendiente: () => pendiente !== null,
    /**
     * Tras elegir con cuál quedarse (o tras recortar lo que pasaba de los
     * límites): seguir sobre la versión `nueva` del servidor. Con `contexto`, eso
     * es lo que se sube ahora («el mío»); sin él, se tira lo pendiente.
     */
    reanudar(nueva: number, contexto: Contexto | null) {
      if (destruido) return;
      base = nueva;
      parado = null;
      window.clearTimeout(temporizador);
      if (contexto) {
        pendiente = contexto;
        recordar(contexto, true);
        avisos.alCambiarEstado("pendiente");
        temporizador = window.setTimeout(enviar, ESPERA_MS);
      } else {
        pendiente = null;
        guardarCopia(pizarraId, null);
        avisos.alCambiarEstado("guardado");
      }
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
