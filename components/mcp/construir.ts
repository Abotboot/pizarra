import {
  convertToExcalidrawElements,
  newElementWith,
  pizarraEngancharFlecha,
  pizarraLetraMaxima,
  restoreElements,
} from "@excalidraw/excalidraw";
import type {
  ExcalidrawArrowElement,
  ExcalidrawElement,
  ExcalidrawLinearElement,
  ExcalidrawTextElement,
  RichText,
} from "@excalidraw/excalidraw/element/types";
import type { AppState } from "@excalidraw/excalidraw/types";
import { FORMA_POR_ID } from "../formas/catalogo";
import { construirForma } from "../formas/construirForma";
import { ESQUINA_NOTA, TINTA_NOTA } from "../formas/coloresNota";
import {
  COLORES_GRUPO_MCP,
  COLORES_NOTA_MCP,
  conFormatoDeTodo,
  FORMAS_CON_TEXTO,
  LETRAS,
  textoPlano,
  type Pieza,
  type PiezaFlecha,
  type PiezaForma,
  type PiezaGrupo,
  type PiezaNota,
  type PiezaTexto,
  type TextoRico,
} from "@/lib/mcp/esquemas";
import {
  anchoParaPalabra,
  cajaDeGrupo,
  cajaDePuntos,
  centro,
  puntoDeBorde,
  puntoDeCurva,
  type Caja,
  type Punto,
  type Silueta,
} from "@/lib/mcp/geometria";

/**
 * Las piezas del MCP (Plan 14) hechas elementos de Excalidraw, con lo que ya
 * usa la Pizarra (Golden Rule #2): `convertToExcalidrawElements` (mide el texto
 * y lo centra dentro de las formas, pone el texto de las flechas),
 * `construirForma` (las 8 formas de dibujo), un cuadrado sin borde para las
 * «notas» (desde el Plan 17 no hay notas: la letra que cabe en cualquier forma
 * la pone vendor sola) y `pizarraEngancharFlecha` (engancha las
 * flechas a las piezas, nuevas o de antes). Solo CONSTRUYE: meterlas en la
 * pizarra (un paso de deshacer) lo hace `ejecutar.ts`.
 *
 * Por defecto, con el estilo de la Pizarra: trazo recto (`roughness 0`), negro
 * `#1b1b1f`, letra Inter.
 */

type Esqueleto = NonNullable<Parameters<typeof convertToExcalidrawElements>[0]>[number];

const TINTA = TINTA_NOTA; // #1b1b1f, el negro de la Pizarra
const LETRA_POR_DEFECTO = LETRAS.Inter;
const TAMANO_POR_DEFECTO = 18;
/** El hueco entre una flecha y la pieza a la que llega (como `PIZARRA_SEPARACION_FLECHA`). */
const HUECO_FLECHA = 6;

const TRAZO = { continuo: "solid", discontinuo: "dashed", punteado: "dotted" } as const;
const PUNTA = { ninguna: null, flecha: "arrow", triangulo: "triangle", punto: "circle", raya: "bar" } as const;

