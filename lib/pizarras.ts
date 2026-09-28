import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { esArchivoAdjunto, formatoDe, LIMITE_BYTES, TROZO_BYTES } from "./adjuntos";
import { comoNotas, type Notas } from "./apuntes";
import { env } from "./env";
import type { Carpeta, Documento, Filtro, PizarraResumen, Vista } from "./tipos-pizarra";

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
  /** Sus «Apuntes» (Plan 10, columna `notas`, migración 0003). */
  notas: Notas | null;
};

export type ResultadoGuardar =
  | { tipo: "guardado"; version: number }
  | { tipo: "conflicto"; versionActual: number }
  | { tipo: "no-existe" };

export type { Carpeta, Filtro, PizarraResumen } from "./tipos-pizarra";

// ── Pizarras ────────────────────────────────────────────────────────────────

/** Una pizarra entera, para ABRIRLA. `null` si no existe o está en la papelera. */
export async function obtenerPizarra(id: string): Promise<Pizarra | null> {
  if (!esIdPizarra(id)) return null;
  const { data, error } = await db("pizarras")
    .select("id, nombre, documento, vista, version, actualizada_en, notas")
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
    notas: comoNotas(data.notas),
  };
}

/**
 * ¿Existe y NO está en la papelera? Solo pide el `id`: para comprobarlo no
 * hace falta el documento, que pesa (`obtenerPizarra` lo trae entero).
 */
export async function pizarraActiva(id: string): Promise<boolean> {
  if (!esIdPizarra(id)) return false;
  const { data, error } = await db("pizarras").select("id").eq("id", id).is("borrada_en", null).maybeSingle();
  if (error) throw new Error(`No se pudo comprobar la pizarra: ${error.message}`);
  return !!data;
}

/** Una pizarra nueva y vacía, dentro de una carpeta si se da. Devuelve su id. */
export async function crearPizarra(carpetaId: string | null = null): Promise<string> {
  if (carpetaId !== null && !esIdPizarra(carpetaId)) throw new Error("Carpeta no válida");
  const { data, error } = await db("pizarras").insert({ carpeta_id: carpetaId }).select("id").single();
  if (error) throw new Error(`No se pudo crear la pizarra: ${error.message}`);
  return data.id;
}

/**
 * Guarda SOLO si nadie la ha guardado desde `versionBase` (lección de sfmap:
 * nunca pisar en silencio). Si otra pestaña se adelantó, la actualización no
 * encuentra la fila con esa versión y se devuelve `conflicto`: cero filas
 * afectadas es un error visible, nunca un «guardado».
 *
 * Salvo que lo que se guardó antes sea EXACTAMENTE este mismo dibujo: entonces
 * no hay nada que pisar y se da por guardado. Pasa de verdad (medido el
 * 2026-09-26): al recargar justo después de dibujar, el «último intento» de la
 * página que se cierra llega DESPUÉS de que la nueva haya leído la versión
 * anterior, y las dos suben lo mismo partiendo de ella. Y también cuando un
 * guardado llegó pero su respuesta se perdió por la red y se reintenta.
 */
export async function guardarPizarra(
  id: string,
  versionBase: number,
  documento: Documento,
  vista: Vista | null,
): Promise<ResultadoGuardar> {
  if (!esIdPizarra(id)) return { tipo: "no-existe" };
  const guardada = await escribirSiVersion(id, versionBase, documento, vista);
  if (guardada !== null) return { tipo: "guardado", version: guardada };

  // Cero filas: o no existe (o está en la papelera), o alguien guardó antes.
  const { data: actual, error } = await db("pizarras")
    .select("version, documento, vista")
    .eq("id", id)
    .is("borrada_en", null)
    .maybeSingle();
  if (error) throw new Error(`No se pudo comprobar la pizarra: ${error.message}`);
  if (!actual) return { tipo: "no-existe" };
  const versionActual = Number(actual.version);

  if (mismoDibujo(actual.documento as Documento, documento)) {
    if (mismaVista(actual.vista as Vista | null, vista)) return { tipo: "guardado", version: versionActual };
    // El dibujo ya está; solo cambia dónde se dejó la vista.
    const conVista = await escribirSiVersion(id, versionActual, documento, vista);
    if (conVista !== null) return { tipo: "guardado", version: conVista };
  }
  return { tipo: "conflicto", versionActual };
}

