import { idNuevo } from "@/lib/idNuevo";
import { convertToExcalidrawElements } from "@excalidraw/excalidraw";
import type { ExcalidrawElement, FileId } from "@excalidraw/excalidraw/element/types";
import type { BinaryFileData, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { MENSAJES, reconocerEnlace, type Publicacion } from "@/lib/publicaciones";
import { centroDeLaVista, cuandoLibre } from "../adjuntar/insertar";
import { epocaPagina, paginaBloqueada } from "../paginas/eventos";
import { dibujarPublicacion } from "./ficha";
import { conNuevos } from "../grupos/meter";

/**
 * Mete en la pizarra la FICHA de una publicación (Plan 11). Lo usan el panel
 * «Redes sociales» y pegar un enlace con Ctrl+V (CapaPublicaciones).
 *
 * Como las fichas de «Adjuntar» (components/adjuntar/insertar.ts):
 * - una IMAGEN de Excalidraw con `customData.pizarraPublicacion`: mover, girar,
 *   copiar, deshacer, guardar y exportar son los de siempre, y el guardado de
 *   las páginas sube su dibujo solo;
 * - en el CENTRO de lo que se ve (o donde está el ratón al pegar), del mismo
 *   tamaño en la pizarra con cualquier zoom (el de su ficha), y ELEGIDA;
 * - UN paso de deshacer (`pizarraReemplazarConHistorial` + la selección sin
 *   `captureUpdate`, sin `await` en medio).
 *
 * Devuelve el mensaje del problema (para el panel o un aviso), o `null` si entró.
 */
export async function insertarPublicacion(
  api: ExcalidrawImperativeAPI,
  pizarraId: string,
  enlace: string,
  donde?: { x: number; y: number },
): Promise<string | null> {
  const reconocido = reconocerEnlace(enlace);
  if (!reconocido.ok) return MENSAJES[reconocido.motivo];
  if (paginaBloqueada()) return "Esta página está bloqueada: desbloquéala para añadir cosas";
  // La página donde se pidió: si se cambia mientras se busca, no cae en otra
  const epoca = epocaPagina();

  let pub: Publicacion;
  try {
    const r = await fetch(`/api/pizarras/${pizarraId}/publicaciones`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ enlace: enlace.trim() }),
    });
    const cuerpo = (await r.json().catch(() => ({}))) as Publicacion & { error?: string };
    if (!r.ok || cuerpo.error) return MENSAJES[cuerpo.error ?? ""] ?? MENSAJES.caido;
    pub = cuerpo;
  } catch {
    return MENSAJES["sin-conexion"];
  }

  const ficha = await dibujarPublicacion(pub);
  await cuandoLibre(api);
  if (epocaPagina() !== epoca || paginaBloqueada()) {
    return "Cambiaste de página mientras se buscaba: vuelve a pegar el enlace donde lo quieras";
  }

  const s = api.getAppState();
  const centro = donde ?? centroDeLaVista(s);
  // el tamaño de la ficha es el mismo en la pizarra con cualquier zoom (2026-10-06)
  const ancho = ficha.ancho;
  const alto = ficha.alto;
  const fileId = `ficha-${idNuevo()}` as FileId;
  const archivo: BinaryFileData = {
    id: fileId,
    dataURL: ficha.dataURL as BinaryFileData["dataURL"],
    mimeType: (ficha.dataURL.startsWith("data:image/webp") ? "image/webp" : "image/png") as BinaryFileData["mimeType"],
    created: Date.now(),
  };
  const [elemento] = convertToExcalidrawElements(
    [
      {
        type: "image",
        id: idNuevo(),
        fileId,
        x: centro.x - ancho / 2,
        y: centro.y - alto / 2,
        width: ancho,
        height: alto,
        customData: { pizarraPublicacion: ficha.datos },
      },
    ],
    { regenerateIds: false },
  );

  // Todo en el mismo instante (sin `await`): un solo paso de deshacer
  if (api.getAppState().activeTool.type !== "selection") api.setActiveTool({ type: "selection" });
  // encima de un grupo, dentro de él (AU-30)
  api.pizarraReemplazarConHistorial(conNuevos(api.getSceneElementsIncludingDeleted(), [elemento as ExcalidrawElement]));
  api.updateScene({ appState: { selectedElementIds: { [elemento.id]: true }, selectedGroupIds: {} } });
  api.addFiles([archivo]);
  return null;
}
