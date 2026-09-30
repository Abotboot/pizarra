/**
 * Un identificador nuevo (un UUID v4), también fuera de «https» (2026-09-30):
 * `crypto.randomUUID` solo existe en un sitio seguro (https o tu ordenador), y
 * al abrir la Pizarra desde el teléfono por la wifi (`http://192.168.…`) no
 * estaba: poner un icono, un gráfico, una tabla o un adjunto fallaba. Con
 * `getRandomValues`, que sí está siempre, sale un UUID igual de válido.
 */
export function idNuevo(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40; // versión 4
  b[8] = (b[8] & 0x3f) | 0x80; // variante
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
