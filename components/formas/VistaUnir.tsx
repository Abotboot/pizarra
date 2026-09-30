"use client";

import type { ExcalidrawElement, ExcalidrawLinearElement } from "@excalidraw/excalidraw/element/types";
import { pizarraSiluetaRuta, pizarraSiluetaTramos, type PizarraVolteo } from "@excalidraw/excalidraw";
import type { ReactNode } from "react";
import { contornoForma, FORMA_POR_ID, formaDe, type IdForma, type IdFormaDibujo } from "./catalogo";
import { cajaDe } from "./construirForma";
import { radioEsquina, type Caja, type Punto } from "./geometriaUnir";

/**
 * Lo que se DIBUJA mientras se une una forma (Plan 7), en SVG encima del
 * lienzo y en px del contenedor de Excalidraw: la forma nueva en gris al pasar
 * por un «+» (`Silueta`), la flecha discontinua que sigue al ratón (`Guia`) y
 * el contorno azul de la forma de destino con el punto por donde llegará
 * (`ContornoDestino`). Con el filtro del tema, como el lienzo: en oscuro se
 * invierte igual que lo dibujado.
 */

const GRIS = "#8a8a93";
const AZUL = "#1c7ed6";

/** Una vista de la escena: de coordenadas de la escena a px del contenedor. */
export type Vista = { scrollX: number; scrollY: number; zoom: number };

export const aPantalla = (v: Vista, [x, y]: Punto): Punto => [(x + v.scrollX) * v.zoom, (y + v.scrollY) * v.zoom];

/** El lienzo SVG de todo lo de arriba: tapa el contenedor y no se deja tocar. */
export function CapaUnir({ children }: { children: ReactNode }) {
  return (
    <svg className="pizarra-unir__vista" aria-hidden="true">
      <defs>
        {[
          ["pizarra-unir-punta", GRIS],
          ["pizarra-unir-punta-activa", AZUL],
        ].map(([id, color]) => (
          <marker key={id} id={id} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill={color} />
          </marker>
        ))}
      </defs>
      {children}
    </svg>
  );
}

/** Cómo está volteada una forma de silueta (Plan 13). */
const volteoDe = (e: ExcalidrawElement): PizarraVolteo => ({
  h: !!e.customData?.pizarraSiluetaVolteo?.h,
  v: !!e.customData?.pizarraSiluetaVolteo?.v,
});

type Trazo = { stroke: string; fill: string; strokeWidth: number; strokeDasharray?: string };

/** Una forma de la cuadrícula en una caja de la PANTALLA (sin girar). */
function Figura({
  forma,
  caja,
  trazo,
  redondeada = false,
  volteo,
}: {
  forma: IdForma | null;
  caja: Caja;
  trazo: Trazo;
  /** Esquinas redondeadas (las de «Borde» → Esquinas del elemento). */
  redondeada?: boolean;
  /** Cómo está volteada una de silueta (Plan 13). */
  volteo?: PizarraVolteo;
}) {
  const { x, y, ancho, alto } = caja;
  const nativa = forma ? FORMA_POR_ID.get(forma)?.nativa : { tipo: "rectangle" as const, redondeada: false };
  // Plan 13: las de silueta, con su silueta
  if (nativa && "silueta" in nativa && nativa.silueta) {
    const { contorno } = pizarraSiluetaTramos(nativa.silueta, ancho, alto, volteo);
    return <path d={pizarraSiluetaRuta(contorno)} transform={`translate(${x} ${y})`} {...trazo} />;
  }
  if (!nativa && forma) {
    const puntos = contornoForma(forma as IdFormaDibujo, x, y, ancho, alto);
    return <polygon points={puntos.map(([px, py]) => `${px},${py}`).join(" ")} {...trazo} />;
  }
  switch (nativa?.tipo) {
    case "ellipse":
      return <ellipse cx={x + ancho / 2} cy={y + alto / 2} rx={ancho / 2} ry={alto / 2} {...trazo} />;
    case "diamond":
      return (
        <polygon
          points={`${x + ancho / 2},${y} ${x + ancho},${y + alto / 2} ${x + ancho / 2},${y + alto} ${x},${y + alto / 2}`}
          {...trazo}
        />
      );
    default: {
      const r = redondeada || nativa?.redondeada ? radioEsquina(Math.min(ancho, alto)) : 0;
      return <rect x={x} y={y} width={ancho} height={alto} rx={r} ry={r} {...trazo} />;
    }
  }
}