/** Luz de un color #rgb/#rrggbb (0 negro, 1 blanco). */
const luz = (hex: string) => {
  const h = hex.replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Un `TextoRico` del MCP como lo guarda la Pizarra: el texto plano y su formato (o `null`). */
export function textoConFormato(t: TextoRico): { texto: string; rico: RichText | null } {
  const texto = textoPlano(t);
  if (typeof t === "string") return { texto, rico: null };
  let conFormato = false;
  const rico: RichText = {
    paragraphs: t.parrafos.map((p) => {
      if (p.lista) conFormato = true;
      return {
        ...(p.lista ? { list: p.lista === "puntos" ? "bullet" : "ordered" } : {}),
        runs: p.trozos.map((x) => {
          const run: Record<string, unknown> = { text: x.texto };
          if (x.negrita) run.bold = true;
          if (x.cursiva) run.italic = true;
          if (x.subrayado) run.underline = true;
          if (x.tachado) run.strike = true;
          if (x.color) run.color = x.color.toLowerCase();
          if (x.resaltado) run.highlight = x.resaltado.toLowerCase();
          if (x.enlace) run.link = x.enlace;
          if (Object.keys(run).length > 1) conFormato = true;
          return run as RichText["paragraphs"][number]["runs"][number];
        }),
      };
    }),
  };
  return { texto, rico: conFormato ? rico : null };
}

/** Lo contrario: el texto de un elemento de la pizarra como `TextoRico` (para cambiarle el formato). */
export function textoRicoDe(t: ExcalidrawTextElement): TextoRico {
  if (!t.richText) return t.originalText;
  const LISTA = { bullet: "puntos", ordered: "numeros" } as const;
  return {
    parrafos: t.richText.paragraphs.map((p) => ({
      ...(p.list === "bullet" || p.list === "ordered" ? { lista: LISTA[p.list] } : {}),
      trozos: p.runs.map((r) => ({
        texto: r.text,
        ...(r.bold ? { negrita: true } : {}),
        ...(r.italic ? { cursiva: true } : {}),
        ...(r.underline ? { subrayado: true } : {}),
        ...(r.strike ? { tachado: true } : {}),
        ...(r.color ? { color: r.color } : {}),
        ...(r.highlight ? { resaltado: r.highlight } : {}),
        ...(r.link ? { enlace: r.link } : {}),
      })),
    })),
  } as TextoRico;
}

/** Lo más ancho que puede llegar a crecer una forma para que no se parta una palabra. */
const TOPE_ANCHO_PALABRA = 1200;

/**
 * El ancho de la palabra más ancha de un texto, MEDIDO por Excalidraw (con su
 * letra, su tamaño, su negrita o cursiva y la sangría de una lista). Las
 * palabras se cortan en los espacios y detrás de un guion, que es donde
 * Excalidraw puede partir una línea sin romper una palabra.
 */
export function palabraMasAncha(texto: string, rico: RichText | null, fontSize: number, fontFamily: number): number {
  const palabras = (s: string) =>
    s
      .split(/\s+/)
      .flatMap((w) => w.split(/(?<=-)/))
      .filter(Boolean);
  const esqueletos: Record<string, unknown>[] = [];
  const base = { type: "text", x: 0, y: 0, fontSize, fontFamily };
  if (rico) {
    for (const p of rico.paragraphs) {
      for (const r of p.runs) {
        for (const w of palabras(r.text)) {
          const parrafo = { ...(p.list ? { list: p.list } : {}), runs: [{ ...r, text: w }] };
          esqueletos.push({ ...base, text: w, originalText: w, richText: { paragraphs: [parrafo] } });
        }
      }
    }
  } else for (const w of new Set(palabras(texto))) esqueletos.push({ ...base, text: w, originalText: w });
  if (!esqueletos.length) return 0;
  return Math.max(...convertToExcalidrawElements(esqueletos as unknown as Esqueleto[], { regenerateIds: true }).map((e) => e.width));
}

/**
 * La caja de una forma con texto dentro, más ancha (por su centro) si su
 * palabra más ancha no cabía en una línea: así Excalidraw no parte la palabra.
 * Hasta `TOPE_ANCHO_PALABRA`; más allá, `null` (se parte: una dirección web larga).
 */
export function cajaSinPartir(
  tipo: string,
  caja: Caja,
  texto: string,
  rico: RichText | null,
  fontSize: number,
  fontFamily: number,
): Caja | null {
  const necesita = anchoParaPalabra(tipo, palabraMasAncha(texto, rico, fontSize, fontFamily));
  if (necesita <= caja.ancho) return caja;
  if (necesita > Math.max(TOPE_ANCHO_PALABRA, caja.ancho)) return null;
  return { ...caja, x: caja.x - (necesita - caja.ancho) / 2, ancho: necesita };
}

/** La silueta de un elemento de la pizarra, para cortar las flechas en su borde. */
export function siluetaDe(e: ExcalidrawElement): Silueta {
  const caja: Caja = { x: e.x, y: e.y, ancho: e.width, alto: e.height };
  if (e.type === "ellipse") return { tipo: "ovalo", caja };
  if (e.type === "diamond") return { tipo: "rombo", caja };
  if (e.type === "line" && (e.customData as { pizarraForma?: unknown } | undefined)?.pizarraForma) {
    const puntos = (e as ExcalidrawLinearElement).points.map(([px, py]) => [e.x + px, e.y + py] as Punto);
    return { tipo: "poligono", puntos };
  }
  return { tipo: "caja", caja };
}

/** La caja (sin girar) de un elemento: en las líneas, la de sus puntos. */
export function cajaDeElemento(e: ExcalidrawElement): Caja {
  if (e.type === "line" || e.type === "arrow") {
    return cajaDePuntos((e as ExcalidrawLinearElement).points.map(([px, py]) => [e.x + px, e.y + py] as Punto));
  }
  return { x: e.x, y: e.y, ancho: e.width, alto: e.height };
}

const unoSolo = (els: readonly ExcalidrawElement[]) => [...els] as ExcalidrawElement[];

// ── Forma ────────────────────────────────────────────────────────────────────

export function construirFormaMcp(p: PiezaForma): { elementos: ExcalidrawElement[]; avisos: string[] } {
  const forma = FORMA_POR_ID.get(p.forma);
  if (!forma) throw new Error(`forma «${p.forma}» desconocida`);
  const ancho = p.ancho ?? forma.clic[0];
  const alto = p.alto ?? forma.clic[1];
  const relleno = !p.relleno || p.relleno === "ninguno" ? "transparent" : p.relleno.toLowerCase();
  const estilo = {
    strokeColor: p.borde === "ninguno" ? "transparent" : (p.borde ?? TINTA).toLowerCase(),
    backgroundColor: relleno,
    fillStyle: "solid" as const,
    strokeWidth: p.grosorBorde ?? 2,
    strokeStyle: TRAZO[p.trazo ?? "continuo"],
    roughness: 0,
    opacity: p.opacidad ?? 100,
  };
  const avisos: string[] = [];
  if (!forma.nativa) {
    if (p.texto) avisos.push(`«${p.forma}» no lleva texto dentro (solo cuadrado, rectángulo, círculo y rombo): ponlo como pieza «texto» aparte`);
    return { elementos: [construirForma(forma, { x: p.x, y: p.y, ancho, alto }, estilo)], avisos };
  }
  const tipo = forma.nativa.tipo;
  const esqueleto: Record<string, unknown> = {
    type: tipo,
    x: p.x,
    y: p.y,
    width: ancho,
    height: alto,
    ...estilo,
    roundness: p.esquinas && tipo !== "ellipse" ? { type: tipo === "rectangle" ? 3 : 2 } : null,
  };
  if (p.texto && FORMAS_CON_TEXTO.has(p.forma)) {
    const { texto, rico } = textoConFormato(conFormatoDeTodo(p.texto, p));
    const oscuro = relleno !== "transparent" && luz(relleno) < 0.3;
    const fontSize = p.tamano ?? TAMANO_POR_DEFECTO;
    const fontFamily = LETRAS[p.letra ?? "Inter"] ?? LETRA_POR_DEFECTO;
    // una palabra nunca se parte: la forma se ensancha antes (el aviso de que
    // creció lo da `anadir`, comparando con lo pedido)
    const sinPartir = cajaSinPartir(tipo, { x: p.x, y: p.y, ancho, alto }, texto, rico, fontSize, fontFamily);
    if (!sinPartir) avisos.push("una palabra es tan larga que no cabe ni ensanchando la forma: se parte");
    else Object.assign(esqueleto, { x: sinPartir.x, width: sinPartir.ancho });
    esqueleto.label = {
      text: texto,
      originalText: texto,
      ...(rico ? { richText: rico } : {}),
      fontSize,
      fontFamily,
      strokeColor: (p.colorTexto ?? (oscuro ? "#ffffff" : TINTA)).toLowerCase(),
      textAlign: p.alinearTexto === "izquierda" ? "left" : p.alinearTexto === "derecha" ? "right" : "center",
      verticalAlign: "middle",
    };
  }
  return { elementos: unoSolo(convertToExcalidrawElements([esqueleto as Esqueleto], { regenerateIds: true })), avisos };
}

// ── Texto suelto ─────────────────────────────────────────────────────────────

export function construirTextoMcp(p: PiezaTexto): ExcalidrawElement[] {
  const { texto, rico } = textoConFormato(conFormatoDeTodo(p.texto, p));
  const [base] = convertToExcalidrawElements(
    [
      {
        type: "text",
        x: p.x,
        y: p.y,
        text: texto,
        originalText: texto,
        ...(rico ? { richText: rico } : {}),
        fontSize: p.tamano ?? TAMANO_POR_DEFECTO,
        fontFamily: LETRAS[p.letra ?? "Inter"] ?? LETRA_POR_DEFECTO,
        strokeColor: (p.color ?? TINTA).toLowerCase(),
        // «left» al CREARLO: con «center», Excalidraw toma la x como el centro
        textAlign: "left",
        roughness: 0,
      } as unknown as Esqueleto,
    ],
    { regenerateIds: true },
  );
  const alinear = p.alinear === "centro" ? "center" : p.alinear === "derecha" ? "right" : "left";
  let el = newElementWith(base as ExcalidrawTextElement, { textAlign: alinear });
  if (p.ancho) {
    // una palabra nunca se parte: el ancho pedido, o el de la palabra más ancha si no cabía
    const palabra = Math.ceil(palabraMasAncha(texto, rico, el.fontSize, el.fontFamily)) + 1;
    const ancho = Math.max(p.ancho, Math.min(palabra, TOPE_ANCHO_PALABRA));
    el = partirAlAncho(newElementWith(el, { autoResize: false, width: ancho }));
  }
  return [el];
}

/**
 * Un texto suelto de ancho fijo, partido en líneas a su ancho (con su formato).
 * Lo hace `restoreElements`: solo vuelve a medir si además repara las uniones,
 * y con un texto suelto no hay nada más que reparar.
 */
const partirAlAncho = (t: ExcalidrawTextElement): ExcalidrawTextElement =>
  (restoreElements([t], null, { refreshDimensions: true, repairBindings: true }) as ExcalidrawTextElement[])[0];

type CambiosDeTexto = {
  texto?: TextoRico;
  /** AU-19: el formato ya puesto sobre el texto de ahora (sin pasar por `TextoRico`, que pierde el tamaño por palabra). */
  rico?: RichText | null;
  colorTexto?: string;
  tamano?: number;
  letra?: string;
};

const MARCA_DE: Record<"negrita" | "cursiva" | "subrayado" | "tachado", "bold" | "italic" | "underline" | "strike"> = {
  negrita: "bold",
  cursiva: "italic",
  subrayado: "underline",
  tachado: "strike",
};

/**
 * Negrita, cursiva, subrayado o tachado a TODO un texto que ya está, encima de
 * su formato (2026-09-29, auditoría 3, AU-19): antes se rehacía desde
 * `TextoRico` y se perdía el tamaño por palabra («49 horas» con el «49» grande
 * volvía a tamaño normal). Lo demás de cada trozo (tamaño, color, enlace…), igual.
 */
export function formatoSobreRico(
  t: ExcalidrawTextElement,
  f: Partial<Record<keyof typeof MARCA_DE, boolean>>,
): RichText {
  const base: RichText =
    t.richText ?? { paragraphs: t.originalText.split("\n").map((linea) => ({ runs: linea ? [{ text: linea }] : [] })) };
  return {
    ...base,
    paragraphs: base.paragraphs.map((p) => ({
      ...p,
      runs: p.runs.map((r) => {
        const hecho: Record<string, unknown> = { ...r };
        for (const [k, marca] of Object.entries(MARCA_DE) as [keyof typeof MARCA_DE, string][]) {
          if (f[k] === undefined) continue;
          if (f[k]) hecho[marca] = true;
          else delete hecho[marca];
        }
        return hecho as RichText["paragraphs"][number]["runs"][number];
      }),
    })),
  };
}

/**
 * Un texto suelto con otro contenido, letra, tamaño o color, MEDIDO de nuevo
 * (con su formato, y partido a su ancho si es de ancho fijo). Mismo id.
 */
export function rehacerTextoSuelto(t: ExcalidrawTextElement, c: CambiosDeTexto): ExcalidrawTextElement {
  const nuevo = c.texto
    ? textoConFormato(c.texto)
    : { texto: t.originalText, rico: c.rico !== undefined ? c.rico : (t.richText ?? null) };
  const [medido] = convertToExcalidrawElements(
    [
      {
        type: "text",
        x: t.x,
        y: t.y,
        text: nuevo.texto,
        originalText: nuevo.texto,
        ...(nuevo.rico ? { richText: nuevo.rico } : {}),
        fontSize: c.tamano ?? t.fontSize,
        fontFamily: c.letra ? LETRAS[c.letra] : t.fontFamily,
        textAlign: "left",
      } as unknown as Esqueleto,
    ],
    { regenerateIds: true },
  );
  let hecho = newElementWith(t, {
    text: (medido as ExcalidrawTextElement).text,
    originalText: nuevo.texto,
    richText: nuevo.rico,
    fontSize: (medido as ExcalidrawTextElement).fontSize,
    fontFamily: (medido as ExcalidrawTextElement).fontFamily,
    lineHeight: (medido as ExcalidrawTextElement).lineHeight,
    ...(c.colorTexto ? { strokeColor: c.colorTexto.toLowerCase() } : {}),
    ...(t.autoResize ? { width: medido.width, height: medido.height } : {}),
  });
  if (!t.autoResize) hecho = partirAlAncho(hecho);
  return hecho;
}

/**
 * Una forma con su texto de dentro cambiado: el texto se rehace con el MISMO
 * camino que al crearla (`label` de `convertToExcalidrawElements`: medido,
 * partido, centrado, con la letra que cabe hasta su tope: Plan 17) y la forma
 * se ensancha si una palabra no cabe. Devuelve la forma (mismo id, con sus
 * flechas), el texto nuevo y el viejo borrado.
 */
export function rehacerTextoDentro(
  forma: ExcalidrawElement,
  viejo: ExcalidrawTextElement,
  c: CambiosDeTexto,
): ExcalidrawElement[] {
  const nuevo = c.texto
    ? textoConFormato(c.texto)
    : { texto: viejo.originalText, rico: c.rico !== undefined ? c.rico : (viejo.richText ?? null) };
  // Plan 17: con la letra MÁXIMA de la forma (su tope o su «Auto»; la de
  // verdad puede ser menor: se ha encogido), o la pedida. En una flecha, la suya
  const esLinea = forma.type === "arrow" || forma.type === "line";
  const fontSize = c.tamano ?? (esLinea ? viejo.fontSize : pizarraLetraMaxima(forma));
  const fontFamily = c.letra ? LETRAS[c.letra] : viejo.fontFamily;
  // AU-18 (auditoría 3): el texto de una FLECHA no mueve la flecha (antes se
  // ensanchaba como una caja y la flecha se corría de lado 26 px)
  const esFlecha = forma.type === "arrow" || forma.type === "line";
  // una palabra nunca se parte: la forma se ensancha por su centro. Una silueta
  // no (su hueco para el texto es otro)
  const conHuecoPropio = esFlecha || !!(forma.customData as { pizarraSilueta?: unknown } | undefined)?.pizarraSilueta;
  const caja =
    (!conHuecoPropio &&
      cajaSinPartir(forma.type, { x: forma.x, y: forma.y, ancho: forma.width, alto: forma.height }, nuevo.texto, nuevo.rico, fontSize, fontFamily)) ||
    { x: forma.x, y: forma.y, ancho: forma.width, alto: forma.height };
  const esqueleto = {
    type: forma.type,
    id: forma.id,
    x: caja.x,
    y: forma.y,
    width: caja.ancho,
    height: forma.height,
    strokeColor: forma.strokeColor,
    backgroundColor: forma.backgroundColor,
    fillStyle: forma.fillStyle,
    strokeWidth: forma.strokeWidth,
    strokeStyle: forma.strokeStyle,
    roughness: forma.roughness,
    opacity: forma.opacity,
    roundness: forma.roundness,
    angle: forma.angle,
    customData: forma.customData,
    label: {
      text: nuevo.texto,
      originalText: nuevo.texto,
      ...(nuevo.rico ? { richText: nuevo.rico } : {}),
      fontSize,
      fontFamily,
      strokeColor: (c.colorTexto ?? viejo.strokeColor).toLowerCase(),
      textAlign: viejo.textAlign,
      verticalAlign: viejo.verticalAlign,
    },
  };
  const hechos = convertToExcalidrawElements([esqueleto as unknown as Esqueleto], { regenerateIds: false });
  // Plan 17: el tope que queda: el pedido o el que tenía (en «Auto», sigue en
  // «Auto»: `convertToExcalidrawElements` le pone la letra del texto como tope)
  const pizarraTexto = c.tamano
    ? { ...(forma.customData?.pizarraTexto as object | undefined), tope: c.tamano }
    : forma.customData?.pizarraTexto;
  const hecha = hechos.find((e) => e.id === forma.id);
  const texto = hechos.find((e) => e.type === "text") as ExcalidrawTextElement | undefined;
  if (!hecha || !texto) throw new Error("no se pudo rehacer el texto");
  const unidas = [...(forma.boundElements ?? []).filter((b) => b.type !== "text"), { type: "text" as const, id: texto.id }];
  return [
    // una flecha se queda donde estaba (AU-18): solo cambia su texto
    newElementWith(
      forma,
      esFlecha
        ? { boundElements: unidas }
        : {
            x: hecha.x,
            width: hecha.width,
            height: hecha.height,
            boundElements: unidas,
            ...(pizarraTexto ? { customData: { ...forma.customData, pizarraTexto } } : {}),
          },
    ),
    newElementWith(texto, { frameId: forma.frameId, groupIds: forma.groupIds }),
    newElementWith(viejo, { isDeleted: true }),
  ];
}

// ── Nota ─────────────────────────────────────────────────────────────────────

/**
 * Una «nota» (Plan 17: ya no hay notas como tal): un CUADRADO sin borde, con
 * un color de nota y la letra que cabe (su tope: el pedido o, si no, 24 en una
 * de 200, lo que salía en las notas de antes).
 */
export function construirNotaMcp(p: PiezaNota): ExcalidrawElement[] {
  const lado = p.lado ?? 200;
  const color = COLORES_NOTA_MCP[p.color ?? "amarillo"] ?? COLORES_NOTA_MCP.amarillo;
  const tope = p.tamanoMax ?? Math.round(24 * (lado / 200) * 100) / 100;
  const esqueleto: Record<string, unknown> = {
    type: "rectangle",
    x: p.x,
    y: p.y,
    width: lado,
    height: lado,
    backgroundColor: color,
    fillStyle: "solid",
    strokeColor: "transparent",
    strokeWidth: 1,
    strokeStyle: "solid",
    roughness: 0,
    opacity: 100,
    roundness: { type: 3, value: ESQUINA_NOTA * (lado / 200) },
    customData: { pizarraTexto: { tope } },
  };
  if (p.texto) {
    const { texto, rico } = textoConFormato(conFormatoDeTodo(p.texto, p));
    esqueleto.label = {
      text: texto,
      originalText: texto,
      ...(rico ? { richText: rico } : {}),
      fontSize: tope,
      fontFamily: LETRA_POR_DEFECTO,
      strokeColor: TINTA,
      textAlign: "center",
      verticalAlign: "middle",
    };
  }
  return unoSolo(convertToExcalidrawElements([esqueleto as Esqueleto], { regenerateIds: true }));
}

// ── Grupo ────────────────────────────────────────────────────────────────────

/** El marco de un grupo alrededor de `cajas` (24 de margen, como «Agrupar»). */
export function construirGrupoMcp(p: PiezaGrupo, cajas: readonly Caja[]): ExcalidrawElement {
  const caja = cajaDeGrupo(cajas, 24);
  const [marco] = convertToExcalidrawElements(
    [
      {
        type: "frame",
        children: [],
        x: caja.x,
        y: caja.y,
        width: caja.ancho,
        height: caja.alto,
        name: p.nombre ?? null,
        // el FRAME_STYLE de «Agrupar» (vendor constants.ts) y su color
        strokeColor: TINTA,
        strokeWidth: 1.5,
        backgroundColor: COLORES_GRUPO_MCP[p.color ?? "blanco"] ?? "#ffffff",
        roughness: 0,
      } as unknown as Esqueleto,
    ],
    { regenerateIds: true },
  );
  // el conversor recalcula la caja con sus hijos (aquí ninguno): se pone la buena
  return newElementWith(marco, { x: caja.x, y: caja.y, width: caja.ancho, height: caja.alto });
}

// ── Flecha ───────────────────────────────────────────────────────────────────

/** Un extremo ya resuelto: una pieza (con su elemento) o un punto suelto. */
export type ExtremoResuelto = { elemento: ExcalidrawElement } | { punto: Punto };

/**
 * Una flecha recta, curva o sin puntas («linea») entre dos extremos, cortada en
 * el borde de cada pieza y ENGANCHADA a ellas (`pizarraEngancharFlecha`: si
 * luego se mueve una pieza, la flecha la sigue). Devuelve la flecha y COPIAS de
 * las piezas con la flecha apuntada: se meten en la pizarra en el mismo paso.
 * Las «codo» NO van aquí: las hace `pizarraConectar` (ejecutar.ts).
 */
export function construirFlechaMcp(
  p: PiezaFlecha,
  desde: ExtremoResuelto,
  hasta: ExtremoResuelto,
  todas: readonly ExcalidrawElement[],
  zoom: AppState["zoom"],
): { flecha: ExcalidrawElement[]; cajas: ExcalidrawElement[] } {
  const centroDe = (x: ExtremoResuelto): Punto => ("punto" in x ? x.punto : centro(cajaDeElemento(x.elemento)));
  const a = "punto" in desde ? desde.punto : puntoDeBorde(siluetaDe(desde.elemento), centroDe(hasta), HUECO_FLECHA);
  const b = "punto" in hasta ? hasta.punto : puntoDeBorde(siluetaDe(hasta.elemento), centroDe(desde), HUECO_FLECHA);
  const estilo = p.estilo ?? "recta";
  const puntos: Punto[] =
    estilo === "curva" ? [[0, 0], puntoDeCurva([0, 0], [b[0] - a[0], b[1] - a[1]]), [b[0] - a[0], b[1] - a[1]]] : [[0, 0], [b[0] - a[0], b[1] - a[1]]];
  const conPuntas = estilo !== "linea";
  const esqueleto: Record<string, unknown> = {
    type: "arrow",
    x: a[0],
    y: a[1],
    points: puntos,
    strokeColor: (p.color ?? TINTA).toLowerCase(),
    strokeWidth: p.grosor ?? 2,
    strokeStyle: TRAZO[p.trazo ?? "continuo"],
    roughness: 0,
    roundness: estilo === "curva" ? { type: 2 } : null,
    startArrowhead: conPuntas ? PUNTA[p.puntaInicio ?? "ninguna"] : null,
    endArrowhead: conPuntas ? PUNTA[p.puntaFin ?? "flecha"] : null,
  };
  if (p.texto) {
    esqueleto.label = { text: p.texto, fontSize: 16, fontFamily: LETRA_POR_DEFECTO, strokeColor: (p.color ?? TINTA).toLowerCase() };
  }
  const hechos = convertToExcalidrawElements([esqueleto as Esqueleto], { regenerateIds: true });
  const flecha = hechos.find((e) => e.type === "arrow") as ExcalidrawArrowElement;
  const resto = hechos.filter((e) => e.id !== flecha.id);
  // AU-16 (auditoría 3): enganchada a las piezas PEDIDAS, no a lo que haya
  // más arriba cerca de cada punta (con un hueco de 24 px, las dos cajas quedan
  // cerca de cada punta y ganaba la de encima)
  const { flecha: enganchada, cajas } = pizarraEngancharFlecha(flecha, todas, zoom, {
    inicio: "elemento" in desde ? desde.elemento.id : null,
    fin: "elemento" in hasta ? hasta.elemento.id : null,
  });
  return { flecha: [enganchada, ...resto], cajas };
}

export type { Pieza };
