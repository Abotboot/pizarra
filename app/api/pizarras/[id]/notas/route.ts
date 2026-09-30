import { leerJsonConTope } from "@/lib/cuerpo";
import { APUNTES_MAX_BYTES, APUNTES_MAX_CARACTERES, caracteresDeNotas, comoNotas } from "@/lib/apuntes";
import { vieneDeLaPizarra } from "@/lib/origen";
import { esIdPizarra, guardarNotas, leerNotas } from "@/lib/pizarras";

/**
 * /api/pizarras/:id/notas — los «Apuntes» de una pizarra (Plan 10), aparte del
 * dibujo.
 *
 * - GET → `{ notas }` (con su `rev`), SIN caché (2026-09-29, auditoría 3,
 *   AU-27): el panel los pide al abrir. Los que venían con la página se
 *   quedaban viejos al volver con «Atrás» (Next reutiliza la página).
 * - PUT `{ notas, base }` → `{ rev }`. `base` es la versión sobre la que se
 *   escribió: si otra pestaña guardó entre medias, 409 con los de ahora (no se
 *   pisan). Solo desde la propia Pizarra (Origin, 403), con un id válido (404),
 *   bien formados (400), hasta 256 KB y 5.000 caracteres (413) y con la pizarra
 *   viva (404: en la papelera no se escribe). Lo cuenta lib/apuntes.ts.
 */

const SIN_CACHE = { "cache-control": "no-store" };
const respuesta = (cuerpo: object, status = 200) => Response.json(cuerpo, { status, headers: SIN_CACHE });

export async function GET(_request: Request, ctx: RouteContext<"/api/pizarras/[id]/notas">) {
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return respuesta({ error: "pizarra" }, 404);
  try {
    const leidas = await leerNotas(id);
    return leidas ? respuesta({ notas: leidas.notas }) : respuesta({ error: "pizarra" }, 404);
  } catch (error) {
    console.warn(`[notas] no se pudieron leer los de ${id}: ${(error as Error).message}`);
    return respuesta({ error: "caido" }, 502);
  }
}

export async function PUT(request: Request, ctx: RouteContext<"/api/pizarras/[id]/notas">) {
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return respuesta({ error: "pizarra" }, 404);
  if (!vieneDeLaPizarra(request)) return respuesta({ error: "origen" }, 403);

  const leido = await leerJsonConTope(request, APUNTES_MAX_BYTES); // AU-7: se corta al pasar del tope
  if (!leido.ok) return respuesta({ error: leido.estado === 413 ? "grande" : "peticion" }, leido.estado);
  const cuerpo = leido.valor as { notas?: unknown; base?: unknown } | null;
  const notas = comoNotas(cuerpo?.notas);
  if (!notas) return respuesta({ error: "peticion" }, 400);
  // sin `base` (una pestaña de antes de las versiones): la que diga la nota, o 0
  const base = cuerpo?.base ?? notas.rev ?? 0;
  if (typeof base !== "number" || !Number.isInteger(base) || base < 0) return respuesta({ error: "peticion" }, 400);
  if (caracteresDeNotas(notas) > APUNTES_MAX_CARACTERES) return respuesta({ error: "largo" }, 413);

  try {
    const r = await guardarNotas(id, notas, base);
    if (r.tipo === "hecho") return respuesta({ hecho: true, rev: r.rev });
    if (r.tipo === "conflicto") return respuesta({ error: "conflicto", notas: r.notas }, 409);
    return respuesta({ error: "pizarra" }, 404);
  } catch (error) {
    console.warn(`[notas] no se pudieron guardar los de ${id}: ${(error as Error).message}`);
    return respuesta({ error: "caido" }, 502);
  }
}