/** La versión nueva, o `null` si la fila no estaba en `versionBase` (o no existe). */
async function escribirSiVersion(
  id: string,
  versionBase: number,
  documento: Documento,
  vista: Vista | null,
): Promise<number | null> {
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
  return data.length === 1 ? Number(data[0].version) : null;
}

/**
 * ¿Es el mismo dibujo? Mismos elementos, en el mismo orden, con la misma
 * `version` y `versionNonce` (lo que Excalidraw cambia en CADA edición de un
 * elemento), y los mismos ajustes del lienzo (color de fondo, cuadrícula…).
 * Los ajustes se comparan sin fijarse en el orden de las claves: la base de
 * datos (jsonb) las devuelve reordenadas.
 */
function mismoDibujo(a: Documento | null, b: Documento): boolean {
  if (!a || !Array.isArray(a.elements) || a.elements.length !== b.elements.length) return false;
  type Huella = { id?: unknown; version?: unknown; versionNonce?: unknown };
  const mismosElementos = a.elements.every((x, i) => {
    const p = x as Huella;
    const q = b.elements[i] as Huella;
    return p.id === q.id && p.version === q.version && p.versionNonce === q.versionNonce;
  });
  return mismosElementos && igual(a.appState, b.appState);
}

function mismaVista(a: Vista | null, b: Vista | null): boolean {
  if (b === null) return true; // no trae vista: no hay nada nuevo que guardar
  return a !== null && a.scrollX === b.scrollX && a.scrollY === b.scrollY && a.zoom === b.zoom;
}

/** Igualdad profunda de JSON, sin importar el orden de las claves. */
function igual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  return (
    ka.length === kb.length &&
    ka.every((k) => igual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
  );
}

// ── Listar (Golden Rule #8: NUNCA el documento) ─────────────────────────────

const COLUMNAS_LISTA = "id, nombre, carpeta_id, favorita, version, creada_en, actualizada_en, borrada_en";

type FilaLista = {
  id: string;
  nombre: string;
  carpeta_id: string | null;
  favorita: boolean;
  version: number | string;
  creada_en: string;
  actualizada_en: string;
  borrada_en: string | null;
};

const aResumen = (f: FilaLista): PizarraResumen => ({
  id: f.id,
  nombre: f.nombre,
  carpetaId: f.carpeta_id,
  favorita: f.favorita,
  version: Number(f.version),
  creadaEn: f.creada_en,
  actualizadaEn: f.actualizada_en,
  borradaEn: f.borrada_en,
});

/** Las pizarras de una vista: todas, favoritas, las de una carpeta o la papelera. */
export async function listarPizarras(filtro: Filtro): Promise<PizarraResumen[]> {
  let consulta = db("pizarras").select(COLUMNAS_LISTA);
  if (filtro.tipo === "papelera") {
    consulta = consulta.not("borrada_en", "is", null).order("borrada_en", { ascending: false });
  } else {
    consulta = consulta.is("borrada_en", null).order("actualizada_en", { ascending: false });
    if (filtro.tipo === "favoritas") consulta = consulta.eq("favorita", true);
    if (filtro.tipo === "carpeta") {
      if (!esIdPizarra(filtro.id)) return [];
      consulta = consulta.eq("carpeta_id", filtro.id);
    }
  }
  const { data, error } = await consulta;
  if (error) throw new Error(`No se pudieron listar las pizarras: ${error.message}`);
  return (data as FilaLista[]).map(aResumen);
}

/** Todas las carpetas vivas, por nombre. */
export async function listarCarpetas(): Promise<Carpeta[]> {
  const { data, error } = await db("carpetas").select("id, nombre").is("borrada_en", null).order("nombre");
  if (error) throw new Error(`No se pudieron listar las carpetas: ${error.message}`);
  return data as Carpeta[];
}

