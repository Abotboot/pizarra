import { z } from "zod";

/** El mismo zod para el programa MCP (mcp/herramientas.mjs): una sola copia en juego. */
export { z };

/**
 * Lo que el MCP de la Pizarra (Plan 14) puede pedir, en UN sitio: lo usan el
 * programa MCP (`mcp/`, para describir sus herramientas con `z.toJSONSchema`),
 * el servidor (las rutas `app/api/mcp/`, para comprobarlo) y la pestaña
 * (`components/mcp/`, para construirlo). Solo importa `zod`: se puede cargar
 * con `node --experimental-strip-types` (el MCP y `npm run probar:mcp`).
 *
 * Las piezas son las que YA existen (12 formas, texto con formato, notas,
 * flechas, grupos). Las del Plan 13 (iconos, gráficos, tabla, foto, las 6
 * formas nuevas, tamaño por palabra) se añaden como una entrada más de
 * `Pieza` cuando existan; hasta entonces, `PIEZAS_EN_ESPERA` las reconoce para
 * contestar «todavía no disponible» en vez de «no vale».
 */

// ── Valores sueltos ──────────────────────────────────────────────────────────

/** Un color `#rgb` o `#rrggbb` (sin transparencia: la opacidad va aparte). */
export const Color = z
  .string()
  .regex(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i, "un color #rrggbb")
  .describe("Color en hexadecimal, p. ej. #1971c2");

const Numero = z.number().finite();

/** Una referencia propia de la tanda (para unir piezas nuevas entre sí). */
export const Ref = z
  .string()
  .regex(/^[A-Za-z0-9_-]{1,40}$/, "letras, números, - o _ (hasta 40)")
  .describe("Nombre propio de la pieza en ESTA tanda (p. ej. «fase1»), para unirla con flechas o meterla en un grupo");

/** Las 12 formas de la cuadrícula de «Formas» (components/formas/catalogo.ts). */
export const FORMAS_MCP = [
  "cuadrado",
  "rectangulo",
  "circulo",
  "rombo",
  "triangulo",
  "pentagono",
  "hexagono",
  "estrella",
  "corazon",
  "flechaGruesa",
  "bocadillo",
  "nube",
] as const;

/** Las que admiten texto dentro (las 4 nativas de Excalidraw). */
export const FORMAS_CON_TEXTO: ReadonlySet<string> = new Set(["cuadrado", "rectangulo", "circulo", "rombo"]);

/** Las letras, con su número de Excalidraw (constants.ts FONT_FAMILY + fonts/Pizarra/familias.ts). */
export const LETRAS: Readonly<Record<string, number>> = {
  Excalifont: 5,
  Nunito: 6,
  "Lilita One": 7,
  "Comic Shanns": 8,
  "Liberation Sans": 9,
  Roboto: 10,
  "Open Sans": 11,
  "Noto Sans": 12,
  "IBM Plex Sans": 13,
  "PT Sans": 14,
  "PT Sans Narrow": 15,
  "Roboto Condensed": 16,
  Inter: 17,
  Montserrat: 18,
  "PT Serif": 19,
  "Noto Serif": 20,
  "EB Garamond": 21,
  "Roboto Slab": 22,
  "IBM Plex Serif": 23,
  "Abril Fatface": 24,
  Bangers: 25,
  "Titan One": 26,
  Fredoka: 27,
  Graduate: 28,
  "Gravitas One": 29,
  "Rammetto One": 30,
  "Nixie One": 31,
  Caveat: 32,
  "Permanent Marker": 33,
  "Roboto Mono": 34,
  "IBM Plex Mono": 35,
};
export const Letra = z
  .enum(Object.keys(LETRAS) as [string, ...string[]])
  .describe("Tipo de letra. Por defecto «Inter». Títulos llamativos: «Montserrat», «Abril Fatface», «Bangers»; a mano: «Caveat»");

/** Los tamaños de la lista (los de Miro: components/PizarraFontSize.tsx). Otros valen también. */
export const TAMANOS = [10, 12, 14, 16, 18, 24, 36, 48, 64, 80, 144, 288] as const;
export const Tamano = z.number().min(4).max(400).describe(`Tamaño de letra en px de la pizarra. Los de la lista: ${TAMANOS.join(", ")}`);

/** Los 12 colores de las notas (components/notas/catalogo.ts). */
export const COLORES_NOTA_MCP: Readonly<Record<string, string>> = {
  amarillo: "#fff3a3",
  amarilloFuerte: "#ffe27a",
  naranja: "#ffc98f",
  coral: "#ffa99e",
  rosa: "#ffc7e8",
  lila: "#d8cbff",
  azulClaro: "#c4deff",
  azul: "#9fc9ff",
  turquesa: "#a9ede3",
  verde: "#b5e8a5",
  lima: "#ddf5a8",
  gris: "#eeeff3",
};

