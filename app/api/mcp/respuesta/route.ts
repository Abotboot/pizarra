import { z } from "zod";
import { vieneDeLaPizarra } from "@/lib/origen";
import { responder } from "@/lib/mcp/relevo";

/**
 * /api/mcp/respuesta — la pestaña contesta a una orden del MCP (Plan 14).
 * Solo desde la propia Pizarra (cabecera `Origin`, lib/origen.ts).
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
  if (!vieneDeLaPizarra(request)) return Response.json({ error: "origen" }, { status: 403, headers: SIN_CACHE });
  const largo = Number(request.headers.get("content-length") ?? 0);
  if (largo > MAX_BYTES) return Response.json({ error: "grande" }, { status: 413, headers: SIN_CACHE });
  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    cuerpo = undefined;
  }
  const datos = Cuerpo.safeParse(cuerpo);
  if (!datos.success) return Response.json({ error: "peticion" }, { status: 400, headers: SIN_CACHE });
  const d = datos.data;
  const entregada = d.ok
    ? responder(d.pizarra, d.orden, { ok: true, resultado: d.resultado })
    : responder(d.pizarra, d.orden, { ok: false, motivo: "error", detalle: d.motivo });
  return Response.json({ entregada }, { headers: SIN_CACHE });
}
