import type { GlobalPoint } from "@excalidraw/math";
import type { AppState } from "../types";
import type { ElementsMap, ExcalidrawBindableElement, ExcalidrawElbowArrowElement, ExcalidrawElement } from "./types";
export type PizarraLado = "up" | "right" | "down" | "left";
/** Lo que separa la punta de la flecha del borde (como `createBindingArrow`). */
export declare const PIZARRA_SEPARACION_FLECHA = 6;
/**
 * El punto medio de un lado (el de la caja, girado con el elemento), apartado
 * `separacion` hacia fuera. En el rectángulo, el óvalo y el rombo cae en su
 * borde; en las formas de dibujo, en su CONTORNO (el lado inclinado del
 * triángulo).
 */
export declare const pizarraPuntoDeLado: (elemento: ExcalidrawElement, lado: PizarraLado, separacion?: number) => GlobalPoint;
/**
 * Una flecha en codo de `origen` (por `ladoOrigen`) a `destino` (por
 * `ladoDestino`), enganchada a las dos. ⚠️ Cambia `boundElements` de las dos
 * formas que recibe: hay que pasarle COPIAS y meter esas copias en la escena
 * (con la flecha) en el mismo paso de deshacer. `mapa` tiene que llevar ya las
 * copias (lo necesita el cálculo del codo, que no mira la escena).
 */
export declare const pizarraFlechaEntre: (origen: ExcalidrawBindableElement, ladoOrigen: PizarraLado, destino: ExcalidrawBindableElement, ladoDestino: PizarraLado, mapa: ElementsMap, appState: AppState, carril?: number) => ExcalidrawElbowArrowElement;
/**
 * Tras cambiar una forma por otra en su sitio («Cambiar forma»), las flechas en
 * CODO enganchadas a ella se recolocan en su borde NUEVO. Las flechas normales
 * ya lo hacen solas (se vuelven a cortar con el borde); las de codo guardan un
 * punto fijo relativo a la CAJA, que con otro contorno puede quedar flotando
 * (de la estrella al triángulo, la punta se quedaba en el aire). Cada punta se
 * lleva por la recta que va del centro a donde estaba hasta el borde nuevo,
 * más la separación de siempre. Hay que llamarla con la forma nueva YA en la
 * escena: la flecha se vuelve a trazar mirándola.
 */
export declare const pizarraRecolocarFlechasEnCodo: (elemento: ExcalidrawBindableElement, mapa: ElementsMap) => void;
