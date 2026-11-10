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
 * Las piezas son las que YA existen en la Pizarra: las 18 formas (con foto
 * dentro), texto con formato (y tamaño por trozo), notas, flechas, grupos y,
 * desde el Plan 18 (2026-09-30), iconos, gráficos, tablas e imágenes. Lo que
 * aún no sabe poner (vídeos, audios, documentos) lo reconoce `PIEZAS_EN_ESPERA`
 * para contestar «todavía no disponible» en vez de «no vale».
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

/** Las 6 formas de silueta (Plan 13: rectángulos que se dibujan con su silueta; vendor pizarraSilueta.ts). */
export const SILUETAS_MCP = ["pildora", "paralelogramo", "cilindro", "documento", "trapecio", "flechaProceso"] as const;

/** Las 18 formas de la cuadrícula de «Formas» (components/formas/catalogo.ts). */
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
  ...SILUETAS_MCP,
] as const;

/** Las que admiten texto dentro (y foto): las 4 nativas de Excalidraw y las 6 de silueta. */
export const FORMAS_CON_TEXTO: ReadonlySet<string> = new Set(["cuadrado", "rectangulo", "circulo", "rombo", ...SILUETAS_MCP]);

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
  // Plan 19: las de las plantillas de Nico. «Archivo Black» solo tiene un peso: sin negrita
  Archivo: 36,
  "Archivo Black": 37,
  "Courier Prime": 38,
};

/**
 * La letra de FÁBRICA de la Pizarra para todo lo nuevo: Noto Sans (2026-11-10,
 * Alejandro: «por defecto quiero que la letra sea Noto Sans, no Excalifont»).
 * Textos, formas, flechas, tablas, gráficos y el MCP (con un estilo que trae
 * letras, la del estilo). Lo que ya está dibujado no cambia.
 */
export const LETRA_DE_FABRICA = LETRAS["Noto Sans"];
export const Letra = z
  .enum(Object.keys(LETRAS) as [string, ...string[]])
  .describe("Tipo de letra. Por defecto «Noto Sans» (o la del estilo de la pizarra). Títulos llamativos: «Montserrat», «Abril Fatface», «Bangers»; a mano: «Caveat»");

/** Los tamaños de la lista (los de Miro: components/PizarraFontSize.tsx). Otros valen también. */
export const TAMANOS = [10, 12, 14, 16, 18, 24, 36, 48, 64, 80, 144, 288] as const;
export const Tamano = z.number().min(4).max(400).describe(`Tamaño de letra en px de la pizarra. Los de la lista: ${TAMANOS.join(", ")}`);

/** Los 12 colores de nota (components/formas/coloresNota.ts). */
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
  // Plan 18: una palabra más grande (o más pequeña) que el resto: «49» a 64 en un texto a 24
  tamano: Tamano.optional().describe("Tamaño de letra de ESTE trozo (p. ej. una cifra destacada); el resto, el de la pieza"),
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

/**
 * Formato para TODO el texto de una pieza, con un campo en la propia pieza
 * («negrita: true»): es como lo pide una IA sin pensar (medido con Codex el
 * 2026-09-29: lo mandó así y se perdía sin aviso). Por palabra, con `parrafos`
 * y `trozos`; lo que diga un trozo manda sobre esto.
 */
const FormatoDeTodo = {
  negrita: z.boolean().optional().describe("TODO el texto en negrita (por palabra: `texto` con `parrafos` y `trozos`)"),
  cursiva: z.boolean().optional().describe("TODO el texto en cursiva"),
  subrayado: z.boolean().optional().describe("TODO el texto subrayado"),
  tachado: z.boolean().optional().describe("TODO el texto tachado"),
};
export type FormatoDeTodo = { negrita?: boolean; cursiva?: boolean; subrayado?: boolean; tachado?: boolean };
const MARCAS_DE_TODO = ["negrita", "cursiva", "subrayado", "tachado"] as const;

/** ¿Pide algo de `FormatoDeTodo`? */
export const pideFormatoDeTodo = (f: FormatoDeTodo): boolean => MARCAS_DE_TODO.some((k) => f[k] !== undefined);

/** Un `TextoRico` con el formato de TODO puesto en cada trozo (sin pisar lo que ya diga el trozo). */
export const conFormatoDeTodo = (t: TextoRico, f: FormatoDeTodo): TextoRico => {
  const marcas = MARCAS_DE_TODO.filter((k) => f[k] !== undefined);
  if (!marcas.length) return t;
  // un texto sin formato: un párrafo por línea (la vacía, sin trozos: `textoPlano` sigue igual)
  type ParrafoMcp = z.infer<typeof Parrafo>;
  const parrafos: ParrafoMcp[] =
    typeof t === "string"
      ? t.split("\n").map((linea) => ({ trozos: linea ? [{ texto: linea }] : [] }))
      : t.parrafos;
  return {
    parrafos: parrafos.map((p) => ({
      ...p,
      trozos: p.trozos.map((x) => {
        const hecho = { ...x };
        for (const k of marcas) if (x[k] === undefined) hecho[k] = f[k];
        return hecho;
      }),
    })),
  } as TextoRico;
};

// ── Lo que llega y no existe ─────────────────────────────────────────────────

