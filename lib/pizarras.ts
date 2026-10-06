import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { esArchivoAdjunto, formatoDe, LIMITE_BYTES, TROZO_BYTES } from "./adjuntos";
import { comoNotas, mismosApuntes, revDe, type Notas } from "./apuntes";
import {
  cambiarConReintentos,
  comoDatos as comoDatosColores,
  esLista,
  type AlmacenColores,
  type FilaColores,
  type Lista,
  type Op as OpColores,
  type Salida as SalidaColores,
} from "./colores";
import { motivoNoPuedeColgar } from "./carpetas";
import { adjuntosDe, hayQueRenumerar, imagenesDe, ordenAlMover, ordenarPaginas, ordenEntre, tituloLimpio, uuidDe } from "./paginas";
import { env } from "./env";
import { sinCaracteresNulos } from "./limpiar";
import type {
  Carpeta,
  Documento,
  Filtro,
  Pagina,
  PaginaResumen,
  PizarraConPaginas,
  PizarraResumen,
  Vista,
} from "./tipos-pizarra";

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

const TABLAS = {
  pizarras: "wb_pizarras",
  carpetas: "wb_carpetas",
  paginas: "wb_paginas",
  estilos: "wb_estilos",
  colores: "wb_colores",
} as const;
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

export type { Carpeta, Filtro, Pagina, PaginaResumen, PizarraConPaginas, PizarraResumen } from "./tipos-pizarra";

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

/**
 * Lo que la página /p/<id> pinta en el servidor: el nombre (título de la
 * pestaña) y sus «Apuntes» (Plan 10). Los dibujos los pide el navegador
 * (`obtenerPizarraConPaginas`), sin caché. `null` si no existe o está en la
 * papelera.
 */
