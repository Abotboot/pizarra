/**
 * Quita el carácter NULO (`\u0000`) de todos los textos de un valor (un
 * documento, unos apuntes…) antes de guardarlo.
 *
 * Por qué (2026-09-29, auditoría 3, AU-12): la base de datos (jsonb de Postgres)
 * rechaza ese carácter («unsupported Unicode escape sequence») y el guardado
 * daba 500 para siempre: un texto pegado de algunos PDF o programas lo trae,
 * invisible, y la pizarra dejaba de guardar, también las demás páginas. No se
 * ve ni se puede escribir: quitarlo no cambia nada de lo que se ve.
 *
 * PURO (sin imports): se prueba con node (`npm run probar:paginas`).
 */

const NULO = "\u0000";

function limpiar(valor: unknown): unknown {
  if (typeof valor === "string") return valor.includes(NULO) ? valor.split(NULO).join("") : valor;
  if (Array.isArray(valor)) return valor.map(limpiar);
  if (valor && typeof valor === "object") {
    const salida: Record<string, unknown> = {};
    for (const [clave, v] of Object.entries(valor)) salida[limpiar(clave) as string] = limpiar(v);
    return salida;
  }
  return valor;
}

/** El mismo valor, sin ningún `\u0000` (ni en los textos ni en las claves). Si no hay ninguno, el MISMO objeto. */
export function sinCaracteresNulos<T>(valor: T): T {
  // lo normal es que no haya ninguno: mirarlo en el texto es mucho más rápido que recorrerlo
  if (!JSON.stringify(valor ?? null).includes("\\u0000")) return valor;
  return limpiar(valor) as T;
}