const sinTildes = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const distancia = (a: string, b: string): number => {
  const fila = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = fila[0];
    fila[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const arriba = fila[j];
      fila[j] = Math.min(fila[j] + 1, fila[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = arriba;
    }
  }
  return fila[b.length];
};

/**
 * Los que una IA manda con OTRO nombre (medido con Codex el 2026-09-29: `ancho`
 * y `alto` en una nota, que es `lado`), y los de inglés más comunes.
 */
const SINONIMOS: Readonly<Record<string, readonly string[]>> = {
  ancho: ["lado"],
  alto: ["lado"],
  width: ["ancho", "lado"],
  height: ["alto", "lado"],
  text: ["texto"],
  bold: ["negrita"],
  italic: ["cursiva"],
  underline: ["subrayado"],
  fontsize: ["tamano"],
  size: ["tamano", "lado"],
  font: ["letra"],
  fill: ["relleno"],
  background: ["relleno"],
  stroke: ["borde"],
  align: ["alinear", "alinearTexto"],
  from: ["desde"],
  to: ["hasta"],
};

/** El campo que existe y más se le parece («alineacion» → «alinear»), si alguno se parece de verdad. */
export const campoParecido = (campo: string, conocidos: readonly string[]): string | undefined => {
  const sinonimo = SINONIMOS[sinTildes(campo)]?.find((s) => conocidos.includes(s));
  if (sinonimo) return sinonimo;
  const c = sinTildes(campo);
  let mejor: { nombre: string; puntos: number } | undefined;
  for (const nombre of conocidos) {
    const n = sinTildes(nombre);
    let prefijo = 0;
    while (prefijo < Math.min(c.length, n.length) && c[prefijo] === n[prefijo]) prefijo++;
    const d = distancia(c, n);
    // mismo principio largo («alineacion» → «alinear»), pero no solo «color» («colorDeFondo» no es «colorTexto»)
    const largo = prefijo >= 4 && prefijo >= 0.6 * Math.min(c.length, n.length);
    const puntos = largo ? prefijo * 2 - d : d <= 2 ? 6 - d : -1;
    if (puntos > 0 && (!mejor || puntos > mejor.puntos)) mejor = { nombre, puntos };
  }
  return mejor?.nombre;
};

export type CampoDeMas = { ruta: string; campo: string; parecido?: string };

const desenvolver = (e: z.ZodType): z.ZodType => {
  let x = e;
  for (let i = 0; i < 10; i++) {
    if (x instanceof z.ZodOptional || x instanceof z.ZodNullable || x instanceof z.ZodDefault) x = x.unwrap() as z.ZodType;
    else if (x instanceof z.ZodPipe) x = x.in as z.ZodType;
    else break;
  }
  return x;
};

/**
 * Los campos que llegan y NO existen (p. ej. «alineacion» en vez de «alinear»):
 * zod los quita sin decir nada, y la IA cree que se han aplicado. Se devuelven
 * para avisarla, con el que se le parece. Recorre objetos, listas y uniones.
 */
export function camposDeMas(esquema: z.ZodType, valor: unknown, ruta = ""): CampoDeMas[] {
  const e = desenvolver(esquema);
  if (Array.isArray(valor)) {
    if (!(e instanceof z.ZodArray)) return [];
    return valor.flatMap((v, i) => {
      const ref =
        v && typeof v === "object" && typeof (v as { ref?: unknown }).ref === "string" ? ` («${(v as { ref: string }).ref}»)` : "";
      return camposDeMas(e.element as z.ZodType, v, `${ruta}[${i}]${ref}`);
    });
  }
  if (!valor || typeof valor !== "object") return [];
  if (e instanceof z.ZodUnion) {
    // Plan 19: con uniones DENTRO de uniones (los bloques: `tipo: "bloque"` y luego
    // `bloque: "cifra"`…), todas sus opciones en una lista, y se elige la que casa
    // con TODOS sus campos fijos (los literales)
    const hojas = (u: z.ZodUnion): z.ZodObject[] =>
      (u.options as readonly z.ZodType[]).map(desenvolver).flatMap((o) => (o instanceof z.ZodUnion ? hojas(o) : o instanceof z.ZodObject ? [o] : []));
    const opciones = hojas(e);
    const v = valor as Record<string, unknown>;
    const casanFijos = (o: z.ZodObject) => {
      const fijos = Object.entries(o.shape as Record<string, z.ZodType>).filter(([, s]) => s instanceof z.ZodLiteral);
      return fijos.length > 0 && fijos.every(([k, s]) => s.safeParse(v[k]).success);
    };
    const elegida = opciones.find(casanFijos) || opciones.find((o) => o.safeParse(valor).success) || opciones[0];
    return elegida ? camposDeMas(elegida, valor, ruta) : [];
  }
  if (!(e instanceof z.ZodObject)) return [];
  const forma = e.shape as Record<string, z.ZodType>;
  const conocidos = Object.keys(forma);
  const fuera: CampoDeMas[] = [];
  for (const [campo, v] of Object.entries(valor as Record<string, unknown>)) {
    const hijo = forma[campo];
    if (!hijo) fuera.push({ ruta: ruta || "(raíz)", campo, parecido: campoParecido(campo, conocidos) });
    else fuera.push(...camposDeMas(hijo, v, ruta ? `${ruta}.${campo}` : campo));
  }
  return fuera;
}

/** El aviso de un campo que no existe, para la IA. */
export const avisoDeCampo = (d: CampoDeMas): string =>
  `${d.ruta}: «${d.campo}» no existe y se ha ignorado${d.parecido ? ` (¿querías «${d.parecido}»?)` : ""}`;

// ── Las piezas ───────────────────────────────────────────────────────────────

const Sitio = {
  x: Numero.describe("Esquina de arriba a la izquierda, en px de la pizarra"),
  y: Numero,
};

/**
 * De dónde sale una imagen (Plan 18): un archivo del ordenador del usuario o una
 * dirección web. Los bytes los lee el PROGRAMA del MCP (mcp/imagenes.mjs) y
 * viajan aparte, en `imagenes` de la orden, con esta misma cadena como clave.
 */
export const FuenteImagen = z.object({
  archivo: z.string().min(1).max(1000).optional().describe("Ruta COMPLETA de una imagen del ordenador del usuario (png, jpg, webp o svg)"),
  url: z.string().regex(/^https?:\/\//i, "una dirección http:// o https://").max(2000).optional().describe("Dirección web de una imagen"),
});
export type FuenteImagen = z.infer<typeof FuenteImagen>;

/** La clave de una imagen en `imagenes` (la ruta o la dirección, tal cual). */
export const claveDeImagen = (f: FuenteImagen): string | null => f.archivo ?? f.url ?? null;

/** Una foto dentro de una forma: el hueco vacío («Suelta aquí tu foto») o una imagen. */
const Foto = z
  .union([z.literal("hueco"), FuenteImagen])
  .describe("«hueco»: un hueco gris para que el usuario suelte ahí su foto; o { archivo } / { url }: esa foto, recortada con la forma");

export const PiezaForma = z.object({
  tipo: z.literal("forma"),
  ref: Ref.optional(),
  forma: z.enum(FORMAS_MCP),
  ...Sitio,
  ancho: z.number().positive().max(20000).optional().describe("Por defecto, el de un clic (p. ej. rectángulo 160 × 100)"),
  alto: z.number().positive().max(20000).optional(),
  texto: TextoRico.optional().describe(
    "Solo en cuadrado, rectángulo, círculo, rombo y las 6 de silueta (pildora, paralelogramo, cilindro, documento, trapecio, flechaProceso): se centra dentro y se parte solo",
  ),
  foto: Foto.optional(),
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
  ...FormatoDeTodo,
  opacidad: z.number().min(0).max(100).optional(),
  // Plan 19 (plantillas): el aire de dentro, dónde va el texto y la silueta dada la vuelta
  margen: z.number().min(0).max(200).optional().describe("Rectángulo: el aire entre el borde y el texto, en px (por defecto 5)"),
  alinearVertical: z.enum(["arriba", "centro", "abajo"]).optional().describe("Dónde va el texto de dentro, en vertical (por defecto, centrado)"),
  volteo: z
    .object({ h: z.boolean().optional(), v: z.boolean().optional() })
    .optional()
    .describe("Las de silueta, dadas la vuelta: `v` de arriba abajo (un trapecio estrecho arriba), `h` de lado"),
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
  ...FormatoDeTodo,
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
  tamanoMax: Tamano.optional().describe("Tope de la letra (si no, 24 en una de 200: la mayor que quepa hasta ahí)"),
  ...FormatoDeTodo,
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
  // Plan 19 (plantillas): lo que se curva (las de la serpiente, alternando) y la letra de su texto
  curvatura: z.number().min(-0.6).max(0.6).optional().describe("«curva»: cuánto se curva y hacia qué lado (−0,6 a 0,6; por defecto 0,15)"),
  letra: Letra.optional().describe("La letra de su texto (por defecto Noto Sans, o la del estilo)"),
  tamano: Tamano.optional().describe("El tamaño de su texto (por defecto 16)"),
  colorTexto: Color.optional().describe("El color de su texto (por defecto, el de la flecha)"),
});

export const PiezaGrupo = z.object({
  tipo: z.literal("grupo"),
  ref: Ref.optional(),
  contiene: z
    .array(z.string().min(1).max(64))
    .min(1)
    .max(500)
    .describe("Las piezas de dentro: `ref` de esta tanda o ids (también otros grupos: grupos dentro de grupos, hasta 5 niveles)"),
  nombre: z.string().min(1).max(120).optional(),
  color: z
    .enum(Object.keys(COLORES_GRUPO_MCP) as [string, ...string[]])
    .optional()
    .describe("Uno de los 9 colores claros de los grupos; por defecto «blanco»"),
});

// ── Las piezas del Plan 13 (Plan 18: el MCP ya las pone) ─────────────────────

/** Los grosores de los iconos (Phosphor), en palabras. */
export const GROSORES_ICONO: Readonly<Record<string, string>> = { fino: "thin", ligero: "light", normal: "regular", grueso: "bold" };

export const PiezaIcono = z.object({
  tipo: z.literal("icono"),
  ref: Ref.optional(),
  icono: z
    .string()
    .min(1)
    .max(60)
    .describe("El icono: una palabra en español o inglés («casa», «dinero», «rocket») o su nombre exacto de Phosphor (lo da `iconos_buscar`)"),
  ...Sitio,
  lado: z.number().min(8).max(2000).optional().describe("Lado del icono (cuadrado), por defecto 48"),
  color: Color.optional().describe("El color de sus líneas; por defecto, el de la tinta"),
  relleno: z.union([Color, z.literal("ninguno")]).optional().describe("El color de su parte de dentro (un tono claro queda bien)"),
  grosor: z.enum(Object.keys(GROSORES_ICONO) as [string, ...string[]]).optional().describe("El grosor de sus líneas; por defecto «normal»"),
});

/** Los 6 gráficos (vendor pizarraGrafico.ts), con su nombre del MCP. */
export const GRAFICOS_MCP: Readonly<Record<string, string>> = {
  barras: "barras",
  barrasTumbadas: "barrasH",
  lineas: "lineas",
  circular: "circular",
  anillo: "anillo",
  progreso: "progreso",
};
const MAX_DATOS_GRAFICO = 12;
const MAX_SERIES_GRAFICO = 5;

const DatoGrafico = z.object({
  etiqueta: z.string().max(80),
  valor: Numero,
  otros: z.array(Numero).max(MAX_SERIES_GRAFICO - 1).optional().describe("Con varias `series`: los valores de la 2.ª, 3.ª… (el de la 1.ª es `valor`)"),
});

export const PiezaGrafico = z.object({
  tipo: z.literal("grafico"),
  ref: Ref.optional(),
  grafico: z
    .enum(Object.keys(GRAFICOS_MCP) as [string, ...string[]])
    .describe("barras, barrasTumbadas, lineas, circular, anillo o progreso (una barra por dato, llena hasta `maximo`)"),
  datos: z.array(DatoGrafico).min(1).max(MAX_DATOS_GRAFICO, `como mucho ${MAX_DATOS_GRAFICO} datos`),
  series: z
    .array(z.object({ nombre: z.string().min(1).max(40), color: Color.optional() }))
    .min(2)
    .max(MAX_SERIES_GRAFICO)
    .optional()
    .describe("Varias líneas o barras por dato (2 a 5, en barras, barrasTumbadas y lineas), con su leyenda"),
  colores: z.array(Color).min(1).max(12).optional().describe("Un color por dato (se repiten); por defecto, los de la Pizarra o los del tema"),
  valores: z.boolean().optional().describe("Enseñar el número de cada dato (sí, por defecto)"),
  maximo: z.number().positive().optional().describe("En «progreso»: de cuánto es cada barra (100 = porcentaje, por defecto)"),
  tamano: Tamano.optional().describe("Letra de sus textos; si no, la que le toca por su tamaño"),
  letra: Letra.optional(),
  ...Sitio,
  ancho: z.number().positive().max(20000).optional().describe("Por defecto 360"),
  alto: z.number().positive().max(20000).optional().describe("Por defecto 240 («progreso» crece lo que pidan sus barras)"),
});

const MAX_TABLA = 30;

/**
 * Un trozo de una casilla con su formato (2026-11-10, punto 5 B: formato POR
 * PALABRA en una tabla): lo de un trozo de texto que admite una casilla.
 */
export const TrozoCelda = Trozo.pick({
  texto: true,
  negrita: true,
  cursiva: true,
  subrayado: true,
  tachado: true,
  color: true,
  tamano: true,
});

const Celda = z.union([
  z.string().max(2000),
  z
    .object({
      texto: z.string().max(2000).optional().describe("Su texto (con `trozos`, no hace falta: es el de los trozos)"),
      negrita: z.boolean().optional(),
      cursiva: z.boolean().optional(),
      subrayado: z.boolean().optional(),
      tachado: z.boolean().optional(),
      color: Color.optional(),
      relleno: Color.optional(),
      alinear: Alinear.optional(),
      // 2026-11-10, punto 5 B: tamaño de ESTA casilla y formato por palabra
      tamano: Tamano.optional().describe("Tamaño de letra de ESTA casilla (si no, el de la tabla)"),
      trozos: z
        .array(TrozoCelda)
        .min(1)
        .max(100)
        .optional()
        .describe("Formato POR PALABRA: el texto de la casilla en trozos (negrita, color, tamano… de cada uno). Unidos, son su texto; un salto de línea, «\\n» dentro de un trozo"),
    })
    .refine((c) => c.texto !== undefined || !!c.trozos, "una casilla lleva `texto` o `trozos`")
    .refine((c) => !c.trozos || c.texto === undefined || c.trozos.map((t) => t.texto).join("") === c.texto, "`texto` tiene que ser los `trozos` unidos (o no ponerlo)"),
]);

/** El texto de una casilla del MCP (el suyo o el de sus trozos unidos). */
export const textoDeCelda = (c: z.infer<typeof Celda>) =>
  typeof c === "string" ? c : c.trozos ? c.trozos.map((t) => t.texto).join("") : (c.texto ?? "");

export const PiezaTabla = z.object({
  tipo: z.literal("tabla"),
  ref: Ref.optional(),
  filas: z
    .array(z.array(Celda).min(1).max(MAX_TABLA, `como mucho ${MAX_TABLA} columnas`))
    .min(1)
    .max(MAX_TABLA, `como mucho ${MAX_TABLA} filas`)
    .describe(
      "Las filas, cada una con sus casillas (texto o { texto, negrita, color, relleno, alinear, tamano… }; por palabra, { trozos: [{ texto, negrita, color, tamano… }] }). La primera es la cabecera",
    ),
  cabecera: z.boolean().optional().describe("La primera fila, de cabecera (oscura, en negrita): sí, por defecto"),
  colorCabecera: Color.optional(),
  rayas: z.boolean().optional().describe("Filas alternas un poco más oscuras"),
  borde: Color.optional().describe("El color de sus rayas"),
  anchos: z.array(z.number().positive().max(20000)).max(MAX_TABLA).optional().describe("El ancho de cada columna (si no, todas iguales)"),
  tamano: Tamano.optional().describe("Letra de las casillas, por defecto 16"),
  letra: Letra.optional(),
  modoDatos: z.boolean().optional().describe("«Modo datos»: cada columna con su tipo (número, fecha, estado) para ordenar y filtrar"),
  ...Sitio,
  ancho: z.number().positive().max(20000).optional().describe("Por defecto 120 por columna (o la suma de `anchos`); el alto sale solo, con su texto"),
});

export const PiezaImagen = z.object({
  tipo: z.literal("imagen"),
  ref: Ref.optional(),
  ...FuenteImagen.shape,
  ...Sitio,
  ancho: z.number().positive().max(20000).optional().describe("Sin ancho ni alto: su tamaño, hasta 480 de ancho. Con uno solo, el otro en proporción"),
  alto: z.number().positive().max(20000).optional(),
});

// ── Plan 19: bloques y plantillas ────────────────────────────────────────────

/** Los 2 estilos de fábrica (lib/plantillas/estilos.ts). */
export const ESTILOS_MCP = ["nico", "pizarra"] as const;
export const EstiloMcp = z
  .string()
  .min(1)
  .max(120)
  .describe(
    "El nombre o el id de un estilo: de fábrica («nico»: fondo gris claro, cifras en negro, etiquetas amarillas, lo importante en rojo, letra Archivo; «pizarra»: el sobrio; y los temas pastel, oceano, bosque, atardecer, corporativo, lavanda, tierra; y los minimalistas «blancoynegro» (solo blanco y negro) y «grises» (blanco, negro y grises)) o uno del usuario (los da `plantillas_ver`)",
  );

/** Un punto de una lista: un texto, o { titulo, texto } («Lo corto · y el detalle»), y si va DESTACADO (caja roja). */
export const Punto = z.union([
  z.string().min(1).max(400),
  z.object({
    titulo: z.string().min(1).max(120).optional().describe("Lo primero, en negrita"),
    texto: z.string().min(1).max(400).optional(),
    destacado: z.boolean().optional().describe("En la caja roja (lo que duele, lo importante). Si ninguno lo dice, el ÚLTIMO de cada lista va destacado"),
  }),
]);
export type PuntoMcp = z.infer<typeof Punto>;

export const Metrica = z.object({
  valor: z.string().min(1).max(40).describe("La cifra, tal cual se ve («31 h», «×3», «16 %»)"),
  etiqueta: z.string().min(1).max(80).optional().describe("Lo que es, en pequeño encima"),
  heroe: z.boolean().optional().describe("LA cifra que manda (una por fila): con borde rojo"),
});

/** Un gráfico pequeño dentro de una plantilla o de un bloque. */
export const GraficoMini = z.object({
  titulo: z.string().min(1).max(120).optional(),
  grafico: z.enum(["barras", "barrasTumbadas", "lineas", "progreso", "circular", "anillo"]),
  datos: z.array(z.object({ etiqueta: z.string().max(80), valor: Numero })).min(1).max(MAX_DATOS_GRAFICO),
  maximo: z.number().positive().optional(),
});

const Captura = z.object({
  pie: z.string().min(1).max(160).optional().describe("Lo que es (debajo del hueco)"),
  foto: Foto.optional().describe("Por defecto «hueco» (el usuario suelta ahí su captura)"),
});

const Calendario = z.object({
  dias: z.number().int().min(1).max(31).describe("Cuántos días (7 una semana, 30 un mes)"),
  marcados: z.array(z.number().int().min(1).max(31)).optional().describe("Los días llenos (negro)"),
  destacados: z.array(z.number().int().min(1).max(31)).optional().describe("Los días en rojo"),
  titulo: z.string().min(1).max(120).optional(),
});

/** La tarjeta de cierre (lo que se lleva quien lo ve). */
const CtaDatos = z.object({
  titulo: z.string().min(1).max(120),
  etiqueta: z.string().min(1).max(60).optional().describe("La etiqueta amarilla junto al título («LEAD MAGNET»)"),
  entregables: z.array(Punto).min(1).max(6),
  palabra: z.string().min(1).max(40).optional().describe("La palabra clave («comenta SISTEMA»), resaltada en amarillo"),
  captura: Captura.optional(),
});

/** Lo de más de una fase, un paso o una columna: un gráfico, un embudo, un calendario, una cifra o una frase en código. */
export const Extra = z.union([
  z.object({ grafico: GraficoMini }),
  z.object({ embudo: z.array(z.string().min(1).max(80)).min(2).max(6).describe("De arriba (lo más ancho) a abajo") }),
  z.object({ calendario: Calendario }),
  z.object({ cifra: Metrica }),
  z.object({ codigo: z.string().min(1).max(600).describe("Un encargo o un texto «tal cual», en letra de máquina sobre rosa") }),
  z.object({ captura: Captura }),
]);
export type ExtraMcp = z.infer<typeof Extra>;

const BloqueComun = {
  tipo: z.literal("bloque"),
  ref: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,30}$/, "letras, números, - o _ (hasta 30)")
    .optional()
    .describe("Nombre propio del bloque en esta tanda (va a su pieza principal: las flechas pueden ir a él)"),
  ...Sitio,
  ancho: z.number().positive().max(4000).optional().describe("Su ancho; el alto sale solo, con su texto"),
  estilo: EstiloMcp.optional().describe("Por defecto «pizarra»"),
};

