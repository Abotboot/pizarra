/**
 * Las CASILLAS elegidas de una tabla (2026-09-29, propuesta aprobada: «Relleno»,
 * «Borde» y «Color del texto» en su barra, a las casillas elegidas o, sin
 * ninguna, a toda la tabla). Las elige components/tabla/CapaTabla.tsx con la
 * tabla ya elegida: clic, arrastrar, Mayúsculas + clic (de una a otra) y
 * Ctrl + clic (sueltas). Un valor del módulo, como `editando.ts`.
 */

export type Casilla = { fila: number; columna: number };
export type SeleccionTabla = {
  id: string;
  /** "fila-columna" */
  casillas: ReadonlySet<string>;
  /** desde dónde se cuenta Mayúsculas + clic */
  ancla: Casilla;
} | null;

let seleccion: SeleccionTabla = null;
const oyentes = new Set<() => void>();

export const clave = (f: number, c: number) => `${f}-${c}`;
export const deClave = (k: string): Casilla => {
  const [fila, columna] = k.split("-").map(Number);
  return { fila, columna };
};

export const getSeleccionTabla = () => seleccion;

export const setSeleccionTabla = (nueva: SeleccionTabla) => {
  if (nueva === seleccion || (!nueva && !seleccion)) return;
  seleccion = nueva && nueva.casillas.size ? nueva : null;
  oyentes.forEach((o) => o());
};

export const suscribirSeleccionTabla = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};

/** Las casillas de un rectángulo, de una esquina a la otra. */
export const bloque = (a: Casilla, b: Casilla): Set<string> => {
  const salida = new Set<string>();
  for (let f = Math.min(a.fila, b.fila); f <= Math.max(a.fila, b.fila); f++) {
    for (let c = Math.min(a.columna, b.columna); c <= Math.max(a.columna, b.columna); c++) {
      salida.add(clave(f, c));
    }
  }
  return salida;
};

/** Las casillas elegidas de ESA tabla (o `null`: toda la tabla). */
export const casillasDe = (id: string): ReadonlySet<string> | null =>
  seleccion && seleccion.id === id ? seleccion.casillas : null;
