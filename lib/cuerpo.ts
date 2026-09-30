/**
 * Leer el cuerpo de una petición CON TOPE (2026-09-29, auditoría 3, AU-7):
 * antes, guardar leía 30 MB enteros (y los analizaba) antes de contestar que no
 * valían. Ahora se mira `content-length` y, si no lo trae o miente, se corta al
 * pasar del tope mientras se lee.
 */

export type Leido<T> = { ok: true; valor: T } | { ok: false; estado: 413 | 400 };

/** Los bytes del cuerpo, o 413 si pasa de `maxBytes`. */
export async function leerBytesConTope(request: Request, maxBytes: number): Promise<Leido<Uint8Array>> {
  const dice = Number(request.headers.get("content-length") ?? "");
  if (Number.isFinite(dice) && dice > maxBytes) return { ok: false, estado: 413 };
  if (!request.body) return { ok: true, valor: new Uint8Array(0) };
  const lector = request.body.getReader();
  const trozos: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      void lector.cancel().catch(() => {});
      return { ok: false, estado: 413 };
    }
    trozos.push(value);
  }
  const todo = new Uint8Array(total);
  let desde = 0;
  for (const t of trozos) {
    todo.set(t, desde);
    desde += t.byteLength;
  }
  return { ok: true, valor: todo };
}

/** El cuerpo como JSON, o 413 si pasa de `maxBytes`, o 400 si no es JSON. */
export async function leerJsonConTope(request: Request, maxBytes: number): Promise<Leido<unknown>> {
  const bytes = await leerBytesConTope(request, maxBytes);
  if (!bytes.ok) return bytes;
  try {
    return { ok: true, valor: JSON.parse(new TextDecoder().decode(bytes.valor)) };
  } catch {
    return { ok: false, estado: 400 };
  }
}

/** Topes de cada ruta: un documento grande (2.000 cosas) pesa ~1,2 MB; las imágenes van aparte. */
export const TOPE_DOCUMENTO = 25 * 1024 * 1024;
/**
 * Plan 18: una orden del MCP puede llevar imágenes (hasta 7 MB, en base64 ~9,4
 * MB: mcp/imagenes.mjs). Por debajo de los 10 MB que deja pasar el proxy de
 * Next (`proxyClientMaxBodySize`), sin tocar su configuración.
 */
export const TOPE_ORDEN_MCP = Math.floor(9.8 * 1024 * 1024);
