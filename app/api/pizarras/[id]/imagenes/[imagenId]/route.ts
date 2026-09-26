import { leerImagen } from "@/lib/pizarras";

/**
 * GET /api/pizarras/:id/imagenes/:imagenId — una imagen de una pizarra.
 *
 * El navegador se la pide al servidor de la Pizarra, no a Supabase: así el
 * navegador no habla con ningún dominio externo (la prueba de privacidad sigue
 * dando 0) y el espacio `wb-archivos` puede seguir siendo privado.
 */
export async function GET(_request: Request, ctx: RouteContext<"/api/pizarras/[id]/imagenes/[imagenId]">) {
  const { id, imagenId } = await ctx.params;
  const imagen = await leerImagen(id, imagenId);
  if (!imagen) return new Response("No encontrada", { status: 404 });
  return new Response(imagen, {
    headers: {
      "content-type": imagen.type || "application/octet-stream",
      // El id sale del contenido: la misma dirección es siempre la misma imagen.
      "cache-control": "private, max-age=31536000, immutable",
    },
  });
}
