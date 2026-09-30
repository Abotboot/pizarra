import { esEstiloPizarra, type EstiloPizarra } from "./modelo";
import { LETRAS } from "../mcp/esquemas";

/**
 * Plan 20: de una fila de `wb_estilos` al estilo (con su id y su nombre de la
 * fila) y la comprobación de lo que llega de fuera. PURO. Lo usan las rutas
 * `app/api/estilos` y `app/api/mcp/estilos`.
 */

export const LETRAS_VALIDAS: ReadonlySet<string> = new Set(Object.keys(LETRAS));

/** Tope de un estilo que llega (un estilo mide ~1 KB). */
export const TOPE_ESTILO = 16 * 1024;

/** El estilo de una fila (o `null` si su `datos` viene roto). */
export function estiloDeFila(f: { id: string; nombre: string; datos: unknown }): EstiloPizarra | null {
  const e = { ...(f.datos as object), id: f.id, nombre: f.nombre, propio: true };
  return esEstiloPizarra(e, LETRAS_VALIDAS) ? e : null;
}

/** Lo que llega para crear o cambiar un estilo: comprobado, sin id (lo pone la fila). */
export function datosDeEstilo(v: unknown): { nombre: string; datos: Record<string, unknown> } | null {
  const e = v as EstiloPizarra;
  const conId = v && typeof v === "object" ? { ...e, id: e.id || "nuevo" } : v;
  if (!esEstiloPizarra(conId, LETRAS_VALIDAS)) return null;
  const nombre = e.nombre.trim().slice(0, 120);
  const { tema: t, letras, acento } = e;
  // solo lo que se conoce, y con id «propio»: con otro (p. ej. «pizarra») la
  // pizarra lo tomaría por uno de fábrica
  const tema = {
    id: "propio",
    nombre,
    fondo: t.fondo,
    superficie: t.superficie,
    tinta: t.tinta,
    gris: t.gris,
    grisClaro: t.grisClaro,
    claros: [...t.claros],
    medios: [...t.medios],
    fuertes: [...t.fuertes],
  };
  return {
    nombre,
    datos: {
      tema,
      letras: letras ? { titulo: letras.titulo, cuerpo: letras.cuerpo } : null,
      ...(acento !== undefined ? { acento } : {}),
    },
  };
}
