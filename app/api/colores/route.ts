import { vieneDeLaPizarra } from "@/lib/origen";
import { leerColores } from "@/lib/pizarras";

/**
 * /api/colores — los COLORES FIJOS (Plan 26, tabla `wb_colores`, migración 0008).
 *
 * - GET → `{ listas: { <lista>: { rev, datos } } }`: las 5 listas (bolígrafo,
 *   rotulador, subrayador, la común y la de los pálidos) que ya se hayan tocado (las demás no salen:
 *   no hay nada fijado ni quitado). SIN caché.
 * - 502 si la base de datos falla (p. ej. sin la tabla: migración 0008 sin
 *   aplicar); la Pizarra sigue entonces con los colores de siempre.
 * Cambiarlas: PATCH /api/colores/:lista.
 */

const SIN_CACHE = { "cache-control": "no-store" };
const respuesta = (cuerpo: object, status = 200) => Response.json(cuerpo, { status, headers: SIN_CACHE });

export async function GET(request: Request) {
  if (!vieneDeLaPizarra(request) && request.headers.get("origin")) return respuesta({ error: "origen" }, 403);
  try {
    return respuesta({ listas: await leerColores() });
  } catch (error) {
    console.warn(`[colores] no se pudieron leer: ${(error as Error).message}`);
    return respuesta({ error: "caido" }, 502);
  }
}
