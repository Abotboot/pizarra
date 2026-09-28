"use client";

import { getCommonBounds } from "@excalidraw/excalidraw";
import type {
  ExcalidrawArrowElement,
  ExcalidrawElement,
  ExcalidrawLinearElement,
  ExcalidrawTextElement,
} from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  IconAlignCenter,
  IconAlignLeft,
  IconAlignRight,
  IconArrowBarToDown,
  IconArrowBarToUp,
  IconArrowsLeftRight,
  IconBold,
  IconBrush,
  IconChevronDown,
  IconClipboard,
  IconCopy,
  IconDots,
  IconFolderOff,
  IconItalic,
  IconLayoutNavbarCollapse,
  IconLayoutNavbarExpand,
  IconLayoutAlignBottom,
  IconLayoutAlignMiddle,
  IconLayoutAlignTop,
  IconLetterT,
  IconLineDashed,
  IconLink,
  IconList,
  IconListNumbers,
  IconPencil,
  IconPlus,
  IconStrikethrough,
  IconTrash,
  IconUnderline,
} from "@tabler/icons-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { PUNTAS, TIPOS, type IdFlecha } from "../flechas/catalogo";
import { IconoPunta, IconoTipoFlecha } from "../flechas/IconosFlecha";
import { ListaFlechas } from "../flechas/PanelFlechas";
import { COLORES_GRUPO, esGrupo, esPlegado } from "../grupos/catalogo";
import { IconoCandadoAbierto, IconoCandadoCerrado, IconoGrupo } from "../iconosBarra";
import { COLORES_NOTA, esNota } from "../notas/catalogo";
import { FORMA_POR_ID, formaDe, type IdForma } from "./catalogo";
import { Colores, FilaMuestras, useColoresUsados } from "./Colores";
import { cajaAlCambiar, cajaDe, conEsquinasDe, construirForma, estiloDe } from "./construirForma";
import { CuadriculaFormas } from "./CuadriculaFormas";
import { colocarLetrero, girar, type Caja, type Lado, type Punto } from "./geometriaUnir";
import { claveGestoUnir, getGestoUnir, setGestoUnir, suscribirGestoUnir } from "./gestoUnir";
import { IconoForma } from "./IconoForma";
import { OpcionesLetra, TAMANOS } from "./ListasTexto";
import { useNombreAlPasar } from "./NombreAlPasar";
import { clicEnMas } from "./UnirFormas";
import { CapaUnir, Silueta } from "./VistaUnir";

/**
 * La barra ENCIMA de una forma seleccionada (Plan 6, como Miro; maqueta
 * aprobada: opción 2 A). Sustituye, solo para las formas, al panel de la
 * izquierda de Excalidraw (se esconde con CSS, como con el estuche).
 *
 * - Sale con una o varias formas seleccionadas (las 12 de la cuadrícula, con
 *   su texto) y también mientras se escribe dentro, para dar formato a las
 *   palabras elegidas. Con una mezcla (forma + texto…), sale el panel de
 *   Excalidraw, como siempre.
 * - Con TEXTOS SUELTOS (botón «Texto», 2026-09-28, maqueta 2 A), la misma barra
 *   sin lo de la forma: Letra, Tamaño, Formato, Alinear (sin «Vertical», que en
 *   un texto suelto no hace nada), Insertar enlace, Color del texto, candado y
 *   «⋯»; sin «+».
 *   También escribiendo (y con el candado de la herramienta puesto).
 * - Cada botón abre su ventanita (una a la vez; Escape o un clic fuera la
 *   cierran) y lanza la acción de Excalidraw que toca, con toda su lógica
 *   (`pizarraEjecutarAccion`, de nuestra copia): deshacer, texto de dentro,
 *   flechas. El color del borde y el del texto van por separado, y la opacidad
 *   del relleno solo aclara el relleno (con `#rrggbbaa`).
 * - Los 4 «+» de los lados (Plan 7, en las 12 formas): un clic crea otra forma
 *   igual unida con una flecha (`pizarraCrearNodoEnlazado`) y arrastrarlos la
 *   une con otra (`UnirFormas`). Al pasar por uno, la forma nueva en gris
 *   donde saldrá y un letrero. El asa de girar está DEBAJO (vendor), por debajo
 *   del «+» de abajo, como en Canva.
 * - `pizarra-mantener-edicion`: tocar la barra mientras se escribe no termina
 *   de escribir (vendor: textWysiwyg).
 * - Con algo BLOQUEADO elegido (cualquier cosa, no solo formas) sale solo el
 *   candado, para soltarlo. Lo bloqueado se elige con un clic
 *   (`useClicBloqueado`).
 * - Con NOTAS (components/notas/): el relleno son los 12 colores de las notas,
 *   y fuera «Cambiar forma», «Borde» y «Tamaño» (la letra se ajusta sola). Tras
 *   un «+» en una nota, a escribir en la nueva.
 * - El grosor y la opacidad del relleno se ven EN DIRECTO mientras se arrastra
 *   su barra, y al soltar cuentan como un solo paso de deshacer.
 * - GRUPOS (Plan 8): con dos o más cosas elegidas, un botón «Agrupar» (1 A). Si
 *   no son formas, notas ni flechas (una mezcla), sale SOLO ese botón y el
 *   panel de Excalidraw sigue a la vista (`pizarra-barra-agrupar`). Con un
 *   grupo elegido, su barra: nombre, color (los 9), plegar, desagrupar,
 *   candado y «⋯».
 */

const HUECO_ARRIBA = 48; // px: por encima del «+» de arriba (a 26 px, de 22)
const HUECO_ABAJO = 64; // px: por debajo del asa de girar (su centro, a ~48 px)
/** Girada cerca de 180°, el asa de girar queda ARRIBA: la barra sube esto más. */
const HUECO_ASA_ARRIBA = 12;
const MARGEN = 8;
const MAS = 26; // px del borde de la forma al centro de su «+»
const RADIO_MAS = 11; // la mitad de los 22 px del «+»
/** Dónde queda el centro del asa de girar, por debajo del borde (vendor: transformHandles). */
const ASA_GIRAR = 48;

/** Rellenos: primero los claros (como Miro), luego los fuertes y los grises. */
export const RELLENOS = [
  "#fff6b6",
  "#f8d3af",
  "#ffc6c6",
  "#adf0c7",
  "#c6dcff",
  "#dcd6ff",
  "#ffffff",
  "#ffdc4a",
  "#fe9f4d",
  "#ff6464",
  "#2fb86c",
  "#5b8def",
  "#8f75ff",
  "#e7e7e7",
  "#1b1b1f",
];
export const BORDES = ["#1b1b1f", "#8a8a93", "#e03131", "#f76707", "#2f9e44", "#1971c2", "#7048e8"];
export const TEXTOS = ["#1b1b1f", "#8a8a93", "#e03131", "#f76707", "#2f9e44", "#1971c2", "#7048e8", "#ffffff"];
/** Los del resaltado del panel (actionPizarraText): sin resaltar y cuatro claros. */
const RESALTADOS = ["#ffec99", "#b2f2bb", "#a5d8ff", "#ffc9c9"];
export const GROSORES = [1, 2, 4, 8];
/** Hasta dónde llega el grosor exacto del borde (Alejandro: «de 1 a 20»). */
export const GROSOR_MAXIMO = 20;
/** Como la casilla del panel de Excalidraw. */
const TAMANO_MAXIMO = 999;
const ESTILOS = [
  ["solid", "Continuo"],
  ["dashed", "Discontinuo"],
  ["dotted", "Punteado"],
] as const;

type Ventanita =
  | "forma"
  | "relleno"
  | "borde"
  | "formato"
  | "alinear"
  | "colorTexto"
  | "enlace"
  | "mas"
  // las de la barra de la flecha
  | "tipoFlecha"
  | "puntaInicio"
  | "puntaFin"
  | "color"
  | "estilo"
  // la del grupo
  | "colorGrupo";

type Info = {
  contenedor: HTMLElement;
  formas: ExcalidrawElement[];
  texto: ExcalidrawTextElement | null;
  editando: boolean;
  nativas: boolean;
  bloqueadas: boolean;
  /** Flechas o líneas (no las formas de dibujo): su barra, con tipo y puntas. */
  flechas: boolean;
  /** Todas son notas (components/notas/) / alguna lo es. */
  notas: boolean;
  algunaNota: boolean;
  /** Un GRUPO elegido (Plan 8): su barra. Y si está plegado. */
  grupo: boolean;
  plegado: boolean;
  /** Dos o más cosas elegidas: el botón «Agrupar». */
  puedeAgrupar: boolean;
  /** Una mezcla sin barra propia: solo «Agrupar», y el panel de Excalidraw a la vista. */
  soloAgrupar: boolean;
  /** Textos SUELTOS (no los de dentro de una forma): su barra, también escribiendo. */
  textos: boolean;
};

