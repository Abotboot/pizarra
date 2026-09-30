import { leerJsonConTope } from "@/lib/cuerpo";
import { vieneDeLaPizarra } from "@/lib/origen";
import { esIdPizarra, pizarraActiva } from "@/lib/pizarras";
import { reconocerEnlace } from "@/lib/publicaciones";
import { buscarPublicacion, ErrorRedes } from "@/lib/redes";

/**
 * /api/pizarras/:id/publicaciones — Plan 11: recibe `{ enlace }` (una
 * publicación de Instagram, TikTok, X o YouTube) y contesta lo que hace falta
 * para dibujar su ficha, con la PORTADA ya descargada. Quien habla con las redes
 * es `lib/redes.ts`; el navegador nunca (hasta que se le da al play).
 *
 * Gratis, pero cada llamada son unas cuantas peticiones a una red (que puede
 * frenar), así que antes:
 * - la petición tiene que venir de la propia Pizarra (cabecera `Origin`);
 * - el enlace tiene que ser de una publicación de las 4 redes;
 * - como mucho 20 por minuto por pizarra y 60 en total (como «Pasar a texto»);
 * - y la pizarra, viva (no en la papelera).
 * ⚠️ Sin login: antes de publicarla, esto necesita saber QUIÉN llama.
 */

const SIN_CACHE = { "cache-control": "no-store" };
const MAX_CUERPO = 4096;
const VENTANA_MS = 60_000;
const MAX_POR_PIZARRA = 20;
const MAX_TOTAL = 60;

// En memoria del servidor: se vacía al reiniciarlo, que es lo que se quiere.
const llamadas = new Map<string, number[]>();

function dentroDelLimite(id: string): boolean {
  const ahora = Date.now();
  const recientes = (clave: string) => (llamadas.get(clave) ?? []).filter((t) => ahora - t < VENTANA_MS);
  const dePizarra = recientes(id);
  const totales = recientes("*");
  if (dePizarra.length >= MAX_POR_PIZARRA || totales.length >= MAX_TOTAL) return false;
  llamadas.set(id, [...dePizarra, ahora]);
  llamadas.set("*", [...totales, ahora]);
  return true;
}

const respuesta = (cuerpo: unknown, status = 200) => Response.json(cuerpo, { status, headers: SIN_CACHE });

const ESTADOS: Record<ErrorRedes["codigo"], number> = {
  "no-disponible": 404,
  caido: 502,
  "no-enlace": 400,
  "otra-red": 400,
  perfil: 400,
};

export async function POST(request: Request, ctx: RouteContext<"/api/pizarras/[id]/publicaciones">) {
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return respuesta({ error: "pizarra" }, 404);
  if (!vieneDeLaPizarra(request)) return respuesta({ error: "origen" }, 403);
  const leido = await leerJsonConTope(request, MAX_CUERPO); // AU-7: se corta al pasar del tope
  if (!leido.ok) return respuesta({ error: "no-enlace" }, leido.estado);
  const enlace = (leido.valor as { enlace?: unknown } | null)?.enlace;
  if (typeof enlace !== "string") return respuesta({ error: "no-enlace" }, 400);
  const reconocido = reconocerEnlace(enlace);
  if (!reconocido.ok) return respuesta({ error: reconocido.motivo === "vacio" ? "no-enlace" : reconocido.motivo }, 400);
  if (!dentroDelLimite(id)) return respuesta({ error: "limite" }, 429);
  if (!(await pizarraActiva(id))) return respuesta({ error: "papelera" }, 404);

  const origen = new URL(request.headers.get("origin")!).origin;
  const inicio = Date.now();
  try {
    const publicacion = await buscarPublicacion(enlace, origen);
    console.info(
      `[publicaciones] ${publicacion.red} ${publicacion.tipo} · portada ${publicacion.portada ? `${Math.round(publicacion.portada.length / 1024)} KB` : "no"} · ${Date.now() - inicio} ms`,
    );
    return respuesta(publicacion);
  } catch (error) {
    if (error instanceof ErrorRedes) {
      console.warn(`[publicaciones] ${error.codigo}: ${error.message}`);
      return respuesta({ error: error.codigo }, ESTADOS[error.codigo]);
    }
    console.error("[publicaciones]", error);
    return respuesta({ error: "caido" }, 502);
  }
}
