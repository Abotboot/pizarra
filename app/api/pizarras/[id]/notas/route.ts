import { APUNTES_MAX_BYTES, APUNTES_MAX_CARACTERES, caracteresDeNotas, comoNotas } from "@/lib/apuntes";
import { vieneDeLaPizarra } from "@/lib/origen";
import { esIdPizarra, guardarNotas } from "@/lib/pizarras";

/**
 * /api/pizarras/:id/notas — GUARDAR los «Apuntes» de una pizarra (Plan 10):
 * `{ notas: { version: 1, general, paginas? } }` → `{ hecho: true }`. Aparte
 * del guardado del dibujo (PUT /api/pizarras/:id), que no se entera.
 *
 * Solo desde la propia Pizarra (Origin, 403), con un id válido (404), bien
 * formados (400), hasta 256 KB y 5.000 caracteres (413) y con la pizarra viva
 * (404: en la papelera no se escribe). Lo cuenta lib/apuntes.ts.
 */

const SIN_CACHE = { "cache-control": "no-store" };
const respuesta = (cuerpo: object, status = 200) => Response.json(cuerpo, { status, headers: SIN_CACHE });

export async function PUT(request: Request, ctx: RouteContext<"/api/pizarras/[id]/notas">) {
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return respuesta({ error: "pizarra" }, 404);
  if (!vieneDeLaPizarra(request)) return respuesta({ error: "origen" }, 403);

  const texto = await request.text();
  if (new TextEncoder().encode(texto).length > APUNTES_MAX_BYTES) return respuesta({ error: "grande" }, 413);
  let cuerpo: unknown;
  try {
    cuerpo = JSON.parse(texto);
  } catch {
    return respuesta({ error: "peticion" }, 400);
  }
  const notas = comoNotas((cuerpo as { notas?: unknown } | null)?.notas);
  if (!notas) return respuesta({ error: "peticion" }, 400);
  if (caracteresDeNotas(notas) > APUNTES_MAX_CARACTERES) return respuesta({ error: "largo" }, 413);

  try {
    return (await guardarNotas(id, notas)) ? respuesta({ hecho: true }) : respuesta({ error: "pizarra" }, 404);
  } catch (error) {
    console.warn(`[notas] no se pudieron guardar los de ${id}: ${(error as Error).message}`);
    return respuesta({ error: "caido" }, 502);
  }
}
