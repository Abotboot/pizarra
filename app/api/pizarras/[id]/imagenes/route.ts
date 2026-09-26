import { esIdImagen, esIdPizarra, subirImagen } from "@/lib/pizarras";

/**
 * POST /api/pizarras/:id/imagenes — subir una imagen de una pizarra.
 *
 * El cuerpo son los bytes de la imagen tal cual; el id de imagen de Excalidraw
 * va en la cabecera `x-imagen-id` y el tipo en `content-type`. Idempotente: si
 * esa imagen ya estaba, no pasa nada (el id sale de su contenido).
 */

/** El mismo tope que el espacio `wb-archivos` en Supabase. */
const MAX_BYTES = 10 * 1024 * 1024;

export async function POST(request: Request, ctx: RouteContext<"/api/pizarras/[id]/imagenes">) {
  const { id } = await ctx.params;
  const imagenId = request.headers.get("x-imagen-id") ?? "";
  const tipo = (request.headers.get("content-type") ?? "").split(";")[0].trim();

  if (!esIdPizarra(id)) return Response.json({ error: "Pizarra no válida" }, { status: 404 });
  if (!esIdImagen(imagenId)) return Response.json({ error: "Id de imagen no válido" }, { status: 400 });
  if (!tipo.startsWith("image/")) return Response.json({ error: "Solo se aceptan imágenes" }, { status: 415 });

  const bytes = await request.arrayBuffer();
  if (bytes.byteLength === 0) return Response.json({ error: "Imagen vacía" }, { status: 400 });
  if (bytes.byteLength > MAX_BYTES) return Response.json({ error: "La imagen pasa de 10 MB" }, { status: 413 });

  await subirImagen(id, imagenId, tipo, bytes);
  return Response.json({ ok: true });
}
