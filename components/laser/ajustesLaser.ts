import { setPizarraLaser, type PizarraLaser } from "@excalidraw/excalidraw";

/**
 * Los ajustes del puntero láser (2026-09-28, maqueta aprobada por Alejandro):
 * color, grosor (px en pantalla), cuánto dura la estela (0,5 a 5 s) y
 * «mientras mantengas pulsado». Como los lápices: un valor del módulo,
 * recordado en ESTE navegador (localStorage) y pasado a nuestra copia de
 * Excalidraw (`setPizarraLaser`), que es quien pinta la estela.
 */

const CLAVE = "pizarra-laser";

/** Los de la maqueta: rojo, 8 px, 1,5 s. */
const DE_FABRICA: PizarraLaser = { color: "#e03131", grosor: 8, duracion: 1.5, mientras: false };

export const LASER_GROSOR = { min: 2, max: 40 } as const;
export const LASER_DURACION = { min: 0.5, max: 5, paso: 0.5 } as const;

const esColor = (c: unknown): c is string => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c);
const entre = (n: unknown, min: number, max: number, siNo: number) =>
  typeof n === "number" && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : siNo;

const limpiar = (g: Partial<PizarraLaser>): PizarraLaser => ({
  color: esColor(g.color) ? g.color.toLowerCase() : DE_FABRICA.color,
  grosor: Math.round(entre(g.grosor, LASER_GROSOR.min, LASER_GROSOR.max, DE_FABRICA.grosor)),
  // a medios segundos, como su barra
  duracion: Math.round(entre(g.duracion, LASER_DURACION.min, LASER_DURACION.max, DE_FABRICA.duracion) * 2) / 2,
  mientras: g.mientras === true,
});

let ajustes: PizarraLaser | null = null;
const oyentes = new Set<() => void>();

const leerGuardados = (): PizarraLaser => {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? "null");
    if (guardado && typeof guardado === "object") return limpiar(guardado);
  } catch {
    // sin almacenamiento o con algo roto: los de fábrica
  }
  return DE_FABRICA;
};

export const getAjustesLaser = (): PizarraLaser => {
  if (!ajustes) {
    ajustes = leerGuardados();
    setPizarraLaser(ajustes);
  }
  return ajustes;
};

export const setAjustesLaser = (cambio: Partial<PizarraLaser>) => {
  ajustes = limpiar({ ...getAjustesLaser(), ...cambio });
  setPizarraLaser(ajustes);
  try {
    localStorage.setItem(CLAVE, JSON.stringify(ajustes));
  } catch {
    // sin almacenamiento: dura lo que la pestaña
  }
  oyentes.forEach((oyente) => oyente());
};

/** Para `useSyncExternalStore`. */
export const suscribirAjustesLaser = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};