export const PiezaBloque = z.discriminatedUnion("bloque", [
  z.object({ ...BloqueComun, bloque: z.literal("cifra"), ...Metrica.shape }).describe("Una cifra grande sobre negro con su etiqueta pequeña"),
  z.object({ ...BloqueComun, bloque: z.literal("seccion"), texto: z.string().min(1).max(80) }).describe("La etiqueta amarilla de una sección («LO QUE ENTRA»)"),
  z.object({ ...BloqueComun, bloque: z.literal("caja"), punto: Punto }).describe("Una caja blanca con borde fino («Lo corto · y el detalle»)"),
  z.object({ ...BloqueComun, bloque: z.literal("destacada"), punto: Punto }).describe("La caja roja: lo que duele o lo importante"),
  z.object({ ...BloqueComun, bloque: z.literal("remate"), texto: z.string().min(1).max(300) }).describe("La frase de remate, en rosa"),
  z
    .object({ ...BloqueComun, bloque: z.literal("lista"), etiqueta: z.string().min(1).max(80).optional(), puntos: z.array(Punto).min(1).max(12) })
    .describe("Una etiqueta y una columna de cajas (la última, destacada)"),
  z
    .object({ ...BloqueComun, bloque: z.literal("pasos"), etiqueta: z.string().min(1).max(80).optional(), pasos: z.array(z.string().min(1).max(300)).min(1).max(10) })
    .describe("Pasos numerados: un cuadrado negro con su número y el texto al lado (el último, en rojo)"),
  z
    .object({
      ...BloqueComun,
      bloque: z.literal("nodo"),
      texto: z.string().min(1).max(60),
      sub: z.string().min(1).max(80).optional(),
      lado: z.number().min(40).max(600).optional(),
      acento: z.boolean().optional().describe("En el color de acento (rojo en «nico») en vez de la tinta"),
    })
    .describe("Un círculo relleno con su texto (el centro de un cerebro, el número de un paso)"),
  z.object({ ...BloqueComun, bloque: z.literal("captura"), ...Captura.shape, alto: z.number().positive().max(4000).optional() }).describe("Un hueco para una captura, con marco rojo y su pie"),
  z.object({ ...BloqueComun, bloque: z.literal("grafico"), ...GraficoMini.shape }).describe("Un gráfico pequeño en su caja, con título"),
  z.object({ ...BloqueComun, bloque: z.literal("calendario"), ...Calendario.shape }).describe("Una rejilla de días (una semana, un mes) con los llenos y los destacados"),
  z.object({ ...BloqueComun, bloque: z.literal("embudo"), niveles: z.array(z.string().min(1).max(80)).min(2).max(6) }).describe("Un embudo de niveles, de lo más ancho a lo más estrecho"),
  z
    .object({
      ...BloqueComun,
      bloque: z.literal("testimonio"),
      cita: z.string().min(1).max(400),
      nombre: z.string().min(1).max(80),
      rol: z.string().min(1).max(120).optional(),
      foto: Foto.optional().describe("El avatar; por defecto, un hueco redondo"),
    })
    .describe("Una cita con su comilla roja, el avatar, el nombre y el cargo"),
  z
    .object({ ...BloqueComun, bloque: z.literal("cta"), ...CtaDatos.shape })
    .describe("La tarjeta de cierre: título, lo que se lleva y la palabra clave, con marco rojo"),
]);
export type PiezaBloque = z.infer<typeof PiezaBloque>;
export const BLOQUES_MCP = PiezaBloque.options.map((o) => o.shape.bloque.value);

