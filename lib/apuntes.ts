/**
 * Los «Apuntes» de una pizarra (Plan 10, 2026-09-28): sus notas generales,
 * como las «Notas» de Canva. Texto con formato que NO se ve en la pizarra:
 * el documento del editor (TipTap) tal cual, guardado aparte del dibujo, en
 * `wb_pizarras.notas` (migración 0003).
 *
 * PURO (sin imports): lo usan el servidor (la ruta que los guarda) y el
 * navegador (el panel).
 *
 * Preparados para ampliarse POR PÁGINA sin tocar la base de datos: `paginas`
 * (aún no se usa) tendría uno por página, junto a los generales.
 */

/** Un documento de TipTap (`editor.getJSON()`), tal cual. */
export type DocApuntes = { type: "doc"; content?: unknown[] } & Record<string, unknown>;

export type Notas = {
  version: 1;
  general: DocApuntes | null;
  paginas?: Record<string, DocApuntes>;
};

/** Lo que cabe, como en Canva. */
export const APUNTES_MAX_CARACTERES = 5000;

/** Lo que puede pesar el JSON (5.000 caracteres con todo su formato caben de sobra). */
export const APUNTES_MAX_BYTES = 256 * 1024;

/**
 * Los caracteres de texto de un documento (la suma de sus `text`). El panel
 * cuenta algo más (un espacio entre párrafo y párrafo), así que lo que el
 * panel deja escribir siempre pasa esta cuenta.
 */
export function caracteresDe(nodo: unknown): number {
  if (!nodo || typeof nodo !== "object") return 0;
  const { text, content } = nodo as { text?: unknown; content?: unknown };
  let total = typeof text === "string" ? text.length : 0;
  if (Array.isArray(content)) for (const hijo of content) total += caracteresDe(hijo);
  return total;
}

const esDoc = (valor: unknown): valor is DocApuntes =>
  !!valor && typeof valor === "object" && (valor as { type?: unknown }).type === "doc";

/**
 * Lo que llega (del servidor o de una petición) comprobado: unos apuntes
 * válidos o `null`. Los documentos no se abren más: se guardan como vienen.
 */
export function comoNotas(valor: unknown): Notas | null {
  if (!valor || typeof valor !== "object") return null;
  const { version, general, paginas } = valor as { version?: unknown; general?: unknown; paginas?: unknown };
  if (version !== 1) return null;
  if (general !== null && !esDoc(general)) return null;
  if (paginas !== undefined) {
    if (!paginas || typeof paginas !== "object" || Array.isArray(paginas)) return null;
    if (!Object.values(paginas).every(esDoc)) return null;
    return { version: 1, general, paginas: paginas as Record<string, DocApuntes> };
  }
  return { version: 1, general };
}

/** Cuántos caracteres llevan unos apuntes en total (los generales y los de cada página). */
export const caracteresDeNotas = (notas: Notas) =>
  caracteresDe(notas.general) +
  Object.values(notas.paginas ?? {}).reduce((suma, doc) => suma + caracteresDe(doc), 0);
