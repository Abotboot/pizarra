import { leerBytesConTope } from "@/lib/cuerpo";
import { vieneDeLaPizarra } from "@/lib/origen";
import { esIdImagen, esIdPizarra, subirImagen } from "@/lib/pizarras";

/**
 * POST /api/pizarras/:id/imagenes — subir una imagen de una pizarra.
 *
 * El cuerpo son los bytes de la imagen tal cual; el id de imagen de Excalidraw
 * va en la cabecera `x-imagen-id` y el tipo en `content-type`. Idempotente: si
 * esa imagen ya estaba, no pasa nada (el id sale de su contenido).
 *
 * Solo desde la propia Pizarra (2026-09-29, auditoría 3, AU-5), con tope al
 * leer (AU-7) y mirando que los bytes SEAN del tipo que dice (su firma). Un SVG
 * se admite (Excalidraw los usa), pero se sirve sin poder ejecutar nada (ver
 * `[imagenId]/route.ts`).
 */

/** El mismo tope que el espacio `wb-archivos` en Supabase. */
const MAX_BYTES = 10 * 1024 * 1024;

/** ¿Los primeros bytes son de ese tipo de imagen? */
function firmaValida(tipo: string, b: Uint8Array): boolean {
  const empieza = (...firma: number[]) => firma.every((x, i) => b[i] === x);
  const texto = (desde: number, t: string) => [...t].every((c, i) => b[desde + i] === c.charCodeAt(0));
  switch (tipo) {
    case "image/png":
      return empieza(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
    case "image/jpeg":
      return empieza(0xff, 0xd8, 0xff);
    case "image/gif":
      return texto(0, "GIF8");
    case "image/webp":
      return texto(0, "RIFF") && texto(8, "WEBP");
    case "image/avif":
      return texto(4, "ftyp");
    case "image/bmp":
      return texto(0, "BM");
    case "image/x-icon":
    case "image/vnd.microsoft.icon":
      return empieza(0x00, 0x00, 0x01, 0x00);
    case "image/svg+xml":
      return true; // texto: se sirve «encerrado» (sin ejecutar nada)
    default:
      return false;
  }
}

export async function POST(request: Request, ctx: RouteContext<"/api/pizarras/[id]/imagenes">) {
  const { id } = await ctx.params;
  const imagenId = request.headers.get("x-imagen-id") ?? "";
  const tipo = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();

  if (!esIdPizarra(id)) return Response.json({ error: "Pizarra no válida" }, { status: 404 });
  if (!vieneDeLaPizarra(request)) return Response.json({ error: "origen" }, { status: 403 });
  if (!esIdImagen(imagenId)) return Response.json({ error: "Id de imagen no válido" }, { status: 400 });
  if (!tipo.startsWith("image/")) return Response.json({ error: "Solo se aceptan imágenes" }, { status: 415 });

  const leido = await leerBytesConTope(request, MAX_BYTES);
  if (!leido.ok) return Response.json({ error: "La imagen pasa de 10 MB" }, { status: 413 });
  const bytes = leido.valor;
  if (bytes.byteLength === 0) return Response.json({ error: "Imagen vacía" }, { status: 400 });
  if (!firmaValida(tipo, bytes)) return Response.json({ error: "No es una imagen de ese tipo" }, { status: 415 });

  await subirImagen(id, imagenId, tipo, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
  return Response.json({ ok: true });
}
