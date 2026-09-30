import { leerJsonConTope } from "@/lib/cuerpo";
import { formatoDe, LIMITE_BYTES } from "@/lib/adjuntos";
import { vieneDeLaPizarra } from "@/lib/origen";
import { copiarAdjuntoDe, esIdPizarra, iniciarSubidaAdjunto, pizarraActiva } from "@/lib/pizarras";

/**
 * /api/pizarras/:id/adjuntos — EMPEZAR la subida de un vídeo, un audio o un
 * documento: `{ archivo: "adjunto-<uuid>.<ext>", bytes }` → `{ hecho }` (por
 * dónde seguir; 0 si es nueva) o `{ completo: true }` si ya estaba subido.
 * Los trozos van después a /adjuntos/:archivo (PATCH). Por trozos y no de una
 * vez: ver lib/pizarras.ts («Adjuntos»).
 *
 * El nombre lo pone el navegador (así la ficha sabe dónde está su archivo desde
 * el primer momento) y aquí se comprueba entero: `adjunto-`, un uuid y una
 * extensión de la lista de lib/adjuntos.ts.
 *
 * Y `{ copiarDe: { pizarra, archivo } }` (AU-60): COPIAR aquí el adjunto de
 * otra pizarra (una ficha pegada desde ella) → `{ hecho: true }` o 404
 * `no-existe`.
 */

const NOMBRE = /^adjunto-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]{1,8}$/;
const SIN_CACHE = { "cache-control": "no-store" };

export async function POST(request: Request, ctx: RouteContext<"/api/pizarras/[id]/adjuntos">) {
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return Response.json({ error: "pizarra" }, { status: 404, headers: SIN_CACHE });
  if (!vieneDeLaPizarra(request)) return Response.json({ error: "origen" }, { status: 403, headers: SIN_CACHE });

  const leido = await leerJsonConTope(request, 16 * 1024); // AU-7
  if (!leido.ok) return Response.json({ error: "peticion" }, { status: leido.estado, headers: SIN_CACHE });
  const cuerpo = leido.valor;
  const { copiarDe } = (cuerpo ?? {}) as { copiarDe?: { pizarra?: unknown; archivo?: unknown } };
  if (copiarDe) {
    const { pizarra, archivo } = copiarDe;
    if (typeof pizarra !== "string" || !esIdPizarra(pizarra) || typeof archivo !== "string" || !NOMBRE.test(archivo)) {
      return Response.json({ error: "peticion" }, { status: 400, headers: SIN_CACHE });
    }
    if (!formatoDe(archivo)) return Response.json({ error: "formato" }, { status: 415, headers: SIN_CACHE });
    if (!(await pizarraActiva(id))) return Response.json({ error: "pizarra" }, { status: 404, headers: SIN_CACHE });
    try {
      return (await copiarAdjuntoDe(pizarra, archivo, id)) === "hecho"
        ? Response.json({ hecho: true }, { headers: SIN_CACHE })
        : Response.json({ error: "no-existe" }, { status: 404, headers: SIN_CACHE });
    } catch (error) {
      console.warn(`[adjuntos] no se pudo copiar ${archivo}: ${(error as Error).message}`);
      return Response.json({ error: "caido" }, { status: 502, headers: SIN_CACHE });
    }
  }
  const { archivo, bytes } = (cuerpo ?? {}) as { archivo?: unknown; bytes?: unknown };
  if (typeof archivo !== "string" || !NOMBRE.test(archivo)) {
    return Response.json({ error: "nombre" }, { status: 400, headers: SIN_CACHE });
  }
  if (!formatoDe(archivo)) return Response.json({ error: "formato" }, { status: 415, headers: SIN_CACHE });
  if (typeof bytes !== "number" || !Number.isSafeInteger(bytes) || bytes <= 0) {
    return Response.json({ error: "tamano" }, { status: 400, headers: SIN_CACHE });
  }
  if (bytes > LIMITE_BYTES) return Response.json({ error: "grande" }, { status: 413, headers: SIN_CACHE });
  if (!(await pizarraActiva(id))) return Response.json({ error: "pizarra" }, { status: 404, headers: SIN_CACHE });

  try {
    const inicio = await iniciarSubidaAdjunto(id, archivo, bytes);
    return Response.json(inicio.tipo === "ya-subido" ? { completo: true } : { hecho: inicio.hecho }, {
      headers: SIN_CACHE,
    });
  } catch (error) {
    console.warn(`[adjuntos] no se pudo empezar ${archivo}: ${(error as Error).message}`);
    return Response.json({ error: "caido" }, { status: 502, headers: SIN_CACHE });
  }
}
