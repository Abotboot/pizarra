import { z } from "zod";

/**
 * Lo que el MCP puede pedir del «Contexto» de una pizarra (Plan 23): lo
 * comprueban el programa MCP (`mcp/herramientas.mjs`) y la ruta del servidor
 * (`app/api/mcp/contexto/[id]`).
 *
 * Solo importa `zod` (lo carga el programa MCP con `--experimental-strip-types`,
 * que no encuentra un `./contexto` sin extensión). Por eso los números de
 * `lib/contexto.ts` van REPETIDOS aquí: `npm run probar:contexto` comprueba que
 * coinciden.
 */

export const TIPOS_FUENTE_MCP = ["video", "articulo", "documento", "conversacion", "nota", "otro"] as const;

/** Los mismos números que `LIMITES` de lib/contexto.ts (lo comprueba probar:contexto). */
export const LIMITES_MCP = { apartado: 20_000, titulo: 300, enlace: 2_000, texto: 200_000, fuentes: 10 } as const;

export const FuenteMcp = z.object({
  id: z
    .string()
    .regex(/^f\d{1,4}$/, "un id como f1")
    .optional()
    .describe("Id de una fuente que YA está (lo da `contexto_leer`): conserva lo que no le digas, como su texto. Sin id, es una fuente nueva"),
  tipo: z.enum(TIPOS_FUENTE_MCP).describe("video, articulo, documento, conversacion, nota u otro"),
  titulo: z.string().min(1).max(LIMITES_MCP.titulo).describe("Cómo se llama la fuente (el título del vídeo o del artículo)"),
  enlace: z.string().max(LIMITES_MCP.enlace).optional().describe("La dirección de donde salió, si la hay. «» la quita"),
  texto: z
    .string()
    .max(LIMITES_MCP.texto)
    .optional()
    .describe("El texto ENTERO de la fuente (la transcripción, el artículo), hasta 200.000 caracteres. «» lo quita. Sin `texto` en una fuente con `id`, se conserva el que había"),
});

export const CambiosContextoMcp = z.object({
  fuentes: z
    .array(FuenteMcp)
    .max(LIMITES_MCP.fuentes)
    .optional()
    .describe("De dónde salió el contenido. Es la lista ENTERA: las fuentes que no pongas se quitan"),
  peticion: z.string().max(LIMITES_MCP.apartado).optional().describe("Qué pidió la persona, con sus palabras"),
  decisiones: z
    .string()
    .max(LIMITES_MCP.apartado)
    .optional()
    .describe("Decisiones tomadas, una por línea y con su motivo (p. ej. «Una sola página, sin plantilla: cabe entera»). Incluye lo que respondió a las preguntas de plantilla y páginas"),
  fuera: z.string().max(LIMITES_MCP.apartado).optional().describe("Lo que se dejó fuera a propósito, y por qué"),
  anadido: z
    .string()
    .max(LIMITES_MCP.apartado)
    .optional()
    .describe("Lo que se añadió y NO viene de la fuente (títulos, ejemplos, orden, iconos…)"),
});
