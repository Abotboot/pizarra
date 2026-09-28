/**
 * PIZARRA (2026-09-28): el zoom como Canva y AI Studio.
 *
 * Los dos van del 1 % al 500 % (Canva: su barra de zoom va de ln 0,01 a ln 5;
 * AI Studio: `minZoom`/`maxZoom` de React Flow) y su rueda MULTIPLICA el zoom
 * en vez de sumarle o restarle un paso fijo: cada giro cambia la vista en la
 * misma proporción, estés cerca o lejos. Excalidraw restaba 0,1 por giro, así
 * que de 20 % a 10 % la vista se partía por la mitad de golpe. Los topes están
 * en `constants.ts` (MIN_ZOOM, MAX_ZOOM).
 */

/** Los botones + y − (y Ctrl + / Ctrl −): cada uno, un 25 % más o menos. */
export const PIZARRA_ZOOM_BOTON = 1.25;

/**
 * Por cuánto multiplica el zoom un giro de la rueda con Ctrl (o un pellizco del
 * panel táctil, que el navegador manda como Ctrl + rueda). Es la cuenta de
 * React Flow, la de AI Studio (`wheelDelta` de @xyflow/system), anclada al
 * ratón por quien la llama: `2^(-deltaY × 0,002)` en píxeles (un giro normal,
 * 100, es × 0,87 o × 1,15), 0,05 por línea y 1 por página; en Mac, el pellizco
 * ×10, que allí llega en pasos muy cortos.
 */
export const pizarraFactorRueda = (
  event: Pick<WheelEvent, "deltaY" | "deltaMode" | "ctrlKey">,
  esMac: boolean,
) => {
  const porUnidad = event.deltaMode === 1 ? 0.05 : event.deltaMode ? 1 : 0.002;
  const pellizco = event.ctrlKey && esMac ? 10 : 1;
  return 2 ** (-event.deltaY * porUnidad * pellizco);
};

/**
 * El zoom de «ajustar a la pantalla», redondeado HACIA ABAJO a dos cifras
 * (0,573 → 0,57; 0,0468 → 0,046). Excalidraw lo bajaba al 10 % entero: por
 * debajo del 10 % daba 0 (y el tope lo dejaba en el mínimo, todo diminuto), y
 * por encima podía quitar casi la mitad (0,19 → 0,1).
 */
export const pizarraZoomRedondo = (valor: number) => {
  if (!(valor > 0) || !Number.isFinite(valor)) {
    return valor;
  }
  const paso = 10 ** (Math.floor(Math.log10(valor)) - 1);
  // el 1e-9, para que 0,57 (que en coma flotante es 0,5699999…) no baje a 0,56
  return Math.floor(valor / paso + 1e-9) * paso;
};
