import { z } from "zod";
import { leerJsonConTope, TOPE_DOCUMENTO } from "@/lib/cuerpo";
import { vieneDeLaPizarra } from "@/lib/origen";
import { esIdPizarra, guardarPizarra } from "@/lib/pizarras";

/**
 * PUT /api/pizarras/:id — guardar una pizarra.
 *
 * Es una ruta y no una Server Action a propósito: en esta versión de Next las
 * Server Actions tienen un tope de 1 MB por petición, y una pizarra grande lo
 * supera. Las imágenes NO vienen aquí: se suben aparte (ver `imagenes/`).
 *
 * Respuestas: 200 { version } · 409 { versionActual } si otra pestaña guardó
 * antes OTRO dibujo (si guardó este mismo, es 200: ver `guardarPizarra`) ·
 * 404 si no existe o está en la papelera · 400 si el cuerpo no vale.
 */

const Cuerpo = z.object({
  version: z.number().int().nonnegative(),
  // El documento de Excalidraw se guarda ENTERO (Golden Rule #3): se comprueba
  // que tiene la forma mínima, y todo lo demás pasa tal cual.
  documento: z.looseObject({
    elements: z.array(z.unknown()),
    appState: z.record(z.string(), z.unknown()),
  }),
  vista: z
    .object({
      scrollX: z.number().finite(),
      scrollY: z.number().finite(),
      zoom: z.number().positive().finite(),
    })
    .nullable(),
});

export async function PUT(request: Request, ctx: RouteContext<"/api/pizarras/[id]">) {
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return Response.json({ error: "Pizarra no válida" }, { status: 404 });
  // AU-5: solo desde la propia Pizarra, como las demás rutas que escriben
  if (!vieneDeLaPizarra(request)) return Response.json({ error: "origen" }, { status: 403 });
  // AU-7: con tope, sin leer entero lo que pasa de él
  const leido = await leerJsonConTope(request, TOPE_DOCUMENTO);
  if (!leido.ok && leido.estado === 413) return Response.json({ error: "grande" }, { status: 413 });

  let cuerpo: z.infer<typeof Cuerpo>;
  try {
    if (!leido.ok) throw new Error("no es JSON");
    cuerpo = Cuerpo.parse(leido.valor);
  } catch {
    return Response.json({ error: "El contenido no es una pizarra válida" }, { status: 400 });
  }

  const resultado = await guardarPizarra(id, cuerpo.version, cuerpo.documento, cuerpo.vista);
  switch (resultado.tipo) {
    case "guardado":
      return Response.json({ version: resultado.version });
    case "conflicto":
      return Response.json({ versionActual: resultado.versionActual }, { status: 409 });
    case "no-existe":
      return Response.json({ error: "La pizarra no existe" }, { status: 404 });
  }
}
