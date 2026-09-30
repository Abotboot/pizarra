import type { IdPlantilla, PiezaBloque, PiezaSimple } from "../mcp/esquemas";
import {
  bCalendario,
  bCaptura,
  bCifra,
  bCta,
  bEmbudo,
  bEtiqueta,
  bGrafico,
  bLista,
  bNodo,
  bPasos,
  bPunto,
  bRemate,
  bTestimonio,
  type Ctx,
} from "./bloques";
import { estiloDe, type Estilo } from "./estilos";
import { colocarCadena } from "./estructuras/cadena";
import { colocarCerebro } from "./estructuras/cerebro";
import { colocarDuelo } from "./estructuras/duelo";
import { colocarFases } from "./estructuras/fases";
import { colocarSerpiente } from "./estructuras/serpiente";
import { Refs } from "./maquetar";
import { repasar } from "./repaso";
import type { Hecho, Lienzo, Medir } from "./tipos";

/**
 * Plan 19 (plantillas): montar una plantilla o un bloque → piezas del MCP
 * (`PiezaSimple`, con su `ref`), listas para `anadir` (un paso de deshacer,
 * sus flechas enganchadas, sus fotos). PURO: la medida se pasa (en la pestaña,
 * la de verdad; en las pruebas, una falsa).
 */

type Colocar = (c: Ctx, contenido: never, x: number, y: number) => Hecho;

export const PLANTILLAS: Readonly<Record<IdPlantilla, Colocar>> = {
  cerebro: colocarCerebro as Colocar,
  fases: colocarFases as Colocar,
  serpiente: colocarSerpiente as Colocar,
  duelo: colocarDuelo as Colocar,
  cadena: colocarCadena as Colocar,
};

/** Una plantilla ya colocada en (x, y), con su repaso. `contenido`: ya comprobado con su esquema. */
export function montarPlantilla(id: IdPlantilla, contenido: unknown, estilo: string | Estilo | undefined, medir: Medir, x = 0, y = 0): Lienzo {
  // Plan 20: un estilo ya hecho (uno tuyo, uno de los temas) o el id de uno del motor
  const e = typeof estilo === "object" ? estilo : estiloDe(estilo);
  const c: Ctx = { e, medir, refs: new Refs(), avisos: [] };
  const h = PLANTILLAS[id](c, contenido as never, Math.round(x), Math.round(y));
  return { ...h, avisos: [...(c.avisos ?? []), ...repasar(h, e)] };
}

/** Las piezas del MCP de un trozo, en su orden (lo de detrás, primero). */
export const aPiezas = (h: Hecho): PiezaSimple[] => h.nodos.map((n) => n.pieza);

/**
 * Un bloque suelto (`tipo: "bloque"` en `piezas_anadir`) en sus piezas. Su
 * `ref` va a su pieza PRINCIPAL (la primera que no es de detrás), para que las
 * flechas puedan ir a él; las demás llevan `ref-…`.
 */
/** `estilo` (Plan 20): el ya resuelto (uno de fábrica o del usuario); si no, el de `b.estilo` («nico» o «pizarra»). */
export function expandirBloque(b: PiezaBloque, medir: Medir, refs = new Refs(), estilo?: Estilo): Hecho {
  const e = estilo ?? estiloDe(b.estilo ?? "pizarra");
  const base = b.ref ?? `bloque-${b.bloque}`;
  const c: Ctx = { e, medir, refs };
  const ancho = b.ancho;
  let h: Hecho;
  switch (b.bloque) {
    case "cifra":
      h = bCifra(c, b, b.x, b.y, ancho ?? 420, base, !!ancho);
      break;
    case "seccion":
      h = bEtiqueta(c, b.texto, b.x, b.y, "etiqueta", base);
      break;
    case "caja":
      h = bPunto(c, b.punto, b.x, b.y, ancho ?? 320, false, base);
      break;
    case "destacada":
      h = bPunto(c, b.punto, b.x, b.y, ancho ?? 320, true, base);
      break;
    case "remate":
      h = bRemate(c, b.texto, b.x, b.y, ancho ?? 480, false, base);
      break;
    case "lista":
      h = bLista(c, b, b.x, b.y, ancho ?? 320, base);
      break;
    case "pasos":
      h = bPasos(c, b, b.x, b.y, ancho ?? 400, base);
      break;
    case "nodo":
      h = bNodo(c, { texto: b.texto, sub: b.sub, lado: b.lado, relleno: b.acento ? e.acento : e.tinta }, b.x, b.y, base);
      break;
    case "captura":
      h = bCaptura(c, b, b.x, b.y, ancho ?? 320, b.alto ?? 200, base);
      break;
    case "grafico":
      h = bGrafico(c, b, b.x, b.y, ancho ?? 360, base);
      break;
    case "calendario":
      h = bCalendario(c, b, b.x, b.y, ancho ?? 320, base);
      break;
    case "embudo":
      h = bEmbudo(c, b.niveles, b.x, b.y, ancho ?? 360, base);
      break;
    case "testimonio":
      h = bTestimonio(c, b, b.x, b.y, ancho ?? 480, base);
      break;
    case "cta":
      h = bCta(c, b, b.x, b.y, ancho ?? 720, undefined, base);
      break;
  }
  // la `ref` pedida, a la pieza principal (las demás ya llevan la suya, con `base-…`)
  if (b.ref) {
    // la principal: la caja de detrás si la tiene (la tarjeta, el marco: lo que se ve
    // como EL bloque), si no, la primera pieza
    const principal = h.nodos.find((n) => n.fondo && !n.extremos) ?? h.nodos.find((n) => !n.extremos) ?? h.nodos[0];
    const nodos = h.nodos.map((n) => (n === principal ? { ...n, pieza: { ...n.pieza, ref: b.ref } as PiezaSimple } : n));
    // si otra ya se llamaba así (la primera que se hizo), deja de llamarse así
    return {
      ...h,
      nodos: nodos.map((n) => (n !== nodos[h.nodos.indexOf(principal)] && (n.pieza as { ref?: string }).ref === b.ref ? { ...n, pieza: { ...n.pieza, ref: `${b.ref}-0` } as PiezaSimple } : n)),
    };
  }
  return h;
}
