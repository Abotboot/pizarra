/**
 * ¿La petición viene de la PROPIA Pizarra? El navegador pone la cabecera
 * `Origin` en los POST y PATCH, y no la puede falsear una página de otro sitio.
 * (La misma comprobación que app/api/pizarras/[id]/escritura/route.ts.)
 * ⚠️ Sin login, esto NO dice quién llama: antes de publicar, hace falta saberlo.
 */
export function vieneDeLaPizarra(request: Request): boolean {
  const origen = request.headers.get("origin");
  const anfitrion = request.headers.get("host");
  if (!origen || !anfitrion) return false;
  try {
    return new URL(origen).host === anfitrion;
  } catch {
    return false;
  }
}