/**
 * La forma que crearía un clic en el «+», en gris y justo donde saldrá
 * (`caja`: la de la escena, de `pizarraDondeNodoEnlazado`).
 */
export function Silueta({
  forma,
  caja,
  vista,
  redondeada,
  modelo,
}: {
  forma: IdForma | null;
  caja: Caja;
  vista: Vista;
  redondeada?: boolean;
  /** La forma de la que sale (una de silueta, volteada como ella: Plan 13). */
  modelo?: ExcalidrawElement;
}) {
  const [x, y] = aPantalla(vista, [caja.x, caja.y]);
  const ancho = caja.ancho * vista.zoom;
  const alto = caja.alto * vista.zoom;
  // girada como la de origen (2026-09-30: la copia sale con su giro)
  const grados = ((modelo?.angle ?? 0) * 180) / Math.PI;
  return (
    <g transform={grados ? `rotate(${grados} ${x + ancho / 2} ${y + alto / 2})` : undefined}>
      <Figura
        forma={forma}
        redondeada={redondeada}
        volteo={modelo ? volteoDe(modelo) : undefined}
        caja={{ x, y, ancho, alto }}
        trazo={{ stroke: GRIS, fill: "rgba(138, 138, 147, 0.12)", strokeWidth: 1.5, strokeDasharray: "6 4" }}
      />
    </g>
  );
}

/** La flecha discontinua de la forma de origen al ratón (o a su destino). */
export function Guia({ desde, hasta, activa }: { desde: Punto; hasta: Punto; activa: boolean }) {
  return (
    <line
      x1={desde[0]}
      y1={desde[1]}
      x2={hasta[0]}
      y2={hasta[1]}
      stroke={activa ? AZUL : GRIS}
      strokeWidth={2}
      strokeDasharray="6 5"
      strokeLinecap="round"
      markerEnd={`url(#${activa ? "pizarra-unir-punta-activa" : "pizarra-unir-punta"})`}
    />
  );
}

/**
 * El contorno azul de la forma a la que se unirá (girada como ella) y el punto
 * del lado por donde llegará la flecha (`punto`, ya en la pantalla).
 */
export function ContornoDestino({
  elemento,
  punto,
  vista,
}: {
  elemento: ExcalidrawElement;
  punto: Punto | null;
  vista: Vista;
}) {
  const caja = cajaDe(elemento);
  const [x, y] = aPantalla(vista, [caja.x, caja.y]);
  const ancho = caja.ancho * vista.zoom;
  const alto = caja.alto * vista.zoom;
  const cx = x + ancho / 2;
  const cy = y + alto / 2;
  const forma = formaDe(elemento);
  const trazo = { stroke: AZUL, fill: "none", strokeWidth: 2 };
  const halo = { stroke: AZUL, fill: "rgba(28, 126, 214, 0.06)", strokeWidth: 8, strokeOpacity: 0.18 };
  const dibujo =
    forma && !FORMA_POR_ID.get(forma)?.nativa ? (
      // las de dibujo: sus puntos de verdad (por si se estiraron a mano)
      (() => {
        const puntos = (elemento as ExcalidrawLinearElement).points
          .map(([px, py]) => aPantalla(vista, [elemento.x + px, elemento.y + py]))
          .map(([px, py]) => `${px},${py}`)
          .join(" ");
        return (
          <>
            <polygon points={puntos} {...halo} />
            <polygon points={puntos} {...trazo} />
          </>
        );
      })()
    ) : (
      <>
        <Figura forma={forma} redondeada={!!elemento.roundness} caja={{ x, y, ancho, alto }} trazo={halo} volteo={volteoDe(elemento)} />
        <Figura forma={forma} redondeada={!!elemento.roundness} caja={{ x, y, ancho, alto }} trazo={trazo} volteo={volteoDe(elemento)} />
      </>
    );
  return (
    <>
      <g transform={`rotate(${(elemento.angle * 180) / Math.PI} ${cx} ${cy})`}>{dibujo}</g>
      {punto && <circle cx={punto[0]} cy={punto[1]} r={5} fill={AZUL} stroke="#ffffff" strokeWidth={2} />}
    </>
  );
}