// Las secciones que comparten las 5 plantillas (todas opcionales: SOLO salen si vienen)
const Cabecera = {
  antetitulo: z.string().min(1).max(60).optional().describe("La etiqueta negra de encima del título («PROCESO · 5 PASOS»)"),
  titulo: z.string().min(1).max(160).describe("El titular (con «\\n» para partirlo en dos líneas)"),
  subtitulo: z.string().min(1).max(200).optional().describe("Debajo, en el color de acento"),
  metricas: z.array(Metrica).min(1).max(5).optional().describe("Las cifras de la cabecera (una, `heroe`)"),
};
const Cierre = {
  conclusion: z.string().min(1).max(300).optional().describe("La frase de remate grande, en rosa"),
  pruebas: z
    .object({
      etiqueta: z.string().min(1).max(80).optional(),
      capturas: z.array(Captura).min(1).max(4),
    })
    .optional()
    .describe("La cadena de pruebas: huecos para capturas unidos con flechas rojas"),
  cta: CtaDatos.optional()
    .describe("La tarjeta de cierre (lo que se lleva quien lo ve)"),
  testimonio: z
    .object({ cita: z.string().min(1).max(400), nombre: z.string().min(1).max(80), rol: z.string().min(1).max(120).optional(), foto: Foto.optional() })
    .optional(),
};
const Columna = z.object({
  etiqueta: z.string().min(1).max(80).optional(),
  puntos: z.array(Punto).max(10).optional(),
  pasos: z.array(z.string().min(1).max(300)).max(8).optional().describe("Pasos numerados"),
  frase: z.string().min(1).max(300).optional().describe("Una frase en rosa"),
  extra: Extra.optional(),
});

