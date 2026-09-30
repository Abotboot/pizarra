import type { Lado, Punto } from "./geometriaUnir";

/**
 * El «+» que se está pulsando o arrastrando para unir formas (Plan 7), al
 * alcance de las dos piezas que lo usan: la barra de la forma (donde está el
 * «+» y que se esconde mientras dura) y `UnirFormas` (que sigue al ratón, pinta
 * la guía y el menú, y une). Un valor del módulo, como la forma elegida
 * (`eleccion.ts`), sin contexto de React.
 *
 * - «pulsado»: el ratón bajó en un «+» y aún no se ha movido 4 px (si se
 *   suelta así, es un clic: otra forma igual al lado).
 * - «arrastrando»: la guía sigue al ratón (`cliente`, en px de la ventana).
 * - «menu»: se soltó en un hueco y está abierto el menú de formas; `punto` es
 *   dónde se soltó, en coordenadas de la escena (el menú sigue al tablero).
 */
export type GestoUnir =
  | { fase: "pulsado"; origenId: string; lado: Lado; pointerId: number; inicio: Punto; tactil?: boolean }
  | { fase: "arrastrando"; origenId: string; lado: Lado; pointerId: number; cliente: Punto }
  | { fase: "menu"; origenId: string; lado: Lado; punto: Punto };

let gesto: GestoUnir | null = null;
const oyentes = new Set<() => void>();

export const getGestoUnir = () => gesto;

export const setGestoUnir = (nuevo: GestoUnir | null) => {
  if (nuevo === gesto) return;
  gesto = nuevo;
  oyentes.forEach((oyente) => oyente());
};

/** Para `useSyncExternalStore`. */
export const suscribirGestoUnir = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};

/**
 * Lo que la barra necesita saber (fase, forma y lado), estable mientras el
 * ratón se mueve: así la barra solo se vuelve a pintar al cambiar de fase.
 */
export const claveGestoUnir = () => (gesto ? `${gesto.fase}:${gesto.origenId}:${gesto.lado}` : "");
