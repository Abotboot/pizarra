import { z } from "zod";
import { leerJsonConTope, TOPE_ORDEN_MCP } from "@/lib/cuerpo";
import { Orden } from "@/lib/mcp/esquemas";
import { comprobarLlave } from "@/lib/mcp/llave";
import { mandar, pestanasDe } from "@/lib/mcp/relevo";
import { esIdPizarra, pizarraActiva } from "@/lib/pizarras";

/**
 * /api/mcp/orden — el programa MCP le manda una ORDEN a una pizarra (Plan 14).
 * Con la llave (`x-pizarra-mcp`); sin ella, 401.
 *
 * POST `{ pizarra, orden }`: la orden va a la PESTAÑA que tiene esa pizarra
 * abierta (lib/mcp/relevo.ts), que la hace con las funciones de siempre y la
 * guarda por el camino de siempre; esta ruta espera su respuesta.
 *
 * Respuestas: 200 `{ resultado }` · 409 `{ motivo: "sin-pestana" }` (nadie la
 * tiene abierta: el MCP la abre y lo repite) · 504 `{ motivo: "tiempo" }` ·
 * 502 `{ motivo: "pestana-cerrada" | "error", detalle }` · 404 si la pizarra no
 * existe o está en la papelera · 400 si la orden no vale.
 */

const SIN_CACHE = { "cache-control": "no-store" };
/** Una tanda grande con Mermaid y el guardado puede tardar: 90 s de margen. */
const ESPERA_MAX_MS = 90_000;

const Cuerpo = z.object({ pizarra: z.string(), orden: Orden }).strict();

export async function POST(request: Request) {
  const sinLlave = comprobarLlave(request);
  if (sinLlave) return sinLlave;
  const leido = await leerJsonConTope(request, TOPE_ORDEN_MCP);
  if (!leido.ok && leido.estado === 413) return Response.json({ error: "grande" }, { status: 413, headers: SIN_CACHE });
  const datos = Cuerpo.safeParse(leido.ok ? leido.valor : undefined);
  if (!datos.success) {
    const primero = datos.error.issues[0];
    return Response.json(
      { error: "peticion", detalle: `${primero?.path.join(".")}: ${primero?.message}` },
      { status: 400, headers: SIN_CACHE },
    );
  }
  const { pizarra, orden } = datos.data;
  if (!esIdPizarra(pizarra) || !(await pizarraActiva(pizarra))) {
    return Response.json({ motivo: "pizarra" }, { status: 404, headers: SIN_CACHE });
  }
  if (!pestanasDe(pizarra)) return Response.json({ motivo: "sin-pestana" }, { status: 409, headers: SIN_CACHE });

  const r = await mandar(pizarra, orden, ESPERA_MAX_MS);
  if (r.ok) return Response.json({ resultado: r.resultado }, { headers: SIN_CACHE });
  const estado = r.motivo === "sin-pestana" ? 409 : r.motivo === "tiempo" ? 504 : 502;
  return Response.json({ motivo: r.motivo, detalle: r.detalle }, { status: estado, headers: SIN_CACHE });
}
