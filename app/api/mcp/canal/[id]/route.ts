import { vieneDeLaPizarra } from "@/lib/origen";
import { conectar, desconectar } from "@/lib/mcp/relevo";
import { esIdPizarra, pizarraActiva } from "@/lib/pizarras";

/**
 * /api/mcp/canal/:id — el CANAL en directo (SSE) por el que la pestaña de una
 * pizarra recibe las órdenes del MCP (Plan 14, components/mcp/CanalMcp.tsx).
 *
 * Solo desde la propia Pizarra: un `EventSource` del mismo sitio no manda la
 * cabecera `Origin` en un GET, así que se mira `Sec-Fetch-Site` (la pone el
 * navegador y una página de otro sitio no la puede falsear). Un «latido» cada
 * 15 s mantiene la conexión viva; al cerrar la pestaña, se da de baja y sus
 * órdenes a medias fallan en el acto.
 */

export const dynamic = "force-dynamic";

const LATIDO_MS = 15_000;

const delMismoSitio = (request: Request) =>
  vieneDeLaPizarra(request) || request.headers.get("sec-fetch-site") === "same-origin";

export async function GET(request: Request, ctx: RouteContext<"/api/mcp/canal/[id]">) {
  const { id } = await ctx.params;
  if (!delMismoSitio(request)) return Response.json({ error: "origen" }, { status: 403 });
  if (!esIdPizarra(id) || !(await pizarraActiva(id))) return Response.json({ motivo: "pizarra" }, { status: 404 });

  const codificar = new TextEncoder();
  let pestana: string | null = null;
  let latido: ReturnType<typeof setInterval> | null = null;

  const cerrar = () => {
    if (latido) clearInterval(latido);
    latido = null;
    if (pestana) desconectar(id, pestana);
    pestana = null;
  };

  const flujo = new ReadableStream<Uint8Array>({
    start(controlador) {
      const escribir = (texto: string) => controlador.enqueue(codificar.encode(texto));
      pestana = conectar(id, (evento, datos) => escribir(`event: ${evento}\ndata: ${datos}\n\n`));
      escribir(`event: hola\ndata: ${JSON.stringify({ pestana })}\n\n`);
      latido = setInterval(() => {
        try {
          escribir(`: latido\n\n`);
        } catch {
          cerrar();
        }
      }, LATIDO_MS);
      request.signal.addEventListener("abort", () => {
        cerrar();
        try {
          controlador.close();
        } catch {
          // ya cerrado
        }
      });
    },
    cancel() {
      cerrar();
    },
  });

  return new Response(flujo, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-store, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
