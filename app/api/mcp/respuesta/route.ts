import { z } from "zod";
import { leerJsonConTope } from "@/lib/cuerpo";
import { vieneDeLaPizarra } from "@/lib/origen";
import { llaveDePeticion, llavePestanaValida } from "@/lib/pestana";
import { responder } from "@/lib/mcp/relevo";

/**
 * /api/mcp/respuesta — la pestaña contesta a una orden del MCP (Plan 14).
 * Solo desde una pestaña de la Pizarra de verdad: del mismo sitio (cabecera
 * `Origin`, lib/origen.ts) y con su llave de pestaña (2026-09-29, auditoría 3,
 * AU-6: antes un programa que pusiera `Origin` podía contestar lo que quisiera).
 *
 * POST `{ pizarra, orden, ok, resultado | motivo }` → 200 `{ entregada }`
 * (`false` si la orden ya no esperaba: se pasó de tiempo).
 */

const SIN_CACHE = { "cache-control": "no-store" };
/** Una imagen de la página (`pizarra_ver`) viaja aquí en base64: hasta 12 MB. */
const MAX_BYTES = 12 * 1024 * 1024;

const Cuerpo = z.union([
  z.object({ pizarra: z.string(), orden: z.string().max(120), ok: z.literal(true), resultado: z.unknown() }),
  z.object({ pizarra: z.string(), orden: z.string().max(120), ok: z.literal(false), motivo: z.string().max(2000) }),
]);

export async function POST(request: Request) {
  if (!vieneDeLaPizarra(request) || !(await llavePestanaValida(llaveDePeticion(request)))) {
    return Response.json({ error: "origen" }, { status: 403, headers: SIN_CACHE });
  }
  const leido = await leerJsonConTope(request, MAX_BYTES); // AU-7: se corta al pasar del tope
  if (!leido.ok && leido.estado === 413) return Response.json({ error: "grande" }, { status: 413, headers: SIN_CACHE });
  const datos = Cuerpo.safeParse(leido.ok ? leido.valor : undefined);
  if (!datos.success) return Response.json({ error: "peticion" }, { status: 400, headers: SIN_CACHE });
  const d = datos.data;
  const entregada = d.ok
    ? responder(d.pizarra, d.orden, { ok: true, resultado: d.resultado })
    : responder(d.pizarra, d.orden, { ok: false, motivo: "error", detalle: d.motivo });
  return Response.json({ entregada }, { headers: SIN_CACHE });
}
