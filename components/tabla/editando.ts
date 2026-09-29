/**
 * Qué TABLA se está escribiendo y en qué casilla (Plan 13), al alcance de
 * quien lo necesite: el doble clic, Enter y el botón «Escribir» de su barra lo
 * piden; el editor (components/tabla/EditorTabla.tsx) lo lee. Un valor del
 * módulo, como la forma elegida (components/formas/eleccion.ts).
 */

export type Editando = { id: string; fila: number; columna: number } | null;

let editando: Editando = null;
const oyentes = new Set<() => void>();

export const getTablaEditando = () => editando;

export const setTablaEditando = (nuevo: Editando) => {
  editando = nuevo;
  oyentes.forEach((o) => o());
};

export const suscribirTablaEditando = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};
