import { z } from "zod";
import { leerJsonConTope } from "@/lib/cuerpo";
import {
  autorDeCliente,
  avisoAnticuado,
  fallosContexto,
  fusionarContexto,
  LIMITES,
  resumenContexto,
  revDeContexto,
  sinTextos,
} from "@/lib/contexto";
import { CambiosContextoMcp } from "@/lib/mcp/contexto";
import { comprobarLlave } from "@/lib/mcp/llave";
import { ContextoNoDisponible, esIdPizarra, guardarContexto, leerContexto } from "@/lib/pizarras";

/**
 * /api/mcp/contexto/:id — el «Contexto» de una pizarra, para el programa MCP
 * (Plan 23). Con la llave (`x-pizarra-mcp`, lib/mcp/llave.ts); sin ella, 401.
 * Va DIRECTO al servidor, como `pizarras_listar`: no hace falta la pestaña de la
 * pizarra abierta ni se mezcla con el guardado del dibujo.
 *
 * - GET → `{ contexto, aviso? }` con las fuentes SIN su texto entero (su tamaño
 *   y su principio: la IA no se llena de texto ni puede devolver como entero
 *   uno recortado). `?completo=1`: con el texto entero, más `ultimoDibujo`.
 *   `?resumen=1`: `{ resumen }` corto (lo que lleva `pizarra_leer`; `null` si no hay).
 * - PATCH `{ cambios, cliente? }` → `{ hecho, rev, resumen }`. Lo que se da
 *   sustituye a lo guardado y lo que no, se queda (`fusionarContexto`). Si
 *   alguien guarda entre medias (el panel), se lee y se mezcla otra vez, hasta 3.
 *
 * ⚠️ Nunca 503 (el programa MCP lo tomaría por «sin llave»): sin la columna
 * (migración 0006), 502 con `detalle`.
 */

const SIN_CACHE = { "cache-control": "no-store" };
/** Lo que se dice cuando el cuerpo pasa del tope antes de poder leerlo entero. */
const DETALLE_GRANDE = `El Contexto pesa más de ${LIMITES.bytes / 1024 / 1024} MB: acorta los textos de las fuentes.`;
const respuesta = (cuerpo: object, status = 200) => Response.json(cuerpo, { status, headers: SIN_CACHE });
const sinMigracion = () => respuesta({ error: "migracion", detalle: "Falta aplicar la migración 0006 (la columna contexto)" }, 502);

export async function GET(request: Request, ctx: RouteContext<"/api/mcp/contexto/[id]">) {
  const sinLlave = comprobarLlave(request);
  if (sinLlave) return sinLlave;
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return respuesta({ motivo: "pizarra" }, 404);
  const buscar = new URL(request.url).searchParams;
  try {
    const leido = await leerContexto(id);
    if (!leido) return respuesta({ motivo: "pizarra" }, 404);
    const { contexto, ultimoDibujo } = leido;
    if (buscar.get("resumen")) return respuesta({ resumen: contexto ? resumenContexto(contexto, ultimoDibujo) : null });
    const aviso = avisoAnticuado(contexto, ultimoDibujo);
    if (buscar.get("completo")) return respuesta({ contexto, ultimoDibujo, ...(aviso ? { aviso } : {}) });
    return respuesta({ contexto: contexto ? sinTextos(contexto) : null, ...(aviso ? { aviso } : {}) });
  } catch (error) {
    if (error instanceof ContextoNoDisponible) return sinMigracion();
    console.warn(`[contexto-mcp] no se pudo leer el de ${id}: ${(error as Error).message}`);
    return respuesta({ error: "caido", detalle: "La base de datos no contestó" }, 502);
  }
}

const Cuerpo = z.object({ cambios: CambiosContextoMcp, cliente: z.string().max(100).optional() }).strict();

export async function PATCH(request: Request, ctx: RouteContext<"/api/mcp/contexto/[id]">) {
  const sinLlave = comprobarLlave(request);
  if (sinLlave) return sinLlave;
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return respuesta({ motivo: "pizarra" }, 404);

  const leido = await leerJsonConTope(request, LIMITES.bytes + 64 * 1024);
  if (!leido.ok) {
    return leido.estado === 413
      ? respuesta({ error: "grande", detalle: DETALLE_GRANDE }, 413)
      : respuesta({ error: "peticion" }, leido.estado);
  }
  const datos = Cuerpo.safeParse(leido.valor);
  if (!datos.success) {
    const fallo = datos.error.issues[0];
    return respuesta({ error: "peticion", detalle: `${fallo.path.join(".") || "(raíz)"}: ${fallo.message}` }, 400);
  }
  const { cambios, cliente } = datos.data;
  if (!Object.values(cambios).some((v) => v !== undefined)) {
    return respuesta({ error: "peticion", detalle: "No hay nada que escribir: da al menos un apartado o las fuentes" }, 400);
  }
  const por = autorDeCliente(cliente);

  try {
    // el panel puede guardar entre que se lee y se escribe: se vuelve a mezclar
    for (let intento = 0; intento < 3; intento++) {
      const actual = await leerContexto(id);
      if (!actual) return respuesta({ motivo: "pizarra" }, 404);
      const nuevo = fusionarContexto(actual.contexto, cambios);
      const fallos = fallosContexto(nuevo);
      if (fallos.length) return respuesta({ error: "grande", detalle: fallos.join(" ") }, 413);
      const r = await guardarContexto(id, nuevo, revDeContexto(actual.contexto), por);
      if (r.tipo === "hecho") {
        return respuesta({ hecho: true, rev: r.contexto.rev, resumen: resumenContexto(r.contexto, actual.ultimoDibujo) });
      }
      if (r.tipo === "papelera") return respuesta({ motivo: "pizarra" }, 404);
    }
    return respuesta({ error: "conflicto", detalle: "Alguien está guardando el contexto a la vez: vuelve a intentarlo" }, 409);
  } catch (error) {
    if (error instanceof ContextoNoDisponible) return sinMigracion();
    console.warn(`[contexto-mcp] no se pudo guardar el de ${id}: ${(error as Error).message}`);
    return respuesta({ error: "caido", detalle: "La base de datos no contestó" }, 502);
  }
}
