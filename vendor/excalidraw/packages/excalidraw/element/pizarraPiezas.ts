/**
 * PIZARRA (Plan 13): las PIEZAS nuevas del «+» de la barra («Más elementos»):
 * un ICONO, un GRÁFICO o una TABLA. Para Excalidraw son RECTÁNGULOS con su
 * `customData` (`pizarraIcono`, `pizarraGrafico` o `pizarraTabla`) que dibuja
 * la Pizarra (renderer/pizarraPiezas.ts), como la carpeta de un grupo plegado:
 * se mueven, se copian, se deshacen, se guardan y se exportan como cualquier
 * cosa. Fuera de la Pizarra (en Excalidraw a secas) se verían como un
 * rectángulo vacío.
 *
 * Una pieza no es una forma: sin texto dentro, sin «+» ni Ctrl + flecha, sin
 * foto, maciza al hacer clic, y el doble clic abre SU editor.
 *
 * Sin imports: lo miran typeChecks, textElement, la colisión, el pintado y App.
 */

export type PizarraPieza = "icono" | "grafico" | "tabla";

type ConDatos =
  | { type: string; customData?: Record<string, any> | null }
  | null
  | undefined;

/** Qué pieza es un elemento, o `null`. */
export const pizarraPiezaDe = (elemento: ConDatos): PizarraPieza | null => {
  if (!elemento || elemento.type !== "rectangle" || !elemento.customData) {
    return null;
  }
  const d = elemento.customData;
  if (d.pizarraIcono && typeof d.pizarraIcono === "object") {
    return "icono";
  }
  if (d.pizarraGrafico && typeof d.pizarraGrafico === "object") {
    return "grafico";
  }
  if (d.pizarraTabla && typeof d.pizarraTabla === "object") {
    return "tabla";
  }
  return null;
};

/** ¿Es una pieza (icono, gráfico o tabla)? */
export const esPizarraPieza = (elemento: ConDatos): boolean =>
  pizarraPiezaDe(elemento) !== null;

/**
 * Un icono (Phosphor, 256 × 256): sus caminos rellenos (uno puede ir al 20 %:
 * los «Dos tonos» de antes). Desde el 2026-09-29 se pinta como una forma:
 * `strokeColor` = sus líneas (el «Borde») y `backgroundColor` = su parte de
 * dentro (el «Relleno», con su opacidad en `#rrggbbaa`), que es `dentro`: la
 * capa de dentro de sus «Dos tonos» de Phosphor, debajo de las líneas.
 */
export type PizarraIcono = {
  nombre: string;
  peso: string;
  trazos: (string | [string, number])[];
  dentro?: string[];
};

/** El icono de un elemento (comprobado), o `null`. */
export const pizarraIconoDe = (elemento: ConDatos): PizarraIcono | null => {
  const i = elemento?.type === "rectangle" ? elemento.customData?.pizarraIcono : null;
  if (!i || typeof i !== "object" || !Array.isArray(i.trazos)) {
    return null;
  }
  const trazos = i.trazos.filter(
    (t: unknown) =>
      (typeof t === "string" && t.length < 20000) ||
      (Array.isArray(t) &&
        typeof t[0] === "string" &&
        t[0].length < 20000 &&
        typeof t[1] === "number"),
  );
  const dentro = Array.isArray(i.dentro)
    ? i.dentro.filter((d: unknown) => typeof d === "string" && d.length < 20000)
    : undefined;
  return trazos.length
    ? {
        nombre: typeof i.nombre === "string" ? i.nombre : "",
        peso: typeof i.peso === "string" ? i.peso : "regular",
        trazos,
        ...(dentro ? { dentro } : {}),
      }
    : null;
};

/** La letra de las piezas con texto: Inter, si no se dice otra. */
export const PIZARRA_LETRA_PIEZAS = 17;

/** La letra (el número de familia) de una pieza con texto (gráfico o tabla). */
export const pizarraLetraDePieza = (elemento: ConDatos): number | null => {
  const pieza = pizarraPiezaDe(elemento);
  if (pieza !== "grafico" && pieza !== "tabla") {
    return null;
  }
  const d = pieza === "grafico" ? elemento!.customData!.pizarraGrafico : elemento!.customData!.pizarraTabla;
  return typeof d?.letra === "number" ? d.letra : PIZARRA_LETRA_PIEZAS;
};

/**
 * Las letras que escribe una pieza (para meter en el SVG solo esas letras de
 * la fuente): textos, números y los signos que pone el dibujo.
 */
export const pizarraTextoDePieza = (elemento: ConDatos): string => {
  const pieza = pizarraPiezaDe(elemento);
  if (pieza === "grafico") {
    const g = elemento!.customData!.pizarraGrafico;
    const datos = Array.isArray(g?.datos) ? g.datos : [];
    // y los nombres de las series (su leyenda, 2026-09-29)
    const series = Array.isArray(g?.series) ? g.series : [];
    return `${datos.map((d: any) => `${d?.etiqueta ?? ""}`).join("")}${series
      .map((x: any) => `${x?.nombre ?? ""}`)
      .join("")}0123456789.,−-%·… de`;
  }
  if (pieza === "tabla") {
    const t = elemento!.customData!.pizarraTabla;
    const celdas = Array.isArray(t?.celdas) ? t.celdas : [];
    return `${celdas
      .flatMap((f: any) => (Array.isArray(f) ? f : []))
      .map((c: any) => `${c?.texto ?? ""}`)
      .join("")}…${t?.datos ? "Aa#" : ""}`;
  }
  return "";
};
