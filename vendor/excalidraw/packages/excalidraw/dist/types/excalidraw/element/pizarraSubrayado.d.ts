import type { ExcalidrawElement, ExcalidrawTextElement, RichText } from "./types";
/**
 * El texto con las palabras que toca la raya resaltadas en `color` (hexadecimal
 * de 6 cifras), o `null` si no toca palabras, si menos del 70 % de la raya cae
 * sobre el texto, si es de derecha a izquierda o si el formato no cuadra con el
 * texto (el resaltado no se vería: no se toca nada).
 *
 * `puntos`: la línea central de la raya, en coordenadas de la escena.
 * `elementos`: la escena (para la posición real de los textos de las flechas).
 */
export declare const getPizarraSubrayadoTexto: (texto: ExcalidrawTextElement, puntos: readonly (readonly [number, number])[], elementos: readonly ExcalidrawElement[], color: string) => RichText | null;
