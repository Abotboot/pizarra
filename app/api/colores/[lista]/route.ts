import { comoOp, esLista } from "@/lib/colores";
import { leerJsonConTope } from "@/lib/cuerpo";
import { vieneDeLaPizarra } from "@/lib/origen";
import { cambiarColores } from "@/lib/pizarras";

/**
 * /api/colores/:lista — fijar, quitar o recuperar colores de UNA lista (Plan 26).
 * `lista`: boligrafo, rotulador, subrayador, comun o palidos (si no, 404).
 *
 * PATCH `{ op: "fijar" | "quitar", color: "#rrggbb" }` o `{ op: "recuperar" }`
 * → `{ lista, rev, datos }` con la lista como queda (la operación se aplica AQUÍ,
 * sobre lo último guardado: dos aparatos a la vez no se pisan).
 * Solo desde la propia Pizarra (Origin, 403), hasta 2 KB (413), operación o color
 * que no valen (400); 409 `tope` si ya hay 12 fijados y 409 `ocupado` si otros
 * cambios no dejaron escribir tras 4 intentos; 502 si la base de datos falla.
 */

const TOPE_OP = 2 * 1024;
const SIN_CACHE = { "cache-control": "no-store" };
const respuesta = (cuerpo: object, status = 200) => Response.json(cuerpo, { status, headers: SIN_CACHE });

export async function PATCH(request: Request, ctx: { params: Promise<{ lista: string }> }) {
  const { lista } = await ctx.params;
  if (!esLista(lista)) return respuesta({ error: "lista" }, 404);
  if (!vieneDeLaPizarra(request)) return respuesta({ error: "origen" }, 403);
  const leido = await leerJsonConTope(request, TOPE_OP);
  if (!leido.ok) return respuesta({ error: leido.estado === 413 ? "grande" : "peticion" }, leido.estado);
  const op = comoOp(leido.valor);
  if (!op) return respuesta({ error: "peticion" }, 400);
  try {
    const salida = await cambiarColores(lista, op);
    if (!salida.ok) return respuesta({ error: salida.error }, 409);
    return respuesta({ lista, rev: salida.rev, datos: salida.datos });
  } catch (error) {
    console.warn(`[colores] no se pudo cambiar ${lista}: ${(error as Error).message}`);
    return respuesta({ error: "caido" }, 502);
  }
}