export async function obtenerCarpeta(id: string): Promise<Carpeta | null> {
  if (!esIdPizarra(id)) return null;
  const { data, error } = await db("carpetas").select("id, nombre").eq("id", id).is("borrada_en", null).maybeSingle();
  if (error) throw new Error(`No se pudo leer la carpeta: ${error.message}`);
  return (data as Carpeta | null) ?? null;
}

// ── Cambiar una pizarra ─────────────────────────────────────────────────────
// Ninguno de estos cambios toca `actualizada_en`: esa fecha es la de la última
// vez que se DIBUJÓ, que es la que ordena «Recientes». Renombrar, marcar como
// favorita o mover de carpeta no la adelanta.

/** Cambia una fila y exige que exista: cero filas afectadas es un error, no un «hecho». */
async function cambiarUna(cual: keyof typeof TABLAS, id: string, cambios: Record<string, unknown>, que: string) {
  if (!esIdPizarra(id)) throw new Error(`${que}: identificador no válido`);
  const { data, error } = await db(cual).update(cambios).eq("id", id).select("id");
  if (error) throw new Error(`${que}: ${error.message}`);
  if (data.length !== 1) throw new Error(`${que}: no existe`);
}

/**
 * Guarda los «Apuntes» de una pizarra (Plan 10): SOLO la columna `notas`, sin
 * tocar el dibujo, su versión ni `actualizada_en` (apuntar no es dibujar: no
 * mueve «Recientes», como renombrar). Gana lo último guardado: es una libreta
 * personal. `false` si la pizarra no existe o está en la papelera.
 */
export async function guardarNotas(id: string, notas: Notas): Promise<boolean> {
  if (!esIdPizarra(id)) return false;
  const { data, error } = await db("pizarras").update({ notas }).eq("id", id).is("borrada_en", null).select("id");
  if (error) throw new Error(`No se pudieron guardar los apuntes: ${error.message}`);
  return data.length === 1;
}

export const renombrarPizarra = (id: string, nombre: string) =>
  cambiarUna("pizarras", id, { nombre }, "No se pudo renombrar la pizarra");

export const marcarFavorita = (id: string, favorita: boolean) =>
  cambiarUna("pizarras", id, { favorita }, "No se pudo cambiar la favorita");

export async function moverPizarra(id: string, carpetaId: string | null) {
  if (carpetaId !== null && !esIdPizarra(carpetaId)) throw new Error("Carpeta no válida");
  await cambiarUna("pizarras", id, { carpeta_id: carpetaId }, "No se pudo mover la pizarra");
}

export const enviarAPapelera = (id: string) =>
  cambiarUna("pizarras", id, { borrada_en: new Date().toISOString() }, "No se pudo enviar a la papelera");

export const restaurarPizarra = (id: string) =>
  cambiarUna("pizarras", id, { borrada_en: null }, "No se pudo restaurar la pizarra");

/**
 * Borra una pizarra PARA SIEMPRE, con sus imágenes y su miniatura. Solo si ya
 * está en la papelera: nunca se borra de golpe una pizarra viva.
 * Los archivos se quitan con la herramienta de archivos (desde SQL, Supabase
 * lo prohíbe: dejaría los archivos de verdad huérfanos).
 */
export async function eliminarPizarraParaSiempre(id: string): Promise<void> {
  if (!esIdPizarra(id)) throw new Error("Identificador no válido");
  const { data: fila, error: errorFila } = await db("pizarras")
    .select("id")
    .eq("id", id)
    .not("borrada_en", "is", null)
    .maybeSingle();
  if (errorFila) throw new Error(`No se pudo comprobar la pizarra: ${errorFila.message}`);
  if (!fila) throw new Error("Solo se borra para siempre lo que está en la papelera");

  // Sus archivos: <id>/<imagen>, <id>/_miniatura.png y <id>/adjunto-<uuid>.<ext>.
  // `list` NO entra en subcarpetas: por eso todo va suelto en <id>/.
  for (;;) {
    const { data: objetos, error } = await archivos().list(id, { limit: 100 });
    if (error) throw new Error(`No se pudieron listar sus archivos: ${error.message}`);
    if (!objetos || objetos.length === 0) break;
    const { error: errorBorrar } = await archivos().remove(objetos.map((o) => `${id}/${o.name}`));
    if (errorBorrar) throw new Error(`No se pudieron borrar sus archivos: ${errorBorrar.message}`);
    if (objetos.length < 100) break;
  }

  const { error } = await db("pizarras").delete().eq("id", id).not("borrada_en", "is", null);
  if (error) throw new Error(`No se pudo borrar la pizarra: ${error.message}`);
}

