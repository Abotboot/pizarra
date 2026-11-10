import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { estiloDeTema, TEMA_NICO, type EstiloPizarra } from "@/lib/estilos/modelo";
import { LETRA_DE_FABRICA, LETRAS } from "@/lib/mcp/esquemas";
import type { CambiarTodas } from "../paginas/usePaginas";
import { temaAElementos } from "./aplicar";
import { TEMAS, type Tema } from "./catalogo";
import { estiloElegido, setEstiloElegido } from "./eleccion";
import { cargarLetras, letrasAElementos, letrasDeAntes } from "./letras";
import { crearRecolor } from "./recolorear";

/**
 * Poner un ESTILO en la pizarra (Plan 20; antes solo el tema, Plan 13), en UN
 * sitio: lo usan el panel «Estilo» (PanelTemas.tsx) y el MCP (`pizarra_estilo`,
 * `pizarra_tema`). En todas las páginas (las bloqueadas no), con su aviso
 * «Deshacer»; en la de la vista, UN Ctrl+Z. Cambia:
 * - los COLORES, cada uno al de su papel en el tema nuevo (como siempre);
 * - las LETRAS, si el estilo trae (y si no, vuelven las de antes: letras.ts);
 * - y lo siguiente que se dibuje: sus colores y su letra.
 *
 * Devuelve «igual» si ya estaba puesto, «hecho» o «no» (no se pudo).
 */

/** Todos los temas que conoce el recoloreado (para saber de qué papel es un color). */
const TODOS = [...TEMAS, TEMA_NICO];

/** ¿La página que se ve se quedaría igual (colores, letras y fondo)? */
function igualQue(api: ExcalidrawImperativeAPI, cambio: (e: readonly ExcalidrawElement[]) => ExcalidrawElement[], fondo: string) {
  if (api.getAppState().viewBackgroundColor !== fondo) return false;
  const antes = api.getSceneElements();
  const despues = cambio(antes).filter((e) => !e.isDeleted);
  if (despues.length !== antes.length) return false;
  return despues.every((e, i) => {
    const a = antes[i];
    if (e === a) return true;
    const pieza = (x: ExcalidrawElement) => {
      const d = (x.customData ?? {}) as Record<string, { letra?: unknown; colores?: unknown; estilo?: unknown } | undefined>;
      return JSON.stringify([d.pizarraGrafico?.letra, d.pizarraGrafico?.colores, d.pizarraTabla?.letra, d.pizarraTabla?.estilo]);
    };
    return (
      e.id === a.id &&
      e.strokeColor === a.strokeColor &&
      e.backgroundColor === a.backgroundColor &&
      (e as { fontFamily?: number }).fontFamily === (a as { fontFamily?: number }).fontFamily &&
      JSON.stringify((e as { richText?: unknown }).richText ?? null) === JSON.stringify((a as { richText?: unknown }).richText ?? null) &&
      pieza(e) === pieza(a)
    );
  });
}

/**
 * La letra de lo nuevo con un estilo; sin letras, la de fábrica de la Pizarra
 * (Noto Sans, `LETRA_DE_FABRICA` en lib/mcp/esquemas.ts). Vendor
 * `DEFAULT_FONT_FAMILY` sigue en Excalifont a propósito: es la letra que
 * `restore.ts` pone a un texto viejo sin letra (no se toca lo ya dibujado).
 */
export const letraDeLoNuevo = (e: EstiloPizarra): number => (e.letras ? LETRAS[e.letras.cuerpo] : LETRA_DE_FABRICA);

export async function aplicarEstilo(
  api: ExcalidrawImperativeAPI,
  cambiarTodas: CambiarTodas,
  nuevo: EstiloPizarra,
): Promise<"igual" | "hecho" | "no"> {
  const anterior = estiloElegido();
  // Lo recordado puede no coincidir con la página (un Ctrl+Z la devuelve y la
  // memoria no): colores y letras se deciden POR PIEZA (su `customData`), y
  // «ya lo tenía» solo si de verdad nada cambiaría en la que se ve.
  const cambio = (elementos: readonly ExcalidrawElement[]) =>
    letrasAElementos(temaAElementos(elementos, anterior.tema, nuevo.tema, TODOS), nuevo.letras);
  if (JSON.stringify(anterior) === JSON.stringify(nuevo) && igualQue(api, cambio, nuevo.tema.fondo)) return "igual";
  const hecho = await cambiarTodas(
    (elementos) => ({ elementos: cambio(elementos), fondo: nuevo.tema.fondo }),
    `Estilo «${nuevo.nombre}» aplicado`,
    () => setEstiloElegido(anterior),
    // ANTES de medir los textos: las letras nuevas y las «de antes» que un
    // estilo sin letras devuelve (tras recargar, ya no están en ninguna parte)
    (paginas) => cargarLetras(nuevo.letras, nuevo.letras ? [] : letrasDeAntes(paginas)),
  );
  if (!hecho) return "no";
  setEstiloElegido(nuevo);
  // lo siguiente que se dibuje con los colores y la letra del estilo
  const r = crearRecolor(anterior.tema, nuevo.tema);
  const s = api.getAppState();
  api.updateScene({
    appState: {
      currentItemStrokeColor: r(s.currentItemStrokeColor),
      currentItemBackgroundColor: r(s.currentItemBackgroundColor),
      currentItemFontFamily: nuevo.letras || anterior.letras ? letraDeLoNuevo(nuevo) : s.currentItemFontFamily,
    },
  });
  return "hecho";
}

/**
 * Un tema suelto (el MCP `pizarra_tema`): SOLO los colores. Las letras del
 * estilo que tenga la pizarra se quedan (con «Nico» puesto, «oceano» cambia los
 * colores y sigue en Archivo); para cambiar también las letras, `aplicarEstilo`.
 */
export const aplicarTema = (api: ExcalidrawImperativeAPI, cambiarTodas: CambiarTodas, nuevo: Tema) =>
  aplicarEstilo(api, cambiarTodas, { ...estiloDeTema(nuevo), letras: estiloElegido().letras ?? null });
