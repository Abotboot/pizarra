import { getCommonBounds, newElementWith, pizarraGrupoMasInterior } from "@excalidraw/excalidraw";
import type { ExcalidrawElement, ExcalidrawTextElement } from "@excalidraw/excalidraw/element/types";
import { esPlegado, estaEscondido, gruposPlegados } from "./catalogo";

/**
 * Lo que se pone ENCIMA de un grupo, dentro de él (2026-09-29, auditoría 3,
 * AU-30). Antes, una nota, una ficha, una publicación, un icono, un gráfico o
 * una tabla puestos desde su panel encima de un grupo se quedaban fuera: al
 * mover el grupo se quedaban atrás, no contaban y no se escondían al plegarlo.
 * Las formas sí entraban (`HerramientaForma`): ahora todo por aquí.
 *
 * Y un grupo que se queda corto crece (AU-55): lo de las piezas que cambian de
 * tamaño (una fila más en la tabla, el «Progreso» que crece) va aquí, en el
 * MISMO paso de deshacer que el cambio (vendor `pizarraCrecerGrupos` lo hace
 * después, fuera del paso).
 */

/** Lo que crece un grupo más allá de lo que sobresale (vendor PIZARRA_GRUPO_MARGEN_CRECER). */
const MARGEN_CRECER = 16;

const esMarco = (e: ExcalidrawElement) => e.type === "frame" || e.type === "magicframe";

/**
 * El grupo (abierto, sin girar, a la vista) que contiene ENTERA esa caja. Con
 * grupos dentro de grupos (2026-11-10), el de más DENTRO (antes, el último de la
 * lista, que con grupos dentro es el de fuera); si empatan, el de más arriba.
 */
export function grupoQueContiene(
  todos: readonly ExcalidrawElement[],
  caja: { x: number; y: number; ancho: number; alto: number },
) {
  const escondidos = gruposPlegados(todos);
  const candidatos = todos.filter(
    (e) =>
      !e.isDeleted &&
      esMarco(e) &&
      !e.angle &&
      !esPlegado(e) &&
      !estaEscondido(e, escondidos) &&
      caja.x >= e.x &&
      caja.y >= e.y &&
      caja.x + caja.ancho <= e.x + e.width &&
      caja.y + caja.alto <= e.y + e.height,
  );
  if (!candidatos.length) return null;
  return pizarraGrupoMasInterior(candidatos, new Map(todos.map((e) => [e.id, e] as const)));
}

/**
 * La escena con `nuevos` metidos: los que caen enteros dentro de un grupo,
 * suyos (`frameId`) y justo ANTES de él (como Excalidraw pone a los hijos de un
 * marco); los demás, al final.
 */
export function conNuevos(todos: readonly ExcalidrawElement[], nuevos: readonly ExcalidrawElement[]): ExcalidrawElement[] {
  const antesDe = new Map<string, ExcalidrawElement[]>();
  const alFinal: ExcalidrawElement[] = [];
  for (const n of nuevos) {
    const [x1, y1, x2, y2] = getCommonBounds([n]);
    const grupo = n.frameId ? null : grupoQueContiene(todos, { x: x1, y: y1, ancho: x2 - x1, alto: y2 - y1 });
    if (!grupo) {
      alFinal.push(n);
      continue;
    }
    antesDe.set(grupo.id, [
      ...(antesDe.get(grupo.id) ?? []),
      newElementWith(n, { frameId: grupo.id } as Parameters<typeof newElementWith>[1]),
    ]);
  }
  if (!antesDe.size) return [...todos, ...alFinal];
  return [...todos.flatMap((e) => [...(antesDe.get(e.id) ?? []), e]), ...alFinal];
}

/**
 * La escena con los grupos de `ids` estirados si lo de dentro se sale (solo
 * crecen, con 16 de margen; uno plegado, no). Y si un grupo crece, el de fuera
 * de él se mira también (grupos dentro de grupos), y así hacia fuera.
 */
export function conGruposCrecidos(todos: readonly ExcalidrawElement[], ids: Iterable<string>): ExcalidrawElement[] {
  const porId = new Map(todos.map((e) => [e.id, e] as const));
  const grupos = new Set<string>();
  for (const id of ids) {
    const e = porId.get(id);
    if (!e || e.isDeleted) continue;
    const suyo = e.type === "text" ? (e as ExcalidrawTextElement).containerId : null;
    const base = (suyo && porId.get(suyo)) || e;
    if (base.frameId) grupos.add(base.frameId);
  }
  if (!grupos.size) return [...todos];
  const cambiados = new Map<string, ExcalidrawElement>();
  const pendientes = [...grupos];
  while (pendientes.length) {
    const id = pendientes.shift()!;
    const g = cambiados.get(id) ?? porId.get(id);
    if (!g || g.isDeleted || !esMarco(g) || esPlegado(g)) continue;
    // (con los grupos de dentro ya estirados)
    const hijos = todos
      .filter((e) => !e.isDeleted && e.frameId === id)
      .map((e) => cambiados.get(e.id) ?? e);
    if (!hijos.length) continue;
    const [x1, y1, x2, y2] = getCommonBounds(hijos);
    if (x1 >= g.x && y1 >= g.y && x2 <= g.x + g.width && y2 <= g.y + g.height) continue;
    const nx1 = Math.min(g.x, x1 - MARGEN_CRECER);
    const ny1 = Math.min(g.y, y1 - MARGEN_CRECER);
    const nx2 = Math.max(g.x + g.width, x2 + MARGEN_CRECER);
    const ny2 = Math.max(g.y + g.height, y2 + MARGEN_CRECER);
    cambiados.set(id, newElementWith(g, { x: nx1, y: ny1, width: nx2 - nx1, height: ny2 - ny1 }));
    if (g.frameId && !pendientes.includes(g.frameId)) pendientes.push(g.frameId);
  }
  return cambiados.size ? todos.map((e) => cambiados.get(e.id) ?? e) : [...todos];
}