const esNativa = (e: ExcalidrawElement) => !!FORMA_POR_ID.get(formaDe(e) as IdForma)?.nativa;

/** Una flecha o una línea de verdad (las formas de dibujo también son líneas). */
const esFlecha = (e: ExcalidrawElement): e is ExcalidrawLinearElement =>
  (e.type === "arrow" || e.type === "line") && !formaDe(e);

/** Un texto suelto: no el de dentro de una forma ni el de una flecha. */
const esTextoSuelto = (e: ExcalidrawElement): e is ExcalidrawTextElement =>
  e.type === "text" && !(e as ExcalidrawTextElement).containerId;

function leerInfo(api: ExcalidrawImperativeAPI): Info | null {
  const contenedor = document.querySelector<HTMLElement>(".excalidraw");
  if (!contenedor || contenedor.classList.contains("excalidraw--mobile")) return null;
  const s = api.getAppState();
  if (
    s.zenModeEnabled ||
    s.viewModeEnabled ||
    s.newElement ||
    s.isResizing ||
    s.isRotating ||
    s.selectedElementsAreBeingDragged ||
    s.contextMenu ||
    s.editingLinearElement ||
    // arrastrando un punto de una flecha
    s.selectedLinearElement?.isDragging ||
    // con el candado de la herramienta, «Texto» sigue elegido mientras se escribe
    (s.activeTool.type !== "selection" && !(s.activeTool.type === "text" && s.editingTextElement))
  ) {
    return null;
  }
  const elementos: readonly ExcalidrawElement[] = api.getSceneElements();
  const porId = new Map<string, ExcalidrawElement>(elementos.map((e) => [e.id, e]));
  const ids = new Set(Object.keys(s.selectedElementIds).filter((id) => s.selectedElementIds[id]));
  const editando = s.editingTextElement as ExcalidrawTextElement | null;
  // escribiendo, Excalidraw deja la selección vacía: cuenta lo que se escribe (o
  // su forma). Ojo: `editingTextElement` es una foto vieja; el de verdad, `porId`
  if (editando?.containerId) ids.add(editando.containerId);
  else if (editando) ids.add(editando.id);
  const contenedorDe = (e: ExcalidrawElement) => (e.type === "text" ? (e as ExcalidrawTextElement).containerId : null);
  const elegidos = [...ids].map((id) => porId.get(id)).filter((e): e is ExcalidrawElement => !!e);
  // el texto de dentro de una forma elegida no cuenta aparte
  const formas = elegidos.filter((e) => {
    const suyo = contenedorDe(e);
    return !(suyo && ids.has(suyo));
  });
  if (!formas.length) return null;
  const base: Omit<Info, "formas"> = {
    contenedor,
    texto: null,
    editando: false,
    nativas: false,
    bloqueadas: false,
    flechas: false,
    notas: false,
    algunaNota: false,
    grupo: false,
    plegado: false,
    puedeAgrupar: false,
    soloAgrupar: false,
    textos: false,
  };
  // Algo BLOQUEADO, sea lo que sea (forma, texto, dibujo, flecha, imagen): la
  // barra enseña solo el candado. Se elige con un clic (useClicBloqueado).
  if (!editando && formas.every((e) => e.locked)) {
    return { ...base, formas, bloqueadas: true };
  }
  // Un GRUPO (Plan 8): su barra. Con más cosas a la vez, el panel de Excalidraw
  if (formas.some(esGrupo)) {
    if (formas.length !== 1 || editando) return null;
    return { ...base, formas, grupo: true, plegado: esPlegado(formas[0]) };
  }
  // «Agrupar» (1 A): con dos o más cosas elegidas y sin estar escribiendo
  const puedeAgrupar = !editando && formas.length >= 2;
  // Flechas y líneas: su barra. Escribiendo en una flecha, no: sale el panel de
  // Excalidraw, con lo del texto.
  if (formas.every(esFlecha)) {
    if (editando) return null;
    return { ...base, formas, flechas: true, puedeAgrupar };
  }
  // Textos sueltos (el botón «Texto», como Miro; maqueta 2 A): la barra de las
  // formas sin lo de la forma. Lo que se lee (letra, tamaño…), del primero
  if (formas.every(esTextoSuelto)) {
    return {
      ...base,
      formas,
      texto: formas[0] as ExcalidrawTextElement,
      editando: !!editando,
      bloqueadas: formas.every((e) => e.locked),
      textos: true,
      puedeAgrupar,
    };
  }
  if (!formas.every((e) => formaDe(e))) {
    return puedeAgrupar ? { ...base, formas, puedeAgrupar, soloAgrupar: true } : null;
  }
  if (editando && !editando.containerId) return null;
  const primera = formas[0];
  const texto =
    editando && editando.containerId === primera.id
      ? editando
      : ((elementos.find((e) => contenedorDe(e) === primera.id) as ExcalidrawTextElement | undefined) ?? null);
  return {
    ...base,
    formas,
    texto,
    editando: !!editando,
    nativas: formas.every(esNativa),
    bloqueadas: formas.every((e) => e.locked),
    notas: formas.every(esNota),
    algunaNota: formas.some(esNota),
    puedeAgrupar,
  };
}

/** Lo que tiene que cambiar para volver a pintar la barra. */
function clave(api: ExcalidrawImperativeAPI, info: Info | null) {
  if (!info) return "";
  const s = api.getAppState();
  return [
    info.formas.map((e) => `${e.id}:${e.version}`).join(","),
    info.texto ? `${info.texto.id}:${info.texto.version}` : "",
    s.scrollX,
    s.scrollY,
    s.zoom.value,
    s.width,
    s.height,
    info.editando,
    s.theme,
  ].join("|");
}

/** Lo común de todas las formas elegidas (o `null` si varía). */
const comun = <T,>(formas: readonly ExcalidrawElement[], leer: (e: ExcalidrawElement) => T): T | null => {
  const primero = leer(formas[0]);
  return formas.every((e) => leer(e) === primero) ? primero : null;
};

/** La opacidad (0-100) que lleva un color `#rrggbbaa` (100 si no lleva). */
const opacidadDe = (color: string | null) =>
  color && /^#[0-9a-f]{8}$/i.test(color) ? Math.round((parseInt(color.slice(7, 9), 16) / 255) * 100) : 100;

/** Un color con su opacidad: sin sufijo si es 100. */
export const conOpacidad = (color: string, opacidad: number) =>
  color === "transparent"
    ? color
    : opacidad >= 100
    ? color.slice(0, 7)
    : `${color.slice(0, 7)}${Math.round((opacidad / 100) * 255)
        .toString(16)
        .padStart(2, "0")}`;

const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();

export function BarraForma({ api }: { api: ExcalidrawImperativeAPI | null }) {
  const [, setVersion] = useState("");
  useEffect(() => {
    if (!api) return;
    let ultima = "";
    const mirar = () => {
      const nueva = clave(api, leerInfo(api));
      if (nueva !== ultima) {
        ultima = nueva;
        setVersion(nueva);
      }
    };
    mirar();
    return api.onChange(mirar);
  }, [api]);

  if (!api) return null;
  const info = leerInfo(api);
  if (!info) return null;
  return createPortal(<Barra api={api} info={info} />, info.contenedor);
}

