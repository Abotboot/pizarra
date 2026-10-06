import { idNuevo } from "@/lib/idNuevo";
import { convertToExcalidrawElements, viewportCoordsToSceneCoords } from "@excalidraw/excalidraw";
import type { ExcalidrawElement, FileId } from "@excalidraw/excalidraw/element/types";
import type { AppState, BinaryFileData, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { formatoDe, LIMITE_BYTES, nombreArchivo, type DatosAdjunto } from "@/lib/adjuntos";
import { dibujarFicha } from "./ficha";
import { BARRAS_ONDA, leerArchivo } from "./leer";
import { empezarSubida } from "./subidas";
import { epocaPagina, paginaBloqueada } from "../paginas/eventos";
import { conNuevos } from "../grupos/meter";

/**
 * Mete en la pizarra las FICHAS de unos archivos (vídeos, audios y documentos)
 * y empieza a subirlos. Lo usan el panel «Adjuntar», soltar y pegar.
 *
 * - Cada ficha es una IMAGEN de Excalidraw con `customData.pizarraAdjunto`
 *   (lib/adjuntos.ts): mover, girar, copiar, deshacer, guardar y exportar son
 *   los de siempre.
 * - Van en el CENTRO de lo que se ve (o donde se soltaron), una al lado de otra,
 *   del mismo tamaño en la pizarra con cualquier zoom, y quedan SELECCIONADAS.
 * - UN paso de deshacer para todas (`pizarraReemplazarConHistorial`, como
 *   «Pasar a texto»), y la selección en el MISMO paso: una llamada a
 *   `updateScene` sin `captureUpdate`, justo después y sin `await` en medio.
 *   Así Ctrl+Z las quita y devuelve la selección de antes.
 * - La ficha NO se cambia nunca después (deshacer traería la vieja): la subida
 *   va aparte (subidas.ts) y su estado lo pinta el reproductor encima.
 */

export type Rechazo = { nombre: string; motivo: string };

const HUECO = 16;

const IMAGEN = /\.(png|jpe?g|gif|webp|svg|bmp|ico|avif|jfif)$/i;
export const esImagen = (f: File) => f.type.startsWith("image/") || IMAGEN.test(f.name);

/** Lo que se puede adjuntar y lo que no (con su motivo, para el aviso). */
export function separar(ficheros: readonly File[]) {
  const validos: File[] = [];
  const rechazos: Rechazo[] = [];
  for (const f of ficheros) {
    if (!formatoDe(f.name)) rechazos.push({ nombre: f.name, motivo: "no se puede adjuntar" });
    else if (f.size > LIMITE_BYTES) rechazos.push({ nombre: f.name, motivo: "pasa de 500 MB" });
    else if (f.size === 0) rechazos.push({ nombre: f.name, motivo: "está vacío" });
    else validos.push(f);
  }
  return { validos, rechazos };
}

export function avisarRechazos(api: ExcalidrawImperativeAPI, rechazos: readonly Rechazo[]) {
  if (!rechazos.length) return;
  const [primero] = rechazos;
  const mas = rechazos.length > 1 ? ` (y ${rechazos.length - 1} más)` : "";
  api.setToast({ message: `«${primero.nombre}» ${primero.motivo}${mas}`, closable: true, duration: 5000 });
}

const ocupado = (s: AppState) =>
  !!(
    s.newElement ||
    s.multiElement ||
    s.editingTextElement ||
    s.editingLinearElement ||
    s.selectedElementsAreBeingDragged ||
    s.isResizing ||
    s.isRotating
  );

/** Espera a que acabes de dibujar, escribir o arrastrar (como mucho ~20 s). */
export async function cuandoLibre(api: ExcalidrawImperativeAPI) {
  for (let i = 0; i < 80 && ocupado(api.getAppState()); i++) {
    await new Promise((r) => window.setTimeout(r, 250));
  }
}

/** El centro de lo que se ve, en coordenadas de la pizarra. */
export function centroDeLaVista(s: AppState) {
  return viewportCoordsToSceneCoords({ clientX: s.offsetLeft + s.width / 2, clientY: s.offsetTop + s.height / 2 }, s);
}

/**
 * Adjunta `ficheros` en la pizarra `pizarraId`. `donde`: el centro de las
 * fichas en coordenadas de la pizarra (si no, el centro de lo que se ve).
 */
export async function adjuntar(
  api: ExcalidrawImperativeAPI,
  pizarraId: string,
  ficheros: readonly File[],
  donde?: { x: number; y: number },
) {
  const { validos, rechazos } = separar(ficheros);
  avisarRechazos(api, rechazos);
  if (!validos.length) return;
  // La página donde se pidió (2026-09-28): si se cambia mientras se preparan
  // las fichas, no caen en otra
  const epoca = epocaPagina();

  const hechas = await Promise.all(
    validos.map(async (fichero) => {
      const formato = formatoDe(fichero.name)!;
      const lectura = await leerArchivo(fichero, formato.tipo, formato.ext);
      const ficha = await dibujarFicha(lectura, fichero.name, formato.ext, BARRAS_ONDA);
      const archivo = nombreArchivo(idNuevo(), formato.ext);
      const datos: DatosAdjunto = {
        v: 1,
        tipo: formato.tipo,
        pizarra: pizarraId,
        archivo,
        nombre: fichero.name,
        bytes: fichero.size,
        ...(lectura.tipo !== "documento" && lectura.duracion ? { duracion: Math.round(lectura.duracion * 10) / 10 } : {}),
        ...(lectura.tipo === "documento" && lectura.paginas ? { paginas: lectura.paginas } : {}),
        ...ficha.zonas,
      };
      return { fichero, archivo, ficha, datos };
    }),
  );

  await cuandoLibre(api);
  if (epocaPagina() !== epoca || paginaBloqueada()) {
    api.setToast({
      message: "Cambiaste de página mientras se preparaba: el archivo no se ha adjuntado. Vuelve a soltarlo donde lo quieras",
      closable: true,
      duration: 6000,
    });
    return;
  }
  const s = api.getAppState();
  const centro = donde ?? centroDeLaVista(s);
  // el tamaño de la ficha es el mismo en la pizarra con cualquier zoom (2026-10-06)
  const anchos = hechas.map((h) => h.ficha.ancho);
  const total = anchos.reduce((a, b) => a + b, 0) + HUECO * (hechas.length - 1);
  let x = centro.x - total / 2;
  const ahora = Date.now();
  const archivosFicha: BinaryFileData[] = [];
  const nuevos = hechas.map((h, i) => {
    const fileId = `ficha-${idNuevo()}` as FileId;
    archivosFicha.push({
      id: fileId,
      dataURL: h.ficha.dataURL as BinaryFileData["dataURL"],
      mimeType: (h.ficha.dataURL.startsWith("data:image/webp") ? "image/webp" : "image/png") as BinaryFileData["mimeType"],
      created: ahora,
    });
    const alto = h.ficha.alto;
    const [elemento] = convertToExcalidrawElements(
      [
        {
          type: "image",
          id: idNuevo(),
          fileId,
          x,
          y: centro.y - alto / 2,
          width: anchos[i],
          height: alto,
          customData: { pizarraAdjunto: h.datos },
        },
      ],
      { regenerateIds: false },
    );
    x += anchos[i] + HUECO;
    return elemento as ExcalidrawElement;
  });

  // Todo en el mismo instante (sin `await`): un solo paso de deshacer
  if (api.getAppState().activeTool.type !== "selection") api.setActiveTool({ type: "selection" });
  // encima de un grupo, dentro de él (AU-30)
  api.pizarraReemplazarConHistorial(conNuevos(api.getSceneElementsIncludingDeleted(), nuevos));
  api.updateScene({
    appState: { selectedElementIds: Object.fromEntries(nuevos.map((e) => [e.id, true])), selectedGroupIds: {} },
  });
  api.addFiles(archivosFicha);

  for (const h of hechas) empezarSubida(pizarraId, h.archivo, h.fichero);
}
