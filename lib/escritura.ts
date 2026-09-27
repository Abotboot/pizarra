import "server-only";
import { z } from "zod";
import { env } from "./env";

/**
 * «Pasar a texto» (fase 2 del Plan 5): de la imagen de unos trazos hechos a
 * mano al texto que dicen, con Gemini. SOLO SERVIDOR: la clave vive en
 * `.env.local` y nunca llega al navegador (el navegador habla con
 * `app/api/pizarras/[id]/escritura`, y esa ruta, con esto).
 *
 * - Modelo: `gemini-3.1-flash-lite` (decisión de Alejandro, 2026-09-27; el mismo
 *   que eligió ViralFeed midiendo 4 modelos). Se cambia con `GEMINI_MODEL`.
 * - Clave: vale la de AI Studio (`AIza…`, a `generativelanguage`) y la de Vertex
 *   (`AQ.…`, a `aiplatform`). Si una casa contesta 401/403, se prueba la otra
 *   (la misma idea que ViralFeed). SIEMPRE por la cabecera `x-goog-api-key`,
 *   nunca `?key=` en la dirección: acabaría en los registros. Google lo documenta
 *   para las dos (docs.cloud.google.com/docs/authentication/api-keys-use).
 *   ⚠️ La vía de Vertex está sin probar: la clave de hoy es de AI Studio.
 * - Respuesta con esquema (`{ esTexto, texto }`) y comprobada con Zod.
 * - Un solo intento: quien espera es una persona escribiendo. Si falla, lo
 *   escrito se queda a mano y el navegador lo avisa.
 */

export type CodigoEscritura = "sin-clave" | "clave" | "cuota" | "modelo" | "caido";

export class ErrorEscritura extends Error {
  constructor(
    readonly codigo: CodigoEscritura,
    mensaje: string,
  ) {
    super(mensaje);
    this.name = "ErrorEscritura";
  }
}

export type Lectura = { esTexto: boolean; texto: string };
export type Uso = { entrada: number; salida: number; usd: number; ms: number };

const ENCARGO = `Esta imagen es un trozo de una pizarra digital: trazos hechos a mano con un lápiz, en negro sobre fondo blanco.

- Si los trazos son letras, palabras, números o signos escritos a mano, pon esTexto = true y en texto transcribe EXACTAMENTE lo escrito, en el idioma en que esté: respeta mayúsculas, tildes, signos y saltos de línea. No corrijas la ortografía, no traduzcas y no completes palabras.
- Si son un dibujo, una forma (círculo, flecha, caja, línea…), un garabato, o no se puede leer con seguridad, pon esTexto = false y texto vacío.
- No describas la imagen.`;

const ESQUEMA = {
  type: "object",
  properties: {
    esTexto: { type: "boolean" },
    texto: { type: "string" },
  },
  required: ["esTexto", "texto"],
};

const RESPUESTA = z.object({ esTexto: z.boolean(), texto: z.string() });

const MAX_TEXTO = 2000;
const ESPERA_MAXIMA_MS = 20_000;

// Precio de `gemini-3.1-flash-lite` (ai.google.dev/gemini-api/docs/pricing,
// consultado el 2026-09-27): 0,25 $ el millón de tokens de entrada (texto e
// imagen) y 1,50 $ el de salida (el razonamiento cuenta como salida). Solo
// sirve para el registro: con otro `GEMINI_MODEL`, el coste será otro.
const USD_ENTRADA = 0.25 / 1_000_000;
const USD_SALIDA = 1.5 / 1_000_000;

const CASAS = {
  aistudio: (modelo: string) => `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`,
  vertex: (modelo: string) => `https://aiplatform.googleapis.com/v1/publishers/google/models/${modelo}:generateContent`,
};