/** Vacía la papelera entera. Devuelve cuántas se borraron. */
export async function vaciarPapelera(): Promise<number> {
  const enPapelera = await listarPizarras({ tipo: "papelera" });
  for (const p of enPapelera) await eliminarPizarraParaSiempre(p.id);
  return enPapelera.length;
}

// ── Carpetas ────────────────────────────────────────────────────────────────

export async function crearCarpeta(nombre: string): Promise<string> {
  const { data, error } = await db("carpetas").insert({ nombre }).select("id").single();
  if (error) throw new Error(`No se pudo crear la carpeta: ${error.message}`);
  return data.id;
}

export const renombrarCarpeta = (id: string, nombre: string) =>
  cambiarUna("carpetas", id, { nombre, actualizada_en: new Date().toISOString() }, "No se pudo renombrar la carpeta");

/**
 * Borra una carpeta. Sus pizarras NO se borran: la base de datos las deja sin
 * carpeta (`on delete set null`) y siguen en Inicio. Una carpeta es una
 * etiqueta; no se pierde trabajo por quitarla.
 */
export async function eliminarCarpeta(id: string): Promise<void> {
  if (!esIdPizarra(id)) throw new Error("Identificador no válido");
  const { data, error } = await db("carpetas").delete().eq("id", id).select("id");
  if (error) throw new Error(`No se pudo borrar la carpeta: ${error.message}`);
  if (data.length !== 1) throw new Error("La carpeta no existe");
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

// ── Miniatura de la tarjeta ─────────────────────────────────────────────────
// <id>/_miniatura.png. El punto del nombre hace imposible que choque con una
// imagen de Excalidraw (sus ids no llevan puntos: ver ID_IMAGEN).

const rutaMiniatura = (pizarraId: string) => `${pizarraId}/_miniatura.png`;

export async function subirMiniatura(pizarraId: string, bytes: ArrayBuffer): Promise<void> {
  if (!esIdPizarra(pizarraId)) throw new Error("Identificador no válido");
  const { error } = await archivos().upload(rutaMiniatura(pizarraId), bytes, {
    contentType: "image/png",
    upsert: true, // la miniatura se rehace: se sustituye
  });
  if (error) throw new Error(`No se pudo subir la miniatura: ${error.message}`);
}

export async function leerMiniatura(pizarraId: string): Promise<Blob | null> {
  if (!esIdPizarra(pizarraId)) return null;
  const { data, error } = await archivos().download(rutaMiniatura(pizarraId));
  if (error) return null; // sin miniatura todavía: la tarjeta pinta un hueco
  return data;
}

/** Una pizarra que se queda vacía no debe seguir enseñando su dibujo viejo. */
export async function borrarMiniatura(pizarraId: string): Promise<void> {
  if (!esIdPizarra(pizarraId)) throw new Error("Identificador no válido");
  const { error } = await archivos().remove([rutaMiniatura(pizarraId)]);
  if (error) throw new Error(`No se pudo borrar la miniatura: ${error.message}`);
}

// ── Adjuntos: vídeos, audios y documentos ───────────────────────────────────
// <id>/adjunto-<uuid>.<ext>, SUELTOS en la carpeta de la pizarra (no en una
// subcarpeta: `eliminarPizarraParaSiempre` no entraría). Qué se admite y cómo se
// llaman: lib/adjuntos.ts.
//
// Se suben por TROZOS de 6 MB con la subida «resumable» de Supabase (protocolo
// TUS). De una vez, un vídeo que tardara más de 5 minutos en subir lo cortaría
// Node (`requestTimeout`, que Next no cambia) y pasaría entero por la memoria.
// El `upload()` de supabase-js no hace trozos ni pide RANGOS al leer (sus
// opciones pisan las cabeceras de la clave): por eso aquí se llama a la API de
// Storage con `fetch`, con la misma clave y siempre por el guardia `espacio()`.

const TUS = "1.0.0";

const urlStorage = (camino: string) => `${env.supabaseUrl().replace(/\/+$/, "")}/storage/v1/${camino}`;

function clave(): Record<string, string> {
  const secreto = env.supabaseClaveServidor();
  return { authorization: `Bearer ${secreto}`, apikey: secreto };
}

function rutaAdjunto(pizarraId: string, archivo: string): string {
  if (!esIdPizarra(pizarraId) || !esArchivoAdjunto(archivo)) throw new Error("Identificador no válido");
  return `${pizarraId}/${archivo}`;
}

/**
 * Las subidas a medias: la dirección que da Supabase para cada una NO sale del
 * servidor (el navegador nunca habla con Supabase). En memoria: si el servidor
 * se reinicia, la subida vuelve a empezar desde el navegador. En `globalThis`
 * para que en `npm run dev` sobreviva a que Next recargue este módulo.
 */
type Subida = { direccion: string; bytes: number; hecho: number; creada: number };
const DURA_MS = 23 * 60 * 60 * 1000; // Supabase las guarda 24 h
const almacen = globalThis as typeof globalThis & { __pizarraSubidas?: Map<string, Subida> };
const subidas = (almacen.__pizarraSubidas ??= new Map<string, Subida>());

/** Lo que lleva un adjunto ya subido, o `null` si no está. */
async function tamanoAdjunto(pizarraId: string, archivo: string): Promise<number | null> {
  const { data, error } = await archivos().list(pizarraId, { search: archivo, limit: 5 });
  if (error) throw new Error(`No se pudo mirar el adjunto: ${error.message}`);
  const objeto = data?.find((o) => o.name === archivo);
  return objeto ? Number(objeto.metadata?.size ?? 0) : null;
}

/** Por dónde va una subida según Supabase, o `null` si ya no existe. */
async function progresoEnSupabase(direccion: string): Promise<number | null> {
  const r = await fetch(direccion, { method: "HEAD", headers: { ...clave(), "tus-resumable": TUS }, cache: "no-store" });
  if (!r.ok) return null;
  const hecho = Number(r.headers.get("upload-offset"));
  return Number.isFinite(hecho) ? hecho : null;
}

export type InicioSubida = { tipo: "lista"; hecho: number } | { tipo: "ya-subido" };

/**
 * Empieza (o retoma) la subida de un adjunto de `bytes` de tamaño. Si ya estaba
 * subido entero (un reintento después de acabar), cuenta como hecho.
 */
export async function iniciarSubidaAdjunto(pizarraId: string, archivo: string, bytes: number): Promise<InicioSubida> {
  const camino = rutaAdjunto(pizarraId, archivo);
  const formato = formatoDe(archivo);
  if (!formato || !Number.isSafeInteger(bytes) || bytes <= 0 || bytes > LIMITE_BYTES) {
    throw new Error("Adjunto no válido");
  }
  const ahora = Date.now();
  for (const [k, s] of subidas) if (ahora - s.creada > DURA_MS) subidas.delete(k);

  const previa = subidas.get(camino);
  if (previa && previa.bytes === bytes) {
    const hecho = await progresoEnSupabase(previa.direccion);
    if (hecho !== null) {
      previa.hecho = hecho;
      return { tipo: "lista", hecho };
    }
    subidas.delete(camino);
  }
  if ((await tamanoAdjunto(pizarraId, archivo)) === bytes) return { tipo: "ya-subido" };

  const metadatos: Record<string, string> = {
    bucketName: espacio(ESPACIO_ARCHIVOS),
    objectName: camino,
    contentType: formato.mime,
    cacheControl: "31536000",
  };
  const r = await fetch(urlStorage("upload/resumable"), {
    method: "POST",
    headers: {
      ...clave(),
      "tus-resumable": TUS,
      "upload-length": String(bytes),
      "upload-metadata": Object.entries(metadatos)
        .map(([k, v]) => `${k} ${Buffer.from(v).toString("base64")}`)
        .join(","),
    },
    cache: "no-store",
  });
  const donde = r.headers.get("location");
  if (!r.ok || !donde) {
    throw new Error(`No se pudo empezar la subida: ${r.status} ${(await r.text()).slice(0, 200)}`);
  }
  subidas.set(camino, { direccion: new URL(donde, urlStorage("upload/resumable")).toString(), bytes, hecho: 0, creada: ahora });
  return { tipo: "lista", hecho: 0 };
}

export type ResultadoTrozo =
  | { tipo: "ok"; hecho: number; completo: boolean }
  | { tipo: "fuera-de-sitio"; hecho: number }
  | { tipo: "sin-subida" };

/**
 * Sube UN trozo, empezando en el byte `desde`. Tiene que medir 6 MB justos,
 * salvo el último. Si el navegador y Supabase no están de acuerdo en por dónde
 * va, se contesta por dónde va de verdad y el navegador sigue desde ahí.
 */
export async function subirTrozoAdjunto(
  pizarraId: string,
  archivo: string,
  desde: number,
  trozo: ArrayBuffer,
): Promise<ResultadoTrozo> {
  const camino = rutaAdjunto(pizarraId, archivo);
  const s = subidas.get(camino);
  if (!s) return { tipo: "sin-subida" };
  const largo = trozo.byteLength;
  const ultimo = desde + largo === s.bytes;
  if (!Number.isSafeInteger(desde) || largo === 0 || desde + largo > s.bytes || (!ultimo && largo !== TROZO_BYTES)) {
    throw new Error("Trozo no válido");
  }
  if (desde !== s.hecho) return { tipo: "fuera-de-sitio", hecho: s.hecho };

  const r = await fetch(s.direccion, {
    method: "PATCH",
    headers: {
      ...clave(),
      "tus-resumable": TUS,
      "upload-offset": String(desde),
      "content-type": "application/offset+octet-stream",
    },
    body: trozo,
    cache: "no-store",
  });
  if (r.status === 409) {
    const hecho = await progresoEnSupabase(s.direccion);
    if (hecho === null) {
      subidas.delete(camino);
      return { tipo: "sin-subida" };
    }
    s.hecho = hecho;
    return { tipo: "fuera-de-sitio", hecho };
  }
  if (r.status === 404 || r.status === 410) {
    subidas.delete(camino);
    return { tipo: "sin-subida" };
  }
  if (!r.ok) throw new Error(`No se pudo subir el trozo: ${r.status} ${(await r.text()).slice(0, 200)}`);
  const hecho = Number(r.headers.get("upload-offset"));
  s.hecho = Number.isFinite(hecho) ? hecho : desde + largo;
  const completo = s.hecho >= s.bytes;
  if (completo) subidas.delete(camino);
  return { tipo: "ok", hecho: s.hecho, completo };
}

/**
 * Un adjunto, o SOLO el trozo que pide `rango` (`bytes=…`: el reproductor de
 * vídeo salta así a la mitad sin bajar lo de antes). Devuelve la respuesta de
 * Supabase tal cual, para pasar su cuerpo sin cargarlo en memoria, o `null` si
 * no está. `senal`: si el navegador abandona la petición (al saltar), se corta
 * también la de Supabase; si no, seguiría bajando cientos de MB para nadie.
 */
export async function leerAdjunto(
  pizarraId: string,
  archivo: string,
  rango: string | null,
  senal: AbortSignal,
): Promise<Response | null> {
  const camino = rutaAdjunto(pizarraId, archivo);
  const r = await fetch(urlStorage(`object/authenticated/${espacio(ESPACIO_ARCHIVOS)}/${camino}`), {
    headers: { ...clave(), "accept-encoding": "identity", ...(rango ? { range: rango } : {}) },
    signal: senal,
    cache: "no-store",
  });
  if (r.ok || r.status === 416) return r;
  await r.body?.cancel();
  if (r.status === 400 || r.status === 404) return null; // Supabase dice 400 «Object not found»
  throw new Error(`No se pudo leer el adjunto: ${r.status}`);
}
