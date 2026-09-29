/**
 * Las PÁGINAS de una pizarra (2026-09-28, como Canva): lo que no necesita ni
 * Supabase ni Excalidraw y comparten el servidor (lib/pizarras.ts) y el
 * navegador (components/paginas/). PURO y SIN imports a propósito: se prueba
 * con node sin compilar (`npm run probar:paginas`), como lib/adjuntos.ts.
 *
 * - El ORDEN es un número con decimales: mover una página es cambiar SOLO la
 *   suya (a medio camino entre sus vecinas); casi nunca hace falta renumerar.
 * - La página «Recuperada» (lo que escribió el código viejo a la vez que el
 *   nuevo) lleva un id REPETIBLE: si dos aperturas la crean a la vez, el id
 *   choca y queda una sola.
 */

/** Lo más largo que puede ser el título de una página. */
export const TITULO_MAX = 120;

/** Un `orden` entre dos páginas (`null` = no hay vecina por ese lado). */
export function ordenEntre(antes: number | null, despues: number | null): number {
  if (antes === null && despues === null) return 0;
  if (antes === null) return (despues as number) - 1;
  if (despues === null) return antes + 1;
  return (antes + despues) / 2;
}

/** ¿Hay dos órdenes tan juntos que ya no cabe otro en medio? Entonces se renumera. */
export function hayQueRenumerar(ordenes: readonly number[]): boolean {
  const o = [...ordenes].sort((a, b) => a - b);
  for (let i = 1; i < o.length; i++) {
    if (!(o[i] - o[i - 1] > 1e-9)) return true;
  }
  return false;
}

/** Ordenar como el servidor: por `orden` y, si empatan, por id. */
export function ordenarPaginas<T extends { orden: number; id: string }>(paginas: readonly T[]): T[] {
  return [...paginas].sort((a, b) => a.orden - b.orden || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/**
 * El orden de una página al MOVERLA a la posición `destino` (0 = la primera)
 * dentro de `paginas` (ya ordenadas; ella incluida).
 */
export function ordenAlMover<T extends { orden: number; id: string }>(
  paginas: readonly T[],
  id: string,
  destino: number,
): number {
  const resto = paginas.filter((p) => p.id !== id);
  const i = Math.max(0, Math.min(destino, resto.length));
  return ordenEntre(i > 0 ? resto[i - 1].orden : null, i < resto.length ? resto[i].orden : null);
}

/** A qué página ir al quitar una: la siguiente; si era la última, la anterior. */
export function vecinaAlQuitar(ids: readonly string[], id: string): string | null {
  const i = ids.indexOf(id);
  if (i < 0) return ids[0] ?? null;
  return ids[i + 1] ?? ids[i - 1] ?? null;
}

/**
 * Un UUID REPETIBLE a partir de un texto: el mismo texto da siempre el mismo
 * id (FNV-1a de 32 bits con cuatro semillas = 128 bits, con la versión 5 y la
 * variante marcadas, como un UUID de nombre). Para la página «Recuperada».
 */
export function uuidDe(texto: string): string {
  const semillas = [0x811c9dc5, 0x01000193, 0x9e3779b9, 0x85ebca6b];
  const partes = semillas.map((semilla, n) => {
    let h = (semilla ^ (n * 0x27d4eb2d)) >>> 0;
    for (let i = 0; i < texto.length; i++) {
      h ^= texto.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    // mezcla final, para que textos casi iguales den ids muy distintos
    h ^= h >>> 16;
    h = Math.imul(h, 0x85ebca6b) >>> 0;
    h ^= h >>> 13;
    // `^` deja el número con signo: se vuelve a 32 bits sin signo antes del hex
    return (h >>> 0).toString(16).padStart(8, "0");
  });
  const hex = partes.join("").split("");
  hex[12] = "5"; // versión 5
  hex[16] = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16); // variante 10xx
  const s = hex.join("");
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20, 32)}`;
}

const ID_IMAGEN = /^[A-Za-z0-9_-]{1,128}$/;

/** Los elementos vivos de un documento de página (lo que venga, comprobado). */
function elementosVivos(documento: unknown): Record<string, unknown>[] {
  if (!documento || typeof documento !== "object") return [];
  const elements = (documento as { elements?: unknown }).elements;
  if (!Array.isArray(elements)) return [];
  return elements.filter(
    (e): e is Record<string, unknown> => !!e && typeof e === "object" && (e as { isDeleted?: unknown }).isDeleted !== true,
  );
}

/**
 * Las imágenes (su `fileId`) que usa un documento de página, sin repetir: las
 * de las imágenes y las FOTOS de dentro de las formas (Plan 13,
 * `customData.pizarraFoto.fileId`), que se guardan igual.
 */
export function imagenesDe(documento: unknown): string[] {
  const ids = new Set<string>();
  for (const e of elementosVivos(documento)) {
    if (e.type === "image" && typeof e.fileId === "string" && ID_IMAGEN.test(e.fileId)) ids.add(e.fileId);
    const foto = (e.customData as { pizarraFoto?: { fileId?: unknown } } | undefined)?.pizarraFoto;
    if (foto && typeof foto.fileId === "string" && ID_IMAGEN.test(foto.fileId)) ids.add(foto.fileId);
  }
  return [...ids];
}

/**
 * Los adjuntos (vídeo, audio, documento) que usa un documento de página: la
 * pizarra donde están y su archivo, sin repetir. Solo la forma; el servidor
 * comprueba los nombres con lib/adjuntos.ts antes de copiar nada.
 */
export function adjuntosDe(documento: unknown): { pizarra: string; archivo: string }[] {
  const vistos = new Map<string, { pizarra: string; archivo: string }>();
  for (const e of elementosVivos(documento)) {
    const datos = (e.customData as { pizarraAdjunto?: unknown } | undefined)?.pizarraAdjunto;
    if (!datos || typeof datos !== "object") continue;
    const { pizarra, archivo } = datos as { pizarra?: unknown; archivo?: unknown };
    if (typeof pizarra === "string" && typeof archivo === "string") {
      vistos.set(`${pizarra}/${archivo}`, { pizarra, archivo });
    }
  }
  return [...vistos.values()];
}

/** El título, limpio: sin espacios de más y como mucho `TITULO_MAX` letras. */
export function tituloLimpio(titulo: unknown): string {
  if (typeof titulo !== "string") return "";
  return titulo.replace(/\s+/g, " ").trim().slice(0, TITULO_MAX);
}

/** Lo que no puede ir en el nombre de un archivo (Windows, Mac y Linux). */
const PROHIBIDO = /[<>:"/\\|?*\u0000-\u001f]/g;

/** El nombre del PNG al descargar una página: «Pizarra - Título.png». */
export function nombreDescarga(pizarra: string, titulo: string, numero: number): string {
  const limpio = (t: string) => t.replace(PROHIBIDO, " ").replace(/\s+/g, " ").trim().replace(/[. ]+$/, "");
  const deLaPizarra = limpio(pizarra).slice(0, 80) || "Pizarra";
  const deLaPagina = limpio(titulo).slice(0, 80) || `Página ${numero}`;
  return `${deLaPizarra} - ${deLaPagina}.png`;
}