/** Los 9 colores de los grupos (components/grupos/catalogo.ts). */
export const COLORES_GRUPO_MCP: Readonly<Record<string, string>> = {
  blanco: "#ffffff",
  arena: "#f1efe8",
  rojo: "#fcebeb",
  naranja: "#faeeda",
  verde: "#eaf3de",
  turquesa: "#e1f5ee",
  azul: "#e6f1fb",
  lila: "#eeedfe",
  rosa: "#fbeaf0",
};

const TrazoLinea = z.enum(["continuo", "discontinuo", "punteado"]);
const Alinear = z.enum(["izquierda", "centro", "derecha"]);

// ── Texto con formato ────────────────────────────────────────────────────────

/** Un trozo de texto con su formato (lo que el editor de la Pizarra hace por palabra). */
export const Trozo = z.object({
  texto: z.string().min(1).max(2000),
  negrita: z.boolean().optional(),
  cursiva: z.boolean().optional(),
  subrayado: z.boolean().optional(),
  tachado: z.boolean().optional(),
  color: Color.optional(),
  resaltado: Color.optional().describe("Color de fondo de ese trozo, como un rotulador"),
  enlace: z
    .string()
    .regex(/^(https?:\/\/|mailto:)/i, "https://… o mailto:…")
    .max(2000)
    .optional(),
});

export const Parrafo = z.object({
  lista: z.enum(["puntos", "numeros"]).optional(),
  trozos: z.array(Trozo).min(1).max(100),
});

/**
 * Un texto: una cadena (sin formato; los saltos de línea `\n` hacen párrafos) o
 * párrafos con trozos (negrita, color, enlaces… por palabra).
 */
export const TextoRico = z.union([
  z.string().min(1).max(5000),
  z.object({ parrafos: z.array(Parrafo).min(1).max(100) }),
]);
export type TextoRico = z.infer<typeof TextoRico>;

/** El texto plano de un `TextoRico` (párrafos unidos con saltos de línea). */
export const textoPlano = (t: TextoRico): string =>
  typeof t === "string" ? t : t.parrafos.map((p) => p.trozos.map((x) => x.texto).join("")).join("\n");

// ── Las piezas ───────────────────────────────────────────────────────────────

const Sitio = {
  x: Numero.describe("Esquina de arriba a la izquierda, en px de la pizarra"),
  y: Numero,
};

export const PiezaForma = z.object({
  tipo: z.literal("forma"),
  ref: Ref.optional(),
  forma: z.enum(FORMAS_MCP),
  ...Sitio,
  ancho: z.number().positive().max(20000).optional().describe("Por defecto, el de un clic (p. ej. rectángulo 160 × 100)"),
  alto: z.number().positive().max(20000).optional(),
  texto: TextoRico.optional().describe("Solo en cuadrado, rectángulo, círculo y rombo: se centra dentro y se parte solo"),
  relleno: z.union([Color, z.literal("ninguno")]).optional(),
  borde: z.union([Color, z.literal("ninguno")]).optional(),
  grosorBorde: z.number().min(0.5).max(20).optional(),
  trazo: TrazoLinea.optional(),
  // la IA a veces lo manda en palabras («redondeadas»): se acepta (medido con Codex, 2026-09-29)
  esquinas: z
    .union([z.boolean(), z.string().max(40)])
    .transform((v) => (typeof v === "boolean" ? v : /^(s[ií]|true|redond|curv)/i.test(v.trim())))
    .optional()
    .describe("Esquinas redondeadas (rectángulo, cuadrado y rombo): true o false"),
  letra: Letra.optional(),
  tamano: Tamano.optional(),
  colorTexto: Color.optional(),
  alinearTexto: Alinear.optional(),
  opacidad: z.number().min(0).max(100).optional(),
});

export const PiezaTexto = z.object({
  tipo: z.literal("texto"),
  ref: Ref.optional(),
  ...Sitio,
  texto: TextoRico,
  ancho: z
    .number()
    .positive()
    .max(20000)
    .optional()
    .describe("Si se da, el texto se parte en líneas a ese ancho; si no, cada párrafo en una línea"),
  letra: Letra.optional(),
  tamano: Tamano.optional(),
  color: Color.optional(),
  alinear: Alinear.optional(),
});

export const PiezaNota = z.object({
  tipo: z.literal("nota"),
  ref: Ref.optional(),
  ...Sitio,
  color: z
    .enum(Object.keys(COLORES_NOTA_MCP) as [string, ...string[]])
    .optional()
    .describe("Uno de los 12 colores de las notas; por defecto «amarillo»"),
  lado: z.number().min(40).max(4000).optional().describe("Lado de la nota (cuadrada), por defecto 200"),
  texto: TextoRico.optional().describe("La letra se encoge sola para que quepa"),
  tamanoMax: Tamano.optional().describe("Tope de la letra (si no, la mayor que quepa)"),
});

/** Un extremo de una flecha: una pieza (su `ref` en esta tanda o su id en la pizarra) o un punto suelto. */
export const Extremo = z.union([
  z.string().min(1).max(64).describe("La `ref` de una pieza de esta tanda o el id de una que ya está"),
  z.object({ x: Numero, y: Numero }),
]);

export const Punta = z.enum(["ninguna", "flecha", "triangulo", "punto", "raya"]);

