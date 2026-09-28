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
export declare const PIZARRA_TINTA_CLARA = "#ffffff";
export declare const pizarraFondoOscuro: (elemento: {
    backgroundColor: string;
    fillStyle: string;
    opacity: number;
}) => boolean;
