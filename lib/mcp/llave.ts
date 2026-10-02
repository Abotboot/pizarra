import "server-only";
import { timingSafeEqual } from "node:crypto";

/**
 * La LLAVE del MCP (Plan 14): mientras la Pizarra no tenga login, las rutas que
 * usa el programa MCP (`app/api/mcp/pizarras`, `app/api/mcp/orden`, `app/api/mcp/estilos` y `app/api/mcp/contexto`) piden la
 * cabecera `x-pizarra-mcp` con el valor de `PIZARRA_MCP_LLAVE` (.env.local).
 *
 * - Por CABECERA, nunca en la dirección (un `?llave=` acabaría en los registros).
 * - Una página de otro sitio no puede mandarla: una cabecera propia obliga al
 *   navegador a preguntar antes (preflight) y la Pizarra no da permiso.
 * - Sin llave puesta en el servidor, nadie entra (503): no hay «modo abierto».
 *
 * ⚠️ Es seguridad para usarla EN TU ORDENADOR. Antes de publicar la Pizarra en
 * internet hace falta un login de verdad.
 */

export const CABECERA_LLAVE = "x-pizarra-mcp";

export function comprobarLlave(request: Request): Response | null {
  const esperada = process.env.PIZARRA_MCP_LLAVE ?? "";
  if (esperada.length < 32) {
    return Response.json({ error: "sin-llave-en-el-servidor" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
  const dada = request.headers.get(CABECERA_LLAVE) ?? "";
  const a = Buffer.from(dada);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return Response.json({ error: "llave" }, { status: 401, headers: { "cache-control": "no-store" } });
  }
  return null;
}
