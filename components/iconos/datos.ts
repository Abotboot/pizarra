import type { EntradaIcono } from "./buscar";

/**
 * Los iconos, pedidos a la PROPIA Pizarra (public/iconos, los prepara
 * scripts/preparar-iconos.mjs): el índice para buscar y, por grosor, los
 * trazos. Se piden una vez y se quedan en memoria.
 */

export type Trazos = (string | [string, number])[];

let indice: Promise<EntradaIcono[]> | null = null;
const grosores = new Map<string, Promise<Record<string, string | Trazos>>>();

export const cargarIndice = () =>
  (indice ??= fetch("/iconos/indice.json")
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${r.status}`))))
    .then((d: { iconos: EntradaIcono[] }) => d.iconos)
    .catch((e) => {
      indice = null;
      throw e;
    }));

export const cargarGrosor = (grosor: string) => {
  let p = grosores.get(grosor);
  if (!p) {
    p = fetch(`/iconos/${grosor}.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${r.status}`))))
      .then((d: { iconos: Record<string, string | Trazos> }) => d.iconos)
      .catch((e) => {
        grosores.delete(grosor);
        throw e;
      });
    grosores.set(grosor, p);
  }
  return p;
};

/** Los trazos de un icono en un grosor (siempre como lista). */
export const trazosDe = (iconos: Record<string, string | Trazos>, nombre: string): Trazos | null => {
  const t = iconos[nombre];
  return t === undefined ? null : typeof t === "string" ? [t] : t;
};
