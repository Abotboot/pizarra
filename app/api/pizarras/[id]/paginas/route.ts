import { vieneDeLaPizarra } from "@/lib/origen";
import { crearPagina, esIdPizarra, obtenerPizarraConPaginas } from "@/lib/pizarras";
import { cuerpoJson, DEMASIADO, demasiado, Nueva, SIN_CACHE } from "./esquemas";

/**
 * /api/pizarras/:id/paginas — las PÁGINAS de una pizarra (2026-09-28).
 *
 * GET: la pizarra con TODAS sus páginas y su dibujo, al día (su página 1
 * creada si es de antes; lo escrito por fuera, recogido: ver «el espejo» en
 * lib/pizarras.ts). Se pide desde el navegador al abrir, siempre fresca
 * (`no-store`): también al volver con «Atrás». 200 { id, nombre, paginas } ·
 * 404 si no existe o está en la papelera.
 *
 * POST: una página nueva `{ id?, despuesDe?, titulo?, documento?, vista?,
 * copiarDe? }` (vacía, duplicada o pegada; con `copiarDe`, se copian las
 * imágenes y los adjuntos de esa otra pizarra). 200 { pagina, paginas } · 404 ·
 * 403 si no viene de la propia Pizarra · 400.
 */

export async function GET(_request: Request, ctx: RouteContext<"/api/pizarras/[id]/paginas">) {
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return Response.json({ error: "pizarra" }, { status: 404, headers: SIN_CACHE });
  const pizarra = await obtenerPizarraConPaginas(id);
  if (!pizarra) return Response.json({ motivo: "papelera" }, { status: 404, headers: SIN_CACHE });
  return Response.json(pizarra, { headers: SIN_CACHE });
}

export async function POST(request: Request, ctx: RouteContext<"/api/pizarras/[id]/paginas">) {
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return Response.json({ error: "pizarra" }, { status: 404, headers: SIN_CACHE });
  if (!vieneDeLaPizarra(request)) return Response.json({ error: "origen" }, { status: 403, headers: SIN_CACHE });
  const crudo = await cuerpoJson(request);
  if (crudo === DEMASIADO) return demasiado();
  const cuerpo = Nueva.safeParse(crudo);
  if (!cuerpo.success) return Response.json({ error: "peticion" }, { status: 400, headers: SIN_CACHE });
  const resultado = await crearPagina(id, {
    ...cuerpo.data,
    documento: cuerpo.data.documento as Parameters<typeof crearPagina>[1]["documento"],
  });
  if (resultado.tipo === "papelera") {
    return Response.json({ motivo: "papelera" }, { status: 404, headers: SIN_CACHE });
  }
  return Response.json({ pagina: resultado.pagina, paginas: resultado.paginas }, { headers: SIN_CACHE });
}