export const ContenidoCerebro = z.object({
  ...Cabecera,
  centro: z.object({
    etiqueta: z.string().min(1).max(40).optional().describe("La etiqueta roja de encima («EL CEREBRO»)"),
    nombre: z.string().min(1).max(40),
    sub: z.string().min(1).max(80).optional(),
  }),
  etiquetaRamas: z.string().min(1).max(80).optional().describe("El texto de las flechas que salen del centro"),
  ramas: z
    .array(
      z.object({
        nombre: z.string().min(1).max(40),
        puntos: z.array(Punto).min(1).max(8),
        resultado: z.string().min(1).max(60).optional().describe("La cifra que sale de esa rama (en negro, debajo)"),
      }),
    )
    .min(3)
    .max(6),
  izquierda: Columna.optional().describe("La columna de la izquierda (lo que entra al cerebro)"),
  derecha: Columna.optional().describe("La columna de la derecha (cómo se monta)"),
  ...Cierre,
});
export const ContenidoFases = z.object({
  ...Cabecera,
  lectura: z.string().min(1).max(160).optional().describe("Cómo se lee («LEE EN Z: izquierda, derecha, abajo»)"),
  fases: z
    .array(
      z.object({
        nombre: z.string().min(1).max(40),
        rango: z.string().min(1).max(30).optional().describe("Cuándo («días 1-7»)"),
        alerta: z.string().min(1).max(40).optional().describe("Una etiqueta roja («cuello de botella»)"),
        puntos: z.array(Punto).min(1).max(8),
        extra: Extra.optional(),
        entregable: z.string().min(1).max(200).optional().describe("Lo que sale de la fase («ENTREGABLE · …»)"),
      }),
    )
    .min(2)
    .max(8),
  ...Cierre,
});
export const ContenidoSerpiente = z.object({
  ...Cabecera,
  frase: z.string().min(1).max(200).optional().describe("La frase rosa de la cabecera (el problema)"),
  lectura: z.string().min(1).max(160).optional(),
  pasos: z
    .array(
      z.object({
        nombre: z.string().min(1).max(30),
        etiqueta: z.string().min(1).max(40).optional().describe("Cuánto cuesta o cuánto dura («2 h · 1 vez»)"),
        puntos: z.array(Punto).min(1).max(6),
        extra: Extra.optional(),
      }),
    )
    .min(3)
    .max(7),
  uniones: z.array(z.string().min(1).max(60)).max(6).optional().describe("El texto de las flechas entre pasos (del 1.º al 2.º, del 2.º al 3.º…)"),
  fallos: z
    .object({ titulo: z.string().min(1).max(120), puntos: z.array(z.string().min(1).max(300)).min(1).max(6), remate: z.string().min(1).max(200).optional() })
    .optional()
    .describe("Qué se rompe si te saltas un paso (pasos numerados en un marco rojo)"),
  ...Cierre,
});
const Lado = z.object({
  antetitulo: z.string().min(1).max(60).optional(),
  palabra: z.string().min(1).max(30).describe("La palabra enorme de ese lado («IMPROVISA», «SISTEMA»)"),
});
export const ContenidoDuelo = z.object({
  antes: Lado,
  despues: Lado,
  tesis: z.string().min(1).max(200).optional().describe("La frase que va en la barra negra, entre los dos lados"),
  cabeceras: z.object({ antes: z.string().max(60), eje: z.string().max(40), despues: z.string().max(60) }).partial().optional(),
  filas: z
    .array(
      z.object({
        eje: z.string().min(1).max(30).describe("Qué se compara (en amarillo, en el medio)"),
        antes: z.object({ titulo: z.string().min(1).max(80), detalle: z.string().min(1).max(200).optional() }),
        despues: z.object({ titulo: z.string().min(1).max(80), detalle: z.string().min(1).max(200).optional() }),
      }),
    )
    .min(3)
    .max(8),
  marcador: z
    .array(z.object({ etiqueta: z.string().min(1).max(40), antes: z.string().min(1).max(30), despues: z.string().min(1).max(30) }))
    .min(1)
    .max(4)
    .optional()
    .describe("Las cifras de cada lado, abajo del duelo"),
  diferencia: Columna.extend({ titulo: z.string().min(1).max(120) }).optional().describe("El marco rojo de «la única diferencia real»"),
  pasos: z
    .object({ etiqueta: z.string().min(1).max(80).optional(), items: z.array(z.object({ titulo: z.string().min(1).max(80), detalle: z.string().min(1).max(200).optional() })).min(1).max(5) })
    .optional()
    .describe("Cómo pasarse de lado: tarjetas numeradas"),
  ...Cierre,
});
export const ContenidoCadena = z.object({
  ...Cabecera,
  frase: z.string().min(1).max(200).optional(),
  lectura: z.string().min(1).max(160).optional(),
  tiempos: z.array(z.string().min(1).max(30)).min(3).max(7).describe("Las columnas: los momentos («Día 1», «Semana 2»…)"),
  carriles: z
    .array(
      z.object({
        nombre: z.string().min(1).max(30).describe("Quién («CLIENTE», «LA MÁQUINA», «TÚ»)"),
        sub: z.string().min(1).max(80).optional(),
        estilo: z.enum(["normal", "destacado", "vacio"]).optional().describe("«destacado»: sus cajas en rojo; «vacio»: huecos discontinuos (lo que ya no haces)"),
        celdas: z.array(z.array(z.string().min(1).max(200)).max(3)).describe("Una lista por columna (vacía = nada en ese momento)"),
      }),
    )
    .min(2)
    .max(5),
  saltos: z
    .array(z.object({ columna: z.number().int().min(1).max(7), desde: z.number().int().min(1).max(5), hasta: z.number().int().min(1).max(5), texto: z.string().min(1).max(80).optional() }))
    .max(4)
    .optional()
    .describe("Flechas rojas de un carril a otro en una columna (carriles y columnas, contando desde 1)"),
  reglas: z
    .object({ titulo: z.string().min(1).max(120), puntos: z.array(z.string().min(1).max(300)).min(1).max(6), remate: z.string().min(1).max(200).optional() })
    .optional(),
  ...Cierre,
});

