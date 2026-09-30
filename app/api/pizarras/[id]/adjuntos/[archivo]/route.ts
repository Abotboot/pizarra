import { leerBytesConTope } from "@/lib/cuerpo";
import { esArchivoAdjunto, formatoDe, TROZO_BYTES } from "@/lib/adjuntos";
import { vieneDeLaPizarra } from "@/lib/origen";
import { esIdPizarra, leerAdjunto, subirTrozoAdjunto } from "@/lib/pizarras";

/**
 * /api/pizarras/:id/adjuntos/:archivo — un vídeo, un audio o un documento.
 *
 * - PATCH: un TROZO de la subida (6 MB, o menos el último), empezando en el
 *   byte que dice la cabecera `x-desde`. Contesta `{ hecho, completo }`; 409
 *   `{ hecho }` si no iba por ahí (el navegador sigue desde donde va de verdad),
 *   y 410 si la subida ya no existe (el navegador la vuelve a empezar).
 * - GET: el archivo, entero o por RANGOS (`Range: bytes=…` → 206): así el
 *   reproductor salta a la mitad de un vídeo sin bajar lo de antes. SIN mirar la
 *   base de datos (el reproductor hace muchas peticiones seguidas) y aunque la
 *   pizarra esté en la papelera: una ficha pegada en otra pizarra apunta a la
 *   original. El tipo sale de la lista de lib/adjuntos.ts, nunca del archivo.
 */

const SIN_CACHE = { "cache-control": "no-store" };
const RANGO = /^bytes=\d*-\d*$/;
/** Lo que se pasa de la respuesta de Supabase; lo demás (sus cookies, sus cabeceras) no. */
const QUE_PASA = ["content-length", "content-range", "etag", "last-modified"];

export async function PATCH(request: Request, ctx: RouteContext<"/api/pizarras/[id]/adjuntos/[archivo]">) {
  const { id, archivo } = await ctx.params;
  if (!esIdPizarra(id) || !esArchivoAdjunto(archivo)) {
    return Response.json({ error: "archivo" }, { status: 404, headers: SIN_CACHE });
  }
  if (!vieneDeLaPizarra(request)) return Response.json({ error: "origen" }, { status: 403, headers: SIN_CACHE });
  const desde = Number(request.headers.get("x-desde"));
  if (!Number.isSafeInteger(desde) || desde < 0) {
    return Response.json({ error: "desde" }, { status: 400, headers: SIN_CACHE });
  }
  const declarado = Number(request.headers.get("content-length"));
  if (Number.isFinite(declarado) && declarado > TROZO_BYTES) {
    return Response.json({ error: "grande" }, { status: 413, headers: SIN_CACHE });
  }
  const leido = await leerBytesConTope(request, TROZO_BYTES); // AU-7: se corta al pasar del tope
  if (!leido.ok) return Response.json({ error: "grande" }, { status: 413, headers: SIN_CACHE });
  const trozo = leido.valor.buffer.slice(leido.valor.byteOffset, leido.valor.byteOffset + leido.valor.byteLength) as ArrayBuffer;

  try {
    const r = await subirTrozoAdjunto(id, archivo, desde, trozo);
    if (r.tipo === "sin-subida") return Response.json({ error: "sin-subida" }, { status: 410, headers: SIN_CACHE });
    if (r.tipo === "fuera-de-sitio") return Response.json({ hecho: r.hecho }, { status: 409, headers: SIN_CACHE });
    return Response.json({ hecho: r.hecho, completo: r.completo }, { headers: SIN_CACHE });
  } catch (error) {
    const mensaje = (error as Error).message;
    if (mensaje === "Trozo no válido") return Response.json({ error: "trozo" }, { status: 400, headers: SIN_CACHE });
    console.warn(`[adjuntos] trozo de ${archivo} en ${desde}: ${mensaje}`);
    return Response.json({ error: "caido" }, { status: 502, headers: SIN_CACHE });
  }
}

export async function GET(request: Request, ctx: RouteContext<"/api/pizarras/[id]/adjuntos/[archivo]">) {
  const { id, archivo } = await ctx.params;
  const formato = formatoDe(archivo);
  if (!esIdPizarra(id) || !esArchivoAdjunto(archivo) || !formato) {
    return new Response("No encontrado", { status: 404, headers: SIN_CACHE });
  }
  const pedido = request.headers.get("range");
  const rango = pedido && RANGO.test(pedido) ? pedido : null;

  let r: Response | null;
  try {
    r = await leerAdjunto(id, archivo, rango, request.signal);
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499 });
    console.warn(`[adjuntos] no se pudo leer ${archivo}: ${(error as Error).message}`);
    return new Response("No disponible", { status: 502, headers: SIN_CACHE });
  }
  if (!r) return new Response("No encontrado", { status: 404, headers: SIN_CACHE });

  const cabeceras = new Headers({
    "content-type": formato.mime.startsWith("text/") ? `${formato.mime}; charset=utf-8` : formato.mime,
    "accept-ranges": "bytes",
    "x-content-type-options": "nosniff",
    // El archivo no cambia nunca (su nombre lleva un uuid): se guarda en el navegador
    "cache-control": r.status === 416 ? "no-store" : "private, max-age=31536000, immutable, no-transform",
  });
  for (const nombre of QUE_PASA) {
    const valor = r.headers.get(nombre);
    if (valor) cabeceras.set(nombre, valor);
  }
  // El Word no se puede ver en el navegador: se descarga, con su nombre de verdad.
  if (formato.ext === "docx") {
    const nombre = (new URL(request.url).searchParams.get("nombre") ?? archivo).replace(/[\r\n"\\/]/g, "_").slice(0, 150);
    cabeceras.set("content-disposition", `attachment; filename="${nombre.replace(/[^\x20-\x7e]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(nombre)}`);
  } else {
    cabeceras.set("content-disposition", "inline");
  }
  return new Response(r.status === 416 ? null : r.body, { status: r.status, headers: cabeceras });
}
