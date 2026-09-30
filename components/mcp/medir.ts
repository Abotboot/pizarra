import type { ExcalidrawTextElement } from "@excalidraw/excalidraw/element/types";
import { conFormatoDeTodo, LETRAS } from "@/lib/mcp/esquemas";
import type { Medida, PeticionMedida } from "@/lib/plantillas/tipos";
import { construirTextoMcp, palabraMasAncha, textoConFormato } from "./construir";

/**
 * Plan 19 (plantillas): medir un texto EN LA PESTAÑA, igual que lo dibujará
 * Excalidraw: por el mismo camino que un texto suelto del MCP
 * (`construirTextoMcp`: con su formato, el tamaño de cada trozo, sus listas y,
 * con ancho, partido a ese ancho como el texto de dentro de una forma). Y su
 * palabra más ancha (una palabra nunca se parte). Se recuerda lo ya medido.
 *
 * ⚠️ Con la letra aún sin cargar se mediría con otra: `ejecutar.ts` espera a
 * las letras del estilo (`letrasListas`) antes de montar.
 */
const medidas = new Map<string, Medida>();

/** Olvida lo medido (al empezar una orden: la letra pudo cargarse después). */
export const olvidarMedidas = () => medidas.clear();

export function medirEnPestana(p: PeticionMedida): Medida {
  const clave = JSON.stringify(p);
  const ya = medidas.get(clave);
  if (ya) return ya;
  const texto = conFormatoDeTodo(p.texto, p.negrita ? { negrita: true } : {});
  const [el] = construirTextoMcp({
    tipo: "texto",
    x: 0,
    y: 0,
    texto,
    letra: p.letra as never,
    tamano: p.tamano,
    ...(p.ancho ? { ancho: Math.max(1, p.ancho) } : {}),
  }) as ExcalidrawTextElement[];
  const { texto: plano, rico } = textoConFormato(texto, p.tamano);
  const palabra = palabraMasAncha(plano, rico, p.tamano, LETRAS[p.letra] ?? LETRAS.Inter);
  const m: Medida = { ancho: el.width, alto: el.height, palabra };
  if (medidas.size > 5000) medidas.clear();
  medidas.set(clave, m);
  return m;
}
