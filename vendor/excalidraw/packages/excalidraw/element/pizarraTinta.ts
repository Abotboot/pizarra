/**
 * PIZARRA (2026-09-28): la letra de dentro de una forma se LEE sobre un relleno
 * oscuro (maqueta aprobada por Alejandro, opción 3 B): si el relleno es
 * oscuro, el texto nuevo sale BLANCO; si es claro, con el color de siempre.
 *
 * «Oscuro» = su luz (la de WCAG, con la opacidad del relleno y de la forma
 * aplicada sobre el blanco de la pizarra) por debajo de 0,3. Así salen en
 * blanco el casi negro, el azul (#5b8def, 0,28) y el violeta (#8f75ff, 0,26)
 * de la barra, como en la maqueta, y en negro el rojo (#ff6464, 0,31), el
 * verde (#2fb86c, 0,36) y los claros. Con rayas (no liso) no cuenta: entre
 * raya y raya se ve el blanco y la letra oscura se lee.
 *
 * Solo cuando NACE el texto: lo ya escrito no cambia de color solo.
 */
export const PIZARRA_TINTA_CLARA = "#ffffff";
const PIZARRA_FONDO_OSCURO = 0.3;

const lineal = (canal: number) => {
  const v = canal / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

export const pizarraFondoOscuro = (elemento: {
  backgroundColor: string;
  fillStyle: string;
  opacity: number;
}) => {
  if (elemento.fillStyle !== "solid") {
    return false;
  }
  const color = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(
    elemento.backgroundColor,
  );
  if (!color) {
    return false; // «transparent» y los de 3 cifras
  }
  const alfa =
    (color[2] ? parseInt(color[2], 16) / 255 : 1) * (elemento.opacity / 100);
  // mezclado con el blanco de la pizarra (como lo pinta el lienzo, en sRGB)
  const canal = (i: number) =>
    lineal(alfa * parseInt(color[1].slice(i, i + 2), 16) + (1 - alfa) * 255);
  const luz = 0.2126 * canal(0) + 0.7152 * canal(2) + 0.0722 * canal(4);
  return luz < PIZARRA_FONDO_OSCURO;
};