export async function obtenerNombrePizarra(
  id: string,
): Promise<{ id: string; nombre: string; notas: Notas | null } | null> {
  if (!esIdPizarra(id)) return null;
  const { data, error } = await db("pizarras")
    .select("id, nombre, notas")
    .eq("id", id)
    .is("borrada_en", null)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer la pizarra: ${error.message}`);
  return data ? { id: data.id, nombre: data.nombre, notas: comoNotas(data.notas) } : null;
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
  documento = sinCaracteresNulos(documento); // AU-12: la base de datos no lo admite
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

const COLUMNAS_CARPETA = "id, nombre, padre_id";

type FilaCarpeta = { id: string; nombre: string; padre_id: string | null };

const aCarpeta = (f: FilaCarpeta): Carpeta => ({ id: f.id, nombre: f.nombre, padreId: f.padre_id });

/** Todas las carpetas vivas (de todos los niveles), por nombre. El árbol lo arma lib/carpetas.ts. */
export async function listarCarpetas(): Promise<Carpeta[]> {
  const { data, error } = await db("carpetas").select(COLUMNAS_CARPETA).is("borrada_en", null).order("nombre");
  if (error) throw new Error(`No se pudieron listar las carpetas: ${error.message}`);
  return (data as FilaCarpeta[]).map(aCarpeta);
}

export async function obtenerCarpeta(id: string): Promise<Carpeta | null> {
  if (!esIdPizarra(id)) return null;
  const { data, error } = await db("carpetas").select(COLUMNAS_CARPETA).eq("id", id).is("borrada_en", null).maybeSingle();
  if (error) throw new Error(`No se pudo leer la carpeta: ${error.message}`);
  return data ? aCarpeta(data as FilaCarpeta) : null;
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

/** Los «Apuntes» de una pizarra viva, tal cual están AHORA (`null` si no existe o está en la papelera). */
export async function leerNotas(id: string): Promise<{ notas: Notas | null } | null> {
  if (!esIdPizarra(id)) return null;
  const { data, error } = await db("pizarras").select("notas").eq("id", id).is("borrada_en", null).maybeSingle();
  if (error) throw new Error(`No se pudieron leer los apuntes: ${error.message}`);
  return data ? { notas: comoNotas(data.notas) } : null;
}

export type ResultadoNotas =
  | { tipo: "hecho"; rev: number }
  | { tipo: "papelera" }
  | { tipo: "conflicto"; notas: Notas | null };

/**
 * Guarda los «Apuntes» de una pizarra (Plan 10): SOLO la columna `notas`, sin
 * tocar el dibujo, su versión ni `actualizada_en` (apuntar no es dibujar: no
 * mueve «Recientes», como renombrar).
 *
 * CON VERSIÓN (2026-09-29, auditoría 3, AU-27): antes ganaba lo último guardado,
 * y una pestaña con los apuntes viejos (al volver con «Atrás») pisaba los buenos
 * con la primera tecla. Ahora se escribe SOLO si lo guardado sigue siendo la
 * versión `base` sobre la que se escribió (una sola orden a la base de datos:
 * dos a la vez no pueden ganar las dos). Si no, «conflicto» con lo que hay,
 * salvo que ya diga lo mismo (el último envío al cerrar y la página nueva
 * mandan lo mismo: «esto ya lo tengo», como el dibujo).
 */
export async function guardarNotas(id: string, notas: Notas, base: number): Promise<ResultadoNotas> {
  if (!esIdPizarra(id)) return { tipo: "papelera" };
  const limpias = sinCaracteresNulos(notas); // AU-12: la base de datos no lo admite
  const nuevas: Notas = { ...limpias, rev: base + 1 };
  let consulta = db("pizarras").update({ notas: nuevas }).eq("id", id).is("borrada_en", null);
  consulta = base === 0 ? consulta.is("notas->>rev", null) : consulta.eq("notas->>rev", String(base));
  const { data, error } = await consulta.select("id");
  if (error) throw new Error(`No se pudieron guardar los apuntes: ${error.message}`);
  if (data.length === 1) return { tipo: "hecho", rev: base + 1 };
  const ahora = await leerNotas(id);
  if (!ahora) return { tipo: "papelera" };
  if (mismosApuntes(ahora.notas, limpias)) return { tipo: "hecho", rev: revDe(ahora.notas) };
  return { tipo: "conflicto", notas: ahora.notas };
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

/**
 * Una carpeta nueva, dentro de otra si se da `padreId` (Plan 28). El tope de niveles y
 * que el padre exista se comprueban aquí: la base de datos solo impide «dentro de sí misma».
 */
export async function crearCarpeta(nombre: string, padreId: string | null = null): Promise<string> {
  if (padreId !== null) {
    if (!esIdPizarra(padreId)) throw new Error("Carpeta no válida");
    const motivo = motivoNoPuedeColgar(await listarCarpetas(), null, padreId);
    if (motivo) throw new Error(`No se pudo crear la carpeta: ${motivo}`);
  }
  const { data, error } = await db("carpetas").insert({ nombre, padre_id: padreId }).select("id").single();
  if (error) throw new Error(`No se pudo crear la carpeta: ${error.message}`);
  return data.id;
}

export const renombrarCarpeta = (id: string, nombre: string) =>
  cambiarUna("carpetas", id, { nombre, actualizada_en: new Date().toISOString() }, "No se pudo renombrar la carpeta");

/**
 * Cuelga una carpeta de otra (`padreId`) o la sube a la raíz (`null`), con todo lo que
 * cuelga de ella. Nunca dentro de sí misma ni de una hija suya (un ciclo) ni pasando
 * del tope de niveles: lo mira `motivoNoPuedeColgar` sobre lo que hay AHORA. Sin
 * disparadores en la base de datos (Golden Rule #7) nada más lo impide: dos pestañas
 * moviendo carpetas a la vez podrían, en teoría, cruzarse; con un solo usuario no pasa.
 */
export async function moverCarpeta(id: string, padreId: string | null): Promise<void> {
  if (!esIdPizarra(id) || (padreId !== null && !esIdPizarra(padreId))) throw new Error("Carpeta no válida");
  const carpetas = await listarCarpetas();
  if (!carpetas.some((c) => c.id === id)) throw new Error("No se pudo mover la carpeta: no existe");
  const motivo = motivoNoPuedeColgar(carpetas, id, padreId);
  if (motivo) throw new Error(`No se pudo mover la carpeta: ${motivo}`);
  await cambiarUna("carpetas", id, { padre_id: padreId, actualizada_en: new Date().toISOString() }, "No se pudo mover la carpeta");
}

/**
 * Borra una carpeta Y TODAS SUS SUBCARPETAS (`padre_id … on delete cascade`, Plan 28).
 * Las pizarras NO se borran: la base de datos las deja sin carpeta
 * (`wb_pizarras.carpeta_id … on delete set null`) y siguen en Inicio. Una carpeta es una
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

/**
 * Copia en `destino` el adjunto de OTRA pizarra (2026-09-29, auditoría 3,
 * AU-60): una ficha pegada desde otra pizarra apuntaba al archivo de la de
 * origen y, al eliminar aquella para siempre, dejaba de abrirse. Ahora se copia
 * (como ya hacía «copiar la página» a otra pizarra). Si ya estaba, cuenta como hecho.
 */
export async function copiarAdjuntoDe(origen: string, archivo: string, destino: string): Promise<"hecho" | "no-existe"> {
  const { error } = await archivos().copy(rutaAdjunto(origen, archivo), rutaAdjunto(destino, archivo));
  if (!error || /exists|already/i.test(error.message)) return "hecho";
  if (/not found|does not exist/i.test(error.message)) return "no-existe";
  throw new Error(`No se pudo copiar el adjunto: ${error.message}`);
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

// ── Páginas (2026-09-28, como Canva) ────────────────────────────────────────
// Cada pizarra tiene sus páginas en `wb_paginas` (migración 0004): su dibujo,
// su vista, su título, su candado y su versión. Lo puro (el orden, los ids
// repetibles, qué archivos usa una página) está en lib/paginas.ts.
//
// EL ESPEJO. La PRIMERA página se copia también en `wb_pizarras` (documento,
// vista y versión + 1), y se apunta qué página y qué versiones se copiaron
// (`pagina_espejo`, `version_espejo`, `version_pagina_espejo`). Así:
//   · el código de antes, las pestañas viejas y la miniatura del panel ven
//     siempre la página 1 al día;
//   · si `wb_pizarras` cambia por otro lado (su versión ya no es la del
//     espejo), al abrir se pone al día la página 1 (si no cambió desde el
//     último espejo) o lo de fuera entra como una página «Recuperada». Nunca
//     se pisa nada.
// Sin transacciones (sin funciones en la base de datos, Golden Rule #7): cada
// operación es UNA escritura en la página, y el espejo se RECALCULA (se puede
// repetir sin daño) al guardar la primera página, al cambiar cuál es la
// primera y al abrir. Los cambios en filas compartidas van con su versión
// («solo si sigue en la N»).

const COLUMNAS_PAGINA = "id, orden, titulo, bloqueada, version";
const DOCUMENTO_VACIO: Documento = { type: "excalidraw", version: 2, elements: [], appState: {} };

type FilaPagina = {
  id: string;
  orden: number | string;
  titulo: string;
  bloqueada: boolean;
  version: number | string;
  documento?: unknown;
  vista?: unknown;
};

const aResumenPagina = (f: FilaPagina): PaginaResumen => ({
  id: f.id,
  orden: Number(f.orden),
  titulo: f.titulo,
  bloqueada: f.bloqueada,
  version: Number(f.version),
});

const aPagina = (f: FilaPagina): Pagina => ({
  ...aResumenPagina(f),
  documento: (f.documento ?? DOCUMENTO_VACIO) as Documento,
  vista: (f.vista ?? null) as Vista | null,
});

/** Lo que se contesta cuando la pizarra está en la papelera (o ya no existe). */
export type SinPizarra = { tipo: "papelera" };
/** Lo que se contesta cuando la PÁGINA ya no está (se borró en otra pestaña). */
export type SinPagina = { tipo: "pagina-borrada" };

/** ¿La pizarra existe y está viva? */
async function pizarraViva(id: string): Promise<boolean> {
  if (!esIdPizarra(id)) return false;
  return pizarraActiva(id);
}

/** Las páginas vivas de una pizarra, en orden y sin su dibujo. */
export async function listarPaginas(pizarraId: string): Promise<PaginaResumen[]> {
  if (!esIdPizarra(pizarraId)) return [];
  const { data, error } = await db("paginas")
    .select(COLUMNAS_PAGINA)
    .eq("pizarra_id", pizarraId)
    .is("borrada_en", null);
  if (error) throw new Error(`No se pudieron leer las páginas: ${error.message}`);
  return ordenarPaginas((data as FilaPagina[]).map(aResumenPagina));
}

/** El dibujo, la vista y la versión de una página viva, o `null`. */
async function leerDibujoPagina(
  pizarraId: string,
  paginaId: string,
): Promise<{ documento: Documento; vista: Vista | null; version: number } | null> {
  const { data, error } = await db("paginas")
    .select("documento, vista, version")
    .eq("id", paginaId)
    .eq("pizarra_id", pizarraId)
    .is("borrada_en", null)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer la página: ${error.message}`);
  if (!data) return null;
  return { documento: data.documento as Documento, vista: data.vista as Vista | null, version: Number(data.version) };
}

