/**
 * La LLAVE DE PESTAÑA (2026-09-29, auditoría 3, AU-6): el canal del MCP y su
 * respuesta (`app/api/mcp/canal`, `app/api/mcp/respuesta`) solo aceptan a una
 * pestaña de la Pizarra de verdad. Antes bastaba con poner la cabecera `Origin`
 * (un programa la pone a su gusto) para recibir las órdenes del MCP y
 * contestarle lo que quisiera.
 *
 * Cómo: al abrir una página de la Pizarra, `proxy.ts` le da una galleta
 * `pizarra_pestana` (solo la ve el servidor: `HttpOnly`; y solo viaja desde la
 * propia Pizarra: `SameSite=Strict`) con un número al azar y su firma, hecha con
 * `PIZARRA_MCP_LLAVE` (.env.local). Firmada y no guardada: sobrevive a reiniciar
 * el servidor, y no hay que apuntar nada.
 *
 * Con Web Crypto (sin `node:crypto`): lo usa también `proxy.ts`.
 */

export const GALLETA_PESTANA = "pizarra_pestana";

const codificar = (bytes: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

async function firmar(texto: string): Promise<string | null> {
  const secreto = process.env.PIZARRA_MCP_LLAVE ?? "";
  if (secreto.length < 32) return null;
  const clave = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(`pestana:${secreto}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return codificar(await crypto.subtle.sign("HMAC", clave, new TextEncoder().encode(texto)));
}

/** Una llave nueva para una pestaña (`null` si el servidor no tiene `PIZARRA_MCP_LLAVE`). */
export async function nuevaLlavePestana(): Promise<string | null> {
  const azar = codificar(crypto.getRandomValues(new Uint8Array(18)));
  const firma = await firmar(azar);
  return firma ? `${azar}.${firma}` : null;
}

/** ¿Es una llave de pestaña firmada por este servidor? */
export async function llavePestanaValida(llave: string | null | undefined): Promise<boolean> {
  if (!llave) return false;
  const [azar, firma, sobra] = llave.split(".");
  if (!azar || !firma || sobra !== undefined) return false;
  const esperada = await firmar(azar);
  if (!esperada || esperada.length !== firma.length) return false;
  let distinto = 0;
  for (let i = 0; i < firma.length; i++) distinto |= firma.charCodeAt(i) ^ esperada.charCodeAt(i);
  return distinto === 0;
}

/** La llave de pestaña que trae una petición (de su galleta). */
export function llaveDePeticion(request: Request): string | null {
  const galletas = request.headers.get("cookie") ?? "";
  for (const trozo of galletas.split(";")) {
    const [nombre, ...valor] = trozo.trim().split("=");
    if (nombre === GALLETA_PESTANA) return decodeURIComponent(valor.join("="));
  }
  return null;
}
