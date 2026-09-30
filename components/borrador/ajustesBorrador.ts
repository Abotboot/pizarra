import { setPizarraBorrador, type PizarraBorrador } from "@excalidraw/excalidraw";

/**
 * Los ajustes del BORRADOR (Plan 17, 2026-09-30, maqueta A aprobada por
 * Alejandro): «Entero» (de fábrica: lo que toca, se borra entero) o «A trozos»
 * (una goma: solo el trozo de un dibujo a mano por donde pasa) y el tamaño de la
 * goma, en px de PANTALLA. Como los del láser: un valor del módulo, recordado en
 * ESTE navegador (localStorage) y pasado a nuestra copia de Excalidraw
 * (`setPizarraBorrador`), que es quien borra.
 */

const CLAVE = "pizarra-borrador";

const DE_FABRICA: PizarraBorrador = { modo: "entero", tamano: 16 };

export const GOMA_TAMANO = { min: 4, max: 120 } as const;

const entre = (n: unknown, min: number, max: number, siNo: number) =>
  typeof n === "number" && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : siNo;

const limpiar = (g: Partial<PizarraBorrador>): PizarraBorrador => ({
  modo: g.modo === "trozos" ? "trozos" : "entero",
  tamano: Math.round(entre(g.tamano, GOMA_TAMANO.min, GOMA_TAMANO.max, DE_FABRICA.tamano)),
});

let ajustes: PizarraBorrador | null = null;
const oyentes = new Set<() => void>();

const leerGuardados = (): PizarraBorrador => {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? "null");
    if (guardado && typeof guardado === "object") return limpiar(guardado);
  } catch {
    // sin almacenamiento o con algo roto: los de fábrica
  }
  return DE_FABRICA;
};

export const getAjustesBorrador = (): PizarraBorrador => {
  if (!ajustes) {
    ajustes = leerGuardados();
    setPizarraBorrador(ajustes);
  }
  return ajustes;
};

export const setAjustesBorrador = (cambio: Partial<PizarraBorrador>) => {
  ajustes = limpiar({ ...getAjustesBorrador(), ...cambio });
  setPizarraBorrador(ajustes);
  try {
    localStorage.setItem(CLAVE, JSON.stringify(ajustes));
  } catch {
    // sin almacenamiento: dura lo que la pestaña
  }
  oyentes.forEach((oyente) => oyente());
};

/** Para `useSyncExternalStore`. */
export const suscribirAjustesBorrador = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};
