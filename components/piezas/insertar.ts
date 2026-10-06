import { idNuevo } from "@/lib/idNuevo";
import { CaptureUpdateAction, convertToExcalidrawElements, newElementWith } from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { centroDeLaVista } from "../adjuntar/insertar";
import { conGruposCrecidos, conNuevos } from "../grupos/meter";

/**
 * Meter una PIEZA de «Más elementos» (Plan 13: icono, gráfico, tabla). Para
 * Excalidraw es un rectángulo con su `customData` (vendor
 * element/pizarraPiezas.ts), que dibuja la Pizarra.
 *
 * Como las notas (components/notas/crearNota.ts):
 * - En el CENTRO de lo que se ve (o, con `donde`, centrada en ese punto de la
 *   pizarra: Plan 21, donde se pega) y del mismo tamaño en la PIZARRA con
 *   cualquier zoom (`ancho` y `alto`, tal cual: desde el 2026-10-06 ya no se
 *   dividen por el zoom).
 * - Elegida y en UN paso de deshacer (`pizarraReemplazarConHistorial` y la
 *   selección justo después, sin paso propio).
 */
export function meterPieza(
  api: ExcalidrawImperativeAPI,
  {
    ancho,
    alto,
    customData,
    strokeColor = "#1b1b1f",
    backgroundColor = "transparent",
    donde,
  }: {
    ancho: number;
    alto: number;
    customData: Record<string, unknown>;
    strokeColor?: string;
    backgroundColor?: string;
    /** su centro, un punto de la pizarra (si no, el centro de lo que se ve) */
    donde?: { x: number; y: number };
  },
): ExcalidrawElement {
  const s = api.getAppState();
  // el mismo tamaño en la pizarra con cualquier zoom (2026-10-06)
  const w = ancho;
  const h = alto;
  const centro = donde ?? centroDeLaVista(s);
  const [pieza] = convertToExcalidrawElements(
    [
      {
        type: "rectangle",
        id: idNuevo(),
        x: centro.x - w / 2,
        y: centro.y - h / 2,
        width: w,
        height: h,
        strokeColor,
        backgroundColor,
        fillStyle: "solid",
        strokeWidth: 1,
        strokeStyle: "solid",
        roughness: 0,
        opacity: 100,
        roundness: null,
        customData,
      },
    ],
    { regenerateIds: false },
  );
  if (s.activeTool.type !== "selection") api.setActiveTool({ type: "selection" });
  // encima de un grupo, dentro de él (AU-30)
  api.pizarraReemplazarConHistorial(conNuevos(api.getSceneElementsIncludingDeleted(), [pieza as ExcalidrawElement]));
  api.updateScene({ appState: { selectedElementIds: { [pieza.id]: true }, selectedGroupIds: {} } });
  return pieza as ExcalidrawElement;
}

/**
 * Una pieza GIRADA que cambia de ancho o de alto (una fila más en la tabla,
 * el gráfico de progreso que crece): Excalidraw la gira sobre su centro, así
 * que sin más saltaría en diagonal. Se recoloca para que su esquina de arriba
 * a la izquierda, ya girada, se quede donde estaba (sin girar, `x` e `y` no
 * cambian).
 */
const sinSaltar = (
  e: ExcalidrawElement,
  nuevo: Partial<ExcalidrawElement>,
): { x?: number; y?: number } => {
  const w = nuevo.width ?? e.width;
  const h = nuevo.height ?? e.height;
  if (!e.angle || ("x" in nuevo || "y" in nuevo) || (w === e.width && h === e.height)) return {};
  const cos = Math.cos(e.angle);
  const sin = Math.sin(e.angle);
  // la esquina, girada alrededor del centro de antes
  const cx = e.x + e.width / 2;
  const cy = e.y + e.height / 2;
  const ex = cx + (-e.width / 2) * cos - (-e.height / 2) * sin;
  const ey = cy + (-e.width / 2) * sin + (-e.height / 2) * cos;
  // el centro nuevo, para que esa esquina no se mueva
  const nx = ex - ((-w / 2) * cos - (-h / 2) * sin);
  const ny = ey - ((-w / 2) * sin + (-h / 2) * cos);
  return { x: nx - w / 2, y: ny - h / 2 };
};

/**
 * Cambiar el `customData` (u otros campos) de unas piezas, en UN paso de
 * deshacer. `cambio` recibe cada pieza y da lo que cambia (o `null`: nada).
 */
export function cambiarPiezas(
  api: ExcalidrawImperativeAPI,
  ids: readonly string[],
  cambio: (pieza: ExcalidrawElement) => Partial<ExcalidrawElement> | null,
  /**
   * `provisional` (AU-58): se VE y se guarda, pero sin paso de deshacer propio
   * (va en el siguiente que se dé: el del editor de la tabla al cerrarse)
   */
  opciones: { provisional?: boolean } = {},
) {
  const quiero = new Set(ids);
  let alguno = false;
  const lista = api.getSceneElementsIncludingDeleted().map((e) => {
    if (!quiero.has(e.id) || e.isDeleted) return e;
    const nuevo = cambio(e);
    if (!nuevo) return e;
    alguno = true;
    return newElementWith(e, { ...nuevo, ...sinSaltar(e, nuevo) } as Parameters<typeof newElementWith>[1]);
  });
  if (!alguno) return;
  // dentro de un grupo que se queda corto, el grupo crece en el MISMO paso (AU-55)
  const final = conGruposCrecidos(lista, ids);
  if (opciones.provisional) api.updateScene({ elements: final, captureUpdate: CaptureUpdateAction.EVENTUALLY });
  else api.pizarraReemplazarConHistorial(final);
}
