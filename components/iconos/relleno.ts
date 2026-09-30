import { pizarraIconoDe } from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { conOpacidad } from "../formas/BarraForma";
import { cargarGrosor, trazosDe } from "./datos";

/**
 * El «Relleno» y el «Borde» de un icono, como los de una forma (2026-09-29,
 * opción 1 A de Alejandro): el borde son sus líneas (`strokeColor`) y el
 * relleno, su parte de DENTRO (`backgroundColor`, con su opacidad). La parte
 * de dentro es la capa de dentro de sus «Dos tonos» de Phosphor (el trazo al
 * 20 % de `duotone.json`): 1.432 de 1.434 iconos la tienen.
 *
 * «Relleno» y «Dos tonos» ya no son grosores. Los iconos que se pusieron así
 * (antes de este día) se ven igual, y al tocar su relleno o su grosor se pasan
 * solos: a «Normal» con el relleno de su color al 100 % o al 20 %.
 */

/** Los grosores de antes que ya no lo son, y la opacidad de su relleno. */
const DE_ANTES: Record<string, number> = { fill: 100, duotone: 20 };

/** La parte de dentro de un icono (sus caminos), de los «Dos tonos» (también el MCP, Plan 18). */
export const dentroDe =(duotono: Record<string, string | (string | [string, number])[]>, nombre: string) =>
  (trazosDe(duotono, nombre) ?? []).flatMap((t) => (typeof t === "string" ? [] : [t[0]]));

/** El relleno que se VE en un icono (el de antes, calculado). */
export const rellenoDeIcono = (e: ExcalidrawElement): string => {
  const antes = DE_ANTES[pizarraIconoDe(e)?.peso ?? ""];
  if (antes && (!e.backgroundColor || e.backgroundColor === "transparent")) {
    return conOpacidad(e.strokeColor, antes);
  }
  return e.backgroundColor || "transparent";
};

/** El grosor que se ve en la barra: los de antes cuentan como «Normal». */
export const grosorDeIcono = (e: ExcalidrawElement) => {
  const peso = pizarraIconoDe(e)?.peso ?? "regular";
  return DE_ANTES[peso] ? "regular" : peso;
};

/** ¿Tiene parte de dentro? (hacen falta los «Dos tonos»: `cargarDuotono`) */
export const tieneDentro = (duotono: Record<string, string | (string | [string, number])[]>, e: ExcalidrawElement) => {
  const i = pizarraIconoDe(e);
  return !!i && dentroDe(duotono, i.nombre).length > 0;
};

export const cargarDuotono = () => cargarGrosor("duotone");

/**
 * Lo que hay que poner en cada icono para cambiarle el relleno o el grosor:
 * su parte de dentro (si no la llevaba), y un icono de antes, pasado a lo de
 * ahora. `peso`: el grosor nuevo (si no, el suyo). Devuelve, por id, los
 * campos que cambian (con el `backgroundColor` de ahora: el de antes, calculado).
 */
export async function prepararIconos(
  iconos: readonly ExcalidrawElement[],
  peso?: string,
): Promise<Map<string, Partial<ExcalidrawElement>>> {
  const duotono = await cargarDuotono();
  const cambios = new Map<string, Partial<ExcalidrawElement>>();
  for (const e of iconos) {
    const i = pizarraIconoDe(e);
    if (!i) continue;
    const nuevoPeso = peso ?? grosorDeIcono(e);
    const trazos =
      nuevoPeso === i.peso ? i.trazos : (trazosDe(await cargarGrosor(nuevoPeso), i.nombre) ?? i.trazos);
    cambios.set(e.id, {
      backgroundColor: rellenoDeIcono(e),
      fillStyle: "solid",
      customData: {
        ...e.customData,
        pizarraIcono: { ...i, peso: nuevoPeso, trazos, dentro: i.dentro ?? dentroDe(duotono, i.nombre) },
      },
    });
  }
  return cambios;
}
