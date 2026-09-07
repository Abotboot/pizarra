export {};

declare global {
  interface Window {
    /**
     * De dónde saca Excalidraw sus recursos estáticos (fuentes, sobre todo).
     * Se pone a "/" en `app/page.tsx` para que salgan de `public/` y no de un
     * CDN externo. Ver `scripts/copiar-fuentes.mjs`.
     */
    EXCALIDRAW_ASSET_PATH?: string;
  }
}
