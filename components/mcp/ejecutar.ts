import {
  CaptureUpdateAction,
  convertToExcalidrawElements,
  exportToBlob,
  newElementWith,
  pizarraAltoProgreso,
  pizarraCrecerConSuTexto,
  pizarraFotoDe,
  pizarraGraficoDe,
  pizarraIconoDe,
  pizarraAgruparEn,
  pizarraDescendientesGrupo,
  pizarraPiezaDe,
  pizarraTablaDe,
  pizarraTamDeCelda,
  pizarraTrozosDeCelda,
  PIZARRA_LETRA_PIEZAS,
  pizarraTopeDe,
  restoreElements,
  type PizarraCelda,
} from "@excalidraw/excalidraw";
import type {
  ExcalidrawArrowElement,
  ExcalidrawElement,
  ExcalidrawTextElement,
  FontFamilyValues,
  RichText,
} from "@excalidraw/excalidraw/element/types";
import type { AppState, BinaryFileData, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { contornoForma, formaDe, type IdFormaDibujo } from "../formas/catalogo";
import { esGrupo, nombreGrupo } from "../grupos/catalogo";
import { buscarIconos, normalizar } from "../iconos/buscar";
import { cargarGrosor, cargarIndice, trazosDe } from "../iconos/datos";
import { cargarDuotono, dentroDe } from "../iconos/relleno";
import type { ControlPaginas } from "../paginas/usePaginas";
import { conAltos, medidasPx } from "../tabla/cambios";
import { adivinarTipo } from "../tabla/datos";
import { aplicarEstilo, aplicarTema, letraDeLoNuevo } from "../temas/aplicarTema";
import { cargarLetras } from "../temas/letras";
import { TEMA_POR_ID, temaPropio } from "../temas/catalogo";
import { estiloElegido, setEstiloElegido, temaElegido } from "../temas/eleccion";
import { estiloDeFabrica, estiloDePlantilla, type EstiloPizarra } from "@/lib/estilos/modelo";
import {
  claveDeImagen,
  comprobarPieza,
  COLORES_NOTA_MCP,
  conFormatoDeTodo,
  GRAFICOS_MCP,
  GROSORES_ICONO,
  LETRAS,
  pideFormatoDeTodo,
  type Cambio,
  type ImagenDatos,
  type Orden,
  type Pieza,
  type PiezaFlecha,
} from "@/lib/mcp/esquemas";
import { colorLargo } from "@/lib/mcp/piezas";
import {
  cajaDePuntos,
  centro,
  ladoHacia,
  opuesto,
  piezasEnMedio,
  pisadas,
  puntoDeBorde,
  redondear,
  rodeo,
  sinFondos,
  type Caja,
  type Lado,
  type Punto,
} from "@/lib/mcp/geometria";
import {
  cajaDeElemento,
  cajaSinPartir,
  conFoto,
  construirFlechaMcp,
  construirGraficoMcp,
  construirIconoMcp,
  construirImagenMcp,
  construirTablaMcp,
  formatoSobreRico,
  construirFormaMcp,
  construirGrupoMcp,
  construirNotaMcp,
  construirTextoMcp,
  rehacerTextoDentro,
  rehacerTextoSuelto,
  siluetaDe,
  sinFoto,
  tablaLista,
  tinta,
  type ExtremoResuelto,
  type IconoListo,
  type ImagenLista,
} from "./construir";
import { conGruposCrecidos } from "../grupos/meter";
import { CONTENIDOS, type PiezaSimple } from "@/lib/mcp/esquemas";
import { estiloDe, type Estilo } from "@/lib/plantillas/estilos";
import { Refs } from "@/lib/plantillas/maquetar";
import { aPiezas, expandirBloque, montarPlantilla } from "@/lib/plantillas/montar";
import { medirEnPestana, olvidarMedidas } from "./medir";

/**
 * Lo que hace la PESTAÑA con cada orden del MCP (Plan 14). La recibe
 * `CanalMcp.tsx` y contesta lo que devuelva `ejecutar`.
 *
 * - Antes de tocar nada: si estás a mitad de un gesto o escribiendo, espera
 *   hasta 5 s (con `MessageChannel`, que Chrome no frena en una pestaña oculta);
 *   si sigues, contesta «estás editando». Con la página bloqueada, no escribe.
 * - Cada tanda entra en UN paso de deshacer (`pizarraReemplazarConHistorial`).
 *   Las flechas «codo» salen con `pizarraConectar` (su paso cada una).
 * - Después espera al guardado de siempre (`paginas.salir()`: sube lo que falte
 *   y rehace la miniatura) y contesta con lo que quedó.
 */

export type Contexto = {
  api: ExcalidrawImperativeAPI;
  pizarraId: string;
  /** El control de páginas AL DÍA (cambia en cada pintado: se lee de una ref). */
  paginas: () => ControlPaginas;
};

export class ErrorMcp extends Error {}

const respiro = () =>
  new Promise<void>((r) => {
    const canal = new MessageChannel();
    canal.port1.onmessage = () => r();
    canal.port2.postMessage(0);
  });

const esperarMs = async (ms: number) => {
  const fin = performance.now() + ms;
  while (performance.now() < fin) await respiro();
};

/** ¿A mitad de algo que no se puede cortar? (lo mismo que mira usePaginas) */
const ocupado = (s: AppState) =>
  !!(
    s.newElement ||
    s.multiElement ||
    s.selectionElement ||
    s.editingTextElement ||
    s.editingLinearElement ||
    s.isResizing ||
    s.isRotating ||
    s.selectedElementsAreBeingDragged ||
    s.cursorButton === "down"
  );

async function esperarLibre(api: ExcalidrawImperativeAPI) {
  const fin = performance.now() + 5000;
  while (ocupado(api.getAppState())) {
    if (performance.now() > fin) throw new ErrorMcp("estás editando en la pizarra (escribiendo o arrastrando): termina y repítelo");
    await esperarMs(100);
  }
}

/** Se pone en la página pedida (si no es la que se ve). */
async function irAPagina(ctx: Contexto, pagina: string | undefined) {
  const p = ctx.paginas();
  if (!pagina || pagina === p.actual) return;
  if (!p.lista.some((x) => x.id === pagina)) throw new ErrorMcp(`la página ${pagina} no existe en esta pizarra`);
  await esperarLibre(ctx.api);
  const ok = await p.irA(pagina);
  if (!ok) throw new ErrorMcp("no se pudo cambiar de página (inténtalo otra vez)");
  for (let i = 0; i < 20 && ctx.paginas().actual !== pagina; i++) await respiro();
}

function comprobarEscribible(ctx: Contexto) {
  const p = ctx.paginas();
  if (p.bloqueada) throw new ErrorMcp("la página está bloqueada (menú «⋯» de la página → Desbloquear)");
  if (p.estado === "papelera") throw new ErrorMcp("la pizarra está en la papelera");
  if (p.estado === "conflicto") throw new ErrorMcp("esta página se cambió en otra pestaña: recárgala antes de seguir");
}

/**
 * ¿La página que se ve está AL DÍA? Con dos pestañas (o ventanas) de la misma
 * pizarra, una puede tener una copia vieja: si escribiera encima, su guardado
 * chocaría (409) y lo del MCP no llegaría a la base de datos. Se compara la
 * versión que conoce esta pestaña con la del servidor (medido: pasó con dos
 * pestañas, 2026-09-29).
 */
async function comprobarAlDia(ctx: Contexto) {
  const p = ctx.paginas();
  let r: Response;
  try {
    r = await fetch(`/api/pizarras/${ctx.pizarraId}/paginas/${p.actual}`, { cache: "no-store" });
  } catch {
    return; // sin conexión: se guardará al volver (y el guardado lo dirá)
  }
  if (r.status === 410) throw new ErrorMcp("esta página se borró en otra pestaña");
  if (!r.ok) return;
  const { pagina } = (await r.json()) as { pagina: { version: number } };
  // la lista de esta pestaña se pone al día al pintar: un momento de margen
  for (let i = 0; i < 6; i++) {
    const local = ctx.paginas().lista.find((x) => x.id === ctx.paginas().actual)?.version;
    if (local === undefined || pagina.version <= local) return;
    await esperarMs(100);
  }
  throw new ErrorMcp(
    "esta pestaña tiene una copia VIEJA de la página (se cambió en otra pestaña o ventana): recarga la pizarra y repítelo. No se ha tocado nada.",
  );
}

/**
 * Espera al guardado de siempre: que registre el cambio y lo suba (con la
 * miniatura), y lee el estado DE VERDAD (el control se pone al día al pintar).
 */
async function guardar(ctx: Contexto) {
  for (let i = 0; i < 30 && ctx.paginas().estado === "guardado"; i++) await respiro();
  await ctx.paginas().salir();
  await esperarMs(150);
  for (let i = 0; i < 30 && ["pendiente", "guardando"].includes(ctx.paginas().estado); i++) await esperarMs(100);
  const estado = ctx.paginas().estado;
  if (estado === "conflicto") {
    throw new ErrorMcp(
      "NO se ha guardado: otra pestaña cambió esta página a la vez. Lo nuevo se ve en esta pestaña pero no está en la base de datos: recarga la pizarra y repítelo.",
    );
  }
  if (estado === "papelera") throw new ErrorMcp("NO se ha guardado: la pizarra está en la papelera");
  if (estado === "borrada") throw new ErrorMcp("NO se ha guardado: la página se borró en otra pestaña");
  return estado; // «guardado», o «sin-conexion» (se subirá sola al volver la conexión)
}

const PUNTA_MCP = { ninguna: null, flecha: "arrow", triangulo: "triangle", punto: "circle", raya: "bar" } as const;
const TRAZO_MCP = { continuo: "solid", discontinuo: "dashed", punteado: "dotted" } as const;

/**
 * Plan 17: si una flecha de `a` a `b` pasaría POR ENCIMA de otras piezas (la
 * vuelta de la última caja de una fila a la primera), por dónde rodearlas
 * (lib/mcp/geometria.ts). Cuentan las piezas que se ven como tales: no los
 * grupos, las flechas ni los textos de dentro de una forma.
 */
function rodeoEntrePiezas(todas: readonly ExcalidrawElement[], a: ExcalidrawElement, b: ExcalidrawElement) {
  const otras = todas
    .filter(
      (e) =>
        !e.isDeleted &&
        e.id !== a.id &&
        e.id !== b.id &&
        !esGrupo(e) &&
        e.type !== "arrow" &&
        !(e.type === "line" && !formaDe(e)) &&
        !(e.type === "text" && (e as ExcalidrawTextElement).containerId),
    )
    .map(cajaDeElemento);
  const cajaA = cajaDeElemento(a);
  const cajaB = cajaDeElemento(b);
  // los fondos de una de las puntas no estorban (la flecha va dentro de ellos)
  const estorbos = sinFondos(cajaA, cajaB, otras);
  return piezasEnMedio(cajaA, cajaB, estorbos).length ? rodeo(cajaA, cajaB, estorbos) : undefined;
}

/**
 * Una flecha en CODO entre dos piezas de la pizarra, con `pizarraConectar` (la
 * función de los «+»: su recorrido en ángulo recto lo calcula Excalidraw), por
 * los lados que se miran. Con `estilo`, se le cambia después (otro paso).
 *
 * Plan 17: con `rodeo`, las dos puntas por el MISMO lado y su tramo largo por
 * el carril (la vuelta de la última caja de una fila a la primera, por fuera de
 * las del medio; lib/mcp/geometria.ts). Y con `texto`, lleva su texto (antes,
 * una flecha en codo se quedaba sin él).
 */
function conectarEnCodo(
  api: ExcalidrawImperativeAPI,
  desde: string,
  hasta: string,
  estilo: Partial<Pick<ExcalidrawArrowElement, "strokeColor" | "strokeWidth" | "strokeStyle" | "startArrowhead" | "endArrowhead">>,
  extra: {
    rodeo?: { lado: Lado; carril: number };
    // el texto nuevo (16, con la letra de lo nuevo, del color de la flecha) o el que ya tenía, con su formato
    texto?: string | { texto: string; fontSize: number; fontFamily: FontFamilyValues; strokeColor: string; richText: RichText | null };
  } = {},
): string | null {
  const a = api.getSceneElements().find((e) => e.id === desde);
  const b = api.getSceneElements().find((e) => e.id === hasta);
  if (!a || !b) return null;
  const lado = extra.rodeo?.lado ?? ladoHacia(cajaDeElemento(a), cajaDeElemento(b));
  const r = api.pizarraConectar(
    desde,
    lado,
    { id: hasta, lado: extra.rodeo ? lado : opuesto[lado] },
    {
      ...(extra.rodeo ? { carril: extra.rodeo.carril } : {}),
      ...(typeof extra.texto === "string"
        ? {
            texto: {
              texto: extra.texto,
              fontSize: 16,
              fontFamily: letraDeLoNuevo(estiloElegido()) as FontFamilyValues,
              strokeColor: (estilo.strokeColor ?? tinta()).toLowerCase(),
            },
          }
        : extra.texto
          ? { texto: extra.texto }
          : {}),
    },
  );
  if (!r) return null;
  const flecha = api.getSceneElements().find((e) => e.id === r.flechaId);
  if (flecha && Object.keys(estilo).length) {
    const cambiada = newElementWith(flecha as ExcalidrawArrowElement, estilo);
    api.pizarraReemplazarConHistorial(api.getSceneElementsIncludingDeleted().map((e) => (e.id === cambiada.id ? cambiada : e)));
  }
  return r.flechaId;
}

// ── Leer ─────────────────────────────────────────────────────────────────────

/** Una casilla de una tabla como la pide el MCP: su texto o, con formato, { texto, negrita… }. */
const ALINEAR_MCP = { left: "izquierda", center: "centro", right: "derecha" } as const;
/** Un tamaño como lo ACEPTA el MCP al escribirlo (4-400: así lo leído se puede devolver tal cual; revisor aparte). */
const tamanoMcp = (n: number) => Math.min(400, Math.max(4, Math.round(n * 100) / 100));
const celdaParaLeer = (c: PizarraCelda, tamTabla: number) => {
  // 2026-11-10, punto 5 B: el tamaño de la casilla y el formato por palabra (en px, como los pide el MCP)
  const tc = pizarraTamDeCelda({ tam: tamTabla }, c);
  const rico = c.rico ? pizarraTrozosDeCelda(c) : null;
  const trozos =
    rico && rico.some((t) => Object.keys(t).length > 1)
      ? rico.map((t) => ({
          texto: t.text,
          ...(t.bold ? { negrita: true } : {}),
          ...(t.italic ? { cursiva: true } : {}),
          ...(t.underline ? { subrayado: true } : {}),
          ...(t.strike ? { tachado: true } : {}),
          ...(t.color ? { color: t.color.slice(0, 7) } : {}),
          ...(t.size ? { tamano: tamanoMcp(tc * t.size) } : {}),
        }))
      : null;
  const formato = {
    ...(c.tam ? { tamano: tamanoMcp(c.tam) } : {}),
    ...(trozos ? { trozos } : {}),
    ...(c.negrita ? { negrita: true } : {}),
    ...(c.cursiva ? { cursiva: true } : {}),
    ...(c.subrayado ? { subrayado: true } : {}),
    ...(c.tachado ? { tachado: true } : {}),
    ...(c.color ? { color: c.color.slice(0, 7) } : {}),
    ...(c.relleno ? { relleno: c.relleno.slice(0, 7) } : {}),
    ...(c.alinear && c.alinear !== "left" ? { alinear: ALINEAR_MCP[c.alinear] } : {}),
  };
  return Object.keys(formato).length ? { texto: c.texto, ...formato } : c.texto;
};

/** El nombre del MCP de un tipo de gráfico (el de la Pizarra, «barrasH», es «barrasTumbadas»). */
const nombreGraficoMcp = (tipo: string | undefined) =>
  Object.entries(GRAFICOS_MCP).find(([, v]) => v === tipo)?.[0] ?? tipo ?? "?";

/** Lo que se cuenta de una pieza (resumido, para que la respuesta pese poco). */
function resumen(e: ExcalidrawElement, todos: ReadonlyMap<string, ExcalidrawElement>) {
  const textoDe = (el: ExcalidrawElement): string | undefined => {
    if (el.type === "text") return (el as ExcalidrawTextElement).originalText;
    const t = el.boundElements?.find((b) => b.type === "text");
    const dentro = t ? todos.get(t.id) : undefined;
    return dentro && !dentro.isDeleted ? (dentro as ExcalidrawTextElement).originalText : undefined;
  };
  const texto = textoDe(e);
  // Plan 18: las piezas del Plan 13 y las imágenes, con lo suyo (antes salían como «rectangle»)
  const pz = pizarraPiezaDe(e);
  const tipo = esGrupo(e)
    ? "grupo"
    : e.type === "arrow"
        ? "flecha"
        : e.type === "text"
          ? "texto"
          : e.type === "image"
            ? "imagen"
            : pz === "icono"
              ? `icono:${pizarraIconoDe(e)?.nombre ?? "?"}`
              : pz === "grafico"
                ? `grafico:${nombreGraficoMcp(pizarraGraficoDe(e)?.tipo)}`
                : pz === "tabla"
                  ? "tabla"
                  : formaDe(e)
                    ? `forma:${formaDe(e)}`
                    : e.type;
  const r: Record<string, unknown> = { id: e.id, tipo, ...redondear(cajaDeElemento(e)) };
  if (texto) r.texto = texto.length > 300 ? `${texto.slice(0, 300)}…` : texto;
  if (e.backgroundColor && e.backgroundColor !== "transparent" && e.type !== "image") r.relleno = e.backgroundColor;
  if (pz) {
    // en una pieza, `strokeColor` es su tinta (líneas del icono, textos del gráfico y de la tabla)
    r.color = e.strokeColor;
    const g = pz === "grafico" ? pizarraGraficoDe(e) : null;
    if (g) {
      r.datos = g.datos;
      if (g.series) r.series = g.series.map((x) => x.nombre);
    }
    const t = pz === "tabla" ? pizarraTablaDe(e) : null;
    if (t) {
      // ENTERAS (revisor del Plan 18: recortadas, la IA las reenviaba cortadas al cambiar una
      // casilla) y con su formato, en la misma forma que se pide al crearla
      r.filas = t.celdas.map((f) => f.map((c) => celdaParaLeer(c, t.tam)));
      r.anchos = medidasPx(t, e).columnas.map((a) => Math.round(a));
      if (t.datos) r.modoDatos = true;
    }
  } else if (e.strokeColor && e.strokeColor !== "transparent" && e.type !== "text" && e.type !== "image") r.borde = e.strokeColor;
  if (e.type === "text") r.color = e.strokeColor;
  const foto = pizarraFotoDe(e);
  if (foto) r.foto = foto.fileId ? "con foto" : "hueco";
  if (e.frameId) r.grupo = e.frameId;
  if (esGrupo(e)) r.nombre = nombreGrupo(e);
  if (e.type === "arrow") {
    const f = e as ExcalidrawArrowElement;
    if (f.startBinding) r.desde = f.startBinding.elementId;
    if (f.endBinding) r.hasta = f.endBinding.elementId;
    if (f.elbowed) r.estilo = "codo";
  }
  if (e.locked) r.bloqueada = true;
  return r;
}

/**
 * Los elementos (vivos) y el fondo de una página, SIN ir a ella (2026-09-29,
 * auditoría 3, AU-53: leer o ver otra página ya no te cambia de página). Si esta
 * pestaña aún no la tenía, se pide al servidor.
 */
async function dibujoDePagina(ctx: Contexto, pagina: string | undefined) {
  const p = ctx.paginas();
  const id = pagina ?? p.actual;
  if (!p.lista.some((x) => x.id === id)) throw new ErrorMcp(`la página ${id} no existe en esta pizarra`);
  const enMemoria = p.dibujoDe(id);
  if (enMemoria) return { id, ...enMemoria };
  const r = await fetch(`/api/pizarras/${ctx.pizarraId}/paginas/${id}`, { cache: "no-store" }).catch(() => null);
  if (!r?.ok) throw new ErrorMcp("no se pudo leer esa página (¿sin conexión?)");
  const { pagina: datos } = (await r.json()) as { pagina: { documento: { elements: ExcalidrawElement[]; appState: { viewBackgroundColor?: string } } } };
  return {
    id,
    elementos: datos.documento.elements.filter((e) => !e.isDeleted),
    fondo: String(datos.documento.appState?.viewBackgroundColor ?? "#ffffff"),
  };
}

async function leer(ctx: Contexto, pagina?: string) {
  const p = ctx.paginas();
  const dibujo = await dibujoDePagina(ctx, pagina);
  const todos = dibujo.elementos;
  const mapa = new Map(todos.map((e) => [e.id, e] as const));
  // los textos de dentro de una forma o de una flecha van con ella, no sueltos
  const piezas = todos.filter((e) => !(e.type === "text" && (e as ExcalidrawTextElement).containerId)).map((e) => resumen(e, mapa));
  return {
    pagina: dibujo.id,
    paginaALaVista: p.actual,
    paginas: p.lista.map((x, i) => ({ id: x.id, numero: i + 1, titulo: x.titulo || null, bloqueada: x.bloqueada, actual: x.id === p.actual })),
    fondo: dibujo.fondo,
    // Plan 18: el tema de colores puesto (el de este navegador: components/temas/eleccion.ts)
    tema: temaElegido().id,
    // Plan 20: el estilo entero (colores y letras)
    estilo: estiloElegido().nombre,
    piezas,
  };
}

// ── Iconos e imágenes (Plan 18) ──────────────────────────────────────────────

/** Un icono por su nombre de Phosphor o por una palabra (el buscador del panel, en español): el que más encaje. */
async function buscarIcono(consulta: string): Promise<string | null> {
  const indice = await cargarIndice();
  const exacto = consulta.trim().toLowerCase();
  // sin letras (un emoji…) el buscador da TODOS: no se elige ninguno
  if (!normalizar(consulta).trim()) return null;
  if (indice.some((i) => i.n === exacto)) return exacto;
  return buscarIconos(indice, consulta, null, 1)[0] ?? null;
}

/**
 * Un icono listo para poner: sus trazos en ese grosor y, con relleno, su parte
 * de dentro (la de sus «Dos tonos», como `prepararIconos`). O por qué no.
 */
async function iconoListo(consulta: string, peso: string, conDentro: boolean): Promise<IconoListo | { error: string }> {
  try {
    const nombre = await buscarIcono(consulta);
    if (!nombre) return { error: `no hay ningún icono para «${consulta}» (prueba con otra palabra o búscalo con «iconos_buscar»)` };
    const trazos = trazosDe(await cargarGrosor(peso), nombre);
    if (!trazos) return { error: `el icono «${nombre}» no está en ese grosor` };
    const dentro = conDentro ? dentroDe(await cargarDuotono(), nombre) : [];
    return { nombre, peso, trazos, ...(dentro.length ? { dentro } : {}) };
  } catch {
    return { error: "no se pudieron cargar los iconos (¿sin conexión?)" };
  }
}

/** Las imágenes de una orden, PREPARADAS como las que se sueltan (`pizarraPrepararImagen`), por su clave. */
type Preparada = { lista: ImagenLista; archivo: BinaryFileData } | { error: string };

async function prepararImagenes(
  api: ExcalidrawImperativeAPI,
  claves: ReadonlySet<string>,
  imagenes: Readonly<Record<string, ImagenDatos>> | undefined,
): Promise<Map<string, Preparada>> {
  const hechas = new Map<string, Preparada>();
  for (const clave of claves) {
    const d = imagenes?.[clave];
    if (!d) {
      hechas.set(clave, { error: "no llegó (el programa del MCP no la pudo leer)" });
      continue;
    }
    if ("error" in d) {
      hechas.set(clave, { error: d.error });
      continue;
    }
    try {
      // de base64 a bytes con el navegador (un `data:` no sale a la red)
      const blob = await (await fetch(`data:${d.tipo};base64,${d.datos}`)).blob();
      const r = await api.pizarraPrepararImagen(new File([blob], d.nombre || "imagen", { type: d.tipo }));
      hechas.set(clave, "error" in r ? { error: r.error } : { lista: { fileId: r.archivo.id, ancho: r.ancho, alto: r.alto }, archivo: r.archivo });
    } catch (error) {
      hechas.set(clave, { error: `no se pudo leer la imagen: ${error instanceof Error ? error.message : String(error)}` });
    }
  }
  return hechas;
}

// ── Añadir ───────────────────────────────────────────────────────────────────

type Nueva = {
  ref?: string;
  tipo: Pieza["tipo"];
  principal: ExcalidrawElement;
  elementos: ExcalidrawElement[];
  pedida?: Caja;
  /** lo que se cuenta además en la respuesta (el icono que se eligió) */
  info?: Record<string, unknown>;
};

/** Lo que el MCP deja en cada pieza que pone: su tanda y su `ref` (AU-45). */
type MarcaMcp = { tanda: string; ref?: string };
const marcaDe = (e: ExcalidrawElement) => (e.customData as { pizarraMcp?: MarcaMcp } | undefined)?.pizarraMcp;
const conMarca = (e: ExcalidrawElement, marca: MarcaMcp) =>
  newElementWith(e, { customData: { ...(e.customData ?? {}), pizarraMcp: marca } } as never) as ExcalidrawElement;

/** AU-45: si esta tanda ya se puso (se repitió porque se perdió la respuesta), lo que puso. */
function yaPuesta(ctx: Contexto, tanda: string | undefined) {
  if (!tanda) return null;
  const hechas = ctx.api.getSceneElements().filter((e) => marcaDe(e)?.tanda === tanda);
  if (!hechas.length) return null;
  return {
    piezas: hechas.map((e) => ({ ref: marcaDe(e)?.ref, id: e.id, tipo: tipoDe(e), ...redondear(cajaDeElemento(e)) })),
    avisos: ["esta tanda ya estaba puesta (se repitió porque se perdió la respuesta): no se ha puesto otra vez"],
  };
}

const tipoDe = (e: ExcalidrawElement) =>
  esGrupo(e)
    ? "grupo"
    : e.type === "arrow"
      ? "flecha"
      : e.type === "text"
        ? "texto"
        : e.type === "image"
          ? "imagen"
          : (pizarraPiezaDe(e) ?? "forma");

/**
 * Plan 19: lo que cambia cuando la tanda es una PLANTILLA. `fondo`: el fondo de
 * la página, en el mismo paso de deshacer (solo si la página estaba vacía).
 * `sinRodeo`: sin flechas en codo automáticas (cada una sería su propio paso
 * de deshacer; la plantilla ya las pone por donde no pisan). `sinPisadas`: lo
 * que se pisa ya lo miró el repaso de la plantilla (sus fondos, a propósito).
 */
type OpcionesAnadir = { fondo?: string; sinRodeo?: boolean; sinPisadas?: boolean };

async function anadir(
  ctx: Contexto,
  piezasEnBruto: readonly unknown[],
  tanda?: string,
  imagenes?: Readonly<Record<string, ImagenDatos>>,
  opciones: OpcionesAnadir = {},
) {
  const { api } = ctx;
  const repetida = yaPuesta(ctx, tanda);
  if (repetida) return repetida;
  const avisos: string[] = [];
  const piezas: PiezaSimple[] = [];
  // Plan 20: el estilo de cada BLOQUE, cualquiera (de fábrica o del usuario),
  // resuelto y con sus letras cargadas ANTES de medir
  const estilosDeBloque = new Map<string, Estilo | null>();
  for (const b of piezasEnBruto as ({ tipo?: unknown; estilo?: unknown } | null)[]) {
    if (b?.tipo !== "bloque" || typeof b.estilo !== "string" || estilosDeBloque.has(b.estilo)) continue;
    const r = await resolverEstilo(b.estilo);
    if (r?.letras) await cargarLetras(r.letras);
    estilosDeBloque.set(b.estilo, r ? estiloDePlantilla(r) : null);
  }
  // Plan 19: un BLOQUE se deshace aquí en sus piezas (medidas en esta pestaña);
  // su `ref`, en su pieza principal. Los nombres que se inventan no chocan con
  // los de la tanda
  const refs = new Refs();
  for (const b of piezasEnBruto) {
    const ref = (b as { ref?: unknown } | null)?.ref;
    if (typeof ref === "string") refs.usar(ref);
  }
  // lo de DETRÁS de un bloque (la caja de un testimonio, el marco de una tarjeta):
  // lo que va dentro no cuenta como «se pisan»
  const fondosDeBloque = new Set<string>();
  // y las piezas de DENTRO de un bloque (todas menos la principal): su sitio lo puso
  // el bloque a propósito (el texto de un paso, 4 px más abajo que su número)
  const dentroDeBloque = new Set<string>();
  // cada bloque con nombre, todas sus piezas: un grupo que lo contiene se las lleva todas
  const piezasDeBloque = new Map<string, string[]>();
  piezasEnBruto.forEach((bruta, i) => {
    const r = comprobarPieza(bruta);
    if (!r.ok) avisos.push(`pieza ${i + 1}: ${r.motivo}`);
    else if (r.pieza.tipo === "bloque") {
      const pedido = r.pieza.estilo;
      const resuelto = pedido ? estilosDeBloque.get(pedido) : undefined;
      if (pedido && !resuelto) avisos.push(`pieza ${i + 1}: no hay ningún estilo «${pedido}» (\`plantillas_ver\` los lista): sale con «pizarra»`);
      const h = expandirBloque(r.pieza, medirEnPestana, refs, resuelto ?? (pedido ? estiloDe("pizarra") : undefined));
      if (r.pieza.ref) piezasDeBloque.set(r.pieza.ref, h.nodos.map((n) => n.pieza.ref).filter((x): x is string => !!x));
      for (const n of h.nodos) {
        if (n.fondo && n.pieza.ref) fondosDeBloque.add(n.pieza.ref);
        if (n.pieza.ref && n.pieza.ref !== r.pieza.ref) dentroDeBloque.add(n.pieza.ref);
      }
      piezas.push(...aPiezas(h));
    } else piezas.push(r.pieza);
  });
  const refsVistas = new Set<string>();
  for (const p of piezas) {
    if (!p.ref) continue;
    if (refsVistas.has(p.ref)) throw new ErrorMcp(`la ref «${p.ref}» está repetida`);
    refsVistas.add(p.ref);
  }

  // Plan 18: antes de construir, lo que hay que ir a buscar: los iconos (por
  // palabra) y las imágenes (preparadas: reducidas y con su id)
  const iconos = new Map<Pieza, IconoListo | { error: string }>();
  for (const p of piezas) {
    if (p.tipo !== "icono") continue;
    iconos.set(p, await iconoListo(p.icono, GROSORES_ICONO[p.grosor ?? "normal"] ?? "regular", !!p.relleno && p.relleno !== "ninguno"));
  }
  const claves = new Set<string>();
  for (const p of piezas) {
    const clave = p.tipo === "imagen" ? claveDeImagen(p) : p.tipo === "forma" && p.foto && p.foto !== "hueco" ? claveDeImagen(p.foto) : null;
    if (clave) claves.add(clave);
  }
  const preparadas = await prepararImagenes(api, claves, imagenes);
  const archivos = new Map<string, BinaryFileData>();
  // lo de arriba puede tardar (imágenes grandes, iconos por la red): si mientras
  // empezaste a arrastrar o a escribir, se espera otra vez (y la escena, AHORA)
  if (iconos.size || claves.size) await esperarLibre(api);

  const escena = api.getSceneElementsIncludingDeleted();
  const vivos = new Map(escena.filter((e) => !e.isDeleted).map((e) => [e.id, e] as const));
  const nuevas: Nueva[] = [];
  const porRef = new Map<string, Nueva>();

  // 1) formas, textos, notas, piezas e imágenes (las flechas y los grupos, después: miran a estas)
  for (const p of piezas) {
    let elementos: ExcalidrawElement[];
    let pedida: Caja | undefined;
    let info: Record<string, unknown> | undefined;
    const nombre = p.ref ?? p.tipo;
    if (p.tipo === "forma") {
      // su foto: el hueco, o la imagen pedida (si no se pudo, el hueco y un aviso)
      let fotoId: string | null = null;
      if (p.foto && p.foto !== "hueco") {
        const f = preparadas.get(claveDeImagen(p.foto) ?? "");
        if (f && "lista" in f) {
          fotoId = f.lista.fileId;
          archivos.set(fotoId, f.archivo);
        } else avisos.push(`${p.ref ?? p.forma}: la foto no se pudo poner (${f && "error" in f ? f.error : "no llegó"}): queda el hueco`);
      }
      const r = construirFormaMcp(p, fotoId);
      elementos = r.elementos;
      avisos.push(...r.avisos.map((a) => `${p.ref ?? p.forma}: ${a}`));
      const forma = elementos[0];
      pedida = { x: p.x, y: p.y, ancho: p.ancho ?? forma.width, alto: p.alto ?? forma.height };
    } else if (p.tipo === "texto") {
      elementos = construirTextoMcp(p);
    } else if (p.tipo === "nota") {
      elementos = construirNotaMcp(p);
    } else if (p.tipo === "icono") {
      const i = iconos.get(p);
      if (!i || "error" in i) {
        avisos.push(`${nombre}: ${i && "error" in i ? i.error : "no se pudo"}: no se ha puesto`);
        continue;
      }
      if (p.relleno && p.relleno !== "ninguno" && !i.dentro) avisos.push(`${nombre}: el icono «${i.nombre}» no tiene parte de dentro: va sin relleno`);
      elementos = [construirIconoMcp(p, i)];
      // lo que se eligió al buscar por palabra (para cambiarlo si no era ese)
      info = { icono: i.nombre };
    } else if (p.tipo === "grafico") {
      const r = construirGraficoMcp(p);
      elementos = [r.elemento];
      avisos.push(...r.avisos.map((a) => `${nombre}: ${a}`));
    } else if (p.tipo === "tabla") {
      elementos = [construirTablaMcp(p)];
    } else if (p.tipo === "imagen") {
      const f = preparadas.get(claveDeImagen(p) ?? "");
      if (!f || "error" in f) {
        avisos.push(`${nombre}: la imagen no se pudo poner (${f && "error" in f ? f.error : "no llegó"})`);
        continue;
      }
      archivos.set(f.lista.fileId, f.archivo);
      elementos = [construirImagenMcp(p, f.lista)];
    } else continue;
    const principal = elementos.find((e) => e.type !== "text" || !(e as ExcalidrawTextElement).containerId) ?? elementos[0];
    const n: Nueva = { ref: p.ref, tipo: p.tipo, principal, elementos, pedida, info };
    nuevas.push(n);
    if (p.ref) porRef.set(p.ref, n);
  }

  // copias de piezas de antes que cambian (flechas enganchadas, frameId de un grupo)
  const reemplazos = new Map<string, ExcalidrawElement>();
  // (los marcos de los grupos de esta tanda, también: un grupo puede ir dentro de otro)
  const marcosTanda: ExcalidrawElement[] = [];
  const actual = (id: string): ExcalidrawElement | undefined => {
    const deNueva = [...porRef.values(), ...nuevas].flatMap((n) => n.elementos).find((e) => e.id === id);
    return deNueva ?? marcosTanda.find((m) => m.id === id) ?? reemplazos.get(id) ?? vivos.get(id);
  };
  const ponerCopia = (copia: ExcalidrawElement) => {
    for (const n of nuevas) {
      const i = n.elementos.findIndex((e) => e.id === copia.id);
      if (i >= 0) {
        n.elementos[i] = copia;
        if (n.principal.id === copia.id) n.principal = copia;
        return;
      }
    }
    reemplazos.set(copia.id, copia);
  };
  const resolver = (x: PiezaFlecha["desde"]): ExtremoResuelto | null => {
    if (typeof x !== "string") return { punto: [x.x, x.y] };
    const n = porRef.get(x);
    if (n) return { elemento: actual(n.principal.id)! };
    const e = actual(x);
    return e ? { elemento: e } : null;
  };

  // 2) flechas rectas, curvas y líneas (enganchadas); las de codo, apuntadas para luego
  const codos: { p: PiezaFlecha; desde: string; hasta: string; rodeo?: { lado: Lado; carril: number } }[] = [];
  const rodeoEntre = (a: ExcalidrawElement, b: ExcalidrawElement) =>
    rodeoEntrePiezas([...escena.map((e) => reemplazos.get(e.id) ?? e), ...nuevas.flatMap((n) => n.elementos)], a, b);
  for (const p of piezas) {
    if (p.tipo !== "flecha") continue;
    const desde = resolver(p.desde);
    const hasta = resolver(p.hasta);
    if (!desde || !hasta) {
      avisos.push(`flecha ${p.ref ?? ""}: no encuentro «${!desde ? String(p.desde) : String(p.hasta)}» (ni ref de esta tanda ni id de la pizarra)`);
      continue;
    }
    // Plan 17: entre dos piezas, si pasaría por encima de otras, en codo por fuera
    const porFuera = !opciones.sinRodeo && "elemento" in desde && "elemento" in hasta ? rodeoEntre(desde.elemento, hasta.elemento) : undefined;
    if ((p.estilo === "codo" || porFuera) && "elemento" in desde && "elemento" in hasta) {
      codos.push({ p, desde: desde.elemento.id, hasta: hasta.elemento.id, rodeo: porFuera });
      if (porFuera && p.estilo !== "codo") {
        avisos.push(`flecha ${p.ref ?? ""}: pasaba por encima de otras piezas; va en codo, rodeándolas por ${porFuera.lado === "down" ? "abajo" : porFuera.lado === "up" ? "arriba" : porFuera.lado === "left" ? "la izquierda" : "la derecha"}`);
      }
      continue;
    }
    if (p.estilo === "codo") avisos.push(`flecha ${p.ref ?? ""}: «codo» necesita dos piezas; va recta`);
    const todas = [...escena.map((e) => reemplazos.get(e.id) ?? e), ...nuevas.flatMap((n) => n.elementos)];
    const { flecha, cajas } = construirFlechaMcp(p, desde, hasta, todas, api.getAppState().zoom);
    cajas.forEach(ponerCopia);
    const n: Nueva = { ref: p.ref, tipo: "flecha", principal: flecha[0], elementos: flecha };
    nuevas.push(n);
    if (p.ref) porRef.set(p.ref, n);
  }

  // 3) grupos: el marco alrededor de lo que contiene, y cada pieza (con su texto) dentro.
  // Grupos dentro de grupos (2026-11-10): un grupo también puede contener otros
  // grupos (de la pizarra o de esta tanda, hasta 5 niveles). Los de esta tanda que
  // van dentro de otro se hacen ANTES, aunque vengan después en la lista
  const marcos = marcosTanda;
  const piezasGrupo = piezas.filter((p): p is Extract<PiezaSimple, { tipo: "grupo" }> => p.tipo === "grupo");
  const refsGrupo = new Set(piezasGrupo.map((p) => p.ref).filter((r): r is string => !!r));
  const ordenGrupos: typeof piezasGrupo = [];
  const hechos = new Set<string>();
  let quedan = [...piezasGrupo];
  while (quedan.length) {
    const listos = quedan.filter((p) =>
      p.contiene.every((x) => !refsGrupo.has(x) || hechos.has(x)),
    );
    // un bucle entre grupos de la tanda (no debería pasar): los que quedan, tal cual
    const tanda = listos.length ? listos : quedan;
    for (const p of tanda) {
      ordenGrupos.push(p);
      if (p.ref) hechos.add(p.ref);
    }
    quedan = quedan.filter((p) => !tanda.includes(p));
  }
  for (const p of ordenGrupos) {
    const dentro: ExcalidrawElement[] = [];
    let mal = false;
    const contiene = p.contiene.flatMap((x) => piezasDeBloque.get(x) ?? [x]);
    for (const x of contiene) {
      const e = porRef.has(x) ? actual(porRef.get(x)!.principal.id) : actual(x);
      if (!e) {
        avisos.push(`grupo ${p.ref ?? p.nombre ?? ""}: no encuentro «${x}»`);
        mal = true;
      } else dentro.push(e);
    }
    if (mal || !dentro.length) continue;
    // el grupo nuevo va donde estaba lo que contiene (dentro del grupo común, si
    // lo hay), como «Agrupar»; si pasaría de 5 niveles de grupos, no se hace
    const ahora = [
      ...escena.map((e) => reemplazos.get(e.id) ?? e),
      ...nuevas.flatMap((n) => n.elementos),
      ...marcos,
    ].filter((e) => !e.isDeleted);
    const donde = pizarraAgruparEn(ahora, dentro.map((e) => e.id));
    if (donde.motivo) {
      avisos.push(`grupo ${p.ref ?? p.nombre ?? ""}: ${donde.motivo}`);
      continue;
    }
    const marco = newElementWith(construirGrupoMcp(p, dentro.map(cajaDeElemento)), {
      frameId: donde.destino,
    });
    for (const e of dentro) {
      // un grupo de esta tanda ya metido en `marcos`: se cambia ahí
      const i = marcos.findIndex((m) => m.id === e.id);
      if (i >= 0) {
        marcos[i] = newElementWith(marcos[i], { frameId: marco.id });
        continue;
      }
      ponerCopia(newElementWith(e, { frameId: marco.id }));
      for (const b of e.boundElements ?? []) {
        const t = actual(b.id);
        if (t && t.type === "text") ponerCopia(newElementWith(t, { frameId: marco.id }));
      }
    }
    marcos.push(marco);
    const n: Nueva = { ref: p.ref, tipo: "grupo", principal: marco, elementos: [] };
    if (p.ref) porRef.set(p.ref, n);
    nuevas.push(n);
  }

  // 4) a la pizarra, en UN paso: lo de antes (con sus copias), lo nuevo y los marcos al final.
  // Cada pieza nueva, con su tanda (AU-45)
  const marcar = (e: ExcalidrawElement) => {
    if (!tanda) return e;
    const n = nuevas.find((x) => x.principal.id === e.id);
    return n ? conMarca(e, { tanda, ...(n.ref ? { ref: n.ref } : {}) }) : e;
  };
  const juntos = [
    ...escena.map((e) => reemplazos.get(e.id) ?? e),
    ...nuevas.flatMap((n) => n.elementos).map(marcar),
    ...marcos.map(marcar),
  ];
  // grupos dentro de grupos: un grupo nuevo dentro de otro puede salirse de él
  // (con su margen): el de fuera crece, en el MISMO paso
  const final = marcos.some((m) => m.frameId) ? conGruposCrecidos(juntos, marcos.map((m) => m.id)) : juntos;
  if (final.length !== escena.length) api.pizarraReemplazarConHistorial(final, opciones.fondo ? { viewBackgroundColor: opciones.fondo } : undefined);
  // Plan 18: los archivos de las imágenes y las fotos, después de meterlas (como
  // «Adjuntar»): el guardado de siempre los sube antes que la página
  if (archivos.size) api.addFiles([...archivos.values()]);

  // 5) las flechas en codo, con la función de los «+» (su paso de deshacer cada una)
  for (const c of codos) {
    const id = conectarEnCodo(
      api,
      c.desde,
      c.hasta,
      {
        ...(c.p.color ? { strokeColor: c.p.color.toLowerCase() } : {}),
        ...(c.p.grosor ? { strokeWidth: c.p.grosor } : {}),
        ...(c.p.trazo ? { strokeStyle: TRAZO_MCP[c.p.trazo] } : {}),
        ...(c.p.puntaFin ? { endArrowhead: PUNTA_MCP[c.p.puntaFin] } : {}),
        ...(c.p.puntaInicio ? { startArrowhead: PUNTA_MCP[c.p.puntaInicio] } : {}),
        // una «linea» en codo, sin puntas (como la recta)
        ...(c.p.estilo === "linea" ? { endArrowhead: null, startArrowhead: null } : {}),
      },
      { rodeo: c.rodeo, texto: c.p.texto },
    );
    const flecha = id ? api.getSceneElements().find((e) => e.id === id) : undefined;
    if (!flecha) {
      avisos.push(`flecha ${c.p.ref ?? ""}: no se pudo hacer en codo`);
      continue;
    }
    const n: Nueva = { ref: c.p.ref, tipo: "flecha", principal: flecha, elementos: [] };
    if (c.p.ref) porRef.set(c.p.ref, n);
    nuevas.push(n);
    // su tanda también (sin paso de deshacer propio: va con el de la flecha)
    if (tanda) {
      const marcada = conMarca(flecha, { tanda, ...(c.p.ref ? { ref: c.p.ref } : {}) });
      api.updateScene({
        elements: api.getSceneElementsIncludingDeleted().map((e) => (e.id === marcada.id ? marcada : e)),
        captureUpdate: CaptureUpdateAction.NEVER,
      });
    }
  }

  // 6) lo que quedó de verdad (Excalidraw pudo agrandar una forma para que quepa su texto)
  const enEscena = new Map(api.getSceneElements().map((e) => [e.id, e] as const));
  const resultado = nuevas.map((n) => {
    const e = enEscena.get(n.principal.id) ?? n.principal;
    const caja = cajaDeElemento(e);
    if (n.pedida && (caja.alto > n.pedida.alto + 1 || caja.ancho > n.pedida.ancho + 1)) {
      avisos.push(`${n.ref ?? e.id}: el texto no cabía y la forma creció a ${Math.round(caja.ancho)} × ${Math.round(caja.alto)} (pediste ${Math.round(n.pedida.ancho)} × ${Math.round(n.pedida.alto)})`);
    }
    // Plan 17: una forma ya no crece hacia abajo con su texto: la letra baja.
    // Se avisa para que la IA agrande la forma si quiere la letra pedida
    const tope = pizarraTopeDe(e);
    const suTexto = e.boundElements?.find((b) => b.type === "text");
    const dentro = suTexto ? (enEscena.get(suTexto.id) as ExcalidrawTextElement | undefined) : undefined;
    if (tope && dentro && dentro.fontSize < tope - 0.5) {
      avisos.push(`${n.ref ?? e.id}: el texto no cabía a ${Math.round(tope)} y la letra bajó a ${Math.round(dentro.fontSize)} (agranda la forma si quieres la letra de ${Math.round(tope)})`);
    }
    return { ref: n.ref, id: e.id, tipo: n.tipo, ...redondear(caja), ...(n.info ?? {}) };
  });
  const cajas = resultado.filter((r) => r.tipo !== "flecha").map((r) => ({ id: r.ref ?? r.id, caja: r as Caja, esGrupo: r.tipo === "grupo" }));
  if (!opciones.sinPisadas) {
    const cajaDe = new Map(cajas.map((x) => [x.id, x.caja] as const));
    const dentroDeFondo = (fondo: string, otra: string) => {
      const f = cajaDe.get(fondo);
      const o = cajaDe.get(otra);
      return !!f && !!o && fondosDeBloque.has(fondo) && o.x >= f.x - 1 && o.y >= f.y - 1 && o.x + o.ancho <= f.x + f.ancho + 1 && o.y + o.alto <= f.y + f.alto + 1;
    };
    for (const [a, b] of pisadas(cajas)) if (!dentroDeFondo(a, b) && !dentroDeFondo(b, a)) avisos.push(`«${a}» y «${b}» se pisan`);
  }
  // Plan 19: el REPASO de lo puesto a mano (en una plantilla ya lo hizo el motor):
  // letra que no se lee y piezas CASI alineadas (1-7 px: se ve torcido)
  if (!opciones.sinPisadas) avisos.push(...avisosDeRepaso(resultado.filter((r) => !r.ref || !dentroDeBloque.has(r.ref)), enEscena, nuevas));
  // AU-50 (auditoría 3): también si una pieza nueva tapa algo que YA estaba en
  // la página (antes solo se miraban las nuevas entre ellas). Un grupo o una
  // forma que la contiene entera no cuenta: es a propósito
  const nuevosIds = new Set(nuevas.flatMap((n) => [n.principal.id, ...n.elementos.map((e) => e.id)]));
  const deAntes = escena.filter(
    (e) => !e.isDeleted && !nuevosIds.has(e.id) && e.type !== "arrow" && !(e.type === "text" && (e as ExcalidrawTextElement).containerId) && !esGrupo(e),
  );
  const seCruzan = (a: Caja, b: Caja) => {
    const ancho = Math.min(a.x + a.ancho, b.x + b.ancho) - Math.max(a.x, b.x);
    const alto = Math.min(a.y + a.alto, b.y + b.alto) - Math.max(a.y, b.y);
    return ancho > 4 && alto > 4;
  };
  const dentroDe = (a: Caja, b: Caja) => a.x >= b.x && a.y >= b.y && a.x + a.ancho <= b.x + b.ancho && a.y + a.alto <= b.y + b.alto;
  for (const r of resultado) {
    if (r.tipo === "flecha" || r.tipo === "grupo") continue;
    const caja = r as unknown as Caja;
    for (const e of deAntes) {
      const otra = cajaDeElemento(e);
      if (seCruzan(caja, otra) && !dentroDe(caja, otra) && !dentroDe(otra, caja)) {
        avisos.push(`«${r.ref ?? r.id}» tapa a «${e.id}», que ya estaba en la página`);
      }
    }
  }
  return { piezas: resultado, avisos };
}

/**
 * Plan 19: lo que el repaso mira en una tanda puesta a mano (conservador: solo
 * lo que se ve feo seguro). Una letra por debajo de 12 px y dos piezas de la
 * misma columna o fila que casi empiezan en el mismo sitio (1-7 px), como mucho
 * 5 avisos de cada.
 */
function avisosDeRepaso(
  resultado: readonly { ref?: string; id: string; tipo: string; x: number; y: number; ancho: number; alto: number }[],
  enEscena: ReadonlyMap<string, ExcalidrawElement>,
  nuevas: readonly Nueva[],
): string[] {
  const avisos: string[] = [];
  const letra: string[] = [];
  for (const n of nuevas) {
    const textos = n.elementos.filter((e) => e.type === "text");
    for (const t0 of textos) {
      const t = (enEscena.get(t0.id) ?? t0) as ExcalidrawTextElement;
      if (t.fontSize < 11.5) letra.push(`«${n.ref ?? n.principal.id}»: letra de ${Math.round(t.fontSize * 10) / 10}, se lee mal (como poco 12)`);
    }
  }
  avisos.push(...letra.slice(0, 5));
  const cajas = resultado.filter((r) => !["flecha", "grupo"].includes(r.tipo));
  const casi: string[] = [];
  for (let i = 0; i < cajas.length; i++) {
    for (let j = i + 1; j < cajas.length; j++) {
      const a = cajas[i];
      const b = cajas[j];
      const contiene = (p: typeof a, q: typeof a) => q.x >= p.x && q.y >= p.y && q.x + q.ancho <= p.x + p.ancho && q.y + q.alto <= p.y + p.alto;
      if (contiene(a, b) || contiene(b, a)) continue;
      const dx = Math.abs(a.x - b.x);
      const dy = Math.abs(a.y - b.y);
      const encima = Math.min(Math.abs(a.y + a.alto - b.y), Math.abs(b.y + b.alto - a.y)) < 200;
      const alLado = Math.min(Math.abs(a.x + a.ancho - b.x), Math.abs(b.x + b.ancho - a.x)) < 200;
      if (dx >= 1 && dx <= 7 && encima) casi.push(`«${a.ref ?? a.id}» y «${b.ref ?? b.id}» casi en la misma columna (x ${a.x} y ${b.x}): iguálalas`);
      else if (dy >= 1 && dy <= 7 && alLado) casi.push(`«${a.ref ?? a.id}» y «${b.ref ?? b.id}» casi en la misma fila (y ${a.y} y ${b.y}): iguálalas`);
    }
  }
  avisos.push(...casi.slice(0, 5));
  return avisos;
}

// ── Plantillas (Plan 19) y estilos (Plan 20) ─────────────────────────────────

const sinTildes = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** Un estilo por su nombre o su id: de fábrica o del usuario (se pide a `/api/estilos`). */
async function resolverEstilo(clave: string): Promise<EstiloPizarra | null> {
  const deFabrica = estiloDeFabrica(clave);
  if (deFabrica) return deFabrica;
  try {
    const r = await fetch("/api/estilos", { cache: "no-store" });
    if (!r.ok) return null;
    const { estilos } = (await r.json()) as { estilos: EstiloPizarra[] };
    return estilos.find((e) => e.id === clave) ?? estilos.find((e) => sinTildes(e.nombre) === sinTildes(clave)) ?? null;
  } catch {
    return null;
  }
}

/**
 * Una plantilla ENTERA: el contenido se comprueba con su esquema, el motor
 * (lib/plantillas/) coloca todo MIDIENDO aquí cada texto, y se mete con
 * `anadir` (un paso de deshacer, sus flechas enganchadas, sus fotos). Sitio: el
 * pedido; si no, en una página vacía (0, 0) y, si ya tiene cosas, a su derecha.
 * El fondo del estilo, solo si la página estaba vacía (en el mismo paso).
 */
async function plantilla(ctx: Contexto, orden: Extract<Orden, { tipo: "plantilla" }>) {
  const esquema = CONTENIDOS[orden.plantilla];
  const r = esquema.safeParse(orden.contenido);
  if (!r.success) {
    const fallos = r.error.issues.slice(0, 5).map((i) => `${i.path.join(".") || "contenido"}: ${i.message}`);
    throw new ErrorMcp(`el contenido de «${orden.plantilla}» no vale: ${fallos.join(" · ")} (mira \`plantillas_ver\`)`);
  }
  const vivos = ctx.api.getSceneElements().filter((e) => !e.isDeleted);
  const vacia = vivos.length === 0;
  let x = orden.x;
  let y = orden.y;
  if (x === undefined || y === undefined) {
    if (vacia) {
      x ??= 0;
      y ??= 0;
    } else {
      const caja = cajaDePuntos(vivos.flatMap((e) => {
        const c = cajaDeElemento(e);
        return [[c.x, c.y], [c.x + c.ancho, c.y + c.alto]] as Punto[];
      }));
      x ??= Math.round(caja.x + caja.ancho + 160);
      y ??= Math.round(caja.y);
    }
  }
  olvidarMedidas();
  // Plan 20: cualquier estilo (de fábrica o tuyo), con sus letras cargadas antes de medir
  const estiloPizarra = await resolverEstilo(orden.estilo ?? "nico");
  if (!estiloPizarra) throw new ErrorMcp(`no hay ningún estilo «${orden.estilo}» (mira \`plantillas_ver\`)`);
  await cargarLetras(estiloPizarra.letras);
  olvidarMedidas();
  const estilo = estiloDePlantilla(estiloPizarra);
  const lienzo = montarPlantilla(orden.plantilla, r.data, estilo, medirEnPestana, x, y);
  const avisos = [...lienzo.avisos];
  if (!vacia && orden.estilo !== "pizarra" && estilo.fondo.toLowerCase() !== (ctx.api.getAppState().viewBackgroundColor ?? "").toLowerCase()) {
    avisos.push(`la página ya tenía cosas: su fondo no se ha cambiado (el estilo «${estilo.id}» va sobre ${estilo.fondo})`);
  }
  const hecho = await anadir(ctx, aPiezas(lienzo), orden.tanda, orden.imagenes, {
    fondo: vacia ? estilo.fondo : undefined,
    sinRodeo: true,
    sinPisadas: true,
  });
  // si algo creció o su letra bajó, el motor midió mal: se dice (no debería pasar)
  for (const a of hecho.avisos) avisos.push(/creció|la letra bajó/.test(a) ? `plantilla: medida desajustada: ${a}` : a);
  // en una pizarra NUEVA (una sola página, vacía), el estilo de la plantilla pasa
  // a ser el de la pizarra (lo nuevo, con él). Con más páginas no: las otras
  // seguirían con sus colores y el panel marcaría otro estilo
  if (vacia && ctx.paginas().lista.length === 1 && estiloElegido().id !== estiloPizarra.id) {
    setEstiloElegido(estiloPizarra);
    ctx.api.updateScene({ appState: { currentItemFontFamily: letraDeLoNuevo(estiloPizarra) } });
  }
  const piezas = hecho.piezas as { ref?: string; id: string; tipo: string; x: number; y: number; ancho: number; alto: number }[];
  // repetida (ya estaba puesta): la caja de lo que se puso, no la de ahora (se calculó a la derecha)
  const repetida = hecho.avisos.some((a) => a.includes("ya estaba puesta"));
  const caja = repetida
    ? cajaDePuntos(piezas.flatMap((q) => [[q.x, q.y], [q.x + q.ancho, q.y + q.alto]] as Punto[]))
    : lienzo.caja;
  return {
    plantilla: orden.plantilla,
    estilo: estilo.id,
    caja: redondear(caja),
    piezas: piezas.length,
    // la ref y el id de cada pieza, para retocarla con `piezas_cambiar`
    refs: Object.fromEntries(piezas.filter((q) => q.ref).map((q) => [q.ref, q.id])),
    avisos,
  };
}

// ── Cambiar ──────────────────────────────────────────────────────────────────

/** ¿Cambia algo de los datos de un gráfico? */
const CAMPOS_GRAFICO = ["grafico", "datos", "series", "colores", "valores", "maximo", "tamano", "letra"] as const;
/** ¿Y de una tabla? */
const CAMPOS_TABLA = ["filas", "cabecera", "colorCabecera", "rayas", "modoDatos", "tamano", "letra", "borde"] as const;
const pide = (c: Cambio, campos: readonly (keyof Cambio)[]) => campos.some((k) => c[k] !== undefined);

/**
 * Plan 18: lo que cambia en una pieza del Plan 13 (icono, gráfico, tabla):
 * sus DATOS (los mismos campos que al crearla), su letra y su tamaño. Devuelve
 * los campos del elemento que cambian, o un aviso.
 */
async function cambioDePieza(
  e: ExcalidrawElement,
  c: Cambio,
  caja: { width: number; height: number },
): Promise<{ upd: Record<string, unknown> } | { aviso: string } | null> {
  const pz = pizarraPiezaDe(e);
  if (pz === "icono" && (c.icono !== undefined || typeof c.grosor === "string" || c.relleno !== undefined)) {
    const actual = pizarraIconoDe(e);
    if (!actual) return null;
    // los grosores de antes («fill», «duotone») cuentan como «normal» (iconos/relleno.ts)
    const peso = typeof c.grosor === "string" ? (GROSORES_ICONO[c.grosor] ?? "regular") : ["fill", "duotone"].includes(actual.peso) ? "regular" : actual.peso;
    const relleno = c.relleno !== undefined ? c.relleno : e.backgroundColor;
    const conDentro = !!relleno && relleno !== "ninguno" && relleno !== "transparent";
    const i = await iconoListo(c.icono ?? actual.nombre, peso, conDentro);
    if ("error" in i) return { aviso: `«${e.id}»: ${i.error}` };
    return { upd: { customData: { ...e.customData, pizarraIcono: conDentro ? i : { nombre: i.nombre, peso: i.peso, trazos: i.trazos } } } };
  }
  if (pz === "grafico" && pide(c, CAMPOS_GRAFICO)) {
    const actual = pizarraGraficoDe(e);
    if (!actual) return null;
    const g = pizarraGraficoDe({
      type: "rectangle",
      customData: {
        pizarraGrafico: {
          ...actual,
          ...(c.grafico ? { tipo: GRAFICOS_MCP[c.grafico] } : {}),
          ...(c.datos ? { datos: c.datos.map((d) => ({ etiqueta: d.etiqueta, valor: d.valor, ...(d.otros?.length ? { otros: d.otros } : {}) })) } : {}),
          ...(c.series ? { series: c.series.map((x) => ({ nombre: x.nombre, ...(x.color ? { color: colorLargo(x.color) } : {}) })) } : {}),
          ...(c.colores ? { colores: c.colores.map(colorLargo) } : {}),
          ...(c.valores !== undefined ? { valores: c.valores } : {}),
          ...(c.maximo !== undefined ? { maximo: c.maximo } : {}),
          ...(c.tamano !== undefined ? { tam: c.tamano } : {}),
          ...(c.letra ? { letra: LETRAS[c.letra] } : {}),
        },
      },
    });
    if (!g) return { aviso: `«${e.id}»: esos datos del gráfico no valen` };
    // «progreso» crece lo que pidan sus barras (como en su barra de encima)
    const alto = g.tipo === "progreso" ? Math.max(caja.height, pizarraAltoProgreso(g, caja.width)) : caja.height;
    return { upd: { customData: { ...e.customData, pizarraGrafico: g }, ...(alto !== caja.height ? { height: alto } : {}) } };
  }
  if (pz === "tabla" && (pide(c, CAMPOS_TABLA) || caja.width !== e.width)) {
    const actual = pizarraTablaDe(e);
    if (!actual) return null;
    if (c.filas) {
      // otras filas: la tabla entera otra vez, con su estilo y su ancho de ahora
      const t = tablaLista(
        {
          filas: c.filas,
          cabecera: c.cabecera ?? actual.estilo.cabecera,
          colorCabecera: c.colorCabecera ?? actual.estilo.colorCabecera,
          rayas: c.rayas ?? actual.estilo.rayas,
          borde: c.borde ?? actual.estilo.borde,
          tamano: c.tamano ?? actual.tam,
          letra: c.letra,
          ancho: caja.width,
          modoDatos: c.modoDatos ?? !!actual.datos,
        },
        // una tabla de antes sin letra guardada es Inter (la de las piezas): sigue así
        actual.letra ?? PIZARRA_LETRA_PIEZAS,
      );
      if (!t) return { aviso: `«${e.id}»: esas filas no valen` };
      // lo que no se dice, como estaba (revisor del Plan 18): el formato de cada casilla
      // pedida como texto suelto, los anchos si tiene las mismas columnas, el grosor
      // de las rayas y el orden y los filtros del Modo datos
      const antes = medidasPx(actual, { width: caja.width, height: caja.height });
      const mismas = t.tabla.columnas.length === actual.columnas.length;
      const celdas = t.tabla.celdas.map((fila, f) =>
        fila.map((celda, col) => (typeof c.filas![f]?.[col] === "string" && actual.celdas[f]?.[col] ? { ...actual.celdas[f][col], texto: celda.texto } : celda)),
      );
      const junta = {
        ...t.tabla,
        celdas,
        ...(mismas ? { columnas: antes.columnas } : {}),
        estilo: { ...actual.estilo, ...t.tabla.estilo },
        ...(t.tabla.datos && actual.datos ? { datos: { ...actual.datos, tipos: t.tabla.datos.tipos, apagadas: undefined } } : {}),
      };
      const crecida = conAltos(junta, { width: caja.width, height: t.alto });
      return { upd: { customData: { ...e.customData, pizarraTabla: crecida.tabla }, width: caja.width, height: crecida.height } };
    }
    const tabla = {
      ...actual,
      estilo: {
        ...actual.estilo,
        ...(c.cabecera !== undefined ? { cabecera: c.cabecera } : {}),
        ...(c.colorCabecera ? { colorCabecera: colorLargo(c.colorCabecera) } : {}),
        ...(c.rayas !== undefined ? { rayas: c.rayas } : {}),
        ...(c.borde && c.borde !== "ninguno" ? { borde: colorLargo(c.borde) } : {}),
      },
      ...(c.tamano !== undefined ? { tam: c.tamano } : {}),
      ...(c.letra ? { letra: LETRAS[c.letra] } : {}),
    };
    if (c.modoDatos === false) delete tabla.datos;
    else if (c.modoDatos && !tabla.datos) {
      const desde = tabla.estilo.cabecera ? 1 : 0;
      tabla.datos = { tipos: tabla.columnas.map((_, col) => adivinarTipo(tabla.celdas.slice(desde).map((f) => f[col]?.texto ?? ""))) };
    }
    // cada fila, lo que pida su texto (con la letra y el ancho nuevos)
    const crecida = conAltos(tabla, caja);
    return { upd: { customData: { ...e.customData, pizarraTabla: crecida.tabla }, height: crecida.height } };
  }
  return null;
}

async function cambiar(ctx: Contexto, cambios: readonly Cambio[], imagenes?: Readonly<Record<string, ImagenDatos>>) {
  const { api } = ctx;
  // Plan 18: las fotos pedidas, preparadas antes (reducidas y con su id)
  const claves = new Set<string>();
  for (const c of cambios) {
    const clave = c.foto && typeof c.foto === "object" ? claveDeImagen(c.foto) : null;
    if (clave) claves.add(clave);
  }
  const preparadas = await prepararImagenes(api, claves, imagenes);
  const archivos = new Map<string, BinaryFileData>();
  // los datos de los iconos, cargados ANTES de tomar la escena (revisor del Plan 18):
  // así lo que espera `cambioDePieza` ya está en memoria y no se pisa lo que muevas mientras
  const iconosACambiar = cambios.filter((c) => c.icono !== undefined || c.grosor !== undefined || c.relleno !== undefined);
  if (iconosACambiar.length) {
    const vivos = api.getSceneElements();
    const pesos = new Set<string>();
    for (const c of iconosACambiar) {
      const i = pizarraIconoDe(vivos.find((e) => e.id === c.id));
      if (!i) continue;
      pesos.add(typeof c.grosor === "string" ? (GROSORES_ICONO[c.grosor] ?? "regular") : ["fill", "duotone"].includes(i.peso) ? "regular" : i.peso);
    }
    if (pesos.size) await Promise.all([cargarIndice(), cargarDuotono(), ...[...pesos].map(cargarGrosor)]).catch(() => undefined);
  }
  if (claves.size || iconosACambiar.length) await esperarLibre(api);
  const escena = api.getSceneElementsIncludingDeleted();
  const mapa = new Map(escena.filter((e) => !e.isDeleted).map((e) => [e.id, e] as const));
  const copias = new Map<string, ExcalidrawElement>();
  /** Textos nuevos que van justo detrás de su forma (al rehacer el texto de dentro). */
  const detras = new Map<string, ExcalidrawElement>();
  const avisos: string[] = [];
  const get = (id: string) => copias.get(id) ?? mapa.get(id);
  const movidas = new Set<string>();
  let hechas = 0;

  for (const c of cambios) {
    const e = get(c.id);
    if (!e) {
      avisos.push(`no encuentro «${c.id}»`);
      continue;
    }
    if (e.locked) {
      avisos.push(`«${c.id}» está bloqueada: no se cambia`);
      continue;
    }
    hechas++;
    const upd: Record<string, unknown> = {};
    // AU-20 (auditoría 3): la x y la y son las de la ESQUINA de su caja (la que
    // da `pizarra_leer`); en las formas de dibujo, `e.x` es su primer punto, y
    // un triángulo pedido en 4100 quedaba en 4030
    const esquina = cajaDeElemento(e);
    const dx = c.x !== undefined ? c.x - esquina.x : 0;
    const dy = c.y !== undefined ? c.y - esquina.y : 0;
    if (dx || dy) {
      upd.x = e.x + dx;
      upd.y = e.y + dy;
      movidas.add(e.id);
      // AU-17 (auditoría 3): un grupo se mueve CON lo que tiene dentro (antes
      // solo el marco: lo de dentro se quedaba atrás y dejaba de verse). Desde
      // los grupos dentro de grupos, a CUALQUIER profundidad
      if (esGrupo(e)) {
        const dentro = new Set(pizarraDescendientesGrupo(e.id, escena.filter((x) => !x.isDeleted)));
        for (const hijo of escena) {
          if (hijo.isDeleted || !dentro.has(hijo.id) || copias.has(hijo.id)) continue;
          copias.set(hijo.id, newElementWith(hijo, { x: hijo.x + dx, y: hijo.y + dy }));
          movidas.add(hijo.id);
        }
      }
    }
    const redimensionar = (c.ancho !== undefined || c.alto !== undefined) && e.type !== "arrow" && e.type !== "text";
    if (redimensionar) {
      const ancho = c.ancho ?? e.width;
      const alto = c.alto ?? e.height;
      const forma = (e.customData as { pizarraForma?: string } | undefined)?.pizarraForma;
      if (e.type === "line" && forma) {
        // una forma de dibujo: su contorno, otra vez, en la caja nueva
        const x0 = esquina.x + dx;
        const y0 = esquina.y + dy;
        const puntos = contornoForma(forma as IdFormaDibujo, x0, y0, ancho, alto);
        Object.assign(upd, { x: puntos[0][0], y: puntos[0][1], points: puntos.map(([px, py]) => [px - puntos[0][0], py - puntos[0][1]]), width: ancho, height: alto });
      } else Object.assign(upd, { width: ancho, height: alto });
      movidas.add(e.id);
    }
    const pz = pizarraPiezaDe(e);
    if (c.relleno && pz === "grafico") avisos.push(`«${c.id}»: un gráfico no lleva relleno (sus colores, en «colores»)`);
    else if (c.relleno) upd.backgroundColor = c.relleno === "ninguno" ? "transparent" : c.relleno.toLowerCase();
    // en una tabla, «borde» es el color de sus rayas (lo pone `cambioDePieza`); su `strokeColor` es la letra.
    // En un icono o un gráfico, su tinta: con «ninguno» desaparecería (sus líneas, sus textos)
    if (c.borde && (pz === "icono" || pz === "grafico")) avisos.push(`«${c.id}»: ${pz === "icono" ? "un icono" : "un gráfico"} no lleva borde (su color, en «color»)`);
    else if (c.borde && pz !== "tabla") upd.strokeColor = c.borde === "ninguno" ? "transparent" : c.borde.toLowerCase();
    // el grosor en número: el de una forma o una flecha (en un icono, «fino»… lo pone `cambioDePieza`)
    if (typeof c.grosor === "number") {
      if (pz) avisos.push(`«${c.id}»: el grosor en número es para formas y flechas`);
      else if (e.type !== "text" && !esGrupo(e)) upd.strokeWidth = c.grosor;
    } else if (c.grosor && pz !== "icono") avisos.push(`«${c.id}»: «${c.grosor}» es un grosor de icono (en formas y flechas, un número)`);
    if (c.color) {
      // Plan 17: una «nota» es una forma sin borde: su color es el de dentro
      if (e.strokeColor === "transparent" && formaDe(e) && Object.values(COLORES_NOTA_MCP).includes(c.color.toLowerCase())) {
        upd.backgroundColor = c.color.toLowerCase();
      } else if (e.type !== "text") upd.strokeColor = c.color.toLowerCase();
    }
    if (c.nombre) {
      if (esGrupo(e)) upd.name = c.nombre;
      else avisos.push(`«${c.id}»: «nombre» solo vale en grupos`);
    }
    // Plan 18: los datos de un icono, un gráfico o una tabla (y sus letras)
    if (pz) {
      const hecho = await cambioDePieza(e, c, { width: (upd.width as number | undefined) ?? e.width, height: (upd.height as number | undefined) ?? e.height });
      if (hecho && "aviso" in hecho) avisos.push(hecho.aviso);
      else if (hecho) {
        Object.assign(upd, hecho.upd);
        if (hecho.upd.height !== undefined || hecho.upd.width !== undefined) movidas.add(e.id);
      }
      if (c.foto) avisos.push(`«${c.id}»: ${pz === "icono" ? "un icono" : pz === "grafico" ? "un gráfico" : "una tabla"} no lleva foto`);
      if (c.texto || pideFormatoDeTodo(c) || c.colorTexto) avisos.push(`«${c.id}» es ${pz === "icono" ? "un icono" : pz === "grafico" ? "un gráfico" : "una tabla"}: no lleva texto (sus textos, en «datos» o «filas»)`);
      copias.set(e.id, newElementWith(e, upd as never) as ExcalidrawElement);
      continue;
    }
    let cambiada = newElementWith(e, upd as never) as ExcalidrawElement;
    // un color de relleno quita la foto, como en la barra de la forma («Relleno»: vendor
    // actionPizarraFormas.ts); sin esto, la foto o el hueco seguían encima del color
    if (c.relleno && !c.foto && pizarraFotoDe(e)) cambiada = sinFoto(cambiada, (upd.backgroundColor as string) ?? "transparent");
    // Plan 18: la foto de una forma (el hueco, una foto o quitarla)
    if (c.foto) {
      if (!api.pizarraAdmiteFoto(e)) avisos.push(`«${c.id}» no admite foto (solo las formas)`);
      else if (c.foto === "hueco") cambiada = conFoto(cambiada, null);
      else if (c.foto === "ninguna") {
        // sin foto que quitar, nada (antes le borraba el relleno que tuviera)
        if (pizarraFotoDe(e)) cambiada = sinFoto(cambiada, c.relleno && c.relleno !== "ninguno" ? c.relleno.toLowerCase() : "transparent");
      }
      else {
        const f = preparadas.get(claveDeImagen(c.foto) ?? "");
        if (f && "lista" in f) {
          archivos.set(f.lista.fileId, f.archivo);
          cambiada = conFoto(cambiada, f.lista.fileId);
        } else avisos.push(`«${c.id}»: la foto no se pudo poner (${f && "error" in f ? f.error : "no llegó"})`);
      }
    }

    const deTexto = {
      texto: c.texto,
      colorTexto: e.type === "text" ? (c.color ?? c.colorTexto) : c.colorTexto,
      tamano: c.tamano,
      letra: c.letra,
    };
    // negrita, cursiva… a TODO el texto (el nuevo o el que ya tiene)
    const formato = pideFormatoDeTodo(c);
    const cambiaTexto = !!(deTexto.texto || deTexto.colorTexto || deTexto.tamano || deTexto.letra || formato);
    // AU-19 (auditoría 3): sin texto nuevo, el formato va ENCIMA del que ya
    // tiene (con sus tamaños por palabra); con texto nuevo, como siempre
    const conFormato = (actual: ExcalidrawTextElement) =>
      !formato ? deTexto : c.texto ? { ...deTexto, texto: conFormatoDeTodo(c.texto, c) } : { ...deTexto, rico: formatoSobreRico(actual, c) };

    if (e.type === "text" && !(e as ExcalidrawTextElement).containerId) {
      // un texto suelto: medido otra vez
      if (cambiaTexto) cambiada = rehacerTextoSuelto(cambiada as ExcalidrawTextElement, conFormato(e as ExcalidrawTextElement));
      copias.set(e.id, cambiada);
      continue;
    }

    const idTexto = e.boundElements?.find((b) => b.type === "text")?.id;
    const t = idTexto ? get(idTexto) : undefined;
    if (t && t.type === "text" && (cambiaTexto || redimensionar)) {
      // el texto de dentro, rehecho como al crearla (medido, partido y centrado; la forma crece si no cabe)
      const [forma, nuevo, viejo] = rehacerTextoDentro(cambiada, t as ExcalidrawTextElement, conFormato(t as ExcalidrawTextElement));
      copias.set(e.id, forma);
      copias.set(t.id, viejo);
      detras.set(e.id, nuevo);
      continue;
    }
    if (cambiaTexto && e.type !== "text") avisos.push(`«${c.id}» no tiene texto dentro: para añadirlo, bórrala y créala con «texto»`);
    copias.set(e.id, cambiada);
    // el texto de dentro, movido con ella
    if (t && t.type === "text" && (dx || dy)) copias.set(t.id, newElementWith(t, { x: t.x + dx, y: t.y + dy }));
  }

  // las flechas enganchadas a lo que se movió o cambió de tamaño (también al crecer por su texto)
  for (const id of detras.keys()) movidas.add(id);
  const codos: {
    flecha: ExcalidrawArrowElement;
    desde: string;
    hasta: string;
    texto?: { texto: string; fontSize: number; fontFamily: FontFamilyValues; strokeColor: string; richText: RichText | null };
  }[] = [];
  for (const f of escena) {
    if (f.isDeleted || f.type !== "arrow") continue;
    const flecha = (copias.get(f.id) ?? f) as ExcalidrawArrowElement;
    const ia = flecha.startBinding?.elementId;
    const ib = flecha.endBinding?.elementId;
    if (!(ia && movidas.has(ia)) && !(ib && movidas.has(ib))) continue;
    if (flecha.elbowed) {
      // en codo: se quita y se vuelve a hacer con `pizarraConectar` (la de los «+»),
      // con su texto (Plan 17) y rodeando lo que haya en medio si hace falta
      if (ia && ib) {
        const suTexto = flecha.boundElements?.find((b) => b.type === "text");
        const t = suTexto ? get(suTexto.id) : undefined;
        const tt = t && t.type === "text" ? (t as ExcalidrawTextElement) : undefined;
        codos.push({
          flecha,
          desde: ia,
          hasta: ib,
          // con su formato: letra, tamaño, color y lo de cada palabra
          texto: tt
            ? { texto: tt.originalText, fontSize: tt.fontSize, fontFamily: tt.fontFamily, strokeColor: tt.strokeColor, richText: tt.richText ?? null }
            : undefined,
        });
        copias.set(flecha.id, newElementWith(flecha, { isDeleted: true }));
        if (t) copias.set(t.id, newElementWith(t, { isDeleted: true }));
      } else avisos.push(`la flecha en codo «${flecha.id}» no se recoloca sola: bórrala y créala de nuevo`);
      continue;
    }
    const A = ia ? get(ia) : undefined;
    const B = ib ? get(ib) : undefined;
    const n = flecha.points.length;
    const pa: Punto = [flecha.x + flecha.points[0][0], flecha.y + flecha.points[0][1]];
    const pb: Punto = [flecha.x + flecha.points[n - 1][0], flecha.y + flecha.points[n - 1][1]];
    const ca = A ? centro(cajaDeElemento(A)) : pa;
    const cb = B ? centro(cajaDeElemento(B)) : pb;
    const a = A ? puntoDeBorde(siluetaDe(A), cb, 6) : pa;
    const b = B ? puntoDeBorde(siluetaDe(B), ca, 6) : pb;
    const puntos: Punto[] =
      n === 3 ? [[0, 0], [(b[0] - a[0]) / 2 - (b[1] - a[1]) * 0.15, (b[1] - a[1]) / 2 + (b[0] - a[0]) * 0.15], [b[0] - a[0], b[1] - a[1]]] : [[0, 0], [b[0] - a[0], b[1] - a[1]]];
    copias.set(flecha.id, newElementWith(flecha, { x: a[0], y: a[1], points: puntos as never, width: Math.abs(b[0] - a[0]), height: Math.abs(b[1] - a[1]) }));
  }

  if (!copias.size) return { cambiadas: 0, avisos };
  const final: ExcalidrawElement[] = [];
  for (const e of escena) {
    final.push(copias.get(e.id) ?? e);
    const extra = detras.get(e.id);
    if (extra) final.push(extra);
  }
  // un grupo crece si lo de dentro se sale (como al soltar algo a mano), en el
  // MISMO paso de deshacer (components/grupos/meter.ts)
  api.pizarraReemplazarConHistorial(conGruposCrecidos(final, [...movidas, ...detras.keys()]));
  // Plan 18: los archivos de las fotos nuevas (los sube el guardado de siempre)
  if (archivos.size) api.addFiles([...archivos.values()]);
  const rehechas: Record<string, string> = {};
  for (const c of codos) {
    const ahora = api.getSceneElements();
    const A = ahora.find((e) => e.id === c.desde);
    const B = ahora.find((e) => e.id === c.hasta);
    const nueva = conectarEnCodo(
      api,
      c.desde,
      c.hasta,
      {
        strokeColor: c.flecha.strokeColor,
        strokeWidth: c.flecha.strokeWidth,
        strokeStyle: c.flecha.strokeStyle,
        startArrowhead: c.flecha.startArrowhead,
        endArrowhead: c.flecha.endArrowhead,
      },
      { rodeo: A && B ? rodeoEntrePiezas(ahora, A, B) : undefined, texto: c.texto },
    );
    if (nueva) rehechas[c.flecha.id] = nueva;
    else avisos.push(`la flecha en codo «${c.flecha.id}» no se pudo rehacer`);
  }
  return { cambiadas: hechas, avisos, ...(Object.keys(rehechas).length ? { flechasRehechas: rehechas } : {}) };
}

// ── Borrar ───────────────────────────────────────────────────────────────────

function borrar(ctx: Contexto, ids: readonly string[]) {
  const vivos = new Map(ctx.api.getSceneElements().map((e) => [e.id, e] as const));
  // AU-52 (auditoría 3): lo bloqueado no se borra (cambiarlo ya no dejaba)
  const validos = ids.filter((id) => vivos.has(id) && !vivos.get(id)!.locked);
  const avisos = ids.map((id) =>
    !vivos.has(id) ? `no encuentro «${id}»` : vivos.get(id)!.locked ? `«${id}» está bloqueada: no se borra` : null,
  ).filter((a): a is string => !!a);
  if (validos.length) ctx.api.pizarraEjecutarAccion("deleteSelectedElements", undefined, validos);
  return { borradas: validos.length, avisos };
}

// ── Mermaid ──────────────────────────────────────────────────────────────────

/**
 * Hace sitio a una caja del diagrama que crece `extra` a lo ancho (por su
 * centro) SIN pisar a nadie: lo que está entero a su derecha se aparta la mitad
 * a la derecha y lo de su izquierda, la mitad a la izquierda; también cada punto
 * de las flechas, así que la que llegaba a un lado de la caja llega al lado
 * nuevo. Lo de su columna (encima y debajo), quieto. Los huecos del diagrama
 * no cambian.
 */
function abrirHueco(lista: readonly ExcalidrawElement[], caja: ExcalidrawElement, extra: number): ExcalidrawElement[] {
  const izquierda = caja.x;
  const derecha = caja.x + caja.width;
  const mitad = extra / 2;
  const cuanto = (x0: number, x1: number) => (x0 >= derecha - 0.5 ? mitad : x1 <= izquierda + 0.5 ? -mitad : 0);
  return lista.map((e) => {
    if (e.id === caja.id) return newElementWith(e, { x: e.x - mitad, width: e.width + extra });
    if (e.type === "arrow" || e.type === "line") {
      const linea = e as ExcalidrawArrowElement;
      // Plan 17: la punta enganchada a la caja que se ensancha, estirada con ella
      // desde su centro (así sigue en su borde, también en un rombo o un óvalo)
      const centroX = (izquierda + derecha) / 2;
      const escala = caja.width > 0 ? (caja.width + extra) / caja.width : 1;
      const ultimo = linea.points.length - 1;
      const enganchada = (i: number) =>
        (i === 0 && linea.startBinding?.elementId === caja.id) || (i === ultimo && linea.endBinding?.elementId === caja.id);
      const puntos: Punto[] = linea.points.map(([px, py], i) => {
        const x = linea.x + px;
        if (enganchada(i)) return [centroX + (x - centroX) * escala, linea.y + py];
        return [x + cuanto(x, x), linea.y + py];
      });
      const [x0, y0] = puntos[0];
      const envolvente = cajaDePuntos(puntos);
      return newElementWith(linea, {
        x: x0,
        y: y0,
        points: puntos.map(([px, py]) => [px - x0, py - y0]) as never,
        width: envolvente.ancho,
        height: envolvente.alto,
      });
    }
    const dx = cuanto(e.x, e.x + e.width);
    return dx ? newElementWith(e, { x: e.x + dx }) : e;
  });
}

/**
 * Que ninguna palabra se parta dentro de una caja del diagrama (medido el
 * 2026-09-29: el rombo «MCP» salió «MC / P»). mermaid-to-excalidraw coloca con
 * SUS medidas: otra letra, y un rombo que deja cruzar el texto por el medio,
 * cuando Excalidraw lo quiere en el rectángulo de dentro (la mitad). La caja
 * que no deja caber su palabra más ancha crece a lo ancho y el resto se aparta
 * (`abrirHueco`): la letra, la MISMA en todo el diagrama.
 */
function sinPartirPalabras(elementos: readonly ExcalidrawElement[]) {
  let lista: ExcalidrawElement[] = [...elementos];
  const crecidas = new Set<string>();
  const avisos: string[] = [];
  for (const e of elementos) {
    if (e.type !== "text" || !e.containerId) continue;
    const t = e as ExcalidrawTextElement;
    const c = lista.find((x) => x.id === t.containerId);
    if (!c || c.type === "arrow" || c.type === "line") continue;
    const caja = cajaSinPartir(c.type, cajaDeElemento(c), t.originalText, t.richText ?? null, t.fontSize, t.fontFamily);
    if (!caja) {
      avisos.push(`«${t.originalText}»: una palabra es tan larga que no cabe ni ensanchando la caja: se parte`);
      continue;
    }
    if (caja.ancho <= c.width) continue;
    lista = abrirHueco(lista, c, caja.ancho - c.width);
    crecidas.add(c.id);
    avisos.push(
      `«${t.originalText}»: la caja, de ${Math.round(c.width)} a ${Math.round(caja.ancho)} de ancho para no partir una palabra (lo de los lados se ha apartado)`,
    );
  }
  return { elementos: lista, crecidas, avisos };
}

/**
 * Lo mismo que pegar Mermaid (el colocador de `mermaid-to-excalidraw`, Golden
 * Rule #2), pero con el estilo de la Pizarra: trazo recto y la letra elegida;
 * con su esquina arriba a la izquierda en x, y (o en el centro de lo que se ve).
 */
async function mermaid(ctx: Contexto, codigo: string, x?: number, y?: number, letra?: string, tanda?: string) {
  const { api } = ctx;
  const repetida = yaPuesta(ctx, tanda);
  if (repetida) return { piezas: repetida.piezas.length, ids: repetida.piezas.map((p) => p.id), avisos: repetida.avisos };
  const m = (await import("@excalidraw/mermaid-to-excalidraw")) as unknown as {
    parseMermaidToExcalidraw: (d: string) => Promise<{ elements: unknown[]; files?: Record<string, unknown> }>;
  };
  let hechos: ExcalidrawElement[];
  const avisosImagen: string[] = [];
  try {
    const { elements, files } = await m.parseMermaidToExcalidraw(codigo);
    // Plan 17: con la letra que pide el diagrama (al crearlas, la letra de una
    // forma baja si no cabe; en un diagrama, crece la caja)
    hechos = pizarraCrecerConSuTexto([...convertToExcalidrawElements(elements as never, { regenerateIds: true })]);
    // AU-21 (auditoría 3): los tipos que mermaid-to-excalidraw no sabe hacer
    // pieza a pieza (una tarta, un gantt…) salen como UNA IMAGEN: con su archivo
    // (antes se tiraba y la imagen salía rota)
    const archivos = Object.values(files ?? {}) as Parameters<typeof api.addFiles>[0];
    if (archivos.length) {
      api.addFiles(archivos);
      avisosImagen.push("este tipo de diagrama sale como UNA imagen (no se puede cambiar pieza a pieza): si hace falta editarlo, mejor con formas y flechas");
    }
  } catch (error) {
    throw new ErrorMcp(`el Mermaid no se entiende: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!hechos.length) throw new ErrorMcp("el Mermaid no dio ninguna pieza");
  const minX = Math.min(...hechos.map((e) => e.x));
  const minY = Math.min(...hechos.map((e) => e.y));
  const s = api.getAppState();
  const destino: Punto =
    x !== undefined && y !== undefined
      ? [x, y]
      : [-s.scrollX + s.width / s.zoom.value / 2 - 200, -s.scrollY + s.height / s.zoom.value / 2 - 150];
  // la pedida o la de lo nuevo (la del estilo; sin estilo, Noto Sans: 2026-11-10, antes Inter)
  const familia = letra ? LETRAS[letra] : letraDeLoNuevo(estiloElegido());
  const estilados = hechos.map((e) =>
    newElementWith(e, {
      x: e.x - minX + destino[0],
      y: e.y - minY + destino[1],
      roughness: 0,
      // con la letra nueva; el de una caja o una flecha, SIN partir (lo parte otra vez `restoreElements`, a su ancho)
      ...(e.type === "text" ? { fontFamily: familia, ...(e.containerId ? { text: e.originalText } : {}) } : {}),
      ...(e.strokeColor === "#000000" || e.strokeColor === "#1e1e1e" ? { strokeColor: "#1b1b1f" } : {}),
    } as never),
  );
  // la letra nueva mide distinto: ninguna palabra partida, y los textos, medidos otra vez con su forma
  const { elementos: sinPartir, crecidas, avisos } = sinPartirPalabras(estilados);
  // Plan 17: en un diagrama, las cajas CRECEN para que todo lleve la misma letra
  // (en una forma suelta, la letra baja: vendor pizarraAjuste.ts)
  const crecidos = pizarraCrecerConSuTexto(sinPartir);
  const porId = new Map(crecidos.map((e) => [e.id, e] as const));
  const medidos = restoreElements(crecidos, null, { refreshDimensions: true, repairBindings: true }).map((e) => {
    // el texto de una caja, en su centro (con su letra y su ancho nuevos)
    const c = e.type === "text" && e.containerId ? porId.get(e.containerId) : undefined;
    const centrado = c && c.type !== "arrow" && e.type === "text" && e.textAlign === "center" && e.verticalAlign === "middle";
    return centrado ? newElementWith(e, { x: c.x + (c.width - e.width) / 2, y: c.y + (c.height - e.height) / 2 }) : e;
  });
  const marcados = tanda
    ? medidos.map((e) => (e.type === "text" && (e as ExcalidrawTextElement).containerId ? e : conMarca(e, { tanda })))
    : medidos;
  api.pizarraReemplazarConHistorial([...api.getSceneElementsIncludingDeleted(), ...marcados]);
  avisos.push(...avisosImagen);
  // una caja que creció puede pisar a su vecina: se avisa, para moverla
  const nombre = (id: string) => {
    const t = medidos.find((e) => e.type === "text" && e.containerId === id) as ExcalidrawTextElement | undefined;
    return t?.originalText ?? id;
  };
  const formas = medidos.filter((e) => e.type !== "text" && e.type !== "arrow" && e.type !== "line");
  for (const [a, b] of pisadas(formas.map((e) => ({ id: e.id, caja: cajaDeElemento(e) })))) {
    if (crecidas.has(a) || crecidas.has(b)) avisos.push(`«${nombre(a)}» y «${nombre(b)}» se pisan`);
  }
  const cajas = medidos.filter((e) => !(e.type === "text" && e.containerId)).map(cajaDeElemento);
  const x0 = Math.min(...cajas.map((c) => c.x));
  const y0 = Math.min(...cajas.map((c) => c.y));
  const x1 = Math.max(...cajas.map((c) => c.x + c.ancho));
  const y1 = Math.max(...cajas.map((c) => c.y + c.alto));
  return {
    piezas: medidos.length,
    ids: medidos.filter((e) => !(e.type === "text" && e.containerId)).map((e) => e.id),
    caja: redondear({ x: x0, y: y0, ancho: x1 - x0, alto: y1 - y0 }),
    avisos,
  };
}

// ── Ver ──────────────────────────────────────────────────────────────────────

async function ver(ctx: Contexto, ancho = 1400, pagina?: string) {
  const { api } = ctx;
  const dibujo = await dibujoDePagina(ctx, pagina);
  const elementos = dibujo.elementos;
  if (!elementos.length) return { vacia: true };
  const s = api.getAppState();
  const blob = await exportToBlob({
    elements: elementos,
    appState: { ...s, exportBackground: true, exportWithDarkMode: false, viewBackgroundColor: dibujo.fondo },
    files: api.getFiles(),
    mimeType: "image/png",
    maxWidthOrHeight: ancho,
    exportPadding: 24,
  });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binario = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { png: btoa(binario), bytes: bytes.length };
}

// ── La entrada ───────────────────────────────────────────────────────────────

/**
 * Plan 17: las letras de lo que se va a poner, YA CARGADAS antes de medir. Con
 * la pestaña recién abierta (el MCP la abre y dibuja al momento) se medía con
 * otra letra más estrecha: las cajas salían justas y, al volver a abrir la
 * pizarra (ya con la buena), su letra bajaba (medido: un rombo de 20 a 18). Como
 * mucho 3 s: si no llega, se sigue como antes.
 */
async function letrasListas(orden: Orden) {
  // Noto Sans: la de fábrica (2026-11-10); Inter: la de las tablas y gráficos de antes
  const nombres = new Set<string>(["Noto Sans", "Inter"]);
  // Plan 20: las del estilo de la pizarra (lo que no pide letra sale con ellas)
  const delEstilo = estiloElegido().letras;
  if (delEstilo) Object.values(delEstilo).forEach((l) => nombres.add(l));
  const mirar = (x: unknown) => {
    if (x && typeof x === "object" && typeof (x as { letra?: unknown }).letra === "string") nombres.add((x as { letra: string }).letra);
  };
  if (orden.tipo === "anadir") {
    orden.piezas.forEach(mirar);
    // Plan 19: las letras del estilo de cada bloque
    for (const b of orden.piezas as { tipo?: unknown; estilo?: unknown }[]) {
      if (b && b.tipo === "bloque") Object.values(estiloDe(typeof b.estilo === "string" ? b.estilo : "pizarra").letras).forEach((l) => nombres.add(l));
    }
  }
  if (orden.tipo === "plantilla") Object.values(estiloDe(orden.estilo ?? "nico").letras).forEach((l) => nombres.add(l));
  if (orden.tipo === "cambiar") orden.cambios.forEach(mirar);
  if (orden.tipo === "mermaid" && orden.letra) nombres.add(orden.letra);
  try {
    // Plan 18: también su negrita y su cursiva (medido: una casilla de tabla en
    // negrita, medida con la negrita aún sin cargar, salía una línea corta y cortada)
    const variantes = ["", "bold ", "italic ", "italic bold "];
    await Promise.race([
      Promise.all([...nombres].flatMap((n) => variantes.map((v) => document.fonts.load(`${v}20px "${n}"`)))),
      esperarMs(3000),
    ]);
  } catch {
    // sin la API de letras: se mide con lo que haya
  }
}

export async function ejecutar(ctx: Contexto, orden: Orden): Promise<unknown> {
  const { api } = ctx;
  switch (orden.tipo) {
    case "estado": {
      const p = ctx.paginas();
      return { pagina: p.actual, paginas: p.lista.length, guardado: p.estado, bloqueada: p.bloqueada, visible: document.visibilityState === "visible" };
    }
    case "leer":
      // sin ir a esa página (AU-53)
      return leer(ctx, orden.pagina);
    case "crearPagina": {
      comprobarEscribible(ctx);
      await esperarLibre(api);
      const antes = new Set(ctx.paginas().lista.map((x) => x.id));
      await ctx.paginas().crear();
      let nueva: string | undefined;
      for (let i = 0; i < 60 && !nueva; i++) {
        nueva = ctx.paginas().lista.find((x) => !antes.has(x.id))?.id;
        if (!nueva) await esperarMs(50);
      }
      if (!nueva) throw new ErrorMcp("no se pudo crear la página (¿sin conexión?)");
      if (orden.titulo) await ctx.paginas().renombrar(nueva, orden.titulo);
      for (let i = 0; i < 40 && ctx.paginas().actual !== nueva; i++) await esperarMs(50);
      return { pagina: nueva, numero: ctx.paginas().lista.findIndex((x) => x.id === nueva) + 1 };
    }
    case "anadir":
    case "cambiar":
    case "borrar":
    case "mermaid":
    case "plantilla": {
      await irAPagina(ctx, orden.pagina);
      comprobarEscribible(ctx);
      await esperarLibre(api);
      await comprobarAlDia(ctx);
      await letrasListas(orden);
      const r =
        orden.tipo === "anadir"
          ? await anadir(ctx, orden.piezas, orden.tanda, orden.imagenes)
          : orden.tipo === "cambiar"
            ? await cambiar(ctx, orden.cambios, orden.imagenes)
            : orden.tipo === "borrar"
              ? borrar(ctx, orden.ids)
              : orden.tipo === "plantilla"
                ? await plantilla(ctx, orden)
                : await mermaid(ctx, orden.mermaid, orden.x, orden.y, orden.letra, orden.tanda);
      const guardado = await guardar(ctx);
      return { ...r, pagina: ctx.paginas().actual, guardado };
    }
    case "ver":
      // sin ir a esa página (AU-53)
      return ver(ctx, orden.ancho, orden.pagina);
    case "encajar":
      await irAPagina(ctx, orden.pagina);
      api.pizarraEncajarTodo();
      return { ok: true };
    case "estilo": {
      // Plan 20: lo mismo que «Estilo» del menú ☰ (colores y letras), en TODAS las páginas
      if (ctx.paginas().estado === "papelera") throw new ErrorMcp("la pizarra está en la papelera");
      await esperarLibre(api);
      await comprobarAlDia(ctx);
      const nuevo = await resolverEstilo(orden.estilo);
      if (!nuevo) throw new ErrorMcp(`no hay ningún estilo «${orden.estilo}» (mira \`plantillas_ver\`)`);
      const hecho = await aplicarEstilo(api, ctx.paginas().cambiarTodas, nuevo);
      if (hecho === "no") throw new ErrorMcp("no se pudo poner el estilo (inténtalo otra vez)");
      const avisos: string[] = [];
      if (hecho === "igual") avisos.push(`la pizarra ya tenía el estilo «${nuevo.nombre}»`);
      const bloqueadas = ctx.paginas().lista.filter((x) => x.bloqueada).length;
      if (bloqueadas && hecho === "hecho") {
        avisos.push(bloqueadas === 1 ? "una página está bloqueada: esa no cambia" : `${bloqueadas} páginas están bloqueadas: esas no cambian`);
      }
      const guardado = hecho === "hecho" ? await guardar(ctx) : ctx.paginas().estado;
      return { estilo: nuevo.nombre, letras: nuevo.letras ?? null, paginas: ctx.paginas().lista.length, avisos, guardado };
    }
    case "tema": {
      // Plan 18: lo mismo que «Tema de colores» del menú ☰, en TODAS las páginas
      if (ctx.paginas().estado === "papelera") throw new ErrorMcp("la pizarra está en la papelera");
      await esperarLibre(api);
      // con una copia vieja de la página, su guardado chocaría y el tema quedaría a medias
      await comprobarAlDia(ctx);
      const t = orden.tema;
      const nuevo = typeof t === "string" ? TEMA_POR_ID.get(t) : temaPropio(colorLargo(t.fondo), colorLargo(t.tinta), t.colores.map(colorLargo));
      if (!nuevo) throw new ErrorMcp("ese tema no vale");
      const hecho = await aplicarTema(api, ctx.paginas().cambiarTodas, nuevo);
      if (hecho === "no") throw new ErrorMcp("no se pudo poner el tema (inténtalo otra vez)");
      const avisos: string[] = [];
      if (hecho === "igual") avisos.push(`la pizarra ya tenía el tema «${nuevo.nombre}»`);
      const bloqueadas = ctx.paginas().lista.filter((x) => x.bloqueada).length;
      if (bloqueadas && hecho === "hecho") {
        avisos.push(bloqueadas === 1 ? "una página está bloqueada: esa no cambia" : `${bloqueadas} páginas están bloqueadas: esas no cambian`);
      }
      // se espera a que se guarden TODAS las páginas (`salir` vacía la cola entera)
      const guardado = hecho === "hecho" ? await guardar(ctx) : ctx.paginas().estado;
      return { tema: nuevo.nombre, paginas: ctx.paginas().lista.length, avisos, guardado };
    }
  }
}