export const PiezaFlecha = z.object({
  tipo: z.literal("flecha"),
  ref: Ref.optional(),
  desde: Extremo,
  hasta: Extremo,
  estilo: z
    .enum(["recta", "curva", "codo", "linea"])
    .optional()
    .describe("«recta» (por defecto), «curva», «codo» (esquinas en ángulo recto) o «linea» (sin puntas)"),
  puntaInicio: Punta.optional(),
  puntaFin: Punta.optional(),
  color: Color.optional(),
  grosor: z.number().min(0.5).max(20).optional(),
  trazo: TrazoLinea.optional(),
  texto: z.string().min(1).max(500).optional().describe("Texto sobre la flecha (p. ej. «Sí», «después»)"),
});

export const PiezaGrupo = z.object({
  tipo: z.literal("grupo"),
  ref: Ref.optional(),
  contiene: z.array(z.string().min(1).max(64)).min(1).max(500).describe("Las piezas de dentro: `ref` de esta tanda o ids"),
  nombre: z.string().min(1).max(120).optional(),
  color: z
    .enum(Object.keys(COLORES_GRUPO_MCP) as [string, ...string[]])
    .optional()
    .describe("Uno de los 9 colores claros de los grupos; por defecto «blanco»"),
});

export const Pieza = z.discriminatedUnion("tipo", [PiezaForma, PiezaTexto, PiezaNota, PiezaFlecha, PiezaGrupo]);
export type Pieza = z.infer<typeof Pieza>;
export type PiezaForma = z.infer<typeof PiezaForma>;
export type PiezaTexto = z.infer<typeof PiezaTexto>;
export type PiezaNota = z.infer<typeof PiezaNota>;
export type PiezaFlecha = z.infer<typeof PiezaFlecha>;
export type PiezaGrupo = z.infer<typeof PiezaGrupo>;

/** Las piezas del Plan 13: se reconocen para contestar «todavía no disponible». */
export const PIEZAS_EN_ESPERA = ["icono", "grafico", "tabla", "foto"] as const;

/** Lo que se puede cambiar de una pieza que ya está. */
export const Cambio = z.object({
  id: z.string().min(1).max(64),
  x: Numero.optional(),
  y: Numero.optional(),
  ancho: z.number().positive().max(20000).optional(),
  alto: z.number().positive().max(20000).optional(),
  texto: TextoRico.optional(),
  relleno: z.union([Color, z.literal("ninguno")]).optional(),
  borde: z.union([Color, z.literal("ninguno")]).optional(),
  color: Color.optional().describe("Texto suelto: su color. Nota: uno de sus 12 colores (en hexadecimal). Flecha: su color"),
  colorTexto: Color.optional(),
  tamano: Tamano.optional(),
  letra: Letra.optional(),
  nombre: z.string().min(1).max(120).optional().describe("Solo grupos"),
});
export type Cambio = z.infer<typeof Cambio>;

// ── Las órdenes que la Pizarra le pasa a la pestaña ──────────────────────────

const Id = z.string().regex(/^[0-9a-f-]{36}$/i, "un id de página");

export const Orden = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("estado") }),
  z.object({ tipo: z.literal("leer"), pagina: Id.optional() }),
  z.object({ tipo: z.literal("crearPagina"), titulo: z.string().min(1).max(120).optional() }),
  z.object({ tipo: z.literal("anadir"), pagina: Id.optional(), piezas: z.array(z.unknown()).min(1).max(400) }),
  z.object({ tipo: z.literal("cambiar"), pagina: Id.optional(), cambios: z.array(Cambio).min(1).max(400) }),
  z.object({ tipo: z.literal("borrar"), pagina: Id.optional(), ids: z.array(z.string().min(1).max(64)).min(1).max(400) }),
  z.object({
    tipo: z.literal("mermaid"),
    pagina: Id.optional(),
    mermaid: z.string().min(1).max(20000),
    x: Numero.optional(),
    y: Numero.optional(),
    letra: Letra.optional(),
  }),
  z.object({ tipo: z.literal("ver"), pagina: Id.optional(), ancho: z.number().int().min(200).max(2000).optional() }),
  z.object({ tipo: z.literal("encajar"), pagina: Id.optional() }),
]);
export type Orden = z.infer<typeof Orden>;

/** Una pieza de la tanda: la de verdad, o una del Plan 13 (que aún no se puede). */
export const comprobarPieza = (
  valor: unknown,
): { ok: true; pieza: Pieza } | { ok: false; motivo: string } => {
  const tipo = (valor as { tipo?: unknown } | null)?.tipo;
  if (typeof tipo === "string" && (PIEZAS_EN_ESPERA as readonly string[]).includes(tipo)) {
    return { ok: false, motivo: `«${tipo}»: todavía no disponible (llega con el Plan 13)` };
  }
  const r = Pieza.safeParse(valor);
  if (r.success) return { ok: true, pieza: r.data };
  const primero = r.error.issues[0];
  return { ok: false, motivo: `${primero?.path.join(".") || "pieza"}: ${primero?.message ?? "no vale"}` };
};