/** Una página viva entera (para pegarla o para ponerse al día), o `null`. */
export async function obtenerPagina(pizarraId: string, paginaId: string): Promise<Pagina | null> {
  if (!esIdPizarra(pizarraId) || !esIdPizarra(paginaId)) return null;
  const { data, error } = await db("paginas")
    .select(`${COLUMNAS_PAGINA}, documento, vista`)
    .eq("id", paginaId)
    .eq("pizarra_id", pizarraId)
    .is("borrada_en", null)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer la página: ${error.message}`);
  return data ? aPagina(data as FilaPagina) : null;
}

/** Guarda el dibujo SOLO si la página sigue en `versionBase`. La versión nueva o `null`. */
async function escribirPaginaSiVersion(
  pizarraId: string,
  paginaId: string,
  versionBase: number,
  documento: Documento,
  vista: Vista | null,
): Promise<number | null> {
  const { data, error } = await db("paginas")
    .update({ documento, vista, version: versionBase + 1, actualizada_en: new Date().toISOString() })
    .eq("id", paginaId)
    .eq("pizarra_id", pizarraId)
    .eq("version", versionBase)
    .is("borrada_en", null)
    .select("version");
  if (error) throw new Error(`No se pudo guardar la página: ${error.message}`);
  return data.length === 1 ? Number(data[0].version) : null;
}

/** Mete una página nueva. Si su id ya existe (dos a la vez), no pasa nada: ya estaba. */
async function insertarPagina(fila: Record<string, unknown>): Promise<boolean> {
  const { error } = await db("paginas").insert(fila);
  if (!error) return true;
  if (error.code === "23505") return false; // ese id ya existe: la otra apertura se adelantó
  throw new Error(`No se pudo crear la página: ${error.message}`);
}

/** Cambia la fila de la pizarra SOLO si sigue en `versionBase` (y viva). */
async function cambiarPizarraSiVersion(
  pizarraId: string,
  versionBase: number,
  cambios: Record<string, unknown>,
): Promise<boolean> {
  const { data, error } = await db("pizarras")
    .update(cambios)
    .eq("id", pizarraId)
    .eq("version", versionBase)
    .is("borrada_en", null)
    .select("id");
  if (error) throw new Error(`No se pudo actualizar la pizarra: ${error.message}`);
  return data.length === 1;
}

/** «Editada hoy» y «Recientes»: una página que no es la primera cambió de dibujo. */
async function tocarPizarra(pizarraId: string): Promise<void> {
  const { error } = await db("pizarras")
    .update({ actualizada_en: new Date().toISOString() })
    .eq("id", pizarraId)
    .is("borrada_en", null);
  if (error) throw new Error(`No se pudo actualizar la pizarra: ${error.message}`);
}

/** Si se borraron TODAS las páginas a la vez (dos pestañas), vuelve la última borrada. */
async function recuperarUltimaBorrada(pizarraId: string): Promise<boolean> {
  const { data, error } = await db("paginas")
    .select("id")
    .eq("pizarra_id", pizarraId)
    .not("borrada_en", "is", null)
    .order("borrada_en", { ascending: false })
    .limit(1);
  if (error) throw new Error(`No se pudieron leer las páginas borradas: ${error.message}`);
  if (!data.length) return false;
  const { error: errorVolver } = await db("paginas").update({ borrada_en: null }).eq("id", data[0].id);
  if (errorVolver) throw new Error(`No se pudo recuperar la página: ${errorVolver.message}`);
  return true;
}

/** Vuelve a numerar el orden (0, 1, 2…) cuando dos se han quedado sin hueco entre ellas. */
async function renumerar(pizarraId: string, paginas: readonly PaginaResumen[]): Promise<PaginaResumen[]> {
  for (let i = 0; i < paginas.length; i++) {
    if (paginas[i].orden === i) continue;
    const { error } = await db("paginas").update({ orden: i }).eq("id", paginas[i].id).eq("pizarra_id", pizarraId);
    if (error) throw new Error(`No se pudo ordenar las páginas: ${error.message}`);
  }
  return listarPaginas(pizarraId);
}

type FilaEspejo = {
  documento: unknown;
  vista: unknown;
  version: number | string;
  pagina_espejo: string | null;
  version_espejo: number | string | null;
  version_pagina_espejo: number | string | null;
};

/**
 * Pone al día el ESPEJO (ver arriba) y, antes, lo que haga falta: crea la
 * página 1 de una pizarra de antes y recoge lo que otro escribió en la
 * pizarra. Se puede repetir sin daño; si otra petición se cruza, da otra
 * vuelta. `escrita`: la página que se acaba de guardar (así no se relee).
 */
async function sincronizarEspejo(
  pizarraId: string,
  escrita?: { id: string; version: number; documento: Documento; vista: Vista | null },
): Promise<void> {
  for (let vuelta = 0; vuelta < 4; vuelta++) {
    const { data: t, error } = await db("pizarras")
      .select("documento, vista, version, pagina_espejo, version_espejo, version_pagina_espejo")
      .eq("id", pizarraId)
      .is("borrada_en", null)
      .maybeSingle();
    if (error) throw new Error(`No se pudo leer la pizarra: ${error.message}`);
    if (!t) return; // en la papelera o ya no existe: nada que copiar
    const tablero = t as FilaEspejo;
    const version = Number(tablero.version);
    let paginas = await listarPaginas(pizarraId);

    if (paginas.length === 0) {
      // ¿Se borraron todas a la vez en dos pestañas? Vuelve la última borrada.
      if (await recuperarUltimaBorrada(pizarraId)) continue;
      // Una pizarra de antes: su página 1 ES la pizarra (mismo id, misma
      // versión: la copia del navegador de antes le sigue valiendo).
      await insertarPagina({
        id: pizarraId,
        pizarra_id: pizarraId,
        orden: 0,
        documento: tablero.documento,
        vista: tablero.vista,
        version,
      });
      await cambiarPizarraSiVersion(pizarraId, version, {
        pagina_espejo: pizarraId,
        version_espejo: version,
        version_pagina_espejo: version,
      });
      continue; // otra vuelta: comprueba que quedó al día (o que otra apertura se adelantó)
    }

    const ajena = tablero.version_espejo === null || Number(tablero.version_espejo) !== version;
    if (ajena) {
      // Alguien escribió en la pizarra desde el último espejo (el código de
      // antes, una pestaña vieja): se recoge sin pisar nada. Solo se «pone al
      // día» la MISMA página de la que salió el espejo, y solo si no ha cambiado
      // desde entonces; si esa página ya no está (se eliminó), lo de fuera entra
      // como página nueva: nunca encima de otra.
      const espejo = paginas.find((p) => p.id === tablero.pagina_espejo);
      const referencia = espejo ?? paginas[0];
      const suya = await leerDibujoPagina(pizarraId, referencia.id);
      if (!suya) continue; // se eliminó justo ahora: otra vuelta
      if (!mismoDibujo(suya.documento, tablero.documento as Documento)) {
        const intacta =
          !!espejo &&
          tablero.version_pagina_espejo !== null &&
          Number(tablero.version_pagina_espejo) === suya.version;
        if (intacta) {
          // La página no ha cambiado desde el último espejo: se pone al día.
          const hecho = await escribirPaginaSiVersion(
            pizarraId,
            referencia.id,
            suya.version,
            tablero.documento as Documento,
            (tablero.vista as Vista | null) ?? suya.vista,
          );
          if (hecho === null) continue; // alguien la guardó a la vez: otra vuelta
        } else {
          // Cambiaron las dos: lo de fuera entra como página nueva, al final.
          await insertarPagina({
            id: uuidDe(`${pizarraId}:${version}`),
            pizarra_id: pizarraId,
            orden: paginas[paginas.length - 1].orden + 1,
            titulo: "Recuperada",
            documento: tablero.documento,
            vista: tablero.vista,
            version: 0,
          });
        }
        paginas = await listarPaginas(pizarraId);
      }
    } else if (
      tablero.pagina_espejo === paginas[0].id &&
      tablero.version_pagina_espejo !== null &&
      Number(tablero.version_pagina_espejo) === paginas[0].version
    ) {
      return; // al día
    }

    // Copiar la primera página en la pizarra.
    const primera = paginas[0];
    const dibujo =
      escrita && escrita.id === primera.id && escrita.version === primera.version
        ? escrita
        : await leerDibujoPagina(pizarraId, primera.id);
    if (!dibujo) continue;
    const siguiente = version + 1;
    const copiado = await cambiarPizarraSiVersion(pizarraId, version, {
      documento: dibujo.documento,
      vista: dibujo.vista,
      version: siguiente,
      version_espejo: siguiente,
      pagina_espejo: primera.id,
      version_pagina_espejo: dibujo.version,
      actualizada_en: new Date().toISOString(),
    });
    if (copiado) return;
  }
  // Solo se llega aquí si otras peticiones se cruzan una y otra vez: el
  // espejo se vuelve a poner al día en el próximo guardado o apertura.
  console.warn(`[páginas] el espejo de ${pizarraId} se deja para la próxima vez`);
}

/**
 * AU-32 (2026-09-29): el espejo copia la página 1 ENTERA en `wb_pizarras`; con
 * una pizarra grande (1,2 MB) era escribirla DOS veces en cada guardado. Solo
 * lo necesita el código de antes de las páginas, así que se pone al día como
 * mucho cada 30 s por pizarra (y siempre al abrirla: `obtenerPizarraConPaginas`).
 * Entre medias, «Editada» se mueve igual (`tocarPizarra`).
 */
const ESPEJO_CADA_MS = 30_000;
const gEspejo = globalThis as typeof globalThis & { __pizarraEspejo?: Map<string, number> };
function tocaEspejo(pizarraId: string): boolean {
  const ultimos = (gEspejo.__pizarraEspejo ??= new Map());
  const ahora = Date.now();
  if (ahora - (ultimos.get(pizarraId) ?? 0) < ESPEJO_CADA_MS) return false;
  ultimos.set(pizarraId, ahora);
  return true;
}

/**
 * Abre una pizarra con TODAS sus páginas (con su dibujo), ya al día: su
 * página 1 creada si es de antes y lo escrito por fuera recogido (el espejo).
 * `null` si no existe o está en la papelera.
 */
export async function obtenerPizarraConPaginas(id: string): Promise<PizarraConPaginas | null> {
  if (!esIdPizarra(id)) return null;
  const { data: fila, error } = await db("pizarras")
    .select("id, nombre")
    .eq("id", id)
    .is("borrada_en", null)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer la pizarra: ${error.message}`);
  if (!fila) return null;
  await sincronizarEspejo(id);
  const { data, error: errorPaginas } = await db("paginas")
    .select(`${COLUMNAS_PAGINA}, documento, vista`)
    .eq("pizarra_id", id)
    .is("borrada_en", null);
  if (errorPaginas) throw new Error(`No se pudieron leer las páginas: ${errorPaginas.message}`);
  const paginas = ordenarPaginas((data as FilaPagina[]).map(aPagina));
  return { id: fila.id, nombre: fila.nombre, paginas };
}

