/**
 * PIZARRA (Plan 13): las LÍNEAS de un texto con palabras de distintos tamaños
 * (el tamaño de una palabra se guarda como PROPORCIÓN del de la caja: la marca
 * `size` de richText.ts, 1,833 = 44 en una caja de 24).
 *
 * Cada línea mide lo que su palabra más grande, y nunca menos que la letra de
 * la caja: igual que en el editor (HTML), donde el párrafo tiene la letra de
 * la caja y cada palabra la suya. El renglón (la raya invisible donde se
 * apoyan las letras) baja en la misma proporción: con la misma letra, todo
 * crece igual.
 *
 * Sin palabras de otro tamaño, sale EXACTAMENTE lo de siempre (cada línea
 * `lineHeightPx` y el renglón en `verticalOffset`): las cuentas se hacen en
 * «líneas normales» y se multiplican al final.
 *
 * PURO y sin imports: `npm run probar:lineas`.
 */

export type PizarraLinea = {
  /** dónde empieza la línea, desde arriba de la caja */
  top: number;
  alto: number;
  /** dónde va el renglón de la línea, desde arriba de la caja */
  renglon: number;
  /** lo que mide respecto a una línea normal (1 = la letra de la caja) */
  escala: number;
};

/**
 * Las líneas de un texto. `proporciones`: por cada línea, las de sus trozos
 * (una línea vacía, `[]`). `lineHeightPx`: el alto de una línea con la letra
 * de la caja; `verticalOffset`: dónde va su renglón.
 */
export const pizarraLineas = (
  proporciones: readonly (readonly number[])[],
  lineHeightPx: number,
  verticalOffset: number,
): { lineas: PizarraLinea[]; alto: number } => {
  let antes = 0; // en líneas normales
  const lineas = proporciones.map((trozos) => {
    const escala = Math.max(1, ...trozos.filter((p) => p > 0));
    const linea: PizarraLinea = {
      top: lineHeightPx * antes,
      alto: lineHeightPx * escala,
      renglon: lineHeightPx * antes + verticalOffset * escala,
      escala,
    };
    antes += escala;
    return linea;
  });
  return { lineas, alto: lineHeightPx * antes };
};

/** En qué línea cae una altura (`-1` si está fuera del texto). */
export const pizarraLineaEn = (lineas: readonly PizarraLinea[], y: number) =>
  lineas.findIndex((l) => y >= l.top && y < l.top + l.alto);

/** La proporción de una palabra con una letra de `px` en una caja de `base`. */
export const pizarraProporcion = (px: number, base: number) =>
  Math.round((px / base) * 10000) / 10000;