export const PLANTILLAS_MCP = ["cerebro", "fases", "serpiente", "duelo", "cadena"] as const;
export type IdPlantilla = (typeof PLANTILLAS_MCP)[number];
export const CONTENIDOS: Readonly<Record<IdPlantilla, z.ZodObject>> = {
  cerebro: ContenidoCerebro,
  fases: ContenidoFases,
  serpiente: ContenidoSerpiente,
  duelo: ContenidoDuelo,
  cadena: ContenidoCadena,
};
export type ContenidoCerebro = z.infer<typeof ContenidoCerebro>;
export type ContenidoFases = z.infer<typeof ContenidoFases>;
export type ContenidoSerpiente = z.infer<typeof ContenidoSerpiente>;
export type ContenidoDuelo = z.infer<typeof ContenidoDuelo>;
export type ContenidoCadena = z.infer<typeof ContenidoCadena>;

export const Pieza = z.discriminatedUnion("tipo", [
  PiezaForma,
  PiezaTexto,
  PiezaNota,
  PiezaFlecha,
  PiezaGrupo,
  PiezaIcono,
  PiezaGrafico,
  PiezaTabla,
  PiezaImagen,
  PiezaBloque,
]);
export type Pieza = z.infer<typeof Pieza>;
/** Una pieza ya sin bloques (los bloques se deshacen en piezas antes de construir). */
export type PiezaSimple = Exclude<Pieza, PiezaBloque>;
export type PiezaForma = z.infer<typeof PiezaForma>;
export type PiezaTexto = z.infer<typeof PiezaTexto>;
export type PiezaNota = z.infer<typeof PiezaNota>;
export type PiezaFlecha = z.infer<typeof PiezaFlecha>;
export type PiezaGrupo = z.infer<typeof PiezaGrupo>;
export type PiezaIcono = z.infer<typeof PiezaIcono>;
export type PiezaGrafico = z.infer<typeof PiezaGrafico>;
export type PiezaTabla = z.infer<typeof PiezaTabla>;
export type PiezaImagen = z.infer<typeof PiezaImagen>;

