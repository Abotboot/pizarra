/**
 * El ÁRBOL de carpetas (Plan 28, 2026-10-06): carpetas dentro de carpetas. Lo que no
 * necesita ni Supabase ni React y comparten el servidor (lib/pizarras.ts: crear y
 * mover) y el navegador (components/panel/: la barra lateral y los menús). PURO y SIN
 * imports a propósito: se prueba con node sin compilar (`npm run probar:carpetas`),
 * como lib/paginas.ts.
 *
 * - Una carpeta guarda SOLO de cuál cuelga (`padreId`, `null` = en la raíz).
 * - TOPE de `MAX_NIVELES` niveles: la barra lateral mide 232 px y cada nivel entra un
 *   poco; con más, el nombre se quedaría sin sitio.
 * - La base de datos NO impide un ciclo (sin disparadores: Golden Rule #7), así que
 *   lo impide `motivoNoPuedeColgar`. Y si alguna vez hubiera uno, o una carpeta con un
 *   padre que ya no existe, NO desaparece de la lista: `carpetasEnOrden` la pone en la
 *   raíz.
 */

/** Cuántos niveles de carpetas caben (la carpeta de la raíz es el nivel 1). */
export const MAX_NIVELES = 5;

/** Lo mínimo que hace falta saber de una carpeta (la `Carpeta` de tipos-pizarra.ts lo cumple). */
export type CarpetaArbol = { id: string; nombre: string; padreId: string | null };

/** Una carpeta en la lista plana ya ordenada como se pinta el árbol. */
export type CarpetaEnOrden<T extends CarpetaArbol> = {
  carpeta: T;
  /** 0 = en la raíz, 1 = dentro de una carpeta de la raíz… (lo que se sangra) */
  nivel: number;
  tieneHijas: boolean;
};

/** Hermanas por nombre, con tildes como en español («Óptica» antes que «Zeta»). */
const porNombre = (a: CarpetaArbol, b: CarpetaArbol) => a.nombre.localeCompare(b.nombre, "es");

/** El padre de verdad: el que existe y no es ella misma; si no, la raíz. */
function padreDe(c: CarpetaArbol, ids: ReadonlySet<string>): string | null {
  return c.padreId !== null && c.padreId !== c.id && ids.has(c.padreId) ? c.padreId : null;
}

/** Las hijas de cada carpeta (`null` = la raíz), cada grupo ya ordenado. */
function hijasPorPadre<T extends CarpetaArbol>(carpetas: readonly T[]): Map<string | null, T[]> {
  const ids = new Set(carpetas.map((c) => c.id));
  const mapa = new Map<string | null, T[]>();
  for (const c of carpetas) {
    const padre = padreDe(c, ids);
    const grupo = mapa.get(padre);
    if (grupo) grupo.push(c);
    else mapa.set(padre, [c]);
  }
  for (const grupo of mapa.values()) grupo.sort(porNombre);
  return mapa;
}

/** Una carpeta con sus hijas ya colgadas, para pintar el árbol anidado. */
export type NodoArbol<T extends CarpetaArbol> = { carpeta: T; nivel: number; hijas: NodoArbol<T>[] };

/**
 * El árbol: las carpetas de la raíz, cada una con sus hijas dentro, hermanas por nombre.
 * Una carpeta metida en un ciclo (no debería existir) se añade al final como si
 * estuviera en la raíz, para que no desaparezca de la lista.
 */
export function construirArbol<T extends CarpetaArbol>(carpetas: readonly T[]): NodoArbol<T>[] {
  const hijas = hijasPorPadre(carpetas);
  const vistas = new Set<string>();
  const armar = (c: T, nivel: number): NodoArbol<T> => {
    vistas.add(c.id);
    const suyas: NodoArbol<T>[] = [];
    for (const h of hijas.get(c.id) ?? []) if (!vistas.has(h.id)) suyas.push(armar(h, nivel + 1));
    return { carpeta: c, nivel, hijas: suyas };
  };
  const raiz: NodoArbol<T>[] = [];
  for (const c of hijas.get(null) ?? []) raiz.push(armar(c, 0));
  for (const c of [...carpetas].sort(porNombre)) if (!vistas.has(c.id)) raiz.push(armar(c, 0));
  return raiz;
}

