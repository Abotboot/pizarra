import { leerJsonConTope } from "@/lib/cuerpo";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { normalizar } from "@/lib/fechas";
import { comprobarLlave } from "@/lib/mcp/llave";
import { crearPizarra, listarPizarras, renombrarPizarra } from "@/lib/pizarras";

/**
 * /api/mcp/pizarras — las pizarras, para el programa MCP (Plan 14). Con la
 * llave (`x-pizarra-mcp`, lib/mcp/llave.ts); sin ella, 401.
 *
 * GET `?buscar=`: las pizarras vivas (sin la papelera), las más recientes
 * primero, SIN sus dibujos (Golden Rule #8). POST `{ nombre }`: una pizarra
 * nueva con ese nombre (lo mismo que «Nueva pizarra» del panel, que es una
 * acción del servidor y no se puede llamar desde fuera).
 */

const SIN_CACHE = { "cache-control": "no-store" };
const MAX_LISTA = 200;

export async function GET(request: Request) {
  const sinLlave = comprobarLlave(request);
  if (sinLlave) return sinLlave;
  const buscar = normalizar(new URL(request.url).searchParams.get("buscar") ?? "").trim();
  const todas = await listarPizarras({ tipo: "todas" });
  const pizarras = todas
    .filter((p) => !buscar || normalizar(p.nombre).includes(buscar))
    .slice(0, MAX_LISTA)
    .map((p) => ({ id: p.id, nombre: p.nombre, actualizadaEn: p.actualizadaEn, favorita: p.favorita }));
  return Response.json({ pizarras, total: todas.length }, { headers: SIN_CACHE });
}

const Nueva = z.object({ nombre: z.string().trim().min(1).max(120) }).strict();

export async function POST(request: Request) {
  const sinLlave = comprobarLlave(request);
  if (sinLlave) return sinLlave;
  const leido = await leerJsonConTope(request, 16 * 1024); // AU-7
  const datos = Nueva.safeParse(leido.ok ? leido.valor : undefined);
  if (!datos.success) return Response.json({ error: "peticion" }, { status: 400, headers: SIN_CACHE });
  const id = await crearPizarra(null);
  await renombrarPizarra(id, datos.data.nombre);
  // el panel («Mis pizarras») la enseña al volver
  revalidatePath("/", "layout");
  return Response.json({ id, nombre: datos.data.nombre }, { headers: SIN_CACHE });
}