/** Lo que la Pizarra tiene y el MCP aún no pone: se reconoce para contestar «todavía no disponible». */
export const PIEZAS_EN_ESPERA = ["video", "audio", "documento", "publicacion"] as const;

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
  color: Color.optional().describe("Texto suelto: su color. Nota (forma sin borde): uno de los 12 colores de nota (en hexadecimal) cambia su relleno. Flecha: su color"),
  colorTexto: Color.optional(),
  tamano: Tamano.optional(),
  letra: Letra.optional(),
  ...FormatoDeTodo,
  nombre: z.string().min(1).max(120).optional().describe("Solo grupos"),
  // Plan 18: la foto de una forma y los datos de las piezas (lo mismo que al crearlas)
  foto: z
    .union([z.literal("hueco"), z.literal("ninguna"), FuenteImagen])
    .optional()
    .describe("Forma: «hueco», una foto ({ archivo } / { url }) o «ninguna» (la quita)"),
  icono: PiezaIcono.shape.icono.optional().describe("Icono: otro dibujo (palabra o nombre de Phosphor)"),
  // en un icono, su palabra (fino… grueso); en una forma o una flecha, un número (antes una
  // flecha con `grosor: 4` tumbaba el cambio entero)
  grosor: z
    .union([z.enum(Object.keys(GROSORES_ICONO) as [string, ...string[]]), z.number().min(0.5).max(20)])
    .optional()
    .describe("Icono: fino, ligero, normal o grueso. Forma o flecha: el grosor de su borde o su línea, en px"),
  grafico: PiezaGrafico.shape.grafico.optional().describe("Gráfico: otro tipo"),
  datos: PiezaGrafico.shape.datos.optional().describe("Gráfico: sus datos nuevos (todos)"),
  series: PiezaGrafico.shape.series,
  colores: PiezaGrafico.shape.colores,
  valores: PiezaGrafico.shape.valores,
  maximo: PiezaGrafico.shape.maximo,
  filas: PiezaTabla.shape.filas.optional().describe("Tabla: sus filas nuevas (todas; la primera, la cabecera)"),
  cabecera: PiezaTabla.shape.cabecera,
  colorCabecera: PiezaTabla.shape.colorCabecera,
  rayas: PiezaTabla.shape.rayas,
  modoDatos: PiezaTabla.shape.modoDatos,
});
export type Cambio = z.infer<typeof Cambio>;

