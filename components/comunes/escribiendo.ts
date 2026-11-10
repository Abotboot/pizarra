/**
 * ¿La tecla (o el pegado) va a algo donde se ESCRIBE, y no a la pizarra? Una casilla,
 * una lista, cualquier caja editable (el texto de Excalidraw, los Apuntes, las casillas
 * de la tabla) o el visor de un PDF (Plan 22: tiene sus teclas, como una casilla).
 *
 * Una sola forma de mirarlo en toda la Pizarra (2026-11-10, punto 6 de Alejandro):
 * seis sitios lo miraban con `[contenteditable='true']`, que NO reconoce las casillas
 * de la tabla (`contenteditable="plaintext-only"`): escribiendo «l» en una casilla se
 * encendía el láser, y pegar datos de Excel en una casilla hacía una tabla nueva.
 * `isContentEditable` vale para todas las formas de editable.
 */
export function estaEscribiendo(objetivo: EventTarget | null | undefined): boolean {
  if (!(objetivo instanceof Element)) return false;
  if (objetivo instanceof HTMLElement && objetivo.isContentEditable) return true;
  return !!objetivo.closest(
    "input, textarea, select, [contenteditable]:not([contenteditable='false']), [data-type='wysiwyg'], [data-pizarra-visor-pdf]",
  );
}
