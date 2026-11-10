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

/**
 * EL enlace de Alejandro (2026-11-10): `PIZARRA_ENLACE` en `.env.local`, con candado
 * (https, por `tailscale serve`), el mismo en el PC, el móvil y la tablet. Sin candado
 * el navegador no deja leer el portapapeles desde el menú («Pegar» del clic derecho).
 * Tailscale pasa el `Host` tal cual (`desktop-…ts.net:8443`, medido), así que `Origin`
 * y `Host` coinciden como en cualquier otra dirección. Sin la variable, `null`.
 */
export function enlacePizarra(): URL | null {
  const enlace = process.env.PIZARRA_ENLACE?.trim();
  if (!enlace) return null;
  try {
    return new URL(enlace);
  } catch {
    return null;
  }
}

/**
 * `localhost`, cualquier `*.localhost` (el navegador los manda siempre a tu ordenador),
 * 127.0.0.1, [::1], la dirección de `PIZARRA_RED` y el nombre de `PIZARRA_ENLACE`.
 */
export function anfitrionPermitido(anfitrion: string | null | undefined): boolean {
  if (!anfitrion) return false;
  const nombre = anfitrion
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, "")
    .replace(/^\[(.*)\]$/, "$1");
  // `PIZARRA_RED` (2026-09-30, Tailscale desde 2026-10-06): la dirección de antes,
  // `100.79.70.74`. Sigue valiendo para las rutas `/api` (el MCP de una sesión vieja,
  // las pestañas abiertas); sus páginas se mandan al enlace con candado (proxy.ts)
  const red = process.env.PIZARRA_RED?.trim().toLowerCase();
  const conCandado = enlacePizarra()?.hostname.toLowerCase();
  return (
    nombre === "localhost" ||
    nombre.endsWith(".localhost") ||
    nombre === "127.0.0.1" ||
    nombre === "::1" ||
    (!!red && nombre === red) ||
    (!!conCandado && nombre === conCandado)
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

/**
 * ¿El canal del MCP (un GET de `EventSource`, que no lleva `Origin`) lo abre la propia
 * Pizarra? Vale `Origin` igual que el anfitrión o `Sec-Fetch-Site: same-origin`.
 *
 * Y, si no trae NINGUNA de las dos, también vale con un anfitrión permitido
 * (2026-11-02): en una dirección que no es segura (`http://100.79.70.74:3000`, la de
 * Tailscale) el navegador no manda `Sec-Fetch-*`, y sin esto el canal daba 403 siempre
 * y el MCP no podía montar nada. Lo que protege entonces es la llave de pestaña, que el
 * canal exige SIEMPRE después (lib/pestana.ts): `HttpOnly` y `SameSite=Strict`, así que
 * el navegador nunca la manda desde otra web. Si trae una de las dos y es de fuera, no.
 *
 * ⚠️ Y solo si la pestaña dice que SE TURNA (`seTurna`: el canal pedido con `turno=1`,
 * components/mcp/CanalMcp.tsx). En esas direcciones no hay `navigator.locks`, y una
 * pestaña con el código de antes abría cada una su canal: con 8 se acababan las 6
 * conexiones del navegador y se quedaba TODO cargando (pasó el 2026-11-02). Esas siguen
 * sin canal hasta que se recargan, pero no atascan nada.
 */
export function canalDelMismoSitio(request: Request, seTurna: boolean): boolean {
  if (vieneDeLaPizarra(request)) return true;
  const sitio = request.headers.get("sec-fetch-site");
  if (sitio) return sitio === "same-origin";
  return seTurna && !request.headers.get("origin") && anfitrionPermitido(request.headers.get("host"));
}