export type ResultadoGuardarPagina =
  | { tipo: "guardado"; version: number; paginas: PaginaResumen[]; esPrimera: boolean }
  | { tipo: "conflicto"; versionActual: number }
  | SinPagina
  | SinPizarra;

/**
 * Guarda el dibujo de una página SOLO si nadie la guardó desde `versionBase`
 * (como `guardarPizarra`, con el mismo «ya lo tengo» para la carrera del
 * cierre). Si es la primera, pone al día el espejo; si no, solo «Editada».
 */
export async function guardarPagina(
  pizarraId: string,
  paginaId: string,
  versionBase: number,
  documento: Documento,
  vista: Vista | null,
): Promise<ResultadoGuardarPagina> {
  if (!esIdPizarra(paginaId)) return { tipo: "pagina-borrada" };
  documento = sinCaracteresNulos(documento); // AU-12: la base de datos no lo admite
  // Primero, que no esté en la papelera; DESPUÉS, escribir. (El 2026-09-29 se
  // probó hacer las dos a la vez, para ahorrar un viaje: escribía también en la
  // papelera y, al restaurarla, la pestaña chocaba consigo misma con un falso
  // «Cambiada en otra pestaña». Medido; ver docs/auto-blindaje.md.)
  if (!(await pizarraViva(pizarraId))) return { tipo: "papelera" };
  let version = await escribirPaginaSiVersion(pizarraId, paginaId, versionBase, documento, vista);
  let yaEstaba = false;
  if (version === null) {
    const { data: actual, error } = await db("paginas")
      .select("version, documento, vista, borrada_en")
      .eq("id", paginaId)
      .eq("pizarra_id", pizarraId)
      .maybeSingle();
    if (error) throw new Error(`No se pudo comprobar la página: ${error.message}`);
    if (!actual || actual.borrada_en) return { tipo: "pagina-borrada" };
    const versionActual = Number(actual.version);
    if (!mismoDibujo(actual.documento as Documento, documento)) return { tipo: "conflicto", versionActual };
    // Ya estaba este mismo dibujo (el último intento al cerrar, o una respuesta
    // que se perdió por la red): no hay nada que pisar.
    version = versionActual;
    yaEstaba = true;
    if (!mismaVista(actual.vista as Vista | null, vista)) await guardarVistaPagina(pizarraId, paginaId, vista);
  }

  // El dibujo YA está guardado: lo de después (el espejo, «Editada», la lista)
  // no puede convertir eso en un error. Si falla, se contesta «guardado» igual
  // (el espejo se pone al día en el próximo guardado o apertura) y sin lista:
  // si no, el navegador reintentaría con la versión vieja y daría un falso 409.
  let paginas: PaginaResumen[] = [];
  let esPrimera = false;
  try {
    paginas = await listarPaginas(pizarraId);
    esPrimera = paginas[0]?.id === paginaId;
    if (esPrimera && tocaEspejo(pizarraId)) {
      await sincronizarEspejo(pizarraId, { id: paginaId, version, documento, vista });
      // el espejo pudo recoger algo de fuera (una página «Recuperada»): la lista, después
      paginas = await listarPaginas(pizarraId);
    } else if (!yaEstaba) await tocarPizarra(pizarraId);
  } catch (error) {
    console.warn(`[páginas] guardada la ${paginaId} (versión ${version}), pero falló lo de después`, error);
    paginas = [];
  }
  return { tipo: "guardado", version, paginas, esPrimera };
}

