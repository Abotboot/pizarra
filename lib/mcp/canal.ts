import "server-only";
import { canalDelMismoSitio } from "@/lib/origen";
import { llaveDePeticion, llavePestanaValida } from "@/lib/pestana";
import { esIdPizarra, pizarraActiva } from "@/lib/pizarras";
import { conectar, desconectar } from "./relevo";

/**
 * El CANAL en directo (SSE) por el que el navegador recibe las órdenes del MCP
 * (Plan 14; components/mcp/CanalMcp.tsx).
 *
 * UNO por navegador para TODAS las pizarras que tiene abiertas (2026-09-29,
 * auditoría 3, AU-56): antes cada pestaña abría el suyo, y el navegador solo
 * deja 6 conexiones con el mismo servidor: con 6 pestañas de la Pizarra no
 * quedaba ninguna para guardar (se quedaba en «Guardando…» sin avisar). Ahora
 * una pestaña (la que tiene el «candado» del navegador) escucha por todas y le
 * pasa cada orden a la de su pizarra.
 *
 * Solo desde una pestaña de la Pizarra de verdad: su llave de pestaña (AU-6,
 * lib/pestana.ts) y, además, del mismo sitio (`canalDelMismoSitio`, lib/origen.ts;
 * por http, como el enlace de Tailscale, sin cabeceras de origen: solo a la pestaña
 * que se turna con las demás, `turno=1`). Un «latido» cada 15 s mantiene la
 * conexión viva; al cerrarse, se da de baja y sus órdenes a medias fallan en el
 * acto (el MCP lo reintenta: lib/mcp/esquemas.ts, `tanda`).
 */

const LATIDO_MS = 15_000;
/** Como mucho, las pizarras que escucha un navegador a la vez. */
const MAX_PIZARRAS = 50;

export async function abrirCanal(request: Request, pedidas: readonly string[]): Promise<Response> {
  const seTurna = new URL(request.url).searchParams.get("turno") === "1";
  if (!canalDelMismoSitio(request, seTurna) || !(await llavePestanaValida(llaveDePeticion(request)))) {
    return Response.json({ error: "origen" }, { status: 403, headers: { "cache-control": "no-store" } });
  }
  const unicas = [...new Set(pedidas)].filter(esIdPizarra).slice(0, MAX_PIZARRAS);
  const vivas: string[] = [];
  for (const id of unicas) if (await pizarraActiva(id)) vivas.push(id);
  if (!vivas.length) return Response.json({ motivo: "pizarra" }, { status: 404, headers: { "cache-control": "no-store" } });

  const codificar = new TextEncoder();
  let altas: [string, string][] = []; // [pizarra, pestaña del relevo]
  let latido: ReturnType<typeof setInterval> | null = null;

  const cerrar = () => {
    if (latido) clearInterval(latido);
    latido = null;
    for (const [pizarra, pestana] of altas) desconectar(pizarra, pestana);
    altas = [];
  };

  const flujo = new ReadableStream<Uint8Array>({
    start(controlador) {
      const escribir = (texto: string) => controlador.enqueue(codificar.encode(texto));
      const enviar = (evento: string, datos: string) => escribir(`event: ${evento}\ndata: ${datos}\n\n`);
      altas = vivas.map((pizarra) => [pizarra, conectar(pizarra, enviar)]);
      escribir(`event: hola\ndata: ${JSON.stringify({ pizarras: vivas })}\n\n`);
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