function Barra({ api, info }: { api: ExcalidrawImperativeAPI; info: Info }) {
  // La ventanita abierta, de ESTA forma: al elegir otra, se cierra sola
  const [ventana, setVentana] = useState<{ de: string; cual: Ventanita } | null>(null);
  const [nombre, setNombre] = useState<{ texto: string; left: number } | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number; encima: boolean } | null>(null);
  const barra = useRef<HTMLDivElement>(null);
  const usados = useColoresUsados(api);
  const nombres = useNombreAlPasar();
  const { formas, texto, contenedor } = info;
  const primeraId = formas[0].id;
  const abierta = ventana?.de === primeraId ? ventana.cual : null;
  const setAbierta = (cual: Ventanita | null | ((antes: Ventanita | null) => Ventanita | null)) =>
    setVentana((antes) => {
      const previa = antes?.de === primeraId ? antes.cual : null;
      const nueva = typeof cual === "function" ? cual(previa) : cual;
      return nueva ? { de: primeraId, cual: nueva } : null;
    });

  // Escape o un clic fuera cierran la ventanita; Ctrl+K abre la del enlace
  useEffect(() => {
    const alTecla = (e: KeyboardEvent) => {
      if (e.key === "Escape" && abierta) {
        e.preventDefault();
        e.stopPropagation();
        setVentana(null);
        return;
      }
      // escribiendo en los «Apuntes» (Plan 10), Ctrl+K no es de la forma elegida
      const enApuntes = e.target instanceof Element && !!e.target.closest(".pizarra-apuntes");
      if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        !e.shiftKey &&
        e.key.toLowerCase() === "k" &&
        (info.nativas || info.textos) &&
        !enApuntes
      ) {
        setVentana({ de: primeraId, cual: "enlace" });
      }
    };
    const alPulsar = (e: PointerEvent) => {
      if (abierta && barra.current && !barra.current.contains(e.target as Node)) setVentana(null);
    };
    document.addEventListener("keydown", alTecla, true);
    document.addEventListener("pointerdown", alPulsar, true);
    return () => {
      document.removeEventListener("keydown", alTecla, true);
      document.removeEventListener("pointerdown", alPulsar, true);
    };
  }, [abierta, info.nativas, info.textos, primeraId]);

  // Mientras se arrastra un «+» (o está su menú), la barra no estorba
  const claveGesto = useSyncExternalStore(suscribirGestoUnir, claveGestoUnir, () => "");
  const escondida = /^(arrastrando|menu):/.test(claveGesto);

  // Dónde va: centrada encima de la selección; si no cabe, debajo; y sin
  // salirse por los lados. Se mide la barra (su alto y su ancho) y se coloca.
  const s = api.getAppState();
  const z = s.zoom.value;
  const [x1, y1, x2, y2] = getCommonBounds(formas);
  const centro = ((x1 + x2) / 2 + s.scrollX) * z;
  const arriba = (y1 + s.scrollY) * z;
  const abajo = (y2 + s.scrollY) * z;
  // una sola forma girada casi del revés: su asa de girar (debajo de ella)
  // queda arriba, y la barra sube para no taparla
  const hueco =
    HUECO_ARRIBA + (formas.length === 1 && Math.cos(formas[0].angle) < -0.7 ? HUECO_ASA_ARRIBA : 0);
  useLayoutEffect(() => {
    const colocar = () => {
      const b = barra.current;
      if (!b) return;
      const alto = b.offsetHeight;
      const ancho = b.offsetWidth;
      const encima = arriba - hueco - alto >= MARGEN;
      const top = Math.round(encima ? arriba - hueco - alto : abajo + HUECO_ABAJO);
      const maximo = contenedor.clientWidth - MARGEN - ancho;
      const izquierda = Math.min(Math.max(centro - ancho / 2, MARGEN), Math.max(MARGEN, maximo));
      const left = Math.round(izquierda + ancho / 2);
      setPos((p) => (p && p.left === left && p.top === top && p.encima === encima ? p : { left, top, encima }));
    };
    colocar();
  }, [
    centro,
    arriba,
    abajo,
    hueco,
    contenedor,
    info.nativas,
    info.bloqueadas,
    info.notas,
    info.grupo,
    info.plegado,
    info.puedeAgrupar,
    info.soloAgrupar,
    info.textos,
  ]);
  const sitio =
    pos && !escondida
      ? { left: pos.left, top: pos.top }
      : { left: pos?.left ?? centro, top: pos?.top ?? arriba, visibility: "hidden" as const };

  type NombreAccion = Parameters<typeof api.pizarraEjecutarAccion>[0];
  /** Una acción del texto: a la selección o a lo que se está escribiendo. */
  const accion = (nombreAccion: string, valor?: unknown) => {
    api.pizarraEjecutarAccion(nombreAccion as NombreAccion, valor);
  };
  /**
   * Una acción de la FORMA: a estas formas, también mientras se escribe
   * dentro (Excalidraw deja entonces la selección vacía).
   */
  const accionForma = (nombreAccion: string, valor?: unknown) => {
    api.pizarraEjecutarAccion(
      nombreAccion as NombreAccion,
      valor,
      formas.map((e) => e.id),
    );
  };
  /** Una acción sobre algunas de las elegidas (p. ej. solo las flechas). */
  const accionEn = (nombreAccion: string, valor: unknown, ids: readonly string[]) => {
    api.pizarraEjecutarAccion(nombreAccion as NombreAccion, valor, ids);
  };
  /** Lo mismo, mientras se arrastra una barra: se ve, sin paso de deshacer. */
  const previsualizarForma = (nombreAccion: string, valor?: unknown) => {
    api.pizarraEjecutarAccion(
      nombreAccion as NombreAccion,
      valor,
      formas.map((e) => e.id),
      { provisional: true },
    );
  };
  /** Tras elegir algo sin escribir, el foco vuelve al lienzo (atajos). */
  const alLienzo = () => {
    if (!api.getAppState().editingTextElement) contenedor.focus({ preventScroll: true });
  };
  /** Plan 8: un grupo con lo elegido (el «Agrupar» de Excalidraw, con 24 de margen). */
  const agrupar = () => {
    setAbierta(null);
    api.pizarraEjecutarAccion("wrapSelectionInFrame" as NombreAccion);
    alLienzo();
  };

  // ── valores de ahora ──
  const actual = comun(formas, (e) => formaDe(e)) ?? formaDe(formas[0]);
  const relleno = comun(formas, (e) => e.backgroundColor);
  const borde = comun(formas, (e) => e.strokeColor);
  const grosor = comun(formas, (e) => e.strokeWidth);
  const estilo = comun(formas, (e) => e.strokeStyle);
  const redondeadas = comun(formas, (e) => !!e.roundness);
  const conEsquinas = formas.every((e) => e.type === "rectangle" || e.type === "diamond");
  const letra = texto?.fontFamily ?? s.currentItemFontFamily;
  const tamano = texto ? Math.round(texto.fontSize) : s.currentItemFontSize;
  // el de las notas: 0 = «Auto» en todas; null = distintos
  const tamanoNota = comun(formas, (e) => {
    const t = e.customData?.pizarraNota?.tamano;
    return typeof t === "number" ? t : 0;
  });
  // sin texto todavía: el de dentro de una forma sale centrado (Excalidraw)
  const alinear = texto?.textAlign ?? "center";
  const colorTexto = texto?.strokeColor ?? s.currentItemStrokeColor;
  // de las flechas (en las formas no se usan)
  const tipoFlecha = comun(formas, (e): IdFlecha =>
    (e as ExcalidrawArrowElement).elbowed ? "codo" : e.roundness ? "curva" : "recta",
  );
  const puntaInicio = comun(formas, (e) => (e as ExcalidrawLinearElement).startArrowhead ?? null);
  const puntaFin = comun(formas, (e) => (e as ExcalidrawLinearElement).endArrowhead ?? null);
  const soloFlechas = formas.every((e) => e.type === "arrow");

  /**
   * Recta, curva o en codo. Las flechas, con el tipo de Excalidraw; las líneas
   * de antes (herramienta L), con sus esquinas (no pueden ir en codo).
   */
  const cambiarTipoFlecha = (id: IdFlecha) => {
    const tipo = TIPOS.find((t) => t.id === id)?.tipo;
    if (!tipo) return;
    const flechas = formas.filter((e) => e.type === "arrow").map((e) => e.id);
    const lineas = formas.filter((e) => e.type === "line").map((e) => e.id);
    if (flechas.length) accionEn("changeArrowType", tipo, flechas);
    if (lineas.length && tipo !== "elbow") accionEn("changeRoundness", tipo === "round" ? "round" : "sharp", lineas);
  };

  const cambiarForma = (id: IdForma) => {
    const destino = FORMA_POR_ID.get(id);
    if (!destino) return;
    const cambian = formas.filter((e) => formaDe(e) !== id);
    if (!cambian.length) return;
    // entre las nativas, si la caja no cambia: solo el tipo (conserva todo lo
    // demás). Las esquinas redondeadas se quedan si todas las tenían
    const mismaCaja = cambian.every((e) => {
      const c = cajaDe(e);
      const n = cajaAlCambiar(destino, c);
      return n.ancho === c.ancho && n.alto === c.alto;
    });
    if (destino.nativa && cambian.every(esNativa) && mismaCaja) {
      api.pizarraCambiarTipo(
        cambian.map((e) => e.id),
        destino.nativa.tipo,
        destino.nativa.tipo !== "ellipse" && cambian.every((e) => !!e.roundness),
      );
      return;
    }
    // sustituir pieza a pieza (Plan 7): mismo estilo, y el MISMO id, las mismas
    // flechas, grupo, marco y capa; la caja, la de `cajaAlCambiar` (a cuadrado,
    // lados iguales). En UN paso de deshacer.
    api.pizarraSustituirForma(
      cambian.map((e) => ({
        viejoId: e.id,
        nuevo: conEsquinasDe(
          construirForma(destino, cajaAlCambiar(destino, cajaDe(e)), { ...estiloDe(e), roughness: 0 }),
          destino,
          e,
        ),
      })),
    );
  };

  /** Por qué no se puede cambiar a esa forma (las de dibujo no llevan texto). */
  const motivo = (id: IdForma) => {
    if (FORMA_POR_ID.get(id)?.nativa) return null;
    if (formas.some((e) => e.boundElements?.some((b) => b.type === "text"))) return "no admite texto dentro";
    return null;
  };

  const mostrarNombre = (e: ReactPointerEvent<HTMLElement>, etiqueta: string) => {
    const b = barra.current?.getBoundingClientRect();
    const r = e.currentTarget.getBoundingClientRect();
    if (!b) return;
    setNombre({ texto: etiqueta, left: r.left - b.left + r.width / 2 });
  };

  const boton = (
    etiqueta: string,
    icono: ReactNode,
    alPulsar: () => void,
    opciones: { pulsado?: boolean; ancho?: boolean; texto?: boolean; ventanita?: Ventanita } = {},
  ) => (
    <button
      key={etiqueta}
      type="button"
      className={`pizarra-barra-forma__boton${opciones.ancho ? " pizarra-barra-forma__boton--ancho" : ""}${
        opciones.texto ? " pizarra-barra-forma__boton--texto" : ""
      }`}
      aria-label={etiqueta}
      aria-pressed={opciones.pulsado ?? (opciones.ventanita ? abierta === opciones.ventanita : undefined)}
      aria-expanded={opciones.ventanita ? abierta === opciones.ventanita : undefined}
      onMouseDown={sinFoco}
      onPointerEnter={(e) => mostrarNombre(e, etiqueta)}
      onPointerLeave={() => setNombre(null)}
      onClick={() => {
        setNombre(null);
        alPulsar();
      }}
    >
      {icono}
    </button>
  );
  const abrir = (v: Ventanita) => () => setAbierta((a) => (a === v ? null : v));

  // Bloqueadas: solo el candado, para soltarlas
  if (info.bloqueadas) {
    return (
      <div
        ref={barra}
        className="pizarra-barra-forma pizarra-mantener-edicion"
        role="toolbar"
        aria-label="Forma"
        style={sitio}
      >
        {boton("Desbloquear", <IconoCandadoCerrado />, () => accionForma("toggleElementLock"), { pulsado: true })}
      </div>
    );
  }

  /** El estilo de la raya y su grosor: el del borde de una forma o el de una flecha. */
  const estiloYGrosor = (titulo: string) => (
    <>
      <div className="pizarra-estuche__titulo">{titulo}</div>
      <div className="pizarra-barra-forma__opciones">
        {ESTILOS.map(([valor, texto]) => (
          <button
            key={valor}
            type="button"
            className="pizarra-estuche__grosor"
            aria-label={texto}
            data-nombre={texto}
            aria-pressed={estilo === valor}
            onMouseDown={sinFoco}
            onClick={() => accionForma("changeStrokeStyle", valor)}
          >
            <IconoEstilo estilo={valor} />
          </button>
        ))}
      </div>
      <div className="pizarra-estuche__titulo">Grosor</div>
      <div className="pizarra-barra-forma__opciones">
        {GROSORES.map((g) => (
          <button
            key={g}
            type="button"
            className="pizarra-estuche__grosor"
            aria-label={`Grosor ${g}`}
            data-nombre={`Grosor ${g}`}
            aria-pressed={grosor === g}
            onMouseDown={sinFoco}
            onClick={() => accionForma("changeStrokeWidth", g)}
          >
            <IconoGrosor grosor={g} />
          </button>
        ))}
      </div>
      <BarraYCasilla
        valor={Math.round(grosor ?? 2)}
        min={1}
        max={GROSOR_MAXIMO}
        etiqueta="Grosor"
        alCambiar={(g) => accionForma("changeStrokeWidth", g)}
        alPrevisualizar={(g) => previsualizarForma("changeStrokeWidth", g)}
      />
    </>
  );

  const ventanita = (() => {
    switch (abierta) {
      case "forma":
        return (
          <CuadriculaFormas
            elegida={comun(formas, (e) => formaDe(e))}
            desactivada={motivo}
            alElegir={(id) => {
              cambiarForma(id);
              setAbierta(null);
              alLienzo();
            }}
          />
        );
      case "relleno":
        // Una nota: sus 12 colores (sin «Sin relleno» ni opacidad)
        if (info.notas) {
          return (
            <>
              <div className="pizarra-estuche__titulo">Color de la nota</div>
              <FilaMuestras
                colores={COLORES_NOTA.map((c) => c.color)}
                elegido={relleno}
                alElegir={(color) => {
                  accionForma("pizarraRelleno", { color });
                  alLienzo();
                }}
              />
            </>
          );
        }
        return (
          <PanelRelleno
            relleno={relleno}
            usados={usados}
            alCambiar={(color) => {
              accionForma("pizarraRelleno", { color });
              alLienzo();
            }}
            alPrevisualizar={(color) => previsualizarForma("pizarraRelleno", { color })}
          />
        );
      case "borde":
        return (
          <>
            {estiloYGrosor("Estilo del borde")}
            {conEsquinas && (
              <>
                <div className="pizarra-estuche__titulo">Esquinas</div>
                <div className="pizarra-barra-forma__opciones">
                  {(
                    [
                      [false, "Esquinas rectas"],
                      [true, "Esquinas redondeadas"],
                    ] as const
                  ).map(([valor, texto]) => (
                    <button
                      key={texto}
                      type="button"
                      className="pizarra-estuche__grosor"
                      aria-label={texto}
                      data-nombre={texto}
                      aria-pressed={redondeadas === valor}
                      onMouseDown={sinFoco}
                      onClick={() => accionForma("changeRoundness", valor ? "round" : "sharp")}
                    >
                      <IconoEsquina redonda={valor} />
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="pizarra-estuche__titulo">Color del borde</div>
            <Colores
              colores={BORDES}
              elegido={borde}
              sinColor="Sin borde"
              usados={usados}
              alElegir={(color) => {
                accionForma("pizarraColorBorde", { color });
                alLienzo();
              }}
            />
          </>
        );
      case "tipoFlecha":
        return (
          <ListaFlechas
            opciones={TIPOS}
            elegida={tipoFlecha}
            desactivada={(id) =>
              id === "codo" && !soloFlechas ? "solo las flechas pueden ir en codo" : null
            }
            alElegir={(id) => {
              cambiarTipoFlecha(id);
              setAbierta(null);
              alLienzo();
            }}
          />
        );
      case "puntaInicio":
      case "puntaFin": {
        const lado = abierta === "puntaInicio" ? "inicio" : "fin";
        const actualPunta = lado === "inicio" ? puntaInicio : puntaFin;
        return (
          <>
            <div className="pizarra-estuche__titulo">
              {lado === "inicio" ? "Punta del principio" : "Punta del final"}
            </div>
            <div className="pizarra-barra-forma__opciones">
              {PUNTAS.map(({ valor, nombre }) => (
                <button
                  key={nombre}
                  type="button"
                  className="pizarra-estuche__grosor"
                  aria-label={nombre}
                  data-nombre={nombre}
                  aria-pressed={actualPunta === valor}
                  onMouseDown={sinFoco}
                  onClick={() => {
                    accionForma("changeArrowhead", { position: lado === "inicio" ? "start" : "end", type: valor });
                    setAbierta(null);
                    alLienzo();
                  }}
                >
                  <IconoPunta valor={valor} lado={lado} />
                </button>
              ))}
            </div>
          </>
        );
      }
      case "color":
        return (
          <>
            <div className="pizarra-estuche__titulo">Color</div>
            <Colores
              colores={BORDES}
              elegido={borde}
              usados={usados}
              alElegir={(color) => {
                accionForma("pizarraColorBorde", { color });
                alLienzo();
              }}
            />
          </>
        );
      case "estilo":
        return estiloYGrosor(soloFlechas ? "Estilo de la flecha" : "Estilo de la línea");
      case "formato":
        return (
          <div className="pizarra-barra-forma__opciones">
            {(
              [
                ["toggleTextBold", "Negrita (Ctrl+B)", <IconBold key="b" />],
                ["toggleTextItalic", "Cursiva (Ctrl+I)", <IconItalic key="i" />],
                ["toggleTextUnderline", "Subrayado (Ctrl+U)", <IconUnderline key="u" />],
                ["toggleTextStrike", "Tachado (Ctrl+Mayús+S)", <IconStrikethrough key="s" />],
              ] as const
            ).map(([nombreAccion, texto, icono]) => (
              <button
                key={nombreAccion}
                type="button"
                className="pizarra-estuche__grosor"
                aria-label={texto}
                data-nombre={texto}
                onMouseDown={sinFoco}
                onClick={() => accion(nombreAccion)}
              >
                {icono}
              </button>
            ))}
            <button
              type="button"
              className="pizarra-estuche__grosor"
              aria-label="Lista con viñetas"
              data-nombre="Lista con viñetas"
              onMouseDown={sinFoco}
              onClick={() => accion("changeRichText", { type: "list", list: "bullet" })}
            >
              <IconList />
            </button>
            <button
              type="button"
              className="pizarra-estuche__grosor"
              aria-label="Lista numerada"
              data-nombre="Lista numerada"
              onMouseDown={sinFoco}
              onClick={() => accion("changeRichText", { type: "list", list: "ordered" })}
            >
              <IconListNumbers />
            </button>
          </div>
        );
      case "alinear":
        return (
          <>
            <div className="pizarra-estuche__titulo">Horizontal</div>
            <div className="pizarra-barra-forma__opciones">
              {(
                [
                  ["left", "Izquierda", <IconAlignLeft key="l" />],
                  ["center", "Centro", <IconAlignCenter key="c" />],
                  ["right", "Derecha", <IconAlignRight key="r" />],
                ] as const
              ).map(([valor, texto, icono]) => (
                <button
                  key={valor}
                  type="button"
                  className="pizarra-estuche__grosor"
                  aria-label={texto}
                  data-nombre={texto}
                  aria-pressed={alinear === valor}
                  onMouseDown={sinFoco}
                  onClick={() => accion("changeTextAlign", valor)}
                >
                  {icono}
                </button>
              ))}
            </div>
            {/* en un texto suelto, «arriba/abajo» no hace nada */}
            {!info.textos && (
              <>
                <div className="pizarra-estuche__titulo">Vertical</div>
                <div className="pizarra-barra-forma__opciones">
                  {(
                    [
                      ["top", "Arriba", <IconLayoutAlignTop key="t" />],
                      ["middle", "En medio", <IconLayoutAlignMiddle key="m" />],
                      ["bottom", "Abajo", <IconLayoutAlignBottom key="b" />],
                    ] as const
                  ).map(([valor, etiqueta, icono]) => (
                    <button
                      key={valor}
                      type="button"
                      className="pizarra-estuche__grosor"
                      aria-label={etiqueta}
                      data-nombre={etiqueta}
                      aria-pressed={(texto?.verticalAlign ?? "middle") === valor}
                      onMouseDown={sinFoco}
                      onClick={() => accion("changeVerticalAlign", valor)}
                    >
                      {icono}
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        );
      case "colorTexto":
        return (
          <>
            <div className="pizarra-estuche__titulo">Color del texto</div>
            <Colores
              colores={TEXTOS}
              elegido={colorTexto}
              usados={usados}
              alElegir={(color) => {
                accion("pizarraColorTexto", { color });
                alLienzo();
              }}
            />
            <div className="pizarra-estuche__titulo">Resaltado</div>
            <FilaMuestras
              colores={RESALTADOS}
              elegido={null}
              sinColor="Sin resaltar"
              alElegir={(c) => accion("changeRichText", { type: "highlight", color: c === "transparent" ? null : c })}
            />
          </>
        );
      case "enlace":
        return (
          <PanelEnlace
            alGuardar={(link) => {
              accion("changeRichText", { type: "link", link });
              setAbierta(null);
              alLienzo();
            }}
          />
        );
      case "colorGrupo":
        return (
          <>
            <div className="pizarra-estuche__titulo">Color del grupo</div>
            <FilaMuestras
              colores={COLORES_GRUPO}
              elegido={relleno}
              alElegir={(color) => {
                accionForma("pizarraRelleno", { color });
                alLienzo();
              }}
            />
          </>
        );
      case "mas":
        return (
          <div className="pizarra-barra-forma__menu" role="menu">
            {(info.grupo
              ? // un grupo: duplicarlo (con lo de dentro) o borrarlo (con lo de dentro)
                ([
                  ["duplicateSelection", "Duplicar", <IconCopy key="d" />],
                  ["deleteSelectedElements", "Eliminar", <IconTrash key="e" />],
                ] as const)
              : ([
                  ["duplicateSelection", "Duplicar", <IconCopy key="d" />],
                  ["copyStyles", "Copiar estilo", <IconBrush key="c" />],
                  ["pasteStyles", "Pegar estilo", <IconClipboard key="p" />],
                  ["bringToFront", "Traer al frente", <IconArrowBarToUp key="f" />],
                  ["sendToBack", "Enviar al fondo", <IconArrowBarToDown key="b" />],
                  ["deleteSelectedElements", "Eliminar", <IconTrash key="e" />],
                ] as const)
            ).map(([nombreAccion, texto, icono]) => (
              <button
                key={nombreAccion}
                type="button"
                role="menuitem"
                onMouseDown={sinFoco}
                onClick={() => {
                  accionForma(nombreAccion);
                  setAbierta(null);
                  alLienzo();
                }}
              >
                {icono}
                <span>{texto}</span>
              </button>
            ))}
          </div>
        );
      default:
        return null;
    }
  })();

  const ancha: readonly (Ventanita | null)[] = [
    "relleno",
    "borde",
    "colorTexto",
    "color",
    "estilo",
    "puntaInicio",
    "puntaFin",
    "colorGrupo",
  ];
  const cajaVentanita = ventanita && (
    <div
      className="pizarra-barra-forma__ventanita"
      role="dialog"
      aria-label={abierta ?? undefined}
      data-ancha={ancha.includes(abierta) || undefined}
      {...nombres.props}
    >
      {ventanita}
      {nombres.etiqueta}
    </div>
  );
  const nombreEncima = nombre && !abierta && (
    <span className="pizarra-barra-forma__nombre" style={{ left: nombre.left }} aria-hidden="true">
      {nombre.texto}
    </span>
  );

  // «Agrupar» (Plan 8, 1 A): con la palabra, y el atajo al pasar el ratón
  const botonAgrupar = boton(
    "Agrupar lo elegido (Ctrl+G)",
    <>
      <IconoGrupo />
      <span>Agrupar</span>
    </>,
    agrupar,
    { texto: true },
  );

  // Una mezcla (formas y textos, imágenes…): solo «Agrupar»; lo demás, en el
  // panel de Excalidraw, que sigue a la vista
  if (info.soloAgrupar) {
    return (
      <div
        ref={barra}
        className="pizarra-barra-forma pizarra-barra-agrupar"
        role="toolbar"
        aria-label="Agrupar"
        data-debajo={pos && !pos.encima ? true : undefined}
        style={sitio}
      >
        {botonAgrupar}
        {nombreEncima}
      </div>
    );
  }

  // Un GRUPO (Plan 8): nombre, color, plegar, desagrupar, candado y «⋯»
  if (info.grupo) {
    const grupo = formas[0];
    return (
      <div
        ref={barra}
        className="pizarra-barra-forma pizarra-mantener-edicion"
        role="toolbar"
        aria-label="Grupo"
        data-debajo={pos && !pos.encima ? true : undefined}
        style={sitio}
      >
        {boton("Cambiar el nombre", <IconPencil />, () => {
          setAbierta(null);
          api.pizarraEditarNombreGrupo(grupo.id);
        })}
        {boton(
          "Color del grupo",
          <span
            className="pizarra-barra-forma__muestra"
            style={{ "--pizarra-color": relleno && relleno !== "transparent" ? relleno : "#ffffff" } as CSSProperties}
          />,
          abrir("colorGrupo"),
          { ventanita: "colorGrupo" },
        )}
        <div className="pizarra-barra-forma__separador" />
        {info.plegado
          ? boton("Desplegar", <IconLayoutNavbarExpand />, () => {
              setAbierta(null);
              api.pizarraPlegarGrupo(grupo.id, false);
              alLienzo();
            })
          : boton("Plegar", <IconLayoutNavbarCollapse />, () => {
              setAbierta(null);
              api.pizarraPlegarGrupo(grupo.id, true);
              alLienzo();
            })}
        {boton("Desagrupar (Ctrl+Mayús+G)", <IconFolderOff />, () => {
          setAbierta(null);
          api.pizarraDesagrupar([grupo.id]);
          alLienzo();
        })}
        <div className="pizarra-barra-forma__separador" />
        {boton("Bloquear", <IconoCandadoAbierto />, () => accionForma("toggleElementLock"))}
        {boton("Más", <IconDots />, abrir("mas"), { ventanita: "mas" })}
        {cajaVentanita}
        {nombreEncima}
      </div>
    );
  }

  // Flechas y líneas (2026-09-27, opción 3 A: como la barra de Miro)
  if (info.flechas) {
    return (
      <div
        ref={barra}
        className="pizarra-barra-forma pizarra-mantener-edicion"
        role="toolbar"
        aria-label="Flecha"
        data-debajo={pos && !pos.encima ? true : undefined}
        style={sitio}
      >
        {boton(
          "Tipo",
          <>
            <IconoTipoFlecha id={tipoFlecha ?? "recta"} />
            <IconChevronDown className="pizarra-barra-forma__flecha" />
          </>,
          abrir("tipoFlecha"),
          { ventanita: "tipoFlecha", ancho: true },
        )}
        {soloFlechas && (
          <>
            <div className="pizarra-barra-forma__separador" />
            {boton("Punta del principio", <IconoPunta valor={puntaInicio} lado="inicio" />, abrir("puntaInicio"), {
              ventanita: "puntaInicio",
              ancho: true,
            })}
            {boton("Dar la vuelta", <IconArrowsLeftRight />, () => accionForma("pizarraInvertirPuntas"))}
            {boton("Punta del final", <IconoPunta valor={puntaFin} lado="fin" />, abrir("puntaFin"), {
              ventanita: "puntaFin",
              ancho: true,
            })}
          </>
        )}
        <div className="pizarra-barra-forma__separador" />
        {boton(
          "Color",
          <span className="pizarra-barra-forma__muestra" style={{ "--pizarra-color": borde ?? "#1b1b1f" } as CSSProperties} />,
          abrir("color"),
          { ventanita: "color" },
        )}
        {boton("Estilo y grosor", <IconLineDashed />, abrir("estilo"), { ventanita: "estilo" })}
        {soloFlechas &&
          formas.length === 1 &&
          boton("Texto en la flecha", <IconLetterT />, () => {
            setAbierta(null);
            api.pizarraEditarTexto(formas[0].id);
          })}
        <div className="pizarra-barra-forma__separador" />
        {info.puedeAgrupar && botonAgrupar}
        {boton("Bloquear", <IconoCandadoAbierto />, () => accionForma("toggleElementLock"))}
        {boton("Más", <IconDots />, abrir("mas"), { ventanita: "mas" })}
        {cajaVentanita}
        {nombreEncima}
      </div>
    );
  }

  return (
    <>
      <div
        ref={barra}
        className="pizarra-barra-forma pizarra-mantener-edicion"
        role="toolbar"
        aria-label={info.textos ? "Texto" : "Forma"}
        data-debajo={pos && !pos.encima ? true : undefined}
        style={sitio}
      >
        {!info.algunaNota &&
          !info.textos &&
          boton(
            "Cambiar forma",
            <>
              {actual && <IconoForma id={actual} />}
              <IconChevronDown className="pizarra-barra-forma__flecha" />
            </>,
            abrir("forma"),
            { ventanita: "forma", ancho: true },
          )}
        {!info.textos &&
          boton(
            info.notas ? "Color de la nota" : "Relleno (color de dentro)",
            <span
              className={`pizarra-barra-forma__muestra${!relleno || relleno === "transparent" ? " pizarra-barra-forma__muestra--sin" : ""}`}
              style={{ "--pizarra-color": relleno ?? "transparent" } as CSSProperties}
            />,
            abrir("relleno"),
            { ventanita: "relleno" },
          )}
        {!info.notas &&
          !info.textos &&
          boton(
            "Borde (color de la raya)",
            <span
              className={`pizarra-barra-forma__aro${!borde || borde === "transparent" ? " pizarra-barra-forma__aro--sin" : ""}`}
              style={{ "--pizarra-color": borde ?? "#1b1b1f" } as CSSProperties}
            />,
            abrir("borde"),
            { ventanita: "borde" },
          )}
        {(info.nativas || info.textos) && (
          <>
            {!info.textos && <div className="pizarra-barra-forma__separador" />}
            <select
              className="pizarra-barra-forma__lista pizarra-barra-forma__lista--letra"
              aria-label="Letra"
              title="Letra"
              value={letra}
              onChange={(e) => {
                accion("changeFontFamily", { currentItemFontFamily: Number(e.target.value) });
                e.currentTarget.blur();
                alLienzo();
              }}
            >
              <OpcionesLetra extra={letra} />
            </select>
            {/* en una nota, «Auto» (se ajusta sola) o un tope: si no cabe, la letra
                baja lo justo (opciones A + E; vendor actions/actionPizarraNota.ts) */}
            {info.notas ? (
              <SelectorTamano
                valor={tamanoNota || tamano}
                auto={tamanoNota === 0}
                alAuto={() => accionForma("pizarraTamanoNota", null)}
                alCambiar={(t) => accionForma("pizarraTamanoNota", t)}
                alTerminar={alLienzo}
                alPasar={mostrarNombre}
                alSalir={() => setNombre(null)}
              />
            ) : (
              <SelectorTamano
                valor={tamano}
                alCambiar={(t) => accion("changeFontSize", t)}
                alTerminar={alLienzo}
                alPasar={mostrarNombre}
                alSalir={() => setNombre(null)}
              />
            )}
            {boton("Formato", <IconBold />, abrir("formato"), { ventanita: "formato" })}
            {boton(
              "Alinear",
              alinear === "left" ? <IconAlignLeft /> : alinear === "right" ? <IconAlignRight /> : <IconAlignCenter />,
              abrir("alinear"),
              { ventanita: "alinear" },
            )}
            {/* a la vista, como en Miro (2026-09-28, opción B: en las barras de
                textos, formas y notas; antes iba dentro de «Formato»). Ctrl+K también */}
            {boton("Insertar enlace", <IconLink />, abrir("enlace"), { ventanita: "enlace" })}
            {boton(
              "Color del texto",
              <span className="pizarra-barra-forma__letra" style={{ "--pizarra-color": colorTexto } as CSSProperties}>
                A
              </span>,
              abrir("colorTexto"),
              { ventanita: "colorTexto" },
            )}
          </>
        )}
        <div className="pizarra-barra-forma__separador" />
        {info.puedeAgrupar && botonAgrupar}
        {boton("Bloquear", <IconoCandadoAbierto />, () => accionForma("toggleElementLock"))}
        {boton("Más", <IconDots />, abrir("mas"), { ventanita: "mas" })}

        {cajaVentanita}
        {nombreEncima}
      </div>
      {/* con una ventanita abierta, no: quedarían encima de ella */}
      {!info.editando && !abierta && !info.textos && formas.length === 1 && (
        <BotonesMas api={api} forma={formas[0]} barra={barra} />
      )}
    </>
  );
}

/** Relleno: el color de dentro y su opacidad (solo la del relleno). */
function PanelRelleno({
  relleno,
  usados,
  alCambiar,
  alPrevisualizar,
}: {
  relleno: string | null;
  usados: readonly string[];
  alCambiar: (color: string) => void;
  alPrevisualizar: (color: string) => void;
}) {
  const opacidad = opacidadDe(relleno);
  const sinColor = !relleno || relleno === "transparent";
  return (
    <>
      <div className="pizarra-estuche__titulo">Color de dentro</div>
      <Colores
        colores={RELLENOS}
        elegido={relleno}
        sinColor="Sin relleno"
        usados={usados}
        alElegir={(color) => alCambiar(conOpacidad(color, color === "transparent" ? 100 : opacidad))}
      />
      <div className="pizarra-estuche__titulo">Opacidad del relleno</div>
      <BarraYCasilla
        valor={opacidad}
        min={10}
        max={100}
        etiqueta="Opacidad del relleno"
        apagada={sinColor}
        alCambiar={(v) => {
          if (relleno && !sinColor) alCambiar(conOpacidad(relleno, v));
        }}
        alPrevisualizar={(v) => {
          if (relleno && !sinColor) alPrevisualizar(conOpacidad(relleno, v));
        }}
      />
    </>
  );
}

/**
 * Una barra y una casilla para un número (el grosor, la opacidad). Mientras se
 * arrastra la barra, el cambio se VE (`alPrevisualizar`, sin paso de deshacer:
 * Alejandro lo pidió en directo el 2026-09-27); al SOLTARLA se guarda
 * (`alCambiar`) como UN paso de deshacer desde el valor de antes de empezar.
 * La casilla se aplica al pulsar Enter o salir de ella; Escape la deja como
 * estaba.
 */
export function BarraYCasilla({
  valor,
  min,
  max,
  etiqueta,
  apagada = false,
  alCambiar,
  alPrevisualizar,
}: {
  valor: number;
  min: number;
  max: number;
  etiqueta: string;
  apagada?: boolean;
  alCambiar: (valor: number) => void;
  alPrevisualizar?: (valor: number) => void;
}) {
  const [arrastrando, setArrastrando] = useState<number | null>(null);
  const [texto, setTexto] = useState<string | null>(null);
  const cancelar = useRef(false);
  // En refs y no en el estado: al soltar, el foco vuelve al lienzo y el
  // `blur` llama otra vez a `soltar` antes de que el estado cambie.
  const antes = useRef<number | null>(null);
  const ultimo = useRef<number | null>(null);
  const mover = (v: number) => {
    if (antes.current === null) antes.current = valor;
    ultimo.current = v;
    setArrastrando(v);
    alPrevisualizar?.(v);
  };
  const soltar = () => {
    const inicio = antes.current;
    const v = ultimo.current;
    antes.current = null;
    ultimo.current = null;
    setArrastrando(null);
    if (inicio === null || v === null) return;
    // Volver al valor de antes también cuenta: lo provisional ya lo dejó así
    if (v !== inicio) alCambiar(v);
  };
  const confirmar = () => {
    const escrito = texto;
    setTexto(null);
    if (cancelar.current) {
      cancelar.current = false;
      return;
    }
    const n = Math.round(Number(escrito));
    if (escrito === null || escrito.trim() === "" || !Number.isFinite(n)) return;
    const v = Math.min(max, Math.max(min, n));
    if (v !== valor) alCambiar(v);
  };
  const mostrado = arrastrando ?? valor;
  return (
    <div className="pizarra-estuche__barra" data-apagada={apagada || undefined}>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={mostrado}
        disabled={apagada}
        aria-label={etiqueta}
        onChange={(e) => mover(Number(e.target.value))}
        // soltar FUERA de la barra también cuenta
        onPointerDown={() => window.addEventListener("pointerup", soltar, { once: true })}
        onPointerUp={soltar}
        onKeyUp={soltar}
        onBlur={soltar}
      />
      <input
        type="number"
        className="pizarra-estuche__numero"
        min={min}
        max={max}
        disabled={apagada}
        aria-label={`${etiqueta} exacto`}
        value={texto ?? String(mostrado)}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={confirmar}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            cancelar.current = true;
            e.currentTarget.blur();
          }
        }}
      />
    </div>
  );
}

/**
 * El tamaño del texto: un clic abre la lista (los 12 de Miro, hacia abajo) y
 * un doble clic deja escribir el número (1 a 999; Enter lo pone, Escape lo
 * deja como estaba). Pedido por Alejandro el 2026-09-27. La lista es propia
 * (no la del sistema) para que se vea como el resto de la Pizarra.
 *
 * Con `alAuto` (las notas), la lista empieza por «Auto» y el botón lo enseña
 * mientras `auto`; elegir un número (o escribirlo) sale de «Auto».
 */
function SelectorTamano({
  valor,
  auto = false,
  alAuto,
  alCambiar,
  alTerminar,
  alPasar,
  alSalir,
}: {
  valor: number;
  auto?: boolean;
  alAuto?: () => void;
  alCambiar: (tamano: number) => void;
  alTerminar: () => void;
  alPasar: (e: ReactPointerEvent<HTMLElement>, texto: string) => void;
  alSalir: () => void;
}) {
  const [abierta, setAbierta] = useState(false);
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState("");
  const caja = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const temporizador = useRef(0);
  const cancelar = useRef(false);

  // la lista se cierra con un clic fuera o con Escape
  useEffect(() => {
    if (!abierta) return;
    const fuera = (e: PointerEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierta(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierta(false);
    };
    document.addEventListener("pointerdown", fuera, true);
    document.addEventListener("keydown", tecla, true);
    return () => {
      document.removeEventListener("pointerdown", fuera, true);
      document.removeEventListener("keydown", tecla, true);
    };
  }, [abierta]);
  useEffect(() => () => window.clearTimeout(temporizador.current), []);
  useEffect(() => {
    if (editando) campo.current?.select();
  }, [editando]);

  const confirmar = () => {
    setEditando(false);
    if (cancelar.current) {
      cancelar.current = false;
      alTerminar();
      return;
    }
    const n = Math.round(Number(texto));
    if (texto.trim() !== "" && Number.isFinite(n)) {
      const v = Math.min(TAMANO_MAXIMO, Math.max(1, n));
      if (v !== valor || auto) alCambiar(v);
    }
    alTerminar();
  };
  // en «Auto», `valor` es la letra de ahora (p. ej. 11): no se añade a la lista
  const tamanos = auto || TAMANOS.includes(valor) ? TAMANOS : [...TAMANOS, valor].sort((a, b) => a - b);

  return (
    <div ref={caja} className="pizarra-tamano">
      {editando ? (
        <input
          ref={campo}
          className="pizarra-tamano__campo"
          type="text"
          inputMode="numeric"
          aria-label="Tamaño exacto"
          value={texto}
          onChange={(e) => setTexto(e.target.value.replace(/[^0-9]/g, "").slice(0, 3))}
          onBlur={confirmar}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            } else if (e.key === "Escape") {
              e.preventDefault();
              cancelar.current = true;
              e.currentTarget.blur();
            }
          }}
        />
      ) : (
        <button
          type="button"
          className="pizarra-tamano__boton"
          aria-label="Tamaño"
          aria-expanded={abierta}
          onMouseDown={sinFoco}
          onPointerEnter={(e) => alPasar(e, "Tamaño · doble clic para escribirlo")}
          onPointerLeave={alSalir}
          onClick={(e) => {
            alSalir();
            if (e.detail > 1) return; // el segundo clic de un doble clic
            window.clearTimeout(temporizador.current);
            // se espera un poco: si llega el doble clic, no se abre la lista
            temporizador.current = window.setTimeout(() => setAbierta((a) => !a), 220);
          }}
          onDoubleClick={() => {
            window.clearTimeout(temporizador.current);
            setAbierta(false);
            setTexto(String(valor));
            setEditando(true);
          }}
        >
          {auto ? "Auto" : valor}
          <IconChevronDown className="pizarra-barra-forma__flecha" />
        </button>
      )}
      {abierta && !editando && (
        <div className="pizarra-tamano__lista" role="listbox" aria-label="Tamaños">
          {alAuto && (
            <>
              <button
                type="button"
                role="option"
                aria-selected={auto}
                onMouseDown={sinFoco}
                onClick={() => {
                  setAbierta(false);
                  if (!auto) alAuto();
                  alTerminar();
                }}
              >
                Auto
              </button>
              <div className="pizarra-tamano__separador" />
            </>
          )}
          {tamanos.map((t) => (
            <button
              key={t}
              type="button"
              role="option"
              aria-selected={!auto && t === valor}
              onMouseDown={sinFoco}
              onClick={() => {
                setAbierta(false);
                if (t !== valor || auto) alCambiar(t);
                alTerminar();
              }}
            >
              {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Los dibujos de las opciones del borde: se ve lo que hace cada una. */
function IconoEstilo({ estilo }: { estilo: "solid" | "dashed" | "dotted" }) {
  return (
    <svg className="pizarra-barra-forma__dibujo" width="30" height="8" viewBox="0 0 30 8" aria-hidden="true">
      <line
        x1={estilo === "dotted" ? 4 : 3}
        y1="4"
        x2="27"
        y2="4"
        stroke="currentColor"
        strokeWidth={estilo === "dotted" ? 3 : 2.2}
        strokeDasharray={estilo === "dashed" ? "6 4" : estilo === "dotted" ? "0.1 5" : undefined}
        strokeLinecap={estilo === "dotted" ? "round" : "butt"}
      />
    </svg>
  );
}

export function IconoGrosor({ grosor }: { grosor: number }) {
  return (
    <svg className="pizarra-barra-forma__dibujo" width="24" height="12" viewBox="0 0 24 12" aria-hidden="true">
      <line x1="4" y1="6" x2="20" y2="6" stroke="currentColor" strokeWidth={Math.min(grosor, 7)} strokeLinecap="round" />
    </svg>
  );
}

/** Una esquina grande, en punta o curva (como los de Excalidraw). */
function IconoEsquina({ redonda }: { redonda: boolean }) {
  return (
    <svg className="pizarra-barra-forma__dibujo" width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <path d={redonda ? "M4 19 V11 Q4 4 11 4 H19" : "M4 19 V4 H19"} fill="none" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  );
}

/** El enlace del texto (o de las palabras elegidas si se está escribiendo). */
/**
 * ¿Parece una dirección? «google.com», «www.google.com» o «https://…» (sin
 * «https://», se lo pone Excalidraw al guardarla: `cleanRichTextLink`), o un
 * correo. «hola mundo», no. La casilla NO es `type="url"`: el navegador
 * rechazaba «www.google.com» con su «Introduce una URL» (pasó el 2026-09-28).
 */
const pareceEnlace = (texto: string) => {
  let enlace = texto.trim();
  if (!/^[a-z][a-z0-9+.-]*:/i.test(enlace)) {
    enlace = enlace.includes("@") && !enlace.includes("/") ? `mailto:${enlace}` : `https://${enlace}`;
  }
  try {
    const url = new URL(enlace);
    if (url.protocol === "mailto:") return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(url.pathname);
    return /^https?:$/.test(url.protocol) && (url.hostname.includes(".") || url.hostname === "localhost");
  } catch {
    return false;
  }
};

function PanelEnlace({ alGuardar }: { alGuardar: (link: string | null) => void }) {
  const [valor, setValor] = useState("");
  const [error, setError] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => campo.current?.focus(), []);
  return (
    <form
      className="pizarra-barra-forma__enlace"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (valor.trim() && !pareceEnlace(valor)) {
          setError(true);
          campo.current?.focus();
          return;
        }
        alGuardar(valor.trim() || null);
      }}
    >
      <div className="pizarra-estuche__titulo">Enlace</div>
      <input
        ref={campo}
        type="text"
        inputMode="url"
        autoComplete="off"
        spellCheck={false}
        className="pizarra-estuche__lista"
        placeholder="google.com"
        aria-invalid={error || undefined}
        value={valor}
        onChange={(e) => {
          setValor(e.target.value);
          setError(false);
        }}
      />
      {error && (
        <div className="pizarra-barra-forma__error" role="alert">
          Eso no parece una dirección. Prueba con algo como google.com
        </div>
      )}
      <div className="pizarra-barra-forma__opciones">
        <button type="submit" className="pizarra-estuche__grosor" onMouseDown={sinFoco}>
          Poner
        </button>
        <button type="button" className="pizarra-estuche__grosor" onMouseDown={sinFoco} onClick={() => alGuardar(null)}>
          Quitar
        </button>
      </div>
    </form>
  );
}

const LADOS_MAS: readonly { lado: Lado; nombre: string }[] = [
  { lado: "up", nombre: "Otra encima" },
  { lado: "right", nombre: "Otra a la derecha" },
  { lado: "down", nombre: "Otra debajo" },
  { lado: "left", nombre: "Otra a la izquierda" },
];

/** Una caja de la pantalla, relativa al contenedor de Excalidraw. */
const cajaEnContenedor = (el: HTMLElement, contenedor: HTMLElement): Caja => {
  const c = contenedor.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { x: r.left - c.left, y: r.top - c.top, ancho: r.width, alto: r.height };
};

/**
 * Los 4 «+» de los lados de UNA forma (Plan 7, como Miro y Canva):
 * - un clic (o Enter con el teclado) crea otra igual unida con una flecha, ya
 *   escribiendo dentro;
 * - arrastrarlo la une con otra forma, o abre el menú al soltar en un hueco
 *   (`UnirFormas`: el clic se decide al SOLTAR, para que tras arrastrar no
 *   salte también un clic);
 * - al pasar el ratón, la forma nueva en gris justo donde saldrá y un letrero
 *   que no tapa la barra ni el asa de girar.
 * Mientras se arrastra, los otros tres se esconden (sin desmontarse).
 */
function BotonesMas({
  api,
  forma,
  barra,
}: {
  api: ExcalidrawImperativeAPI;
  forma: ExcalidrawElement;
  barra: RefObject<HTMLDivElement | null>;
}) {
  const claveGesto = useSyncExternalStore(suscribirGestoUnir, claveGestoUnir, () => "");
  const gesto = claveGesto ? getGestoUnir() : null;
  const enGesto = gesto && gesto.origenId === forma.id && gesto.fase !== "pulsado" ? gesto : null;
  const [encima, setEncima] = useState<Lado | null>(null);
  const letrero = useRef<HTMLSpanElement>(null);
  const [sitioLetrero, setSitioLetrero] = useState<{ left: number; top: number } | null>(null);

  const s = api.getAppState();
  const z = s.zoom.value;
  const vista = { scrollX: s.scrollX, scrollY: s.scrollY, zoom: z };
  const [x1, y1, x2, y2] = getCommonBounds([forma]);
  const cx = ((x1 + x2) / 2 + s.scrollX) * z;
  const cy = ((y1 + y2) / 2 + s.scrollY) * z;
  const centros: Record<Lado, Punto> = {
    up: [cx, (y1 + s.scrollY) * z - MAS],
    right: [(x2 + s.scrollX) * z + MAS, cy],
    down: [cx, (y2 + s.scrollY) * z + MAS],
    left: [(x1 + s.scrollX) * z - MAS, cy],
  };
  const mostrarVista = encima && !enGesto;
  const donde = mostrarVista ? api.pizarraDondeNodoEnlazado(forma.id, encima) : null;

  // el letrero, donde no tape la barra, el asa de girar ni la forma
  const [masX, masY] = encima ? centros[encima] : [0, 0];
  useLayoutEffect(() => {
    const l = letrero.current;
    const contenedor = l?.parentElement;
    if (!l || !contenedor || !encima) return;
    const caja = cajaDe(forma);
    const centro: Punto = [caja.x + caja.ancho / 2, caja.y + caja.alto / 2];
    const [ax, ay] = girar([centro[0], caja.y + caja.alto + ASA_GIRAR / z], centro, forma.angle);
    const asa: Caja = { x: (ax + s.scrollX) * z - 8, y: (ay + s.scrollY) * z - 8, ancho: 16, alto: 16 };
    const laForma: Caja = { x: (x1 + s.scrollX) * z, y: (y1 + s.scrollY) * z, ancho: (x2 - x1) * z, alto: (y2 - y1) * z };
    const prohibidos = [asa, laForma, ...(barra.current ? [cajaEnContenedor(barra.current, contenedor)] : [])];
    const nuevo = colocarLetrero([masX, masY], RADIO_MAS, encima, l.offsetWidth, l.offsetHeight, prohibidos);
    setSitioLetrero((antes) => (antes && antes.left === nuevo.left && antes.top === nuevo.top ? antes : nuevo));
  }, [encima, masX, masY, forma, z, s.scrollX, s.scrollY, x1, y1, x2, y2, barra]);

  return (
    <>
      {donde && (
        <CapaUnir>
          <Silueta
            forma={formaDe({ ...forma, width: donde.width, height: donde.height })}
            redondeada={!!forma.roundness}
            caja={{ x: donde.x, y: donde.y, ancho: donde.width, alto: donde.height }}
            vista={vista}
          />
        </CapaUnir>
      )}
      {LADOS_MAS.map(({ lado, nombre }) => (
        <button
          key={lado}
          type="button"
          className="pizarra-formas__mas"
          aria-label={nombre}
          data-lado={lado}
          data-activo={enGesto?.lado === lado ? true : undefined}
          style={{
            left: centros[lado][0],
            top: centros[lado][1],
            // arrastrando uno, los otros se esconden; con el menú, todos
            ...(enGesto && (enGesto.fase === "menu" || enGesto.lado !== lado) ? { visibility: "hidden" } : {}),
          }}
          onMouseDown={sinFoco}
          onPointerEnter={() => setEncima(lado)}
          onPointerLeave={() => setEncima((antes) => (antes === lado ? null : antes))}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            e.stopPropagation();
            setGestoUnir({
              fase: "pulsado",
              origenId: forma.id,
              lado,
              pointerId: e.pointerId,
              inicio: [e.clientX, e.clientY],
            });
            // si el navegador no deja (un puntero que ya no está), el gesto
            // sigue igual: `UnirFormas` escucha en `window`
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // sin captura
            }
          }}
          onClick={(e) => {
            // con el ratón, el clic ya lo resolvió `UnirFormas` al soltar
            if (e.detail === 0) clicEnMas(api, lado);
          }}
        >
          <IconPlus />
        </button>
      ))}
      {mostrarVista && (
        <span
          ref={letrero}
          className="pizarra-unir__letrero"
          aria-hidden="true"
          style={sitioLetrero ?? { visibility: "hidden" }}
        >
          <span>Clic: nueva</span>
          <span>Arrastra: unir</span>
        </span>
      )}
    </>
  );
}