/**
 * Guarda SOLO dónde se dejó la vista (zoom y sitio), sin subir la versión:
 * moverse en una pestaña no da «Cambiada en otra pestaña» en la otra.
 */
export async function guardarVistaPagina(
  pizarraId: string,
  paginaId: string,
  vista: Vista | null,
): Promise<{ tipo: "guardado" } | SinPagina | SinPizarra> {
  if (!esIdPizarra(paginaId)) return { tipo: "pagina-borrada" };
  if (!(await pizarraViva(pizarraId))) return { tipo: "papelera" };
  const { data, error } = await db("paginas")
    .update({ vista })
    .eq("id", paginaId)
    .eq("pizarra_id", pizarraId)
    .is("borrada_en", null)
    .select("id");
  if (error) throw new Error(`No se pudo guardar la vista: ${error.message}`);
  return data.length === 1 ? { tipo: "guardado" } : { tipo: "pagina-borrada" };
}

/**
 * Copia en `destino` los archivos que usa un documento de otra pizarra: sus
 * imágenes (`<origen>/<fileId>`) y sus adjuntos (vídeo, audio, documento, donde
 * estén), y hace que sus fichas apunten a `destino`. Así, si la de origen se
 * elimina para siempre, la página pegada no se rompe. Un archivo que no se
 * puede copiar se deja apuntando a donde estaba.
 */
