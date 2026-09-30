import { leerBytesConTope } from "@/lib/cuerpo";
import { vieneDeLaPizarra } from "@/lib/origen";
import { borrarMiniatura, esIdPizarra, leerMiniatura, subirMiniatura } from "@/lib/pizarras";

/**
 * /api/pizarras/:id/miniatura — la imagen pequeña de la tarjeta del panel.
 *
 * La genera la propia pizarra (exportToBlob de Excalidraw) después de guardar,
 * como mucho cada 20 s, y al pulsar «← Mis pizarras». Es una imagen aparte
 * precisamente para que el panel NUNCA tenga que pedir documentos para pintar
 * las tarjetas (Golden Rule #8).
 *
 * Subirla y borrarla, solo desde la propia Pizarra y un PNG de verdad
 * (2026-09-29, auditoría 3, AU-5: antes cualquiera podía romper la tarjeta).
 */

const MAX_BYTES = 2 * 1024 * 1024; // una miniatura de 480 px ocupa decenas de KB
const FIRMA_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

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
      "x-content-type-options": "nosniff",
    },
  });
}

export async function POST(request: Request, ctx: RouteContext<"/api/pizarras/[id]/miniatura">) {
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return Response.json({ error: "Pizarra no válida" }, { status: 404 });
  if (!vieneDeLaPizarra(request)) return Response.json({ error: "origen" }, { status: 403 });
  const tipo = (request.headers.get("content-type") ?? "").split(";")[0].trim();
  if (tipo !== "image/png") return Response.json({ error: "La miniatura va en PNG" }, { status: 415 });
  const leido = await leerBytesConTope(request, MAX_BYTES);
  if (!leido.ok || leido.valor.byteLength === 0) {
    return Response.json({ error: "Tamaño de miniatura no válido" }, { status: 413 });
  }
  const bytes = leido.valor;
  if (FIRMA_PNG.some((b, i) => bytes[i] !== b)) return Response.json({ error: "No es un PNG" }, { status: 415 });
  await subirMiniatura(id, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
  return Response.json({ ok: true });
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/pizarras/[id]/miniatura">) {
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return Response.json({ error: "Pizarra no válida" }, { status: 404 });
  if (!vieneDeLaPizarra(request)) return Response.json({ error: "origen" }, { status: 403 });
  await borrarMiniatura(id);
  return Response.json({ ok: true });
}
