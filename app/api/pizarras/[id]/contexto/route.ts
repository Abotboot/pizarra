import { leerJsonConTope } from "@/lib/cuerpo";
import { comoContexto, fallosContexto, LIMITES } from "@/lib/contexto";
import { vieneDeLaPizarra } from "@/lib/origen";
import { ContextoNoDisponible, esIdPizarra, guardarContexto, leerContexto } from "@/lib/pizarras";

/**
 * /api/pizarras/:id/contexto — el «Contexto» de una pizarra (Plan 23), aparte
 * del dibujo y de los Apuntes. Lo usa el panel «Contexto»; el MCP tiene el suyo
 * (`/api/mcp/contexto/:id`, con la llave).
 *
 * - GET → `{ contexto, ultimoDibujo }` SIN caché (el panel lo pide cada vez que
 *   se abre, para ver lo que la IA escribió entre medias). `ultimoDibujo` es la
 *   fecha del último dibujo guardado: con ella el panel avisa de que la pizarra
 *   «cambió después».
 * - PUT `{ contexto, base }` → `{ hecho, contexto }` (con su versión y sus fechas,
 *   que pone el SERVIDOR). `base` es la versión sobre la que se escribió: si otra
 *   pestaña o la IA guardó entre medias, 409 con lo de ahora (no se pisan). Solo
 *   desde la propia Pizarra (Origin, 403), con un id válido (404), bien formado
 *   (400), dentro de los límites de lib/contexto.ts (413) y con la pizarra viva
 *   (404: en la papelera no se escribe).
 * - Sin la columna (migración 0006 sin aplicar): 502 `migracion`; abrir y dibujar
 *   siguen igual (ninguna otra ruta pide esta columna).
 */

const SIN_CACHE = { "cache-control": "no-store" };
/** Lo que se dice cuando el cuerpo pasa del tope antes de poder leerlo entero. */
const DETALLE_GRANDE = `El Contexto pesa más de ${LIMITES.bytes / 1024 / 1024} MB: acorta los textos de las fuentes.`;
const respuesta = (cuerpo: object, status = 200) => Response.json(cuerpo, { status, headers: SIN_CACHE });
const sinMigracion = () => respuesta({ error: "migracion", detalle: "Falta aplicar la migración 0006" }, 502);

export async function GET(_request: Request, ctx: RouteContext<"/api/pizarras/[id]/contexto">) {
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return respuesta({ error: "pizarra" }, 404);
  try {
    const leido = await leerContexto(id);
    return leido ? respuesta(leido) : respuesta({ error: "pizarra" }, 404);
  } catch (error) {
    if (error instanceof ContextoNoDisponible) return sinMigracion();
    console.warn(`[contexto] no se pudo leer el de ${id}: ${(error as Error).message}`);
    return respuesta({ error: "caido" }, 502);
  }
}

export async function PUT(request: Request, ctx: RouteContext<"/api/pizarras/[id]/contexto">) {
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return respuesta({ error: "pizarra" }, 404);
  if (!vieneDeLaPizarra(request)) return respuesta({ error: "origen" }, 403);

  const leido = await leerJsonConTope(request, LIMITES.bytes + 64 * 1024); // AU-7: se corta al pasar del tope
  if (!leido.ok) {
    return leido.estado === 413
      ? respuesta({ error: "grande", detalle: DETALLE_GRANDE }, 413)
      : respuesta({ error: "peticion" }, leido.estado);
  }
  const cuerpo = leido.valor as { contexto?: unknown; base?: unknown } | null;
  const contexto = comoContexto(cuerpo?.contexto);
  if (!contexto) return respuesta({ error: "peticion" }, 400);
  // sin `base` (no debería pasar): la que diga el contexto, o 0
  const base = cuerpo?.base ?? contexto.rev ?? 0;
  if (typeof base !== "number" || !Number.isInteger(base) || base < 0) return respuesta({ error: "peticion" }, 400);
  const fallos = fallosContexto(contexto);
  if (fallos.length) return respuesta({ error: "grande", detalle: fallos.join(" ") }, 413);

  try {
    const r = await guardarContexto(id, contexto, base, "a mano");
    if (r.tipo === "hecho") return respuesta({ hecho: true, contexto: r.contexto });
    if (r.tipo === "conflicto") return respuesta({ error: "conflicto", contexto: r.contexto }, 409);
    return respuesta({ error: "pizarra" }, 404);
  } catch (error) {
    if (error instanceof ContextoNoDisponible) return sinMigracion();
    console.warn(`[contexto] no se pudo guardar el de ${id}: ${(error as Error).message}`);
    return respuesta({ error: "caido" }, 502);
  }
}
