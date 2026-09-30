import { abrirCanal } from "@/lib/mcp/canal";

/**
 * /api/mcp/canal/:id — el canal de UNA pizarra (el de antes del 2026-09-29). Lo
 * usa una pestaña que se abrió con el código de antes; las nuevas usan
 * `/api/mcp/canal?pizarras=…` (uno por navegador: lib/mcp/canal.ts).
 */

export const dynamic = "force-dynamic";

export async function GET(request: Request, ctx: RouteContext<"/api/mcp/canal/[id]">) {
  const { id } = await ctx.params;
  return abrirCanal(request, [id]);
}
