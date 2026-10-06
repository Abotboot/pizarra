import type { PizarraSiluetaId } from "@excalidraw/excalidraw";
import { puntosCorazon } from "../formasPerfectas/reconocer";
import { ajustarACaja, contornoEnCaja, type FormaDibujo, type Punto } from "./poligonos";

/**
 * Las 18 formas de la cuadrícula de «Formas» (Plan 6, aprobada por Alejandro
 * sobre maqueta: opción B; las 6 últimas, Plan 13). En el orden de la
 * cuadrícula de 3 × 6.
 *
 * - Las 4 «nativas» son formas de Excalidraw (cuadrado y rectángulo, óvalo,
 *   rombo) y admiten texto dentro. El cuadrado va el primero y el redondeado ya
 *   no está (Alejandro, 2026-09-28): las esquinas redondeadas se ponen con
 *   «Borde» → Esquinas, en cualquier rectángulo o rombo.
 * - Las 8 «de dibujo» son líneas cerradas con `customData.pizarraForma` (lo
 *   que Excalidraw sabe rellenar): sin texto dentro; flechas y «+», sí (Plan 7).
 * - Las 6 «de silueta» (Plan 13: píldora, paralelogramo, cilindro, documento,
 *   trapecio, flecha de proceso) son RECTÁNGULOS con `customData.pizarraSilueta`
 *   que se dibujan con su silueta (vendor `element/pizarraSilueta.ts`): como
 *   son nativas, admiten texto dentro, que va en su caja interior.
 *
 * `clic`: el tamaño, en la PIZARRA, de la forma que se pone con un clic sin
 * arrastrar. Es el mismo con cualquier zoom (decisión de Alejandro,
 * 2026-10-06, como Miro y Canva; antes se dividía por el zoom).
 */

export type TipoNativo = "rectangle" | "ellipse" | "diamond";
export type IdForma =
  | "cuadrado"
  | "rectangulo"
  | "circulo"
  | "rombo"
  | FormaDibujo
  | "corazon"
  | PizarraSiluetaId;

/** Las 8 de dibujo (líneas cerradas). */
export type IdFormaDibujo = Exclude<IdForma, "cuadrado" | "rectangulo" | "circulo" | "rombo" | PizarraSiluetaId>;

export type Forma = {
  id: IdForma;
  nombre: string;
  clic: readonly [number, number];
} & (
  | { nativa: { tipo: TipoNativo; redondeada: boolean; silueta?: PizarraSiluetaId } }
  | { nativa?: undefined }
);

export const FORMAS: readonly Forma[] = [
  { id: "cuadrado", nombre: "Cuadrado", clic: [120, 120], nativa: { tipo: "rectangle", redondeada: false } },
  { id: "rectangulo", nombre: "Rectángulo", clic: [160, 100], nativa: { tipo: "rectangle", redondeada: false } },
  { id: "circulo", nombre: "Círculo", clic: [120, 120], nativa: { tipo: "ellipse", redondeada: false } },
  { id: "rombo", nombre: "Rombo", clic: [140, 110], nativa: { tipo: "diamond", redondeada: false } },
  { id: "triangulo", nombre: "Triángulo", clic: [120, 120] },
  { id: "pentagono", nombre: "Pentágono", clic: [120, 120] },
  { id: "hexagono", nombre: "Hexágono", clic: [120, 120] },
  { id: "estrella", nombre: "Estrella", clic: [120, 120] },
  { id: "corazon", nombre: "Corazón", clic: [120, 120] },
  { id: "flechaGruesa", nombre: "Flecha gruesa", clic: [120, 120] },
  { id: "bocadillo", nombre: "Bocadillo", clic: [120, 120] },
  { id: "nube", nombre: "Nube", clic: [120, 120] },
  // Plan 13: las de silueta (rectángulos que se dibujan con su silueta)
  { id: "pildora", nombre: "Píldora", clic: [160, 70], nativa: { tipo: "rectangle", redondeada: false, silueta: "pildora" } },
  {
    id: "paralelogramo",
    nombre: "Paralelogramo",
    clic: [160, 100],
    nativa: { tipo: "rectangle", redondeada: false, silueta: "paralelogramo" },
  },
  // más alto que ancho: así se ve como un cilindro (una base de datos)
  { id: "cilindro", nombre: "Cilindro", clic: [120, 140], nativa: { tipo: "rectangle", redondeada: false, silueta: "cilindro" } },
  { id: "documento", nombre: "Documento", clic: [160, 100], nativa: { tipo: "rectangle", redondeada: false, silueta: "documento" } },
  { id: "trapecio", nombre: "Trapecio", clic: [160, 100], nativa: { tipo: "rectangle", redondeada: false, silueta: "trapecio" } },
  {
    id: "flechaProceso",
    nombre: "Flecha de proceso",
    clic: [160, 100],
    nativa: { tipo: "rectangle", redondeada: false, silueta: "flechaProceso" },
  },
];

export const FORMA_POR_ID = new Map<IdForma, Forma>(FORMAS.map((f) => [f.id, f]));

export const esIdForma = (valor: unknown): valor is IdForma =>
  typeof valor === "string" && FORMA_POR_ID.has(valor as IdForma);

/** El contorno CERRADO de una forma de dibujo en una caja de la escena. */
export const contornoForma = (
  id: IdFormaDibujo,
  x: number,
  y: number,
  ancho: number,
  alto: number,
): Punto[] =>
  id === "corazon"
    ? ajustarACaja(puntosCorazon(0, 0, 1, 1), x, y, ancho, alto)
    : contornoEnCaja(id, x, y, ancho, alto);

type ElementoForma = {
  type: string;
  roundness?: unknown;
  customData?: Record<string, unknown>;
  width?: number;
  height?: number;
};

/**
 * ¿Es una pieza de «Más elementos» (icono, gráfico, tabla: Plan 13)? Lo mismo
 * que `pizarraPiezaDe` de vendor, sin cargar Excalidraw.
 */
export const esPieza = (elemento: ElementoForma | null | undefined) =>
  elemento?.type === "rectangle" &&
  !!(elemento.customData?.pizarraIcono || elemento.customData?.pizarraGrafico || elemento.customData?.pizarraTabla);

/** ¿Una caja con los lados iguales? (con un 1 % de margen, mínimo 1 px) */
export const esCuadrada = (ancho: number, alto: number) =>
  Math.abs(ancho - alto) <= Math.max(1, 0.01 * Math.max(ancho, alto));

/** Qué forma de la cuadrícula es un elemento del lienzo (o `null`). */
export const formaDe = (elemento: ElementoForma | null | undefined): IdForma | null => {
  if (!elemento) return null;
  switch (elemento.type) {
    case "rectangle": {
      // Plan 13: un icono, un gráfico o una tabla no son formas (su barra es otra)
      if (esPieza(elemento)) return null;
      // Plan 13: una de silueta (un rectángulo con `customData.pizarraSilueta`)
      const silueta = elemento.customData?.pizarraSilueta;
      if (esIdForma(silueta) && FORMA_POR_ID.get(silueta)?.nativa?.silueta) return silueta;
      // el cuadrado es un rectángulo de lados iguales: si se estira, es rectángulo
      return esCuadrada(elemento.width ?? 0, elemento.height ?? 1) ? "cuadrado" : "rectangulo";
    }
    case "ellipse":
      return "circulo";
    case "diamond":
      return "rombo";
    case "line": {
      const marca = elemento.customData?.pizarraForma;
      return esIdForma(marca) && !FORMA_POR_ID.get(marca)?.nativa ? marca : null;
    }
    default:
      return null;
  }
};