async function copiarArchivosDe(origen: string, destino: string, documento: Documento): Promise<Documento> {
  const copiar = async (desde: string, hasta: string) => {
    const { error } = await archivos().copy(desde, hasta);
    if (!error || /exists|already/i.test(error.message)) return true;
    if (/not found|does not exist/i.test(error.message)) return false;
    throw new Error(`No se pudo copiar un archivo: ${error.message}`);
  };
  for (const imagen of imagenesDe(documento)) {
    await copiar(ruta(origen, imagen), ruta(destino, imagen));
  }
  const copiados = new Set<string>();
  for (const { pizarra, archivo } of adjuntosDe(documento)) {
    if (pizarra === destino || !esIdPizarra(pizarra) || !esArchivoAdjunto(archivo)) continue;
    if (await copiar(`${pizarra}/${archivo}`, `${destino}/${archivo}`)) copiados.add(`${pizarra}/${archivo}`);
  }
  if (!copiados.size) return documento;
  return {
    ...documento,
    elements: documento.elements.map((e) => {
      const datos = (e as { customData?: { pizarraAdjunto?: { pizarra?: string; archivo?: string } } }).customData
        ?.pizarraAdjunto;
      if (!datos || !copiados.has(`${datos.pizarra}/${datos.archivo}`)) return e;
      const elemento = e as Record<string, unknown> & { customData: Record<string, unknown> };
      return {
        ...elemento,
        customData: { ...elemento.customData, pizarraAdjunto: { ...datos, pizarra: destino } },
      };
    }),
  };
}

export type NuevaPagina = {
  /** El id, si lo pone el navegador (repetir la petición no crea dos). */
  id?: string;
  /** Detrás de cuál va (si no, al final). */
  despuesDe?: string | null;
  titulo?: string;
  documento?: Documento;
  vista?: Vista | null;
  /** La pizarra de donde viene el dibujo (pegar desde otra): se copian sus archivos. */
  copiarDe?: string | null;
};

/** Una página nueva (vacía, duplicada o pegada), detrás de `despuesDe` o al final. */
export async function crearPagina(
  pizarraId: string,
  nueva: NuevaPagina,
): Promise<{ tipo: "creada"; pagina: Pagina; paginas: PaginaResumen[] } | SinPizarra> {
  if (!(await pizarraViva(pizarraId))) return { tipo: "papelera" };
  if (nueva.id !== undefined && !esIdPizarra(nueva.id)) throw new Error("Identificador no válido");
  let paginas = await listarPaginas(pizarraId);
  if (!paginas.length) {
    await sincronizarEspejo(pizarraId); // una pizarra de antes que aún no se abrió
    paginas = await listarPaginas(pizarraId);
  }
  const indice = nueva.despuesDe ? paginas.findIndex((p) => p.id === nueva.despuesDe) : -1;
  const tras = indice >= 0 ? indice : paginas.length - 1;
  const ordenTras = (lista: readonly PaginaResumen[]) =>
    ordenEntre(lista[tras]?.orden ?? null, lista[tras + 1]?.orden ?? null);
  let orden = ordenTras(paginas);
  if (hayQueRenumerar([...paginas.map((p) => p.orden), orden])) {
    paginas = await renumerar(pizarraId, paginas);
    orden = ordenTras(paginas);
  }
  let documento = sinCaracteresNulos(nueva.documento ?? DOCUMENTO_VACIO);
  if (nueva.copiarDe && nueva.copiarDe !== pizarraId) {
    if (!esIdPizarra(nueva.copiarDe)) throw new Error("Pizarra de origen no válida");
    documento = await copiarArchivosDe(nueva.copiarDe, pizarraId, documento);
  }
  const fila = {
    ...(nueva.id ? { id: nueva.id } : {}),
    pizarra_id: pizarraId,
    orden,
    titulo: tituloLimpio(nueva.titulo),
    documento,
    vista: nueva.vista ?? null,
    version: 0,
  };
  const { data, error } = await db("paginas").insert(fila).select(`${COLUMNAS_PAGINA}, documento, vista`).single();
  let pagina: Pagina;
  if (error) {
    if (error.code !== "23505" || !nueva.id) throw new Error(`No se pudo crear la página: ${error.message}`);
    // La misma petición llegó dos veces: se devuelve la que ya se creó.
    const ya = await obtenerPagina(pizarraId, nueva.id);
    if (!ya) throw new Error("Ese id de página ya se usa en otra pizarra");
    pagina = ya;
  } else {
    pagina = aPagina(data as FilaPagina);
  }
  paginas = await listarPaginas(pizarraId);
  if (paginas[0]?.id === pagina.id) {
    await sincronizarEspejo(pizarraId);
    paginas = await listarPaginas(pizarraId);
  }
  return { tipo: "creada", pagina, paginas };
}

