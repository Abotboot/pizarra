/**
 * Dónde empiezan los paneles de las herramientas (el estuche, la cuadrícula de
 * formas, las flechas, adjuntar, notas y el láser): a la derecha de la barra
 * nueva y, con el panel de «Apuntes» abierto (Plan 10), a la derecha de él,
 * para que no se tapen. Devuelve el borde, en px de la ventana; cada panel le
 * suma su hueco.
 */
export const bordePaneles = (contenedor: HTMLElement, barra: DOMRect) => {
  const apuntes = contenedor.querySelector<HTMLElement>(".pizarra-apuntes");
  const r = apuntes && !apuntes.hidden ? apuntes.getBoundingClientRect() : null;
  return Math.max(barra.right, r && r.width > 0 ? r.right : 0);
};
