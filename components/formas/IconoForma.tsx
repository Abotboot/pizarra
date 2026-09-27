import { contornoForma, type IdForma } from "./catalogo";

/**
 * El dibujo de cada forma para la cuadrícula: el MISMO contorno que se pone en
 * el lienzo (así el botón enseña exactamente lo que sale), en negro y con el
 * trazo de los iconos de la barra (1,5 sobre 24). Nada copiado.
 */

const LADO = 24;
const MARGEN = 3.5;

/** La caja de dibujo: las anchas y las altas no se deforman del todo. */
const CAJAS: Partial<Record<IdForma, readonly [number, number]>> = {
  rectangulo: [17, 12],
  redondeado: [17, 12],
  rombo: [17, 14],
  flechaGruesa: [17, 13],
  bocadillo: [17, 15],
  nube: [17, 13],
};

export function IconoForma({ id }: { id: IdForma }) {
  const [ancho, alto] = CAJAS[id] ?? [LADO - 2 * MARGEN, LADO - 2 * MARGEN];
  const x = (LADO - ancho) / 2;
  const y = (LADO - alto) / 2;
  const trazo = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinejoin: "round" as const,
    strokeLinecap: "round" as const,
  };
  let dibujo;
  switch (id) {
    case "rectangulo":
      dibujo = <rect x={x} y={y} width={ancho} height={alto} {...trazo} />;
      break;
    case "redondeado":
      dibujo = <rect x={x} y={y} width={ancho} height={alto} rx={3.5} {...trazo} />;
      break;
    case "circulo":
      dibujo = <circle cx={LADO / 2} cy={LADO / 2} r={ancho / 2} {...trazo} />;
      break;
    case "rombo":
      dibujo = (
        <polygon
          points={`${LADO / 2},${y} ${x + ancho},${LADO / 2} ${LADO / 2},${y + alto} ${x},${LADO / 2}`}
          {...trazo}
        />
      );
      break;
    default:
      dibujo = (
        <polyline
          points={contornoForma(id, x, y, ancho, alto)
            .map(([px, py]) => `${px.toFixed(2)},${py.toFixed(2)}`)
            .join(" ")}
          {...trazo}
        />
      );
  }
  return (
    <svg viewBox={`0 0 ${LADO} ${LADO}`} aria-hidden="true">
      {dibujo}
    </svg>
  );
}
