import { NextResponse, type NextRequest } from "next/server";
import { anfitrionPermitido, enlacePizarra } from "@/lib/origen";
import { GALLETA_PESTANA, llavePestanaValida, nuevaLlavePestana } from "@/lib/pestana";

/**
 * Lo que pasa ANTES de cada petición a la Pizarra (en Next 16, «proxy» es lo que
 * antes se llamaba «middleware»). Tres cosas (2026-09-29, auditoría 3):
 *
 * 1. AU-3: solo se atiende a tu ordenador (`localhost`, `*.localhost`,
 *    127.0.0.1 y [::1]). Con el truco del «DNS rebinding», una web mala apunta
 *    su nombre a 127.0.0.1: su `Host` es su nombre, y aquí se corta.
 * 2. AU-8 (opción A de Alejandro): la Pizarra vive en `pizarra.localhost`, con
 *    sus propias galletas: así no puede leer la sesión de AI Studio, que vive
 *    en `localhost`. Las PÁGINAS pedidas en `localhost` o 127.0.0.1 se mandan
 *    allí (las rutas `/api` no: una pestaña vieja o el MCP siguen funcionando).
 *    Desde el 2026-10-06, con `PIZARRA_RED` puesta (Tailscale), se mandan a ESA
 *    dirección —el único enlace de Alejandro en PC, móvil y tablet— y
 *    `pizarra.localhost` queda solo como salida de emergencia, sin anunciarlo.
 *    Desde el 2026-11-10, con `PIZARRA_ENLACE` (https por `tailscale serve`), las
 *    páginas de tu ordenador Y de `PIZARRA_RED` van a ese enlace con candado.
 * 3. AU-6: cada página lleva su «llave de pestaña» (lib/pestana.ts), que piden
 *    el canal del MCP y su respuesta.
 */
export async function proxy(request: NextRequest) {
  const anfitrion = request.headers.get("host");
  if (!anfitrionPermitido(anfitrion)) {
    return new NextResponse("Esta dirección no es la de la Pizarra", { status: 403 });
  }
  const url = request.nextUrl;
  const esApi = url.pathname.startsWith("/api/");
  const nombre = (anfitrion ?? "").toLowerCase().replace(/:\d+$/, "");
  const puerto = (anfitrion ?? "").match(/:(\d+)$/)?.[1];

  // 2026-11-10: con `PIZARRA_ENLACE` (el enlace con candado), las páginas pedidas en
  // las direcciones de antes (tu ordenador y la de `PIZARRA_RED`) van a él
  const conCandado = enlacePizarra();
  const red = process.env.PIZARRA_RED?.trim().toLowerCase();
  const deTuOrdenador = nombre === "localhost" || nombre === "127.0.0.1" || nombre === "[::1]";
  if (!esApi && request.method === "GET" && conCandado && (deTuOrdenador || (!!red && nombre === red))) {
    return NextResponse.redirect(new URL(`${url.pathname}${url.search}`, conCandado), 307);
  }
  if (!esApi && request.method === "GET" && deTuOrdenador) {
    const destino = new URL(`${url.pathname}${url.search}`, `http://${red || "pizarra.localhost"}${puerto ? `:${puerto}` : ""}`);
    return NextResponse.redirect(destino, 307);
  }

  const respuesta = NextResponse.next();
  if (!esApi && request.method === "GET" && !(await llavePestanaValida(request.cookies.get(GALLETA_PESTANA)?.value))) {
    const llave = await nuevaLlavePestana();
    if (llave) respuesta.cookies.set(GALLETA_PESTANA, llave, { httpOnly: true, sameSite: "strict", path: "/" });
  }
  return respuesta;
}

export const config = {
  // todo menos lo estático (el código de Next, las letras, pdf.js y los iconos)
  matcher: ["/((?!_next/|fonts/|pdfjs/|iconos/|favicon\\.ico).*)"],
};
