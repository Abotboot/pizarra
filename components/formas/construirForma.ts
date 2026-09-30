import { convertToExcalidrawElements, mutateElement, newElementWith } from "@excalidraw/excalidraw";
import type { ExcalidrawElement, ExcalidrawLinearElement } from "@excalidraw/excalidraw/element/types";
import { contornoForma, esCuadrada, type Forma, type IdFormaDibujo } from "./catalogo";

/**
 * Una forma de la cuadrícula hecha pieza de Excalidraw (Plan 6), con la API
 * oficial (`convertToExcalidrawElements`, Golden Rule #2). La usan la
 * herramienta (al poner una de dibujo) y «Cambiar forma» (al sustituir una).
 */

export type Caja = { x: number; y: number; ancho: number; alto: number };

export type Estilo = Pick<
  ExcalidrawElement,
  "strokeColor" | "backgroundColor" | "fillStyle" | "strokeWidth" | "strokeStyle" | "opacity" | "roughness"
> &
  Partial<Pick<ExcalidrawElement, "angle" | "groupIds" | "frameId" | "locked" | "link">>;

type Esqueleto = NonNullable<Parameters<typeof convertToExcalidrawElements>[0]>[number];

/** Las esquinas de una nativa: adaptativas (3) en el rectángulo, proporcionales (2) en el rombo. */
export const redondez = (forma: Forma) =>
  forma.nativa?.redondeada ? { type: forma.nativa.tipo === "rectangle" ? 3 : 2 } : null;

/** La caja (sin girar) de una forma del lienzo: en las líneas, la de sus puntos. */
export const cajaDe = (elemento: ExcalidrawElement): Caja => {
  if (elemento.type === "line" || elemento.type === "arrow") {
    const puntos = (elemento as ExcalidrawLinearElement).points;
    const x0 = Math.min(...puntos.map(([x]) => x));
    const y0 = Math.min(...puntos.map(([, y]) => y));
    return { x: elemento.x + x0, y: elemento.y + y0, ancho: elemento.width, alto: elemento.height };
  }
  return { x: elemento.x, y: elemento.y, ancho: elemento.width, alto: elemento.height };
};

/**
 * La caja de la forma que sustituye a otra («Cambiar forma»): la misma, salvo
 * al pasar a CUADRADO (lados iguales, los del lado más largo) o de una caja
 * cuadrada a RECTÁNGULO (el mismo ancho y la proporción del rectángulo de un
 * clic, 160 × 100). Siempre con el mismo centro. Ir y volver deja el mismo
 * tamaño (120 → 120 × 75 → 120); si el texto no cabe, Excalidraw la estira.
 */
export const cajaAlCambiar = (destino: Forma, caja: Caja): Caja => {
  const cx = caja.x + caja.ancho / 2;
  const cy = caja.y + caja.alto / 2;
  if (destino.id === "cuadrado" && !esCuadrada(caja.ancho, caja.alto)) {
    const lado = Math.max(caja.ancho, caja.alto);
    return { x: cx - lado / 2, y: cy - lado / 2, ancho: lado, alto: lado };
  }
  // de una caja cuadrada a RECTÁNGULO (o a la PÍLDORA, Plan 13): su proporción
  if ((destino.id === "rectangulo" || destino.id === "pildora") && esCuadrada(caja.ancho, caja.alto)) {
    const alto = caja.ancho * (destino.clic[1] / destino.clic[0]);
    return { x: caja.x, y: cy - alto / 2, ancho: caja.ancho, alto };
  }
  return caja;
};

/**
 * Las esquinas redondeadas de `modelo` (se ponen con «Borde» → Esquinas) en la
 * pieza nueva, si es un rectángulo o un rombo: cambiar de forma no las quita.
 */
export const conEsquinasDe = (nueva: ExcalidrawElement, forma: Forma, modelo: ExcalidrawElement) =>
  // las de silueta (Plan 13) no llevan esquinas: su silueta ya es la que es
  modelo.roundness && forma.nativa && forma.nativa.tipo !== "ellipse" && !forma.nativa.silueta
    ? newElementWith(nueva, { roundness: { type: forma.nativa.tipo === "rectangle" ? 3 : 2 } })
    : nueva;

/**
 * La foto de dentro de `modelo` (o su hueco vacío: Plan 13) en la pieza nueva:
 * cambiar de forma no la quita (el relleno gris ya viene con el estilo).
 */
export const conFotoDe = (nueva: ExcalidrawElement, modelo: ExcalidrawElement) => {
  // Plan 17: también su «Tamaño» (el tope de la letra, `pizarraTexto`): si no,
  // al cambiar de forma volvía a «Auto» y la letra saltaba
  const texto = modelo.customData?.pizarraTexto;
  const foto = modelo.customData?.pizarraFoto;
  return foto || texto
    ? newElementWith(nueva, {
        customData: {
          ...nueva.customData,
          ...(foto ? { pizarraFoto: foto } : {}),
          ...(texto ? { pizarraTexto: texto } : {}),
        },
      })
    : nueva;
};

/** El estilo de una forma que ya está, para la que la sustituye. */
export const estiloDe = (e: ExcalidrawElement): Estilo => ({
  strokeColor: e.strokeColor,
  backgroundColor: e.backgroundColor,
  fillStyle: e.fillStyle,
  strokeWidth: e.strokeWidth,
  strokeStyle: e.strokeStyle,
  opacity: e.opacity,
  roughness: e.roughness,
  angle: e.angle,
  groupIds: e.groupIds,
  frameId: e.frameId,
  locked: e.locked,
  link: e.link,
});

/** La pieza nueva (con id nuevo), en esa caja y con ese estilo. */
export const construirForma = (forma: Forma, caja: Caja, estilo: Estilo): ExcalidrawElement => {
  const { angle, groupIds, frameId, locked, link, ...basico } = estilo;
  let pieza: ExcalidrawElement;
  if (forma.nativa) {
    [pieza] = convertToExcalidrawElements(
      [
        {
          type: forma.nativa.tipo,
          x: caja.x,
          y: caja.y,
          width: caja.ancho,
          height: caja.alto,
          ...basico,
          roundness: redondez(forma),
        } as Esqueleto,
      ],
      { regenerateIds: true },
    );
    // Plan 13: una de silueta, con su silueta
    if (forma.nativa.silueta) {
      pieza = newElementWith(pieza, { customData: { ...pieza.customData, pizarraSilueta: forma.nativa.silueta } });
    }
  } else {
    const puntos = contornoForma(forma.id as IdFormaDibujo, caja.x, caja.y, caja.ancho, caja.alto);
    const [x0, y0] = puntos[0];
    [pieza] = convertToExcalidrawElements(
      [
        {
          type: "line",
          x: x0,
          y: y0,
          points: puntos.map(([px, py]) => [px - x0, py - y0]),
          ...basico,
          roundness: null,
          customData: { pizarraForma: forma.id },
        } as unknown as Esqueleto,
      ],
      { regenerateIds: true },
    );
    // el conversor no calcula bien el tamaño de las líneas: con los puntos
    mutateElement(pieza, {
      points: (pieza as ExcalidrawLinearElement).points,
    } as Partial<ExcalidrawLinearElement>);
  }
  return newElementWith(pieza, {
    ...(angle ? { angle } : {}),
    ...(groupIds?.length ? { groupIds } : {}),
    ...(frameId ? { frameId } : {}),
    ...(locked ? { locked } : {}),
    ...(link ? { link } : {}),
  });
};
