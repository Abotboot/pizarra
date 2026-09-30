import { estiloDeFila } from "@/lib/estilos/filas";
import { ESTILOS_FABRICA } from "@/lib/estilos/modelo";
import { comprobarLlave } from "@/lib/mcp/llave";
import { listarEstilos } from "@/lib/pizarras";

/**
 * /api/mcp/estilos — los estilos, para el programa MCP (Plan 20), con la llave
 * (`x-pizarra-mcp`; sin ella, 401): los de fábrica y los del cliente (si la tabla
 * no existe aún, solo los de fábrica).
 */
export async function GET(request: Request) {
  const sinLlave = comprobarLlave(request);
  if (sinLlave) return sinLlave;
  const resumen = (e: { id: string; nombre: string; letras?: { titulo: string; cuerpo: string } | null }) => ({
    id: e.id,
    nombre: e.nombre,
    letras: e.letras ?? null,
  });
  let propios: ReturnType<typeof resumen>[] = [];
  try {
    propios = (await listarEstilos())
      .map(estiloDeFila)
      .filter((e) => e !== null)
      .map(resumen);
  } catch {
    // sin la tabla (migración 0005): solo los de fábrica
  }
  return Response.json({ fabrica: ESTILOS_FABRICA.map(resumen), tuyos: propios }, { headers: { "cache-control": "no-store" } });
}