export type CambioPagina = {
  titulo?: string;
  bloqueada?: boolean;
  /** Llevarla a esta posición (0 = la primera). */
  posicion?: number;
};

/** Título, candado o posición de una página. Devuelve las páginas al día. */
export async function cambiarPagina(
  pizarraId: string,
  paginaId: string,
  cambio: CambioPagina,
): Promise<{ tipo: "hecho"; paginas: PaginaResumen[] } | SinPagina | SinPizarra> {
  if (!esIdPizarra(paginaId)) return { tipo: "pagina-borrada" };
  if (!(await pizarraViva(pizarraId))) return { tipo: "papelera" };
  const campos: Record<string, unknown> = {};
  if (cambio.titulo !== undefined) campos.titulo = tituloLimpio(cambio.titulo);
  if (cambio.bloqueada !== undefined) campos.bloqueada = cambio.bloqueada;
  if (cambio.posicion !== undefined) {
    let paginas = await listarPaginas(pizarraId);
    if (!paginas.some((p) => p.id === paginaId)) return { tipo: "pagina-borrada" };
    let orden = ordenAlMover(paginas, paginaId, cambio.posicion);
    if (hayQueRenumerar([...paginas.filter((p) => p.id !== paginaId).map((p) => p.orden), orden])) {
      paginas = await renumerar(pizarraId, paginas);
      orden = ordenAlMover(paginas, paginaId, cambio.posicion);
    }
    campos.orden = orden;
  }
  if (Object.keys(campos).length) {
    const { data, error } = await db("paginas")
      .update(campos)
      .eq("id", paginaId)
      .eq("pizarra_id", pizarraId)
      .is("borrada_en", null)
      .select("id");
    if (error) throw new Error(`No se pudo cambiar la página: ${error.message}`);
    if (data.length !== 1) return { tipo: "pagina-borrada" };
  }
  if (cambio.posicion !== undefined) await sincronizarEspejo(pizarraId); // quizá cambió la primera
  return { tipo: "hecho", paginas: await listarPaginas(pizarraId) };
}

/**
 * «Eliminar la página»: se ESCONDE (`borrada_en`), para que «Deshacer» la
 * recupere tal cual. La última página viva no se puede eliminar.
 */
export async function eliminarPagina(
  pizarraId: string,
  paginaId: string,
): Promise<{ tipo: "hecho"; paginas: PaginaResumen[] } | { tipo: "ultima" } | SinPagina | SinPizarra> {
  if (!esIdPizarra(paginaId)) return { tipo: "pagina-borrada" };
  if (!(await pizarraViva(pizarraId))) return { tipo: "papelera" };
  const paginas = await listarPaginas(pizarraId);
  if (!paginas.some((p) => p.id === paginaId)) return { tipo: "pagina-borrada" };
  if (paginas.length === 1) return { tipo: "ultima" };
  const { data, error } = await db("paginas")
    .update({ borrada_en: new Date().toISOString() })
    .eq("id", paginaId)
    .eq("pizarra_id", pizarraId)
    .is("borrada_en", null)
    .select("id");
  if (error) throw new Error(`No se pudo eliminar la página: ${error.message}`);
  if (data.length !== 1) return { tipo: "pagina-borrada" };
  if (paginas[0].id === paginaId) await sincronizarEspejo(pizarraId); // era la primera
  return { tipo: "hecho", paginas: await listarPaginas(pizarraId) };
}

/** «Deshacer» de «Eliminar la página»: vuelve tal cual (misma versión, mismo sitio). */
export async function restaurarPagina(
  pizarraId: string,
  paginaId: string,
): Promise<{ tipo: "hecho"; pagina: Pagina; paginas: PaginaResumen[] } | SinPagina | SinPizarra> {
  if (!esIdPizarra(paginaId)) return { tipo: "pagina-borrada" };
  if (!(await pizarraViva(pizarraId))) return { tipo: "papelera" };
  const { error } = await db("paginas").update({ borrada_en: null }).eq("id", paginaId).eq("pizarra_id", pizarraId);
  if (error) throw new Error(`No se pudo recuperar la página: ${error.message}`);
  const pagina = await obtenerPagina(pizarraId, paginaId);
  if (!pagina) return { tipo: "pagina-borrada" };
  let paginas = await listarPaginas(pizarraId);
  if (paginas[0]?.id === paginaId) {
    await sincronizarEspejo(pizarraId);
    paginas = await listarPaginas(pizarraId);
  }
  return { tipo: "hecho", pagina, paginas };
}


// ── Estilos del cliente (Plan 20, tabla wb_estilos: migración 0005) ─────────
//
// Los de FÁBRICA (Pizarra, Nico, los 7 temas) no están aquí: viven en el código
// (lib/estilos/modelo.ts). Aquí solo los que crea el cliente. Sin cuentas todavía:
// `propietario` vacío y se ven todos; cuando llegue el login, se filtra AQUÍ (y
// solo aquí) por el suyo.

export type FilaEstilo = { id: string; nombre: string; datos: unknown; actualizado_en: string };

