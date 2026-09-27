import { TROZO_BYTES } from "@/lib/adjuntos";

/**
 * La COLA DE SUBIDAS de los adjuntos, fuera de React (una por archivo, aunque
 * la ficha se duplique o se deshaga: la subida sigue).
 *
 * Por TROZOS de 6 MB (ver lib/pizarras.ts, «Adjuntos»): se le pide al servidor
 * de la Pizarra por dónde va y se manda trozo a trozo. Si un trozo falla, se
 * reintenta solo tres veces; después, «Reintentar» sigue desde el último trozo
 * que llegó (mientras la pestaña esté abierta: el archivo vive en tu ordenador).
 *
 * Mientras sube, el reproductor usa el archivo de TU ordenador (`urlLocal`):
 * no hace falta esperar a que acabe para verlo. Y cerrar o recargar la pestaña
 * con algo subiendo pide confirmación (salir con «← Mis pizarras» no corta
 * nada: la pestaña es la misma).
 */

export type EstadoSubida = {
  estado: "subiendo" | "error" | "hecho";
  bytes: number;
  hecho: number;
  /** Por qué no se pudo subir (para el aviso). */
  motivo: string | null;
};

type Subida = EstadoSubida & { pizarra: string; archivo: string; fichero: File; urlLocal: string };

const subidas = new Map<string, Subida>();
const oyentes = new Set<() => void>();
let version = 0;

const clave = (pizarra: string, archivo: string) => `${pizarra}/${archivo}`;

function avisar() {
  version++;
  for (const o of oyentes) o();
  const subiendo = [...subidas.values()].some((s) => s.estado === "subiendo");
  if (subiendo) window.addEventListener("beforeunload", alCerrar);
  else window.removeEventListener("beforeunload", alCerrar);
}

function alCerrar(e: BeforeUnloadEvent) {
  e.preventDefault();
  e.returnValue = ""; // Chrome enseña su «¿Salir del sitio?»
}

export function suscribirSubidas(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

/** Cambia cada vez que cambia una subida (para `useSyncExternalStore`). */
export const versionSubidas = () => version;

export function estadoSubida(pizarra: string, archivo: string): EstadoSubida | null {
  return subidas.get(clave(pizarra, archivo)) ?? null;
}

/** El archivo en TU ordenador, si se adjuntó en esta pestaña (para reproducir sin esperar). */
export function urlLocal(pizarra: string, archivo: string): string | null {
  return subidas.get(clave(pizarra, archivo))?.urlLocal ?? null;
}

export function empezarSubida(pizarra: string, archivo: string, fichero: File) {
  const k = clave(pizarra, archivo);
  if (subidas.has(k)) return;
  subidas.set(k, {
    pizarra,
    archivo,
    fichero,
    urlLocal: URL.createObjectURL(fichero),
    estado: "subiendo",
    bytes: fichero.size,
    hecho: 0,
    motivo: null,
  });
  void subir(k);
}

export function reintentarSubida(pizarra: string, archivo: string) {
  const k = clave(pizarra, archivo);
  const s = subidas.get(k);
  if (!s || s.estado !== "error") return;
  void subir(k);
}

class ErrorSubida extends Error {
  constructor(
    readonly estadoHttp: number,
    mensaje: string,
  ) {
    super(mensaje);
  }
}

const MOTIVOS: Record<number, string> = {
  413: "pasa de 500 MB",
  415: "ese tipo de archivo no se puede adjuntar",
  404: "la pizarra ya no está",
  403: "la petición no venía de la Pizarra",
};

const pausa = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

async function subir(k: string) {
  const s = subidas.get(k);
  if (!s) return;
  s.estado = "subiendo";
  s.motivo = null;
  avisar();
  const base = `/api/pizarras/${s.pizarra}/adjuntos`;
  let fallos = 0;
  for (;;) {
    try {
      // Empezar (o retomar): el servidor dice por dónde va
      const inicio = await fetch(base, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ archivo: s.archivo, bytes: s.bytes }),
      });
      if (!inicio.ok) throw new ErrorSubida(inicio.status, `empezar: ${inicio.status}`);
      const dato = (await inicio.json()) as { hecho?: number; completo?: boolean };
      if (dato.completo) break;
      s.hecho = dato.hecho ?? 0;
      avisar();
      let reempezar = false;
      while (s.hecho < s.bytes) {
        const trozo = s.fichero.slice(s.hecho, Math.min(s.bytes, s.hecho + TROZO_BYTES));
        const r = await fetch(`${base}/${s.archivo}`, {
          method: "PATCH",
          headers: { "content-type": "application/octet-stream", "x-desde": String(s.hecho) },
          body: trozo,
        });
        if (r.status === 409) {
          s.hecho = ((await r.json()) as { hecho: number }).hecho;
          continue;
        }
        if (r.status === 410) {
          reempezar = true; // el servidor se reinició y olvidó la subida
          break;
        }
        if (!r.ok) throw new ErrorSubida(r.status, `trozo: ${r.status}`);
        const t = (await r.json()) as { hecho: number; completo: boolean };
        s.hecho = t.hecho;
        fallos = 0;
        avisar();
        if (t.completo) break;
      }
      if (!reempezar) break;
    } catch (error) {
      const http = error instanceof ErrorSubida ? error.estadoHttp : 0;
      // Lo que no se arregla reintentando (tamaño, tipo, pizarra borrada): se para ya
      if (MOTIVOS[http] || ++fallos > 3) {
        s.estado = "error";
        s.motivo = MOTIVOS[http] ?? "se cortó la conexión";
        avisar();
        console.warn(`[adjuntos] no se pudo subir ${s.archivo}: ${(error as Error).message}`);
        return;
      }
      await pausa(1500 * fallos);
    }
  }
  s.hecho = s.bytes;
  s.estado = "hecho";
  avisar();
}
