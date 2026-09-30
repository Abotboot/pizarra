import { vieneDeLaPizarra } from "@/lib/origen";
import {
  cambiarPagina,
  eliminarPagina,
  esIdPizarra,
  guardarPagina,
  guardarVistaPagina,
  obtenerPagina,
  restaurarPagina,
  type Documento,
} from "@/lib/pizarras";
import { Cambio, cuerpoJson, DEMASIADO, demasiado, Guardar, SIN_CACHE } from "../esquemas";

/**
 * /api/pizarras/:id/paginas/:pagina — UNA página (2026-09-28).
 *
 * GET: la página con su dibujo (para ponerse al día o para pegarla en otra
 * pizarra). PUT: guardar su dibujo `{ version, documento, vista }` SOLO si nadie
 * la guardó desde esa versión. PATCH: una cosa cada vez: `{ vista }` (sin subir
 * la versión), `{ titulo }`, `{ bloqueada }`, `{ posicion }` o `{ restaurar:
 * true }` (el «Deshacer» de eliminar). DELETE: eliminarla (se esconde).
 *
 * Respuestas: 200 · 409 { versionActual } si otra pestaña guardó OTRO dibujo ·
 * 409 { motivo: "ultima" } al eliminar la única · 410 { motivo: "pagina" } si
 * la página ya no está (se borró en otra pestaña) · 404 { motivo: "papelera" }
 * si la pizarra está en la papelera · 403 si no viene de la propia Pizarra ·
 * 400 si el cuerpo no vale.
 */

type Ctx = RouteContext<"/api/pizarras/[id]/paginas/[pagina]">;

const papelera = () => Response.json({ motivo: "papelera" }, { status: 404, headers: SIN_CACHE });
const sinPagina = () => Response.json({ motivo: "pagina" }, { status: 410, headers: SIN_CACHE });
const noVale = () => Response.json({ error: "peticion" }, { status: 400, headers: SIN_CACHE });

/** Los ids y el origen, comprobados. `null` si todo vale. */
async function comprobar(request: Request, ctx: Ctx, conOrigen: boolean) {
  const { id, pagina } = await ctx.params;
  if (!esIdPizarra(id)) return { error: Response.json({ error: "pizarra" }, { status: 404, headers: SIN_CACHE }) };
  if (!esIdPizarra(pagina)) return { error: sinPagina() };
  if (conOrigen && !vieneDeLaPizarra(request)) {
    return { error: Response.json({ error: "origen" }, { status: 403, headers: SIN_CACHE }) };
  }
  return { id, pagina };
}

export async function GET(request: Request, ctx: Ctx) {
  const c = await comprobar(request, ctx, false);
  if ("error" in c) return c.error;
  const pagina = await obtenerPagina(c.id, c.pagina);
  if (!pagina) return sinPagina();
  return Response.json({ pagina }, { headers: SIN_CACHE });
}

export async function PUT(request: Request, ctx: Ctx) {
  const c = await comprobar(request, ctx, true);
  if ("error" in c) return c.error;
  const crudo = await cuerpoJson(request);
  if (crudo === DEMASIADO) return demasiado();
  const cuerpo = Guardar.safeParse(crudo);
  if (!cuerpo.success) return noVale();
  const { version, documento, vista } = cuerpo.data;
  const r = await guardarPagina(c.id, c.pagina, version, documento as Documento, vista);
  switch (r.tipo) {
    case "guardado":
      return Response.json({ version: r.version, paginas: r.paginas, esPrimera: r.esPrimera }, { headers: SIN_CACHE });
    case "conflicto":
      return Response.json({ versionActual: r.versionActual }, { status: 409, headers: SIN_CACHE });
    case "pagina-borrada":
      return sinPagina();
    case "papelera":
      return papelera();
  }
}

export async function PATCH(request: Request, ctx: Ctx) {
  const c = await comprobar(request, ctx, true);
  if ("error" in c) return c.error;
  const crudo = await cuerpoJson(request, 64 * 1024);
  if (crudo === DEMASIADO) return demasiado();
  const cuerpo = Cambio.safeParse(crudo);
  if (!cuerpo.success) return noVale();
  const cambio = cuerpo.data;

  if ("vista" in cambio) {
    const r = await guardarVistaPagina(c.id, c.pagina, cambio.vista);
    if (r.tipo === "papelera") return papelera();
    if (r.tipo === "pagina-borrada") return sinPagina();
    return Response.json({ ok: true }, { headers: SIN_CACHE });
  }
  if ("restaurar" in cambio) {
    const r = await restaurarPagina(c.id, c.pagina);
    if (r.tipo === "papelera") return papelera();
    if (r.tipo === "pagina-borrada") return sinPagina();
    return Response.json({ pagina: r.pagina, paginas: r.paginas }, { headers: SIN_CACHE });
  }
  const r = await cambiarPagina(c.id, c.pagina, cambio);
  if (r.tipo === "papelera") return papelera();
  if (r.tipo === "pagina-borrada") return sinPagina();
  return Response.json({ paginas: r.paginas }, { headers: SIN_CACHE });
}

export async function DELETE(request: Request, ctx: Ctx) {
  const c = await comprobar(request, ctx, true);
  if ("error" in c) return c.error;
  const r = await eliminarPagina(c.id, c.pagina);
  switch (r.tipo) {
    case "hecho":
      return Response.json({ paginas: r.paginas }, { headers: SIN_CACHE });
    case "ultima":
      return Response.json({ motivo: "ultima" }, { status: 409, headers: SIN_CACHE });
    case "pagina-borrada":
      return sinPagina();
    case "papelera":
      return papelera();
  }
}
