import { leerJsonConTope } from "@/lib/cuerpo";
import { datosDeEstilo, estiloDeFila, TOPE_ESTILO } from "@/lib/estilos/filas";
import { vieneDeLaPizarra } from "@/lib/origen";
import { crearEstilo, listarEstilos } from "@/lib/pizarras";

/**
 * /api/estilos — los estilos del cliente (Plan 20, tabla `wb_estilos`). Los de
 * fábrica no: viven en el código (lib/estilos/modelo.ts).
 *
 * - GET → `{ estilos }` (los que valen; uno roto se salta), SIN caché.
 * - POST `{ estilo }` → `{ estilo }` con su id nuevo. Solo desde la propia
 *   Pizarra (Origin, 403), hasta 16 KB (413) y un estilo de verdad (400).
 * - 502 si la base de datos falla (p. ej. sin la tabla: migración 0005 sin
 *   aplicar); el panel entonces no enseña «Tuyos».
 */

const SIN_CACHE = { "cache-control": "no-store" };
const respuesta = (cuerpo: object, status = 200) => Response.json(cuerpo, { status, headers: SIN_CACHE });

export async function GET(request: Request) {
  if (!vieneDeLaPizarra(request) && request.headers.get("origin")) return respuesta({ error: "origen" }, 403);
  try {
    const estilos = (await listarEstilos()).map(estiloDeFila).filter((e) => e !== null);
    return respuesta({ estilos });
  } catch (error) {
    console.warn(`[estilos] no se pudieron listar: ${(error as Error).message}`);
    return respuesta({ error: "caido" }, 502);
  }
}

export async function POST(request: Request) {
  if (!vieneDeLaPizarra(request)) return respuesta({ error: "origen" }, 403);
  const leido = await leerJsonConTope(request, TOPE_ESTILO);
  if (!leido.ok) return respuesta({ error: leido.estado === 413 ? "grande" : "peticion" }, leido.estado);
  const d = datosDeEstilo((leido.valor as { estilo?: unknown } | null)?.estilo);
  if (!d) return respuesta({ error: "peticion" }, 400);
  try {
    const fila = await crearEstilo(d.nombre, d.datos);
    return respuesta({ estilo: estiloDeFila(fila) });
  } catch (error) {
    console.warn(`[estilos] no se pudo crear: ${(error as Error).message}`);
    return respuesta({ error: "caido" }, 502);
  }
}