/** Los estilos del cliente, por nombre. */
export async function listarEstilos(): Promise<FilaEstilo[]> {
  const { data, error } = await db("estilos").select("id, nombre, datos, actualizado_en").order("nombre");
  if (error) throw new Error(`No se pudieron listar los estilos: ${error.message}`);
  return data as FilaEstilo[];
}

/** Un estilo del cliente por su id (o `null`). */
export async function leerEstilo(id: string): Promise<FilaEstilo | null> {
  if (!esIdPizarra(id)) return null;
  const { data, error } = await db("estilos").select("id, nombre, datos, actualizado_en").eq("id", id).maybeSingle();
  if (error) throw new Error(`No se pudo leer el estilo: ${error.message}`);
  return (data as FilaEstilo | null) ?? null;
}

/**
 * Crea un estilo. `datos` ya comprobado (app/api/estilos): se guarda con SU id
 * (el de la fila) dentro, para que el estilo se reconozca en cualquier sitio.
 */
export async function crearEstilo(nombre: string, datos: Record<string, unknown>): Promise<FilaEstilo> {
  const id = crypto.randomUUID();
  const { data, error } = await db("estilos")
    .insert({ id, nombre, datos: { ...datos, id, nombre, propio: true } })
    .select("id, nombre, datos, actualizado_en")
    .single();
  if (error) throw new Error(`No se pudo crear el estilo: ${error.message}`);
  return data as FilaEstilo;
}

/** Cambia un estilo (su nombre y, si se dan, sus datos). */
export async function cambiarEstilo(id: string, nombre: string, datos?: Record<string, unknown>): Promise<FilaEstilo | null> {
  if (!esIdPizarra(id)) return null;
  const actual = await leerEstilo(id);
  if (!actual) return null;
  const nuevos = { ...((datos ?? actual.datos) as Record<string, unknown>), id, nombre, propio: true };
  const { data, error } = await db("estilos")
    .update({ nombre, datos: nuevos, actualizado_en: new Date().toISOString() })
    .eq("id", id)
    .select("id, nombre, datos, actualizado_en");
  if (error) throw new Error(`No se pudo cambiar el estilo: ${error.message}`);
  return (data?.[0] as FilaEstilo | undefined) ?? null;
}

/** Borra un estilo (las pizarras que lo usaban se quedan con sus colores y letras). */
export async function borrarEstilo(id: string): Promise<boolean> {
  if (!esIdPizarra(id)) return false;
  const { data, error } = await db("estilos").delete().eq("id", id).select("id");
  if (error) throw new Error(`No se pudo borrar el estilo: ${error.message}`);
  return data.length === 1;
}

// ── Colores fijos (Plan 26, tabla wb_colores: migración 0008) ───────────────
//
// Las 5 listas (bolígrafo, rotulador, subrayador, la común y la de los pálidos) de lo que el usuario
// fija y quita en las paletas (lib/colores.ts). Una fila por lista, con su `rev`:
// se escribe solo si nadie se adelantó. Sin cuentas todavía: `propietario` vacío
// y se ven todas; cuando llegue el login, se filtra AQUÍ (y solo aquí) por el suyo.

const COLUMNAS_COLORES = "lista, datos, rev";
type FilaColoresBD = { lista: string; datos: unknown; rev: number };
const filaDeColores = (f: FilaColoresBD): FilaColores => ({ rev: f.rev, datos: comoDatosColores(f.datos) });

/** Las listas guardadas (las que aún no se han tocado no salen). */
export async function leerColores(): Promise<Partial<Record<Lista, FilaColores>>> {
  const { data, error } = await db("colores").select(COLUMNAS_COLORES).eq("propietario", "");
  if (error) throw new Error(`No se pudieron leer los colores fijos: ${error.message}`);
  const salida: Partial<Record<Lista, FilaColores>> = {};
  for (const f of data as FilaColoresBD[]) if (esLista(f.lista)) salida[f.lista] = filaDeColores(f);
  return salida;
}

const almacenColores: AlmacenColores = {
  async leer(lista) {
    const { data, error } = await db("colores")
      .select(COLUMNAS_COLORES)
      .eq("lista", lista)
      .eq("propietario", "")
      .maybeSingle();
    if (error) throw new Error(`No se pudo leer la lista de colores: ${error.message}`);
    return data ? filaDeColores(data as FilaColoresBD) : null;
  },
  async insertar(lista, datos) {
    const { data, error } = await db("colores")
      .insert({ lista, propietario: "", datos, rev: 1 })
      .select(COLUMNAS_COLORES)
      .single();
    // otro aparato la creó justo antes (único por lista y propietario): se vuelve a leer
    if (error?.code === "23505") return "existe";
    if (error) throw new Error(`No se pudo crear la lista de colores: ${error.message}`);
    return filaDeColores(data as FilaColoresBD);
  },
  async actualizar(lista, rev, datos) {
    const { data, error } = await db("colores")
      .update({ datos, rev: rev + 1, actualizada_en: new Date().toISOString() })
      .eq("lista", lista)
      .eq("propietario", "")
      .eq("rev", rev)
      .select(COLUMNAS_COLORES);
    if (error) throw new Error(`No se pudo cambiar la lista de colores: ${error.message}`);
    const fila = data?.[0] as FilaColoresBD | undefined;
    return fila ? filaDeColores(fila) : null;
  },
};

/** Fija, quita o recupera colores de una lista, sin pisar a otro aparato que cambie a la vez. */
export const cambiarColores = (lista: Lista, op: OpColores): Promise<SalidaColores> =>
  cambiarConReintentos(almacenColores, lista, op);
