/**
 * PIZARRA (Plan 17): la letra de una FORMA se AJUSTA a la forma. Antes era lo
 * propio de las «Notas» (pizarraNota.ts, 2026-09-27); desde el 2026-09-30 las
 * notas ya no existen como herramienta y lo suyo lo tienen TODAS las formas con
 * texto (rectángulo, cuadrado, círculo, rombo y las siluetas). Decisión de
 * Alejandro:
 *
 * - La forma NO crece nunca con el texto: la LETRA se encoge para caber, SIN
 *   límite («que sea el propio usuario consciente»), y vuelve a crecer al
 *   borrar o al estirar la forma. La busca `pizarraLetraQueCabe`
 *   (textElement.ts) con la misma medida de siempre.
 * - Una forma nueva sale con la letra que se lee bien («Auto»: el 20 % del lado
 *   corto: 20 px en el rectángulo de un clic, 160 × 100), o con el TOPE
 *   elegido en «Tamaño» (`customData.pizarraTexto.tope`).
 * - Lo que ya existía se convierte al abrirlo sin cambiar de aspecto
 *   (`pizarraMigrarAjuste`, que usa restore.ts): una nota pasa a ser un
 *   cuadrado normal y una forma de antes toma como tope su letra de hoy.
 *
 * Sin imports a propósito: lo usan textElement, newElement, textWysiwyg,
 * restore y App, y así no hay ciclos.
 */
/** «Auto»: el tope es el 20 % del lado corto. */
export declare const PIZARRA_AJUSTE_LETRA_AUTO = 0.2;
/** Pasos de la búsqueda: el lado ÷ 400 (un cuarto de píxel en 100 px). */
export declare const PIZARRA_AJUSTE_PASOS = 400;
/** El negro de siempre (el de las flechas que salen de una forma sin borde). */
export declare const PIZARRA_TINTA_OSCURA = "#1b1b1f";
type Caja = {
    type: string;
    width: number;
    height: number;
    customData?: Record<string, any> | null;
} | null | undefined;
/** ¿Es un tipo de forma que puede llevar texto dentro? (sin mirar si es pieza) */
export declare const pizarraTipoConTexto: (type: string) => boolean;
/**
 * ¿La letra de su texto se ajusta a ella? Las formas con texto (rectángulo,
 * cuadrado, círculo, rombo, siluetas). No: flechas (su texto va encima) ni
 * piezas.
 */
export declare const pizarraEncoge: (caja: Caja) => boolean;
/**
 * El tamaño ELEGIDO en «Tamaño» (`customData.pizarraTexto.tope`), o `null` si
 * la forma está en «Auto». Es un TOPE: si el texto no cabe, la letra baja.
 */
export declare const pizarraTopeDe: (caja: Caja) => number | null;
/**
 * PIZARRA (2026-11-10, punto 9 de Alejandro, opción A): un tamaño FIJO. Elegir un
 * número en «Tamaño» de la barra lo deja fijo (`pizarraTexto.fijo`): la letra NO
 * baja y, si el texto no cabe, la FORMA crece (el «crece» de Excalidraw de
 * siempre, que vuelve a encoger al borrar). «Auto» sigue ajustando la letra. Las
 * formas de antes y el `tamano` del MCP siguen siendo un tope (sin `fijo`).
 */
export declare const pizarraLetraFija: (caja: Caja) => boolean;
/**
 * ¿La letra se ENCOGE para caber (la forma no crece)? Las formas con texto, salvo
 * las de tamaño fijo. Es lo que decide «encoger la letra o crecer la forma» al
 * medir (textElement, newElement, textWysiwyg); `pizarraEncoge` sigue diciendo
 * si la forma tiene «Tamaño» con «Auto» y tope (la barra, Tab, el «+»).
 */
export declare const pizarraAjustaLetra: (caja: Caja) => boolean;
/**
 * La letra más grande de una forma (la de una vacía o con poco texto): el tope
 * elegido o, en «Auto», el 20 % del lado corto.
 */
export declare const pizarraLetraMaxima: (caja: {
    width: number;
    height: number;
    type: string;
    customData?: Record<string, any> | null;
}) => number;
/**
 * El margen interior de una forma que fue NOTA (`pizarraTexto.nota`): el 7 %
 * del lado corto, como tenía (así su texto se parte igual que antes); o el
 * pedido (`pizarraTexto.margen`, Plan 19). `null` en las demás (el de
 * Excalidraw, 5 px).
 */
export declare const pizarraMargenDe: (caja: Caja) => number | null;
/**
 * La MARCA de una forma nueva: `customData.pizarraTexto` (vacío = «Auto»). Sin
 * ella, `pizarraMigrarAjuste` la trata como de antes. La pone `newElement` a
 * toda forma que puede llevar texto.
 */
export declare const pizarraConMarcaDeAjuste: <T extends Record<string, any>>(type: string, customData: T | undefined) => Record<string, any> | T | undefined;
type Migrable = {
    id: string;
    type: string;
    width?: number;
    height?: number;
    customData?: Record<string, any> | null;
    containerId?: string | null;
    fontSize?: number;
    isDeleted?: boolean;
};
/**
 * Lo de ANTES del Plan 17, al abrirlo, sin que cambie de aspecto:
 * - una NOTA (`customData.pizarraNota`) → un cuadrado normal (sin borde, con su
 *   color y su texto): su tope, el tamaño elegido o, si estaba en «Auto», el
 *   «Auto» de las notas (12 % del lado: así, al borrar texto, la letra vuelve a
 *   crecer como antes); y su margen de nota (`nota: true`, 7 %);
 * - una forma con texto SIN la marca → su letra de hoy es su tope (ya cabía:
 *   se ve igual; si se escribe más, encoge);
 * - una forma vacía sin la marca → «Auto».
 * No cambia la versión (abrir no guarda nada). Devuelve la MISMA lista si no
 * había nada que convertir.
 */
export declare const pizarraMigrarAjuste: <T extends Migrable>(elementos: readonly T[]) => T[];
export {};
