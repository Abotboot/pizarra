import { z } from "zod";

/**
 * Lo que aceptan las rutas de las PÁGINAS (2026-09-28). El documento de
 * Excalidraw se guarda ENTERO (Golden Rule #3): se comprueba la forma mínima y
 * todo lo demás pasa tal cual, como en la ruta de guardar la pizarra.
 */

export const Documento = z.looseObject({
  elements: z.array(z.unknown()),
  appState: z.record(z.string(), z.unknown()),
});

export const Vista = z.object({
  scrollX: z.number().finite(),
  scrollY: z.number().finite(),
  zoom: z.number().positive().finite(),
});

const Id = z.uuid();

/** POST /paginas: una página nueva (vacía, duplicada o pegada). */
export const Nueva = z.object({
  id: Id.optional(),
  despuesDe: Id.nullable().optional(),
  titulo: z.string().max(500).optional(),
  documento: Documento.optional(),
  vista: Vista.nullable().optional(),
  copiarDe: Id.nullable().optional(),
});

/** PUT /paginas/:p: guardar su dibujo (y su vista). */
export const Guardar = z.object({
  version: z.number().int().nonnegative(),
  documento: Documento,
  vista: Vista.nullable(),
});

/** PATCH /paginas/:p: una sola cosa cada vez. */
export const Cambio = z.union([
  z.object({ vista: Vista.nullable() }).strict(),
  z.object({ titulo: z.string().max(500) }).strict(),
  z.object({ bloqueada: z.boolean() }).strict(),
  z.object({ posicion: z.number().int().nonnegative().max(10_000) }).strict(),
  z.object({ restaurar: z.literal(true) }).strict(),
]);

export const SIN_CACHE = { "cache-control": "no-store" } as const;

/** Leer el cuerpo JSON sin reventar: `undefined` si no es JSON. */
export async function cuerpoJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}
