import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";

/**
 * Los GRUPOS (Plan 8, 2026-09-28, sobre maqueta): una zona con nombre y color
 * que se lleva lo de dentro, como la «Sección» de Canva. Por dentro es el MARCO
 * (frame) de Excalidraw, con su fondo, su nombre y su plegado (vendor:
 * `element/pizarraGrupo.ts`). Aquí, lo que necesita la Pizarra por fuera.
 */

/** Los 9 colores muy claros del grupo (opción 4 A), en minúsculas como los guarda Excalidraw. */
export const COLORES_GRUPO = [
  "#ffffff",
  "#f1efe8",
  "#fcebeb",
  "#faeeda",
  "#eaf3de",
  "#e1f5ee",
  "#e6f1fb",
  "#eeedfe",
  "#fbeaf0",
] as const;

/** ¿Es un grupo (un marco de Excalidraw)? */
export const esGrupo = (e: ExcalidrawElement | null | undefined) =>
  !!e && (e.type === "frame" || e.type === "magicframe");

/** ¿Es un grupo plegado? (lo guarda vendor en `customData.pizarraGrupo.plegado`) */
export const esPlegado = (e: ExcalidrawElement | null | undefined) =>
  esGrupo(e) && !!(e!.customData?.pizarraGrupo as { plegado?: unknown } | undefined)?.plegado;

/**
 * Los ids de los grupos que esconden lo que tienen dentro: los plegados y,
 * desde los grupos dentro de grupos (2026-11-10), también los grupos que están
 * dentro de uno plegado (a cualquier profundidad: plegar el de fuera lo esconde
 * todo). Así `estaEscondido` sigue mirando solo el grupo de cada cosa.
 */
export const gruposPlegados = (elementos: readonly ExcalidrawElement[]) => {
  const vivos = elementos.filter((e) => !e.isDeleted);
  const plegados = new Set(vivos.filter(esPlegado).map((e) => e.id));
  if (!plegados.size) return plegados;
  const porId = new Map(vivos.map((e) => [e.id, e] as const));
  for (const g of vivos) {
    if (!esGrupo(g) || plegados.has(g.id)) continue;
    // ¿algún grupo de fuera está plegado?
    const vistos = new Set<string>([g.id]);
    let fuera = g.frameId;
    while (fuera && !vistos.has(fuera)) {
      if (plegados.has(fuera)) {
        plegados.add(g.id);
        break;
      }
      vistos.add(fuera);
      fuera = porId.get(fuera)?.frameId ?? null;
    }
  }
  return plegados;
};

/** ¿Está escondido por un grupo plegado? (lo que tiene dentro, también el de los grupos de dentro) */
export const estaEscondido = (e: ExcalidrawElement, plegados: ReadonlySet<string>) =>
  !!e.frameId && plegados.has(e.frameId);

/** El nombre que se ve: el puesto o «Grupo». */
export const nombreGrupo = (e: ExcalidrawElement) =>
  ((e as ExcalidrawElement & { name?: string | null }).name ?? "").trim() || "Grupo";