/** De la respuesta de Google al código (las mismas reglas que ViralFeed). */
function clasificar(estado: number, texto: string): CodigoEscritura {
  if (estado === 429 || /RESOURCE_EXHAUSTED|quota/i.test(texto)) return "cuota";
  if (estado === 404 || /not found|no longer available|is not supported|deprecated|NOT_FOUND/i.test(texto)) return "modelo";
  if (estado === 401 || estado === 403 || /API key|PERMISSION_DENIED|billing/i.test(texto)) return "clave";
  return "caido";
}

/** Solo texto normal: sin caracteres de control (salvo saltos de línea) ni líneas vacías de más. */
export function limpiarTexto(texto: string): string {
  return texto
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_TEXTO);
}

export async function leerEscritura(png: Uint8Array): Promise<{ lectura: Lectura; uso: Uso }> {
  const clave = env.geminiClave();
  if (!clave) {
    throw new ErrorEscritura("sin-clave", "Falta GEMINI_API_KEY en .env.local");
  }
  const modelo = env.geminiModelo();
  const cuerpo = JSON.stringify({
    contents: [
      {
        role: "user",
        parts: [{ inlineData: { mimeType: "image/png", data: Buffer.from(png).toString("base64") } }, { text: ENCARGO }],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseJsonSchema: ESQUEMA,
      // lo mínimo: leer una palabra no necesita pensar, y pensar se cobra
      thinkingConfig: { thinkingLevel: "minimal" },
      temperature: 0,
      maxOutputTokens: 1024,
    },
  });

  const orden: (keyof typeof CASAS)[] = clave.startsWith("AQ.") ? ["vertex", "aistudio"] : ["aistudio", "vertex"];
  const inicio = Date.now();
  let respuesta: Response | null = null;
  try {
    for (const casa of orden) {
      respuesta = await fetch(CASAS[casa](modelo), {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": clave },
        body: cuerpo,
        signal: AbortSignal.timeout(ESPERA_MAXIMA_MS),
      });
      // 401/403 = «esta clave no es de esta casa»: se prueba la otra
      if (respuesta.status !== 401 && respuesta.status !== 403) break;
    }
  } catch (error) {
    throw new ErrorEscritura("caido", `Gemini no contestó: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!respuesta) {
    throw new ErrorEscritura("caido", "Gemini no contestó");
  }
  const bruto = await respuesta.text();
  if (!respuesta.ok) {
    throw new ErrorEscritura(clasificar(respuesta.status, bruto), `Gemini ${respuesta.status} (${modelo}): ${bruto.slice(0, 300)}`);
  }

  let datos: {
    candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
    promptFeedback?: { blockReason?: string };
    usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };
  };
  try {
    datos = JSON.parse(bruto);
  } catch {
    throw new ErrorEscritura("caido", "Gemini devolvió algo que no es JSON");
  }
  const entrada = datos.usageMetadata?.promptTokenCount ?? 0;
  const salida = (datos.usageMetadata?.candidatesTokenCount ?? 0) + (datos.usageMetadata?.thoughtsTokenCount ?? 0);
  const uso: Uso = {
    entrada,
    salida,
    usd: entrada * USD_ENTRADA + salida * USD_SALIDA,
    ms: Date.now() - inicio,
  };

  // Si el filtro de Google rechaza la imagen no hay texto: se queda a mano.
  const final = String(datos.candidates?.[0]?.finishReason ?? "");
  if (datos.promptFeedback?.blockReason || /^(SAFETY|PROHIBITED_CONTENT|BLOCKLIST|SPII|RECITATION)$/.test(final)) {
    return { lectura: { esTexto: false, texto: "" }, uso };
  }
  const texto = (datos.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("");
  let lectura: Lectura;
  try {
    lectura = RESPUESTA.parse(JSON.parse(texto));
  } catch {
    throw new ErrorEscritura("caido", `Gemini no devolvió { esTexto, texto }: ${texto.slice(0, 200)}`);
  }
  const limpio = limpiarTexto(lectura.texto);
  return { lectura: { esTexto: lectura.esTexto && limpio.length > 0, texto: lectura.esTexto ? limpio : "" }, uso };
}
