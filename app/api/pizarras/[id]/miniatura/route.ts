import { borrarMiniatura, esIdPizarra, leerMiniatura, subirMiniatura } from "@/lib/pizarras";

/**
 * /api/pizarras/:id/miniatura — la imagen pequeña de la tarjeta del panel.
 *
 * La genera la propia pizarra (exportToBlob de Excalidraw) después de guardar,
 * como mucho cada 20 s, y al pulsar «← Mis pizarras». Es una imagen aparte
 * precisamente para que el panel NUNCA tenga que pedir documentos para pintar
 * las tarjetas (Golden Rule #8).
 */

const MAX_BYTES = 2 * 1024 * 1024; // una miniatura de 480 px ocupa decenas de KB

export async function GET(_request: Request, ctx: RouteContext<"/api/pizarras/[id]/miniatura">) {
  const { id } = await ctx.params;
  const imagen = await leerMiniatura(id);
  if (!imagen) return new Response(null, { status: 404, headers: { "cache-control": "no-store" } });
  return new Response(imagen, {
    headers: {
      "content-type": "image/png",
      // La miniatura se rehace con la misma dirección: el navegador pregunta
      // siempre si ha cambiado, para no enseñar una vieja.
      "cache-control": "private, no-cache",
    },
  });
}

export async function POST(request: Request, ctx: RouteContext<"/api/pizarras/[id]/miniatura">) {
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return Response.json({ error: "Pizarra no válida" }, { status: 404 });
  const tipo = (request.headers.get("content-type") ?? "").split(";")[0].trim();
  if (tipo !== "image/png") return Response.json({ error: "La miniatura va en PNG" }, { status: 415 });
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_BYTES) {
    return Response.json({ error: "Tamaño de miniatura no válido" }, { status: 413 });
  }
  await subirMiniatura(id, bytes);
  return Response.json({ ok: true });
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/pizarras/[id]/miniatura">) {
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return Response.json({ error: "Pizarra no válida" }, { status: 404 });
  await borrarMiniatura(id);
  return Response.json({ ok: true });
}
