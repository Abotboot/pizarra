/**
 * Pedirle a la barra de encima de una pieza (components/piezas/BarraPieza.tsx)
 * que abra una de sus ventanitas: el doble clic en un gráfico abre «Datos»
 * (components/piezas/CapaPiezas.tsx). Un valor del módulo, como la forma
 * elegida.
 */

export type Pedido = { id: string; ventanita: string } | null;

let pedido: Pedido = null;
const oyentes = new Set<() => void>();

export const getPedidoPieza = () => pedido;
export const pedirVentanitaPieza = (nuevo: Pedido) => {
  pedido = nuevo;
  oyentes.forEach((o) => o());
};
export const suscribirPedidoPieza = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};