// ── Las órdenes que la Pizarra le pasa a la pestaña ──────────────────────────

const Id = z.string().regex(/^[0-9a-f-]{36}$/i, "un id de página");
const Tanda = z.string().regex(/^[0-9a-zA-Z-]{8,80}$/, "un id de tanda");

/** Los tipos de imagen que acepta el MCP (los que la Pizarra reduce y guarda). */
export const TIPOS_IMAGEN_MCP = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"] as const;

/**
 * Plan 18: los bytes de las imágenes de una orden (los lee el programa del MCP),
 * por su clave (`claveDeImagen`: la ruta o la dirección). O por qué no se pudo.
 */
export const ImagenDatos = z.union([
  z.object({ datos: z.string().min(1), tipo: z.enum(TIPOS_IMAGEN_MCP), nombre: z.string().max(200) }),
  z.object({ error: z.string().max(2000) }),
]);
export type ImagenDatos = z.infer<typeof ImagenDatos>;
const Imagenes = z.record(z.string().max(2000), ImagenDatos);

/** Los 10 temas de colores (components/temas/catalogo.ts), por su id. */
export const TEMAS_MCP = ["pizarra", "pastel", "oceano", "bosque", "atardecer", "corporativo", "lavanda", "tierra", "blancoynegro", "grises"] as const;
export const TemaMcp = z
  .union([
    z.enum(TEMAS_MCP),
    z.object({
      fondo: Color,
      tinta: Color,
      colores: z.array(Color).length(6).describe("Los 6 fuertes, en orden: amarillo, naranja, rojo, verde, azul, lila (sus claros salen solos)"),
    }),
  ])
  .describe(`Uno de los 10 (${TEMAS_MCP.join(", ")}) o uno propio { fondo, tinta, colores }`);

export const Orden = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("estado") }),
  z.object({ tipo: z.literal("leer"), pagina: Id.optional() }),
  z.object({ tipo: z.literal("crearPagina"), titulo: z.string().min(1).max(120).optional() }),
  // `tanda` (AU-45): el MCP la pone; si la misma tanda llega dos veces (se repitió
  // porque la respuesta se perdió), la pestaña no la pone otra vez
  z.object({
    tipo: z.literal("anadir"),
    pagina: Id.optional(),
    piezas: z.array(z.unknown()).min(1).max(400),
    tanda: Tanda.optional(),
    imagenes: Imagenes.optional(),
  }),
  z.object({ tipo: z.literal("cambiar"), pagina: Id.optional(), cambios: z.array(Cambio).min(1).max(400), imagenes: Imagenes.optional() }),
  z.object({ tipo: z.literal("tema"), tema: TemaMcp }),
  // Plan 20: un estilo (de fábrica o del usuario, por nombre o id): colores y letras
  z.object({ tipo: z.literal("estilo"), estilo: EstiloMcp }),
  z.object({ tipo: z.literal("borrar"), pagina: Id.optional(), ids: z.array(z.string().min(1).max(64)).min(1).max(400) }),
  z.object({
    tipo: z.literal("mermaid"),
    pagina: Id.optional(),
    mermaid: z.string().min(1).max(20000),
    x: Numero.optional(),
    y: Numero.optional(),
    letra: Letra.optional(),
    tanda: Tanda.optional(),
  }),
  // Plan 19: una plantilla entera (el contenido se comprueba en la pestaña con su esquema: `CONTENIDOS`)
  z.object({
    tipo: z.literal("plantilla"),
    pagina: Id.optional(),
    plantilla: z.enum(PLANTILLAS_MCP),
    estilo: EstiloMcp.optional(),
    x: Numero.optional(),
    y: Numero.optional(),
    contenido: z.unknown(),
    tanda: Tanda.optional(),
    imagenes: Imagenes.optional(),
  }),
  z.object({ tipo: z.literal("ver"), pagina: Id.optional(), ancho: z.number().int().min(200).max(2000).optional() }),
  z.object({ tipo: z.literal("encajar"), pagina: Id.optional() }),
]);
export type Orden = z.infer<typeof Orden>;

/** Una pieza de la tanda: la de verdad, o una que aún no se puede. */
export const comprobarPieza = (
  valor: unknown,
): { ok: true; pieza: Pieza } | { ok: false; motivo: string } => {
  const tipo = (valor as { tipo?: unknown } | null)?.tipo;
  if (typeof tipo === "string" && (PIEZAS_EN_ESPERA as readonly string[]).includes(tipo)) {
    // AU-22 (auditoría 3): en la Pizarra ya existen, pero el MCP todavía no
    // sabe ponerlas: se dice eso, y el resto de la tanda se pone
    return { ok: false, motivo: `«${tipo}»: el MCP todavía no sabe ponerlas (se ponen a mano, con «Adjuntar» o «Redes sociales»): no se ha puesto` };
  }
  if (tipo === "foto") {
    return { ok: false, motivo: "«foto» no es un tipo: una imagen suelta es «imagen»; dentro de una forma, el campo «foto» de la forma" };
  }
  const r = Pieza.safeParse(valor);
  if (r.success) {
    if (r.data.tipo === "imagen" && !claveDeImagen(r.data)) return { ok: false, motivo: "imagen: falta «archivo» o «url»" };
    return { ok: true, pieza: r.data };
  }
  const primero = r.error.issues[0];
  return { ok: false, motivo: `${primero?.path.join(".") || "pieza"}: ${primero?.message ?? "no vale"}` };
};
