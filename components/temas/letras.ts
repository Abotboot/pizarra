import { newElementWith, pizarraTopeDe } from "@excalidraw/excalidraw";
import type { ExcalidrawElement, ExcalidrawTextElement } from "@excalidraw/excalidraw/element/types";
import type { PizarraTabla } from "@excalidraw/excalidraw";
import { TITULO_DESDE, type Letras } from "@/lib/estilos/modelo";
import { LETRAS } from "@/lib/mcp/esquemas";
import { rehacerTextoDentro, rehacerTextoSuelto } from "../mcp/construir";
import { conAltos } from "../tabla/cambios";

/**
 * Plan 20: las LETRAS de un estilo en una página. Cada texto (suelto o de
 * dentro de una forma o una flecha) pasa a la letra de los títulos si es grande
 * (≥ 36, o el tope de su forma) y a la del texto si no; los gráficos y las
 * tablas, a la del texto. La letra de ANTES se guarda en su `customData`
 * (`pizarraLetraAntes`, como AU-33 guarda los colores de antes): un estilo SIN
 * letras la devuelve, exacta.
 *
 * Cada texto se rehace con lo que ya usa el MCP para cambiar la letra
 * (`rehacerTextoSuelto` / `rehacerTextoDentro`: medido otra vez, partido, y en
 * una forma con la letra que cabe hasta su tope). Las letras tienen que estar
 * CARGADAS antes (si no, se mediría con otra): lo hace `aplicarEstilo`.
 *
 * Devuelve la lista nueva (los textos de dentro de una forma salen con id nuevo,
 * en el sitio del viejo, que queda borrado), o la MISMA si no cambia nada.
 */

const MARCA = "pizarraLetraAntes";

type ConDatos = { customData?: Record<string, unknown> | null };
const antesDe = (e: ConDatos): number | undefined => {
  const v = e.customData?.[MARCA];
  return typeof v === "number" ? v : undefined;
};
const conMarca = <T extends ExcalidrawElement>(e: T, antes: number | undefined): T => {
  const datos = { ...(e.customData ?? {}) } as Record<string, unknown>;
  if (antes === undefined) delete datos[MARCA];
  else datos[MARCA] = antes;
  return newElementWith(e, { customData: datos } as never) as T;
};

export function letrasAElementos(elementos: readonly ExcalidrawElement[], letras: Letras | null | undefined): ExcalidrawElement[] {
  const porId = new Map(elementos.map((e) => [e.id, e] as const));
  const cambiados = new Map<string, ExcalidrawElement>();
  /** textos nuevos (con id nuevo), detrás del viejo */
  const detras = new Map<string, ExcalidrawElement>();
  const titulo = letras ? LETRAS[letras.titulo] : undefined;
  const cuerpo = letras ? LETRAS[letras.cuerpo] : undefined;

  for (const e of elementos) {
    if (e.isDeleted) continue;
    const antes = antesDe(e);
    // los gráficos y las tablas: su letra, la del texto
    const d = (e.customData ?? {}) as Record<string, unknown>;
    const pieza = d.pizarraGrafico ? "pizarraGrafico" : d.pizarraTabla ? "pizarraTabla" : null;
    if (pieza) {
      const datos = d[pieza] as { letra?: number };
      const ahora = datos.letra;
      const destino = letras ? cuerpo : antes;
      if (destino === undefined || destino === ahora) continue;
      // «sin letra» antes: se devuelve quitándola (la de fábrica de las piezas)
      const nuevaLetra = letras ? destino : antes === 0 ? undefined : antes;
      const nuevos = { ...datos, ...(nuevaLetra === undefined ? {} : { letra: nuevaLetra }) };
      if (nuevaLetra === undefined) delete (nuevos as { letra?: number }).letra;
      let hecho = newElementWith(e, { customData: { ...d, [pieza]: nuevos } } as never) as ExcalidrawElement;
      if (pieza === "pizarraTabla") {
        // con otra letra, las filas pueden necesitar más alto
        const crecida = conAltos(nuevos as unknown as PizarraTabla, e);
        hecho = newElementWith(hecho, { height: crecida.height, customData: { ...hecho.customData, pizarraTabla: crecida.tabla } } as never);
      }
      cambiados.set(e.id, conMarca(hecho, letras ? (antes ?? ahora ?? 0) : undefined));
      continue;
    }
    if (e.type !== "text") continue;
    const t = e as ExcalidrawTextElement;
    const caja = t.containerId ? porId.get(t.containerId) : undefined;
    const grande = (caja ? (pizarraTopeDe(caja) ?? t.fontSize) : t.fontSize) >= TITULO_DESDE;
    const destino = letras ? (grande ? titulo : cuerpo) : antes;
    if (destino === undefined) continue;
    const marca = letras ? (antes ?? t.fontFamily) : undefined;
    if (destino === t.fontFamily) {
      // misma letra: solo la marca (sin letras, se quita)
      if (antes !== marca) cambiados.set(t.id, conMarca(t, marca));
      continue;
    }
    try {
      if (caja && !caja.isDeleted) {
        const [forma, texto, viejo] = rehacerTextoDentro(cambiados.get(caja.id) ?? caja, t, { familia: destino, sinCrecer: true });
        cambiados.set(forma.id, forma);
        cambiados.set(viejo.id, viejo);
        detras.set(viejo.id, conMarca(texto as ExcalidrawTextElement, marca));
      } else {
        cambiados.set(t.id, conMarca(rehacerTextoSuelto(t, { familia: destino }), marca));
      }
    } catch {
      // un texto que no se puede rehacer se queda como estaba (el resto sigue)
    }
  }
  if (!cambiados.size) return elementos as ExcalidrawElement[];
  return elementos.flatMap((e) => {
    const hecho = cambiados.get(e.id) ?? e;
    const nuevo = detras.get(e.id);
    return nuevo ? [hecho, nuevo] : [hecho];
  });
}

/**
 * Las letras «de antes» que guardan las piezas (`pizarraLetraAntes`) de estas
 * páginas: las que un estilo SIN letras va a devolver, y a medir (Plan 20).
 */
export function letrasDeAntes(paginas: readonly (readonly ExcalidrawElement[])[]): string[] {
  const numeros = new Set<number>();
  for (const elementos of paginas) {
    for (const e of elementos) {
      const antes = antesDe(e);
      if (antes) numeros.add(antes);
    }
  }
  return Object.entries(LETRAS)
    .filter(([, n]) => numeros.has(n))
    .map(([nombre]) => nombre);
}

/** Las letras de un estilo (y las `otras` que se pidan), cargadas (como `letrasListas` del MCP); como mucho 3 s. */
export async function cargarLetras(letras: Letras | null | undefined, otras: readonly string[] = []) {
  const nombres = [...new Set([...(letras ? [letras.titulo, letras.cuerpo] : []), ...otras])];
  if (!nombres.length) return;
  const variantes = ["", "bold ", "italic ", "italic bold "];
  try {
    await Promise.race([
      Promise.all(nombres.flatMap((n) => variantes.map((v) => document.fonts.load(`${v}20px "${n}"`)))),
      new Promise((r) => setTimeout(r, 3000)),
    ]);
  } catch {
    // sin la API de letras: se mide con lo que haya
  }
}
