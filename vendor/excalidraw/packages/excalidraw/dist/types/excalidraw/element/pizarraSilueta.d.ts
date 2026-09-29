/**
 * PIZARRA (Plan 13): las 6 formas «de silueta» de la cuadrícula de Formas
 * (píldora, paralelogramo, cilindro, documento, trapecio y flecha de proceso).
 *
 * Para Excalidraw son RECTÁNGULOS con `customData.pizarraSilueta`: así admiten
 * texto dentro, «+», Ctrl + flecha y todo lo de un rectángulo. Lo propio es el
 * DIBUJO (su silueta, en `scene/Shape.ts`), su CONTORNO (clic, flechas y el
 * resaltado, en `pizarraFormaCerradaGeometria.ts` y `shapes.tsx`) y la CAJA
 * interior donde va el texto (`textElement.ts`). Voltear (Mayús + H / V) no
 * mueve el texto: da la vuelta a la silueta (`customData.pizarraSiluetaVolteo`).
 *
 * PURO y sin imports: se prueba con node (`npm run probar:siluetas`) y lo usan
 * textElement, Shape, shapes, la geometría y la Pizarra sin crear ciclos.
 */
export declare const PIZARRA_SILUETAS: readonly ["pildora", "paralelogramo", "cilindro", "documento", "trapecio", "flechaProceso"];
export type PizarraSiluetaId = (typeof PIZARRA_SILUETAS)[number];
type ConDatos = {
    type: string;
    customData?: Record<string, any> | null;
} | null | undefined;
/** ¿Es un id de silueta? */
export declare const esPizarraSiluetaId: (valor: unknown) => valor is "pildora" | "paralelogramo" | "cilindro" | "documento" | "trapecio" | "flechaProceso";
/** La silueta de un elemento (un rectángulo con `customData.pizarraSilueta`), o `null`. */
export declare const pizarraSiluetaDe: (elemento: ConDatos) => PizarraSiluetaId | null;
export type PizarraVolteo = {
    h: boolean;
    v: boolean;
};
/** Cómo está volteada (Mayús + H / V). */
export declare const pizarraVolteoDe: (elemento: ConDatos) => PizarraVolteo;
export type PizarraTramo = readonly ["M", number, number] | readonly ["L", number, number] | readonly ["C", number, number, number, number, number, number] | readonly ["Z"];
export type PizarraCajaInterior = {
    x: number;
    y: number;
    ancho: number;
    alto: number;
};
/** La silueta (cerrada) y su detalle (abierto, o `null`), ya volteados. */
export declare const pizarraSiluetaTramos: (id: PizarraSiluetaId, w: number, h: number, volteo?: PizarraVolteo) => {
    contorno: PizarraTramo[];
    detalle: PizarraTramo[] | null;
};
/** Los tramos como el `d` de un camino SVG. */
export declare const pizarraSiluetaRuta: (tramos: readonly PizarraTramo[]) => string;
/**
 * El contorno como POLÍGONO (las curvas, en `pasos` trozos), sin repetir el
 * primer punto al final. En la caja (0, 0) → (w, h).
 */
export declare const pizarraSiluetaPoligono: (id: PizarraSiluetaId, w: number, h: number, volteo?: PizarraVolteo, pasos?: number) => [number, number][];
/**
 * La caja donde va el TEXTO (sin el margen de siempre, que se quita después),
 * en la caja (0, 0) → (w, h): lo que queda dentro de la silueta a media altura.
 */
export declare const pizarraSiluetaInterior: (id: PizarraSiluetaId, w: number, h: number, volteo?: PizarraVolteo) => PizarraCajaInterior;
/**
 * Cuánto tiene que medir la forma (de ancho o de alto, con el otro lado fijo)
 * para que dentro quepan `necesario` px (el texto con su margen). Nunca menos
 * de lo que ya mide `actual`.
 */
export declare const pizarraSiluetaCrecer: (id: PizarraSiluetaId, eje: "ancho" | "alto", necesario: number, w: number, h: number) => number;
export {};
