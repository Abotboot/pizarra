import type * as Excalidraw from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

declare global {
  interface Window {
    /** Solo en desarrollo: la pizarra, para medir desde la consola. */
    __pizarra?: ExcalidrawImperativeAPI;

    /**
     * Solo en desarrollo: funciones de Excalidraw que no están en `__pizarra`,
     * para medir lo que se DIBUJA (exportar a SVG o a imagen y comparar) y
     * montar escenas de prueba. En producción no existe.
     */
    __pizarraHerramientas?: Pick<
      typeof Excalidraw,
      "exportToSvg" | "exportToBlob" | "convertToExcalidrawElements" | "serializeAsJSON"
    >;

    /**
     * De dónde saca Excalidraw sus recursos estáticos (fuentes, sobre todo).
     * Se pone a "/" en `app/page.tsx` para que salgan de `public/` y no de un
     * CDN externo. Ver `scripts/copiar-fuentes.mjs`.
     */
    EXCALIDRAW_ASSET_PATH?: string;

    /** Solo en desarrollo: las páginas de la pizarra abierta (lista, actual, irA…), para medir. */
    __pizarraPaginas?: import("@/components/paginas/usePaginas").ControlPaginas;
  }
}
