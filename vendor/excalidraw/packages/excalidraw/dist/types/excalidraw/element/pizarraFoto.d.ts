/**
 * PIZARRA (Plan 13): la FOTO dentro de una forma («Hueco para foto», dentro de
 * la ventanita «Relleno» de la barra de encima; maqueta aprobada 3 B).
 *
 * Cualquier forma (rectángulo, círculo, rombo, las de silueta y las de dibujo;
 * las notas no) puede ser un HUECO: `customData.pizarraFoto = { hueco: true }`
 * y un relleno gris liso. En pantalla enseña «Suelta aquí tu foto»; al soltar
 * una imagen encima (o con «Elegir foto…»), la foto va dentro, recortada con la
 * silueta de la forma, y el archivo se guarda como el de una imagen normal
 * (`customData.pizarraFoto.fileId`, en el mismo almacén de archivos).
 *
 * Sin imports: lo usan App, el pintado, la exportación, el portapapeles y la
 * Pizarra, y se prueba con node (`npm run probar:foto`).
 */
/** El relleno de un hueco: el gris claro de la paleta. */
export declare const PIZARRA_FOTO_RELLENO = "#e9ecef";
/** El color del dibujo y la letra del letrero. */
export declare const PIZARRA_FOTO_TINTA = "#868e96";
export type PizarraFoto = {
    hueco: true;
    fileId: string | null;
};
type ConDatos = {
    type: string;
    customData?: Record<string, any> | null;
} | null | undefined;
/** La foto de una forma (hueco, con o sin archivo), o `null`. */
export declare const pizarraFotoDe: (elemento: ConDatos) => PizarraFoto | null;
/**
 * El ARCHIVO que usa un elemento: el de una imagen, o el de la foto de una
 * forma. Es lo que hay que cargar, guardar, copiar y exportar con él.
 */
export declare const pizarraArchivoDe: (elemento: (ConDatos & {
    fileId?: string | null;
    isDeleted?: boolean;
}) | null | undefined) => string | null;
/**
 * «Cubrir»: dónde pintar una imagen de `anchoImagen × altoImagen` para que
 * llene la caja `ancho × alto` sin deformarse (lo que sobra se recorta),
 * centrada. En las coordenadas de la caja.
 */
export declare const pizarraCubrir: (anchoImagen: number, altoImagen: number, ancho: number, alto: number) => {
    x: number;
    y: number;
    ancho: number;
    alto: number;
};
/**
 * El letrero de un hueco vacío, en una caja `ancho × alto` (solo en pantalla):
 * el tamaño del dibujo y de la letra, y si caben las palabras. Con texto
 * dentro de la forma, solo el dibujo (arriba), para no taparlo.
 */
export declare const pizarraLetreroFoto: (ancho: number, alto: number, conTexto: boolean) => {
    dibujo: number;
    letra: number;
    conPalabras: boolean;
    lineas: readonly ["Suelta aquí", "tu foto"];
    arriba: number;
};
/** El dibujo del letrero (una foto: marco, montaña y sol), en 24 × 24. */
export declare const PIZARRA_FOTO_DIBUJO = "M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5zM4.5 16.5l4.5-4.5 4 4 2.5-2.5 4 4M17 8.5a1.5 1.5 0 1 1-3 0a1.5 1.5 0 1 1 3 0";
export {};
