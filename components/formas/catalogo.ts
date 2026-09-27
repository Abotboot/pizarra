import { puntosCorazon } from "../formasPerfectas/reconocer";
import { ajustarACaja, contornoEnCaja, type FormaDibujo, type Punto } from "./poligonos";

/**
 * Las 12 formas de la cuadrícula de «Formas» (Plan 6, aprobada por Alejandro
 * sobre maqueta: opción B). En el orden de la cuadrícula de 3 × 4.
 *
 * - Las 4 «nativas» son formas de Excalidraw (rectángulo, óvalo, rombo) y
 *   admiten texto dentro, flechas enganchadas y los «+» de los lados.
 * - Las 8 «de dibujo» son líneas cerradas con `customData.pizarraForma` (lo
 *   que Excalidraw sabe rellenar): sin texto dentro ni flechas enganchadas.
 *
 * `clic`: el tamaño, en px de PANTALLA, de la forma que se pone con un clic sin
 * arrastrar (se divide por el zoom al ponerla).
 */

export type TipoNativo = "rectangle" | "ellipse" | "diamond";
export type IdForma =
  | "rectangulo"
  | "redondeado"
  | "circulo"
  | "rombo"
  | FormaDibujo
  | "corazon";

/** Las 8 de dibujo (líneas cerradas). */
export type IdFormaDibujo = Exclude<IdForma, "rectangulo" | "redondeado" | "circulo" | "rombo">;

export type Forma = {
  id: IdForma;
  nombre: string;
  clic: readonly [number, number];
} & (
  | { nativa: { tipo: TipoNativo; redondeada: boolean } }
  | { nativa?: undefined }
);

export const FORMAS: readonly Forma[] = [
  { id: "rectangulo", nombre: "Rectángulo", clic: [160, 100], nativa: { tipo: "rectangle", redondeada: false } },
  { id: "redondeado", nombre: "Redondeado", clic: [160, 100], nativa: { tipo: "rectangle", redondeada: true } },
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
};

/** Qué forma de la cuadrícula es un elemento del lienzo (o `null`). */
export const formaDe = (elemento: ElementoForma | null | undefined): IdForma | null => {
  if (!elemento) return null;
  switch (elemento.type) {
    case "rectangle":
      return elemento.roundness ? "redondeado" : "rectangulo";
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
