import { aplicar, comoDatos, DATOS_VACIOS, esLista, LISTAS, type DatosColores, type Lista, type Op } from "../../lib/colores";

/**
 * El ALMACÉN de los colores fijos en el navegador (Plan 26): las 5 listas, tal
 * como las guarda el servidor (`/api/colores`), con una copia en el propio
 * navegador para verlas al instante. Sin React ni `window` aquí dentro: `fetch` y
 * el almacenamiento llegan de fuera, para probarlo en node (`npm run
 * probar:colores`). El enchufe a React, en `fijos.ts`.
 *
 * - Cada cambio se APLICA AL MOMENTO (se ve ya) y se manda al servidor en una
 *   cola, de uno en uno y en orden. El servidor aplica la operación sobre lo
 *   último que tiene (dos aparatos a la vez no se pisan) y contesta con la lista
 *   como queda; esa respuesta se toma solo cuando ya no queda nada por mandar.
 * - Si algo falla, se vacía la cola, se vuelve a pedir todo al servidor y se
 *   reemplaza: lo que se veía de más o de menos desaparece, y quien llamó sabe
 *   por qué falló.
 * - Una lectura del servidor que EMPEZÓ antes de un cambio local no lo pisa
 *   (`version`), ni se toma con cambios sin confirmar (`pendientes`).
 */

export type ListaGuardada = { rev: number; datos: DatosColores };
export type EstadoFijos = { cargado: boolean; listas: Partial<Record<Lista, ListaGuardada>> };
export type ResultadoOp = { ok: true } | { ok: false; error: "tope" | "red" };

export type DepsFijos = {
  fetch: (url: string, init?: RequestInit) => Promise<Response>;
  storage: { getItem(k: string): string | null; setItem(k: string, v: string): void } | null;
  ahora?: () => number;
};

export const CLAVE_CACHE = "pizarra-colores-fijos";
/** Cada cuánto, como mucho, se vuelve a preguntar al servidor sin que haya cambiado nada aquí. */
export const ESPERA_REFRESCO_MS = 10_000;

class FalloOp extends Error {
  motivo: "tope" | "red";
  constructor(motivo: "tope" | "red") {
    super(motivo);
    this.motivo = motivo;
  }
}

/** Las listas como llegan (de la red o de la copia), comprobadas. */
export function listasDe(crudo: unknown): Partial<Record<Lista, ListaGuardada>> {
  const salida: Partial<Record<Lista, ListaGuardada>> = {};
  if (!crudo || typeof crudo !== "object") return salida;
  for (const lista of LISTAS) {
    const f = (crudo as Record<string, unknown>)[lista];
    if (!f || typeof f !== "object") continue;
    const { rev, datos } = f as { rev?: unknown; datos?: unknown };
    salida[lista] = { rev: Number.isFinite(rev) ? Number(rev) : 0, datos: comoDatos(datos) };
  }
  return salida;
}

