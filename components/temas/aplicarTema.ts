import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { CambioTodas } from "../paginas/usePaginas";
import { temaAElementos } from "./aplicar";
import { TEMAS, type Tema } from "./catalogo";
import { setTemaElegido, temaElegido } from "./eleccion";
import { crearRecolor } from "./recolorear";

/**
 * Poner un TEMA en la pizarra (Plan 13), en UN sitio: lo usan el panel «Tema
 * de colores» (PanelTemas.tsx) y el MCP (Plan 18, `pizarra_tema`). En todas las
 * páginas (las bloqueadas no), con su aviso «Deshacer»; en la de la vista, UN
 * Ctrl+Z. Y lo siguiente que se dibuje con los colores de Excalidraw, también.
 *
 * Devuelve «igual» si ya estaba puesto, «hecho» o «no» (no se pudo).
 */
export async function aplicarTema(
  api: ExcalidrawImperativeAPI,
  cambiarTodas: (cambio: CambioTodas, mensaje: string, alDeshacer?: () => void) => Promise<boolean>,
  nuevo: Tema,
): Promise<"igual" | "hecho" | "no"> {
  const anterior = temaElegido();
  if (JSON.stringify(anterior) === JSON.stringify(nuevo)) return "igual";
  const hecho = await cambiarTodas(
    (elementos) => ({ elementos: temaAElementos(elementos, anterior, nuevo, TEMAS), fondo: nuevo.fondo }),
    `Tema «${nuevo.nombre}» aplicado`,
    () => setTemaElegido(anterior),
  );
  if (!hecho) return "no";
  setTemaElegido(nuevo);
  // lo siguiente que se dibuje con los colores de Excalidraw, también
  const r = crearRecolor(anterior, nuevo);
  const s = api.getAppState();
  api.updateScene({
    appState: {
      currentItemStrokeColor: r(s.currentItemStrokeColor),
      currentItemBackgroundColor: r(s.currentItemBackgroundColor),
    },
  });
  return "hecho";
}
