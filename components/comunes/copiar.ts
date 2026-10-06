/**
 * COPIAR TEXTO al portapapeles (Plan 26: el código de un color).
 *
 * Con candado (`https`, `localhost`) existe `navigator.clipboard`. SIN él (el
 * enlace de siempre, `http://100.79.70.74:3000`) no existe, y se usa la forma
 * antigua: primero el evento `copy` (sin tocar el foco) y, si no basta, un
 * `<textarea>` con `execCommand("copy")`.
 *
 * ⚠️ El `<textarea>` se pone DENTRO de `dentroDe` (la etiqueta, que cuelga de la
 * barra de formas, `.pizarra-mantener-edicion`): si no, al darle el foco el texto
 * que se estaba escribiendo en una forma terminaría de escribirse. Después se
 * devuelven el foco y la selección de antes.
 *
 * Todo lo que necesita el permiso del clic se decide SIN `await` antes (Safari lo
 * pierde si se espera).
 */
export function copiarTexto(texto: string, dentroDe?: HTMLElement | null): Promise<boolean> {
  if (typeof window !== "undefined" && window.isSecureContext && navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(texto).then(
      () => true,
      () => copiarAntiguo(texto, dentroDe),
    );
  }
  return Promise.resolve(copiarAntiguo(texto, dentroDe));
}

function copiarAntiguo(texto: string, dentroDe?: HTMLElement | null): boolean {
  const previo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const seleccion = document.getSelection();
  const rangos: Range[] = [];
  if (seleccion) for (let i = 0; i < seleccion.rangeCount; i++) rangos.push(seleccion.getRangeAt(i));

  // 1) el evento `copy`: nada cambia de sitio. ⚠️ Excalidraw atiende `copy` en
  // `document` (con el foco dentro de la pizarra, copia LO ELEGIDO y pisa lo que
  // se haya puesto): se atiende en `window`, en captura, y se corta ahí. Medido
  // el 2026-10-06: sin cortar, decía «Copiado» y el portapapeles llevaba lo suyo.
  let hecho = false;
  const alCopiar = (e: ClipboardEvent) => {
    if (!e.clipboardData) return;
    e.clipboardData.setData("text/plain", texto);
    e.preventDefault();
    e.stopImmediatePropagation();
    hecho = true;
  };
  window.addEventListener("copy", alCopiar, true);
  try {
    document.execCommand("copy");
  } catch {
    // nada
  }
  window.removeEventListener("copy", alCopiar, true);
  if (hecho) return true;

  // 2) un <textarea> temporal (sin `readonly`: iOS no copia de uno de solo lectura)
  const area = document.createElement("textarea");
  area.value = texto;
  area.setAttribute("aria-hidden", "true");
  area.tabIndex = -1;
  area.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none;";
  (dentroDe ?? document.body).appendChild(area);
  try {
    area.focus({ preventScroll: true });
    area.select();
    area.setSelectionRange(0, texto.length);
    hecho = document.execCommand("copy");
  } catch {
    hecho = false;
  }
  area.remove();
  if (previo?.isConnected) previo.focus({ preventScroll: true });
  if (seleccion) {
    seleccion.removeAllRanges();
    for (const r of rangos) seleccion.addRange(r);
  }
  return hecho;
}
