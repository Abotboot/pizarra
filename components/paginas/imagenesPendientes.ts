"use client";

import type { BinaryFileData } from "@excalidraw/excalidraw/types";

/**
 * Las IMÁGENES que aún no se han subido, guardadas en el navegador (IndexedDB)
 * hasta que suban (2026-09-29, auditoría 3, AU-13).
 *
 * Por qué: la copia del navegador (`localStorage`) y el último envío al cerrar
 * llevan el DIBUJO, pero no las imágenes (pesan demasiado). Una imagen pegada
 * y la pestaña cerrada en seguida quedaba rota para siempre: su dibujo llegaba
 * y su archivo, no. Ahora cada imagen nueva se guarda aquí al momento y, al
 * volver a abrir la pizarra, se sube sola y se enseña.
 *
 * IndexedDB y no `localStorage`: aguanta decenas de MB (las imágenes llegan a
 * 10 MB cada una). Si no hay IndexedDB (ventana privada, bloqueado), no pasa
 * nada: se sigue como antes.
 */

const BASE = "pizarra-imagenes";
const ALMACEN = "pendientes";

type Pendiente = { clave: string; pizarra: string; archivo: BinaryFileData };

let abierta: Promise<IDBDatabase | null> | null = null;

function base(): Promise<IDBDatabase | null> {
  if (abierta) return abierta;
  abierta = new Promise((resolver) => {
    try {
      if (typeof indexedDB === "undefined") return resolver(null);
      const pedido = indexedDB.open(BASE, 1);
      pedido.onupgradeneeded = () => {
        const db = pedido.result;
        if (!db.objectStoreNames.contains(ALMACEN)) {
          db.createObjectStore(ALMACEN, { keyPath: "clave" }).createIndex("pizarra", "pizarra");
        }
      };
      pedido.onsuccess = () => resolver(pedido.result);
      pedido.onerror = () => resolver(null);
      pedido.onblocked = () => resolver(null);
    } catch {
      resolver(null);
    }
  });
  return abierta;
}

const clave = (pizarra: string, id: string) => `${pizarra}:${id}`;

function hecho(peticion: IDBRequest | IDBTransaction): Promise<boolean> {
  return new Promise((resolver) => {
    if ("oncomplete" in peticion) {
      peticion.oncomplete = () => resolver(true);
      peticion.onerror = () => resolver(false);
      peticion.onabort = () => resolver(false);
    } else {
      (peticion as IDBRequest).onsuccess = () => resolver(true);
      (peticion as IDBRequest).onerror = () => resolver(false);
    }
  });
}

/** Guarda una imagen que aún no ha subido (se reemplaza si ya estaba). */
export async function guardarPendiente(pizarra: string, archivo: BinaryFileData): Promise<boolean> {
  const db = await base();
  if (!db) return false;
  try {
    const tx = db.transaction(ALMACEN, "readwrite");
    tx.objectStore(ALMACEN).put({ clave: clave(pizarra, archivo.id), pizarra, archivo } satisfies Pendiente);
    return await hecho(tx);
  } catch {
    return false;
  }
}

/** Ya subió: fuera del navegador. */
export async function quitarPendiente(pizarra: string, id: string): Promise<void> {
  const db = await base();
  if (!db) return;
  try {
    const tx = db.transaction(ALMACEN, "readwrite");
    tx.objectStore(ALMACEN).delete(clave(pizarra, id));
    await hecho(tx);
  } catch {
    // nada que hacer
  }
}

/** Las imágenes de esta pizarra que se quedaron sin subir (al abrirla). */
export async function pendientesDe(pizarra: string): Promise<BinaryFileData[]> {
  const db = await base();
  if (!db) return [];
  try {
    const tx = db.transaction(ALMACEN, "readonly");
    const pedido = tx.objectStore(ALMACEN).index("pizarra").getAll(pizarra);
    await hecho(pedido);
    return ((pedido.result ?? []) as Pendiente[]).map((p) => p.archivo);
  } catch {
    return [];
  }
}
