/**
 * ¿La petición viene de la PROPIA Pizarra? El navegador pone la cabecera
 * `Origin` en los POST y PATCH, y no la puede falsear una página de otro sitio.
 * (La misma comprobación que app/api/pizarras/[id]/escritura/route.ts.)
 * ⚠️ Sin login, esto NO dice quién llama: antes de publicar, hace falta saberlo.
 *
 * Y el ANFITRIÓN tiene que ser tu ordenador (2026-09-29, auditoría 3, AU-3):
 * con el truco del «DNS rebinding», una web mala apunta SU nombre a
 * 127.0.0.1 y manda `Host` y `Origin` iguales (los dos con su nombre): sin esto,
 * pasaba. Lo mira también `proxy.ts` en TODAS las peticiones.
 */

/** `localhost`, cualquier `*.localhost` (el navegador los manda siempre a tu ordenador), 127.0.0.1 y [::1]. */
export function anfitrionPermitido(anfitrion: string | null | undefined): boolean {
  if (!anfitrion) return false;
  const nombre = anfitrion
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, "")
    .replace(/^\[(.*)\]$/, "$1");
  // Para PROBAR en el teléfono (2026-09-30): arrancando con `PIZARRA_RED=<la dirección
  // del ordenador en la wifi>`, también esa. Sin ella (lo normal), solo tu ordenador
  const red = process.env.PIZARRA_RED?.trim().toLowerCase();
  return (
    nombre === "localhost" ||
    nombre.endsWith(".localhost") ||
    nombre === "127.0.0.1" ||
    nombre === "::1" ||
    (!!red && nombre === red)
  );
}

export function vieneDeLaPizarra(request: Request): boolean {
  const origen = request.headers.get("origin");
  const anfitrion = request.headers.get("host");
  if (!origen || !anfitrion || !anfitrionPermitido(anfitrion)) return false;
  try {
    return new URL(origen).host === anfitrion;
  } catch {
    return false;
  }
}
