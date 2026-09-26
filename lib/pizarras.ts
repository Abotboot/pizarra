import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "./env";
import type { Documento, Vista } from "./tipos-pizarra";

/**
 * EL ÚNICO ARCHIVO QUE HABLA CON SUPABASE (Golden Rule #7).
 *
 * La Pizarra comparte proyecto de Supabase con AI Studio, y la clave que usa es
 * la de servidor de AI Studio: lo puede TODO en su base de datos. Lo único que
 * protege a AI Studio es que este archivo solo toca lo suyo:
 *   · las tablas `wb_*` (el guardia `tabla()` rechaza cualquier otra)
 *   · el espacio de archivos `wb-archivos` (el guardia `espacio()`)
 * Ningún otro archivo crea un cliente de Supabase. Auditar o separar la
 * Pizarra = mirar este archivo.
 *
 * ⚠️ El cliente de Supabase NO lanza al fallar: devuelve `{ error }`. Aquí se
 * comprueba el `error` de cada llamada y se lanza a mano (lección de AI Studio).
 */

// ── Guardias ────────────────────────────────────────────────────────────────

const TABLAS = { pizarras: "wb_pizarras", carpetas: "wb_carpetas" } as const;
const ESPACIO_ARCHIVOS = "wb-archivos";

function tabla(nombre: string): string {
  if (!nombre.startsWith("wb_")) {
    throw new Error(`Golden Rule #7: la Pizarra solo toca tablas wb_ (se pidió «${nombre}»)`);
  }
  return nombre;
}

function espacio(nombre: string): string {
  if (nombre !== ESPACIO_ARCHIVOS) {
    throw new Error(`Golden Rule #7: la Pizarra solo usa el espacio ${ESPACIO_ARCHIVOS} (se pidió «${nombre}»)`);
  }
  return nombre;
}

let cliente: SupabaseClient | null = null;

function supabase(): SupabaseClient {
  cliente ??= createClient(env.supabaseUrl(), env.supabaseClaveServidor(), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return cliente;
}

const db = (cual: keyof typeof TABLAS) => supabase().from(tabla(TABLAS[cual]));
const archivos = () => supabase().storage.from(espacio(ESPACIO_ARCHIVOS));

// ── Validación de identificadores (van dentro de rutas y consultas) ──────────

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Los ids de imagen de Excalidraw: un hash o un nanoid. Nada de `/` ni `..`. */
const ID_IMAGEN = /^[A-Za-z0-9_-]{1,128}$/;

export const esIdPizarra = (id: string) => UUID.test(id);
export const esIdImagen = (id: string) => ID_IMAGEN.test(id);

// ── Tipos ───────────────────────────────────────────────────────────────────

export type { Documento, Vista } from "./tipos-pizarra";

export type Pizarra = {
  id: string;
  nombre: string;
  documento: Documento;
  vista: Vista | null;
  version: number;
  actualizadaEn: string;
};

export type ResultadoGuardar =
  | { tipo: "guardado"; version: number }
  | { tipo: "conflicto"; versionActual: number }
  | { tipo: "no-existe" };

// ── Pizarras ────────────────────────────────────────────────────────────────

/** Una pizarra entera, para ABRIRLA. `null` si no existe o está en la papelera. */
export async function obtenerPizarra(id: string): Promise<Pizarra | null> {
  if (!esIdPizarra(id)) return null;
  const { data, error } = await db("pizarras")
    .select("id, nombre, documento, vista, version, actualizada_en")
    .eq("id", id)
    .is("borrada_en", null)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer la pizarra: ${error.message}`);
  if (!data) return null;
  return {
    id: data.id,
    nombre: data.nombre,
    documento: data.documento as Documento,
    vista: data.vista as Vista | null,
    version: Number(data.version),
    actualizadaEn: data.actualizada_en,
  };
}

/**
 * La última pizarra editada (solo su id). Golden Rule #8: aquí NO se pide el
 * documento — para elegir una no hace falta traérselas enteras.
 */
export async function ultimaPizarra(): Promise<string | null> {
  const { data, error } = await db("pizarras")
    .select("id")
    .is("borrada_en", null)
    .order("actualizada_en", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`No se pudo buscar la última pizarra: ${error.message}`);
  return data?.id ?? null;
}

/** Una pizarra nueva y vacía. Devuelve su id. */
export async function crearPizarra(): Promise<string> {
  const { data, error } = await db("pizarras").insert({}).select("id").single();
  if (error) throw new Error(`No se pudo crear la pizarra: ${error.message}`);
  return data.id;
}

/**
 * Guarda SOLO si nadie la ha guardado desde `versionBase` (lección de sfmap:
 * nunca pisar en silencio). Si otra pestaña se adelantó, la actualización no
 * encuentra la fila con esa versión y se devuelve `conflicto`: cero filas
 * afectadas es un error visible, nunca un «guardado».
 */
export async function guardarPizarra(
  id: string,
  versionBase: number,
  documento: Documento,
  vista: Vista | null,
): Promise<ResultadoGuardar> {
  if (!esIdPizarra(id)) return { tipo: "no-existe" };
  const { data, error } = await db("pizarras")
    .update({
      documento,
      vista,
      version: versionBase + 1,
      actualizada_en: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("version", versionBase)
    .is("borrada_en", null)
    .select("version");
  if (error) throw new Error(`No se pudo guardar la pizarra: ${error.message}`);
  if (data.length === 1) return { tipo: "guardado", version: Number(data[0].version) };

  // Cero filas: o no existe (o está en la papelera), o alguien guardó antes.
  const { data: actual, error: errorActual } = await db("pizarras")
    .select("version")
    .eq("id", id)
    .is("borrada_en", null)
    .maybeSingle();
  if (errorActual) throw new Error(`No se pudo comprobar la pizarra: ${errorActual.message}`);
  if (!actual) return { tipo: "no-existe" };
  return { tipo: "conflicto", versionActual: Number(actual.version) };
}

// ── Imágenes de las pizarras ────────────────────────────────────────────────

const ruta = (pizarraId: string, imagenId: string) => `${pizarraId}/${imagenId}`;

/**
 * Sube una imagen. Idempotente: el id de imagen de Excalidraw sale del
 * contenido, así que si ya existe es la misma y no se vuelve a subir.
 */
export async function subirImagen(
  pizarraId: string,
  imagenId: string,
  tipoMime: string,
  bytes: ArrayBuffer,
): Promise<void> {
  if (!esIdPizarra(pizarraId) || !esIdImagen(imagenId)) throw new Error("Identificador no válido");
  const { error } = await archivos().upload(ruta(pizarraId, imagenId), bytes, {
    contentType: tipoMime,
    upsert: false,
  });
  if (error && !/exists/i.test(error.message)) {
    throw new Error(`No se pudo subir la imagen: ${error.message}`);
  }
}

/** Una imagen de una pizarra, o `null` si no está. */
export async function leerImagen(pizarraId: string, imagenId: string): Promise<Blob | null> {
  if (!esIdPizarra(pizarraId) || !esIdImagen(imagenId)) return null;
  const { data, error } = await archivos().download(ruta(pizarraId, imagenId));
  if (error) {
    if (/not found|does not exist|object not found/i.test(error.message)) return null;
    throw new Error(`No se pudo leer la imagen: ${error.message}`);
  }
  return data;
}
