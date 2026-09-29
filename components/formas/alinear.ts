/**
 * «Alinear y repartir» (Plan 13, maqueta aprobada: junto a «Agrupar»). Cuándo
 * se puede, y con qué acciones de Excalidraw se hace (las de su panel, que en
 * la Pizarra no se ve: `alignLeft`…, `distributeHorizontally`…).
 *
 * PURO y sin imports: se prueba con node (`npm run probar:alinear`).
 *
 * - Se cuenta como UNA cosa cada grupo invisible de Excalidraw (sus
 *   `groupIds`, de pizarras de antes): se alinea entero, como hace Excalidraw.
 * - Alinear, con 2 o más cosas; repartir (el mismo hueco entre ellas), con 3
 *   o más: con 2 no hay nada que repartir.
 * - Nunca con un GRUPO de la Pizarra (el marco de Excalidraw: su propio
 *   `alignActionsPredicate` tampoco lo deja), con algo BLOQUEADO (no se tiene
 *   que mover) ni mientras se escribe.
 */

type Elegido = {
  id: string;
  type: string;
  locked?: boolean;
  groupIds?: readonly string[];
};

export type PuedeAlinear = { alinear: boolean; repartir: boolean };

/** Cuántas cosas son para alinear: cada grupo invisible, una. */
export const unidades = (elegidos: readonly Elegido[]) =>
  new Set(elegidos.map((e) => (e.groupIds?.length ? `g:${e.groupIds[e.groupIds.length - 1]}` : `e:${e.id}`))).size;

export const puedeAlinear = (elegidos: readonly Elegido[], escribiendo: boolean): PuedeAlinear => {
  const no = { alinear: false, repartir: false };
  if (escribiendo) return no;
  if (elegidos.some((e) => e.locked || e.type === "frame" || e.type === "magicframe")) return no;
  const n = unidades(elegidos);
  return { alinear: n >= 2, repartir: n >= 3 };
};

export type AccionAlinear =
  | "alignLeft"
  | "alignHorizontallyCentered"
  | "alignRight"
  | "alignTop"
  | "alignVerticallyCentered"
  | "alignBottom"
  | "distributeHorizontally"
  | "distributeVertically";

/** Las 6 de alinear, en el orden de la maqueta (con su nombre). */
export const ALINEAR: readonly (readonly [AccionAlinear, string])[] = [
  ["alignLeft", "Alinear a la izquierda"],
  ["alignHorizontallyCentered", "Centrar en horizontal"],
  ["alignRight", "Alinear a la derecha"],
  ["alignTop", "Alinear arriba"],
  ["alignVerticallyCentered", "Centrar en vertical"],
  ["alignBottom", "Alinear abajo"],
];

/** Las 2 de repartir. */
export const REPARTIR: readonly (readonly [AccionAlinear, string])[] = [
  ["distributeHorizontally", "Repartir en horizontal"],
  ["distributeVertically", "Repartir en vertical"],
];
