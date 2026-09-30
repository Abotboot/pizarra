import { leerJsonConTope } from "@/lib/cuerpo";
import { datosDeEstilo, estiloDeFila, TOPE_ESTILO } from "@/lib/estilos/filas";
import { vieneDeLaPizarra } from "@/lib/origen";
import { borrarEstilo, cambiarEstilo, esIdPizarra, leerEstilo } from "@/lib/pizarras";

/**
 * /api/estilos/:id — un estilo del cliente (Plan 20).
 *
 * - GET → `{ estilo }` (404 si no existe).
 * - PATCH `{ estilo }` → cambiarlo entero, o `{ nombre }` → solo el nombre.
 * - DELETE → borrarlo (las pizarras que lo usaban se quedan con sus colores).
 * Escribir, solo desde la propia Pizarra (Origin, 403); hasta 16 KB (413).
 */

const SIN_CACHE = { "cache-control": "no-store" };
const respuesta = (cuerpo: object, status = 200) => Response.json(cuerpo, { status, headers: SIN_CACHE });

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return respuesta({ error: "estilo" }, 404);
  try {
    const fila = await leerEstilo(id);
    const estilo = fila && estiloDeFila(fila);
    return estilo ? respuesta({ estilo }) : respuesta({ error: "estilo" }, 404);
  } catch (error) {
    console.warn(`[estilos] no se pudo leer ${id}: ${(error as Error).message}`);
    return respuesta({ error: "caido" }, 502);
  }
}

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return respuesta({ error: "estilo" }, 404);
  if (!vieneDeLaPizarra(request)) return respuesta({ error: "origen" }, 403);
  const leido = await leerJsonConTope(request, TOPE_ESTILO);
  if (!leido.ok) return respuesta({ error: leido.estado === 413 ? "grande" : "peticion" }, leido.estado);
  const cuerpo = leido.valor as { estilo?: unknown; nombre?: unknown } | null;
  let nombre: string;
  let datos: Record<string, unknown> | undefined;
  if (cuerpo?.estilo !== undefined) {
    const d = datosDeEstilo(cuerpo.estilo);
    if (!d) return respuesta({ error: "peticion" }, 400);
    ({ nombre, datos } = d);
  } else if (typeof cuerpo?.nombre === "string" && cuerpo.nombre.trim() && cuerpo.nombre.length <= 120) {
    nombre = cuerpo.nombre.trim();
  } else return respuesta({ error: "peticion" }, 400);
  try {
    const fila = await cambiarEstilo(id, nombre, datos);
    return fila ? respuesta({ estilo: estiloDeFila(fila) }) : respuesta({ error: "estilo" }, 404);
  } catch (error) {
    console.warn(`[estilos] no se pudo cambiar ${id}: ${(error as Error).message}`);
    return respuesta({ error: "caido" }, 502);
  }
}

export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return respuesta({ error: "estilo" }, 404);
  if (!vieneDeLaPizarra(request)) return respuesta({ error: "origen" }, 403);
  try {
    return (await borrarEstilo(id)) ? respuesta({ hecho: true }) : respuesta({ error: "estilo" }, 404);
  } catch (error) {
    console.warn(`[estilos] no se pudo borrar ${id}: ${(error as Error).message}`);
    return respuesta({ error: "caido" }, 502);
  }
}