export function crearAlmacenFijos(deps: DepsFijos) {
  const ahora = deps.ahora ?? Date.now;
  const oyentes = new Set<() => void>();

  const leerCopia = (): Partial<Record<Lista, ListaGuardada>> => {
    try {
      return listasDe(JSON.parse(deps.storage?.getItem(CLAVE_CACHE) ?? "null"));
    } catch {
      return {};
    }
  };
  let estado: EstadoFijos = { cargado: false, listas: leerCopia() };
  /** Lo último que el servidor confirmó (o la copia del navegador al arrancar): a lo que se vuelve si algo falla. */
  let confirmado: Partial<Record<Lista, ListaGuardada>> = { ...estado.listas };

  /** Sube con cada cambio hecho aquí: una lectura que empezó antes no lo pisa. */
  let version = 0;
  /** Operaciones aún sin confirmar (en cola o en vuelo). */
  let pendientes = 0;
  /** Sube al fallar: lo que quedaba en cola se cancela. */
  let generacion = 0;
  let cola: Promise<unknown> = Promise.resolve();
  let lectura: Promise<void> | null = null;
  let ultimaLectura = -Infinity;

  const poner = (siguiente: EstadoFijos) => {
    estado = siguiente;
    try {
      deps.storage?.setItem(CLAVE_CACHE, JSON.stringify(estado.listas));
    } catch {
      // sin almacenamiento: dura lo que la pestaña
    }
    oyentes.forEach((o) => o());
  };
  const conLista = (lista: Lista, guardada: ListaGuardada): EstadoFijos => ({
    ...estado,
    listas: { ...estado.listas, [lista]: guardada },
  });

  /**
   * Pide las listas al servidor. `minimoMs`: no si se pidieron hace menos.
   * `forzar`: se toman aunque haya cambios locales (tras un fallo).
   */
  async function refrescar({ minimoMs = 0, forzar = false }: { minimoMs?: number; forzar?: boolean } = {}) {
    if (lectura) {
      if (!forzar) return lectura;
      await lectura; // la que iba en vuelo puede ser anterior al fallo: otra
    }
    if (!forzar && ahora() - ultimaLectura < minimoMs) return;
    const mia = version;
    ultimaLectura = ahora();
    const esta = (async () => {
      try {
        const r = await deps.fetch("/api/colores", { cache: "no-store" });
        if (!r.ok) return;
        const cuerpo = (await r.json()) as { listas?: unknown };
        if (!forzar && (pendientes > 0 || version !== mia)) return;
        const listas = listasDe(cuerpo.listas);
        confirmado = listas;
        poner({ cargado: true, listas });
      } catch {
        // sin red: se sigue con lo que hay
      } finally {
        lectura = null;
      }
    })();
    lectura = esta;
    return esta;
  }

  /** Fija, quita o recupera: se ve al momento y se guarda en segundo plano. */
  function cambiar(lista: Lista, op: Op): Promise<ResultadoOp> {
    if (!esLista(lista)) return Promise.resolve({ ok: false, error: "red" });
    const r = aplicar(estado.listas[lista]?.datos ?? DATOS_VACIOS, op);
    if (r.error) return Promise.resolve({ ok: false, error: r.error });
    if (!r.cambio) return Promise.resolve({ ok: true });
    version++;
    pendientes++;
    const mia = generacion;
    poner(conLista(lista, { rev: estado.listas[lista]?.rev ?? 0, datos: r.datos }));
    const tarea = cola.then(async (): Promise<ResultadoOp> => {
      if (mia !== generacion) return { ok: false, error: "red" }; // un fallo anterior la canceló
      try {
        const resp = await deps.fetch(`/api/colores/${lista}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(op),
        });
        const cuerpo = (await resp.json().catch(() => null)) as { error?: string; rev?: number; datos?: unknown } | null;
        if (!resp.ok) throw new FalloOp(cuerpo?.error === "tope" ? "tope" : "red");
        // una lectura que salió mientras este cambio iba en vuelo trae lo de ANTES de él:
        // al subir la versión, cuando llegue se descarta
        version++;
        pendientes--;
        const guardada = { rev: Number.isFinite(cuerpo?.rev) ? Number(cuerpo?.rev) : 0, datos: comoDatos(cuerpo?.datos) };
        confirmado = { ...confirmado, [lista]: guardada };
        if (pendientes === 0) poner(conLista(lista, guardada));
        return { ok: true };
      } catch (e) {
        generacion++;
        pendientes = 0;
        version++;
        // lo que se veía de más desaparece YA (aunque no haya red) y, si se puede, se pide todo otra vez
        poner({ ...estado, listas: { ...confirmado } });
        await refrescar({ forzar: true });
        return { ok: false, error: e instanceof FalloOp ? e.motivo : "red" };
      }
    });
    cola = tarea;
    return tarea;
  }

  return {
    getEstado: (): EstadoFijos => estado,
    suscribir(oyente: () => void) {
      oyentes.add(oyente);
      return () => {
        oyentes.delete(oyente);
      };
    },
    refrescar,
    cambiar,
  };
}

export type AlmacenFijos = ReturnType<typeof crearAlmacenFijos>;
