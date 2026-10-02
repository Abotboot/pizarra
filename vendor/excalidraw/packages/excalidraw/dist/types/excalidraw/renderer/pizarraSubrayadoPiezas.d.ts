/**
 * PIZARRA (Plan 23): el SUBRAYADOR sobre las piezas que pintan su propio texto:
 * las casillas de una TABLA y los textos de un GRÁFICO. (Los textos de verdad
 * van por element/pizarraSubrayado.ts y el nombre de un grupo por
 * pizarraGrupo.ts.) La cuenta de qué letras cubre la raya es la común
 * (element/pizarraTramos.ts); aquí, la raya en la caja de la pieza (girada o no)
 * y el `customData` nuevo con el resaltado puesto, para que la Pizarra lo guarde
 * en UN paso de deshacer (components/formasPerfectas/subrayado.ts).
 */
import type { ExcalidrawElement } from "../element/types";
/**
 * El `customData` de una tabla o un gráfico con lo que cubre la raya resaltado
 * en `color` (hexadecimal de 6 cifras), o `null` si no es una tabla ni un
 * gráfico, está bloqueado o la raya no cubre ninguna letra.
 *
 * `puntos`: la línea central de la raya, en coordenadas de la escena.
 */
export declare const getPizarraSubrayadoPieza: (elemento: ExcalidrawElement, puntos: readonly (readonly [number, number])[], color: string) => Record<string, any> | null;
