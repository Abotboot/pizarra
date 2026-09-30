import { abrirCanal } from "@/lib/mcp/canal";

/**
 * /api/mcp/canal?pizarras=<id>,<id>… — el canal del MCP de UN navegador, para
 * todas las pizarras que tiene abiertas (2026-09-29, auditoría 3, AU-56). El
 * detalle, en lib/mcp/canal.ts.
 */

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const pizarras = (new URL(request.url).searchParams.get("pizarras") ?? "").split(",").filter(Boolean);
  return abrirCanal(request, pizarras);
}