/** El árbol en lista plana, en el orden en que se pinta: cada una seguida de sus hijas. */
export function carpetasEnOrden<T extends CarpetaArbol>(carpetas: readonly T[]): CarpetaEnOrden<T>[] {
  const salida: CarpetaEnOrden<T>[] = [];
  const aplanar = (nodo: NodoArbol<T>) => {
    salida.push({ carpeta: nodo.carpeta, nivel: nodo.nivel, tieneHijas: nodo.hijas.length > 0 });
    for (const h of nodo.hijas) aplanar(h);
  };
  for (const n of construirArbol(carpetas)) aplanar(n);
  return salida;
}

/** Los ids de las carpetas de arriba, de la más cercana a la raíz (sin la propia). */
export function ancestros(carpetas: readonly CarpetaArbol[], id: string): string[] {
  const porId = new Map(carpetas.map((c) => [c.id, c]));
  const camino: string[] = [];
  const vistos = new Set<string>([id]);
  let actual = porId.get(id);
  while (actual && actual.padreId !== null && !vistos.has(actual.padreId) && porId.has(actual.padreId)) {
    camino.push(actual.padreId);
    vistos.add(actual.padreId);
    actual = porId.get(actual.padreId);
  }
  return camino.reverse();
}

/** Los ids de todo lo que cuelga de una carpeta, a cualquier profundidad (sin ella). */
export function descendientes(carpetas: readonly CarpetaArbol[], id: string): string[] {
  const hijas = hijasPorPadre(carpetas);
  const salida: string[] = [];
  const vistos = new Set<string>([id]);
  const recorrer = (padre: string) => {
    for (const h of hijas.get(padre) ?? []) {
      if (vistos.has(h.id)) continue;
      vistos.add(h.id);
      salida.push(h.id);
      recorrer(h.id);
    }
  };
  recorrer(id);
  return salida;
}

/** En qué nivel está una carpeta: 1 = en la raíz. */
export function profundidad(carpetas: readonly CarpetaArbol[], id: string): number {
  return ancestros(carpetas, id).length + 1;
}

/** Cuántos niveles ocupa ella con todo lo que cuelga de ella: 1 = sin hijas. */
export function alturaSubarbol(carpetas: readonly CarpetaArbol[], id: string): number {
  const hijas = hijasPorPadre(carpetas);
  const vistos = new Set<string>();
  const medir = (carpeta: string): number => {
    if (vistos.has(carpeta)) return 0;
    vistos.add(carpeta);
    let mas = 0;
    for (const h of hijas.get(carpeta) ?? []) mas = Math.max(mas, medir(h.id));
    return mas + 1;
  };
  return medir(id);
}

/**
 * ¿Por qué NO puede una carpeta colgar de otra? `null` si puede. `id` es `null` para una
 * carpeta que todavía no existe (crear dentro de `padreId`); `padreId` `null` es la
 * raíz, que siempre vale. El texto sale tal cual en la barra (opción apagada) y en el
 * error del servidor.
 */
export function motivoNoPuedeColgar(
  carpetas: readonly CarpetaArbol[],
  id: string | null,
  padreId: string | null,
): string | null {
  if (padreId === null) return null;
  if (!carpetas.some((c) => c.id === padreId)) return "Esa carpeta no existe";
  if (id !== null) {
    if (id === padreId) return "No puede ir dentro de sí misma";
    if (descendientes(carpetas, id).includes(padreId)) return "No puede ir dentro de una de sus subcarpetas";
  }
  const niveles = profundidad(carpetas, padreId) + (id === null ? 1 : alturaSubarbol(carpetas, id));
  if (niveles > MAX_NIVELES) return `Pasaría de ${MAX_NIVELES} niveles`;
  return null;
}
