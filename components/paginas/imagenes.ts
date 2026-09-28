"use client";

import type { BinaryFileData, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { imagenesDe } from "@/lib/paginas";
import type { Documento } from "@/lib/tipos-pizarra";

/**
 * Las IMÁGENES de las páginas (2026-09-28): se piden al servidor de la Pizarra
 * (`/api/pizarras/<id>/imagenes/<fileId>`), una a una, y se dan a Excalidraw
 * (`addFiles`). Las de todas las páginas son de la misma pizarra (una imagen
 * usada en dos páginas se guarda una vez). Excalidraw nunca olvida un archivo:
 * las de las páginas ya visitadas siguen cargadas.
 */

const aDataURL = (blob: Blob) =>
  new Promise<string>((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onload = () => resolver(String(lector.result));
    lector.onerror = () => rechazar(lector.error);
    lector.readAsDataURL(blob);
  });

/** Las que ya se están pidiendo (para no pedir dos veces la misma). */
const pidiendo = new Map<string, Promise<BinaryFileData | null>>();

async function pedir(pizarraId: string, id: string): Promise<BinaryFileData | null> {
  const clave = `${pizarraId}/${id}`;
  let promesa = pidiendo.get(clave);
  if (!promesa) {
    promesa = (async () => {
      try {
        const respuesta = await fetch(`/api/pizarras/${pizarraId}/imagenes/${encodeURIComponent(id)}`);
        if (!respuesta.ok) {
          console.warn(`[páginas] La imagen ${id} no está en el servidor (${respuesta.status})`);
          return null;
        }
        const blob = await respuesta.blob();
        return {
          id: id as BinaryFileData["id"],
          mimeType: (blob.type || "image/png") as BinaryFileData["mimeType"],
          dataURL: (await aDataURL(blob)) as BinaryFileData["dataURL"],
          created: Date.now(),
        };
      } catch (error) {
        console.warn(`[páginas] No se pudo cargar la imagen ${id}`, error);
        return null;
      } finally {
        pidiendo.delete(clave);
      }
    })();
    pidiendo.set(clave, promesa);
  }
  return promesa;
}

/**
 * Carga en Excalidraw las imágenes de un documento que aún no tenga, y las
 * apunta como ya subidas (`subidas`, las del guardado). Todas de una vez al
 * final: así no se repinta a trozos.
 */
export async function cargarImagenes(
  api: ExcalidrawImperativeAPI,
  pizarraId: string,
  documento: Documento,
  subidas: Set<string>,
): Promise<void> {
  const tiene = api.getFiles();
  const faltan = imagenesDe(documento).filter((id) => !tiene[id]);
  if (!faltan.length) return;
  const cargadas: BinaryFileData[] = [];
  for (const id of faltan) {
    const archivo = await pedir(pizarraId, id);
    if (archivo) {
      cargadas.push(archivo);
      subidas.add(id);
    }
  }
  if (cargadas.length) api.addFiles(cargadas);
}
