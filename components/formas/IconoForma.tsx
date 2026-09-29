import { pizarraSiluetaRuta, pizarraSiluetaTramos } from "@excalidraw/excalidraw";
import { contornoForma, FORMA_POR_ID, type IdForma, type IdFormaDibujo } from "./catalogo";

/**
 * El dibujo de cada forma para la cuadrícula: el MISMO contorno que se pone en
 * el lienzo (así el botón enseña exactamente lo que sale), en negro y con el
 * trazo de los iconos de la barra (1,5 sobre 24). Nada copiado.
 */

const LADO = 24;
const MARGEN = 3.5;

/** La caja de dibujo: las anchas y las altas no se deforman del todo. */
const CAJAS: Partial<Record<IdForma, readonly [number, number]>> = {
  // un poco menor que el círculo: a igual ancho, el cuadrado parece más grande
  cuadrado: [15, 15],
  rectangulo: [17, 12],
  rombo: [17, 14],
  flechaGruesa: [17, 13],
  bocadillo: [17, 15],
  nube: [17, 13],
  // Plan 13: las de silueta, como en la maqueta aprobada
  pildora: [18, 8],
  paralelogramo: [18, 12],
  cilindro: [14, 15],
  documento: [16, 13],
  trapecio: [18, 12],
  flechaProceso: [18, 12],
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
    case "cuadrado":
    case "rectangulo":
      dibujo = <rect x={x} y={y} width={ancho} height={alto} {...trazo} />;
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
    default: {
      // Plan 13: las de silueta, con su silueta (y el detalle del cilindro)
      const silueta = FORMA_POR_ID.get(id)?.nativa?.silueta;
      if (silueta) {
        const { contorno, detalle } = pizarraSiluetaTramos(silueta, ancho, alto);
        dibujo = (
          <g transform={`translate(${x} ${y})`}>
            <path d={pizarraSiluetaRuta(contorno)} {...trazo} />
            {detalle && <path d={pizarraSiluetaRuta(detalle)} {...trazo} />}
          </g>
        );
        break;
      }
      dibujo = (
        <polyline
          points={contornoForma(id as IdFormaDibujo, x, y, ancho, alto)
            .map(([px, py]) => `${px.toFixed(2)},${py.toFixed(2)}`)
            .join(" ")}
          {...trazo}
        />
      );
    }
  }
  return (
    <svg viewBox={`0 0 ${LADO} ${LADO}`} aria-hidden="true">
      {dibujo}
    </svg>
  );
}
