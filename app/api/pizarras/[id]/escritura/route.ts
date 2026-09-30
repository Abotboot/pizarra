import { leerBytesConTope } from "@/lib/cuerpo";
import { ErrorEscritura, leerEscritura } from "@/lib/escritura";
import { esIdPizarra } from "@/lib/pizarras";

/**
 * /api/pizarras/:id/escritura — «Pasar a texto»: recibe la imagen de unos
 * trazos hechos a mano (PNG, la hace la pizarra con `exportToBlob`) y contesta
 * `{ esTexto, texto }`. Quien lee es Gemini, desde `lib/escritura.ts`: la clave
 * nunca sale del servidor.
 *
 * Cada llamada CUESTA (céntimos), así que antes de llamar:
 * - la petición tiene que venir de la propia Pizarra (cabecera `Origin`);
 * - PNG de verdad y como mucho 1 MB (la pizarra manda ≤ 1024 px: decenas de KB);
 * - como mucho 20 lecturas por minuto por pizarra y 60 en total.
 * ⚠️ Hoy la Pizarra no tiene login: antes de publicarla, esto necesita saber
 * QUIÉN llama (ver el techo del Plan 5).
 */

const MAX_BYTES = 1024 * 1024;
const FIRMA_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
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

function vieneDeLaPizarra(request: Request): boolean {
  const origen = request.headers.get("origin");
  const anfitrion = request.headers.get("host");
  if (!origen || !anfitrion) return false;
  try {
    return new URL(origen).host === anfitrion;
  } catch {
    return false;
  }
}

const ESTADOS: Record<ErrorEscritura["codigo"], number> = {
  "sin-clave": 503,
  clave: 502,
  cuota: 429,
  modelo: 502,
  caido: 502,
};

export async function POST(request: Request, ctx: RouteContext<"/api/pizarras/[id]/escritura">) {
  const { id } = await ctx.params;
  if (!esIdPizarra(id)) return Response.json({ error: "pizarra" }, { status: 404 });
  if (!vieneDeLaPizarra(request)) return Response.json({ error: "origen" }, { status: 403 });
  const tipo = (request.headers.get("content-type") ?? "").split(";")[0].trim();
  if (tipo !== "image/png") return Response.json({ error: "formato" }, { status: 415 });
  const leido = await leerBytesConTope(request, MAX_BYTES); // AU-7: se corta al pasar del tope
  if (!leido.ok) return Response.json({ error: "formato" }, { status: 413 });
  const bytes = leido.valor;
  if (bytes.byteLength < FIRMA_PNG.length || FIRMA_PNG.some((b, i) => bytes[i] !== b)) {
    return Response.json({ error: "formato" }, { status: 413 });
  }
  if (!dentroDelLimite(id)) return Response.json({ error: "limite" }, { status: 429 });

  try {
    const { lectura, uso } = await leerEscritura(bytes);
    // Para medir lo que cuesta cada lectura (sin el texto: es de quien escribe).
    console.info(
      `[escritura] ${uso.entrada}+${uso.salida} tokens · ${uso.usd.toFixed(6)} $ · ${uso.ms} ms · ${
        lectura.esTexto ? `texto de ${lectura.texto.length} letras` : "no es texto"
      }`,
    );
    return Response.json(lectura, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (error instanceof ErrorEscritura) {
      console.warn(`[escritura] ${error.codigo}: ${error.message}`);
      return Response.json({ error: error.codigo }, { status: ESTADOS[error.codigo] });
    }
    console.error("[escritura]", error);
    return Response.json({ error: "caido" }, { status: 500 });
  }
}
