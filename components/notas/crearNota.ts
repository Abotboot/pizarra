import { convertToExcalidrawElements } from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { centroDeLaVista } from "../adjuntar/insertar";
import { ESQUINA_NOTA, HUECO_NOTA, LADO_NOTA } from "./catalogo";
import { conNuevos } from "../grupos/meter";

/**
 * Poner una NOTA y ponerse a escribir en ella (del panel, con Tab o con un
 * «+»), como las formas de un clic (components/formas/HerramientaForma.tsx).
 *
 * - Del mismo tamaño en PANTALLA con cualquier zoom (`LADO_NOTA ÷ zoom`).
 * - Sin borde (`transparent`), limpia (`roughness 0`) y con las esquinas un
 *   poco redondeadas (en px de pantalla, como el lado).
 * - UN paso de deshacer (`pizarraReemplazarConHistorial`), con la selección en
 *   el mismo instante (una `updateScene` sin `captureUpdate` justo después): así
 *   Ctrl+Z la quita y devuelve la selección de antes (como en Adjuntar).
 * - Un instante después, a escribir (`pizarraEditarTexto`): Excalidraw pone el
 *   texto dentro; la letra que cabe y el negro los pone nuestra copia
 *   (vendor/…/element/pizarraNota.ts).
 */

const CLAVE = "pizarra-notas";

/** El último color elegido en el panel (se recuerda en este navegador). */
export function colorRecordado(): string | null {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? "null");
    return typeof guardado?.color === "string" ? guardado.color : null;
  } catch {
    return null;
  }
}

export function recordarColor(color: string) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ color }));
  } catch {
    // sin almacenamiento: dura lo que la pestaña
  }
}

/**
 * Una nota nueva (sin meterla en la pizarra) con su esquina de arriba a la
 * izquierda en x, y. `datos` = su `customData.pizarraNota` (con el Tab, los de
 * la anterior: también su tamaño de letra elegido).
 */
function construirNota(
  color: string,
  x: number,
  y: number,
  ancho: number,
  alto: number,
  zoom: number,
  datos: Record<string, unknown> = { v: 1 },
): ExcalidrawElement {
  const [nota] = convertToExcalidrawElements(
    [
      {
        type: "rectangle",
        id: crypto.randomUUID(),
        x,
        y,
        width: ancho,
        height: alto,
        backgroundColor: color,
        fillStyle: "solid",
        strokeColor: "transparent",
        strokeWidth: 1,
        strokeStyle: "solid",
        roughness: 0,
        opacity: 100,
        roundness: { type: 3, value: ESQUINA_NOTA / zoom },
        customData: { pizarraNota: { ...datos } },
      },
    ],
    { regenerateIds: false },
  );
  return nota as ExcalidrawElement;
}

/** La mete, la deja elegida (un paso de deshacer) y se pone a escribir en ella. */
function meterYEscribir(api: ExcalidrawImperativeAPI, nota: ExcalidrawElement) {
  if (api.getAppState().activeTool.type !== "selection") api.setActiveTool({ type: "selection" });
  // encima de un grupo, dentro de él (AU-30)
  api.pizarraReemplazarConHistorial(conNuevos(api.getSceneElementsIncludingDeleted(), [nota]));
  api.updateScene({ appState: { selectedElementIds: { [nota.id]: true }, selectedGroupIds: {} } });
  // Como HerramientaForma: después de que Excalidraw cierre lo suyo
  window.setTimeout(() => {
    const s = api.getAppState();
    if (!s.selectedElementIds[nota.id] || s.editingTextElement) return;
    api.pizarraEditarTexto(nota.id);
  }, 0);
}

/** Del panel: una nota del color elegido en el centro de lo que se ve. */
export function crearNotaEnElCentro(api: ExcalidrawImperativeAPI, color: string) {
  const s = api.getAppState();
  const zoom = s.zoom.value;
  const lado = LADO_NOTA / zoom;
  const centro = centroDeLaVista(s);
  meterYEscribir(api, construirNota(color, centro.x - lado / 2, centro.y - lado / 2, lado, lado, zoom));
}

/** Con Tab: otra igual (color, tamaño y letra elegida) a la derecha de `nota`, con su hueco. */
export function crearNotaAlLado(api: ExcalidrawImperativeAPI, nota: ExcalidrawElement) {
  const zoom = api.getAppState().zoom.value;
  const siguiente = construirNota(
    nota.backgroundColor,
    nota.x + nota.width + HUECO_NOTA / zoom,
    nota.y,
    nota.width,
    nota.height,
    zoom,
    nota.customData?.pizarraNota,
  );
  meterYEscribir(api, siguiente);
  return siguiente.id;
}
