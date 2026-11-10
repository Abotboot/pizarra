"use client";

import {
  CaptureUpdateAction,
  getActiveRichTextEditorVersion,
  getPizarraFormato,
  getCommonBounds,
  getFrameLikeTitle,
  getPizarraTamanoElegido,
  newElementWith,
  PIZARRA_ANCHO_POR_STROKE_WIDTH,
  pizarraAgruparEn,
  pizarraDatosGrupoSinResaltado,
  pizarraEncoge,
  pizarraGrupoConResaltado,
  pizarraPiezaDe,
  pizarraTopeDe,
  subscribeActiveRichTextEditor,
  type PizarraTipoLapiz,
} from "@excalidraw/excalidraw";
import type {
  ExcalidrawArrowElement,
  ExcalidrawElement,
  ExcalidrawLinearElement,
  ExcalidrawTextElement,
} from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  IconArrowsLeftRight,
  IconBold,
  IconChevronDown,
  IconCrop,
  IconDots,
  IconDropletHalf2,
  IconExternalLink,
  IconFileText,
  IconLayoutSidebarRight,
  IconFolderOff,
  IconLayoutNavbarCollapse,
  IconLayoutNavbarExpand,
  IconLayoutAlignBottom,
  IconLayoutAlignMiddle,
  IconLayoutAlignTop,
  IconLetterT,
  IconLineDashed,
  IconLayersSubtract,
  IconLayersUnion,
  IconLink,
  IconPencil,
  IconPlayerPlay,
  IconPlus,
} from "@tabler/icons-react";
import {
  useCallback,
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
import { esGrupo, esPlegado } from "../grupos/catalogo";
import { IconoCandadoAbierto, IconoCandadoCerrado, IconoGrupo } from "../iconosBarra";
import { esPieza, FORMA_POR_ID, formaDe, type IdForma } from "./catalogo";
import { Colores, useColoresUsados, type Usados } from "./Colores";
import { cajaAlCambiar, cajaDe, conEsquinasDe, conFotoDe, construirForma, estiloDe } from "./construirForma";
import { CuadriculaFormas } from "./CuadriculaFormas";
import { colocarLetrero, girar, type Caja, type Lado, type Punto } from "./geometriaUnir";
import { claveGestoUnir, getGestoUnir, setGestoUnir, suscribirGestoUnir } from "./gestoUnir";
import { IconoForma } from "./IconoForma";
import { SelectorTamano } from "./SelectorTamano";
import { guardarUltimoTamano } from "../texto/ultimoTamano";
import { ACCION_QUITAR_RESALTADO, opcionesMas } from "../comunes/menuMas";
import { abreUnaLista, esCasillaDe } from "../comunes/escape";
import { ListaLetra } from "../comunes/ListaDesplegable";
import { BotonesAlinear, BotonesFormato, iconoAlinear, type Alinear, type Marca } from "../comunes/Formato";
import { useNombreAlPasar } from "./NombreAlPasar";
import { clicEnMas } from "./UnirFormas";
import { CapaUnir, Silueta } from "./VistaUnir";
import { puedeAlinear, type PuedeAlinear } from "./alinear";
import { IconoAlinear, VentanitaAlinear } from "./VentanitaAlinear";
import { FilasFoto, type EstadoFoto } from "./FilasFoto";
// Plan 13: las paletas, las del tema de colores de la pizarra (con el de
// siempre, las constantes de arriba)
import { temaElegido } from "../temas/eleccion";
import { bordesDe, coloresLapiz, gruposDe, rellenosDe, resaltadosDe, textosDe } from "../temas/paletas";
import { luz } from "../temas/recolorear";
// 2026-09-29, sin el panel de Excalidraw: las barras del trazo y de la ficha
import { datosAdjunto, formatoDe } from "@/lib/adjuntos";
import { datosPublicacion } from "@/lib/publicaciones";
import { abrirFicha } from "../abrirFicha";
import { LAPICES, PUNTOS_GROSOR } from "../lapices";
import { useEncajarAbiertos } from "../comunes/encajar";
import { useDeslizar } from "../comunes/useDeslizar";
import { devolverFocoALaPizarra } from "../comunes/foco";
import { PANELES_LATERALES } from "../panelesIzquierda";

/**
 * La barra ENCIMA de una forma seleccionada (Plan 6, como Miro; maqueta
 * aprobada: opción 2 A). Sustituye, solo para las formas, al panel de la
 * izquierda de Excalidraw (se esconde con CSS, como con el estuche).
 *
 * - Sale con una o varias formas seleccionadas (las 12 de la cuadrícula, con
 *   su texto) y también mientras se escribe dentro, para dar formato a las
 *   palabras elegidas. Con una mezcla (forma + texto…), la barrita de las
 *   mezclas (abajo).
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
 *   igual (`pizarraCrearNodoEnlazado`; desde el Plan 17, SIN flecha que las
 *   una) y arrastrarlos la une con otra (`UnirFormas`). Al pasar por uno, la forma nueva en gris
 *   donde saldrá y un letrero. El asa de girar está DEBAJO (vendor), por debajo
 *   del «+» de abajo, como en Canva.
 * - `pizarra-mantener-edicion`: tocar la barra mientras se escribe no termina
 *   de escribir (vendor: textWysiwyg).
 * - Con algo BLOQUEADO elegido (cualquier cosa, no solo formas) sale solo el
 *   candado, para soltarlo. Lo bloqueado se elige con un clic
 *   (`useClicBloqueado`).
 * - Plan 17 (2026-09-30, sin «Notas»): en una forma la letra se AJUSTA sola
 *   (vendor pizarraAjuste.ts): «Tamaño» es «Auto» o un tope (como era en las
 *   notas), y su «Relleno» trae los 12 colores de nota en una fila propia.
 * - El grosor y la opacidad del relleno se ven EN DIRECTO mientras se arrastra
 *   su barra, y al soltar cuentan como un solo paso de deshacer.
 * - GRUPOS (Plan 8): con dos o más cosas elegidas, un botón «Agrupar» (1 A).
 *   Con un grupo elegido, su barra: nombre, color (los 9), plegar, desagrupar,
 *   candado y «⋯».
 * - SIN EL PANEL DE EXCALIDRAW (2026-09-29, sobre maqueta, opción A): el panel
 *   de estilo de la izquierda ya no sale en el ordenador (globals.css), así que
 *   todo lo que se elige lleva aquí su barra:
 *   - una MEZCLA (forma + tabla, texto + flecha…): Relleno y Borde, solo a lo
 *     que los admite (el relleno, a formas y notas; el borde, a formas, flechas
 *     y líneas; una tabla, un gráfico o un icono cambian de color en su barra),
 *     «Agrupar», «Alinear y repartir», candado y «⋯»;
 *   - un TRAZO a mano: Color, Grosor y Opacidad, los del estuche de Dibujo;
 *   - una IMAGEN: Recortar; una FICHA (Adjuntar, Redes, web incrustada): Abrir;
 *   - escribiendo el texto de una FLECHA: su barra, con la letra, el tamaño, el
 *     formato, el enlace y el color del texto.
 *   Moviendo, estirando, girando, con el clic derecho, escribiendo en una
 *   tabla o recortando una imagen: ninguna.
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
export const GROSORES = [1, 2, 4, 8];
/** Hasta dónde llega el grosor exacto del borde (Alejandro: «de 1 a 20»). */
export const GROSOR_MAXIMO = 20;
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
  // la alineación del TEXTO (antes «Alinear»; Plan 13: «Alinear el texto»)
  | "alinearTexto"
  // Plan 13: alinear y repartir las cosas elegidas
  | "alinearElementos"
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
  | "colorGrupo"
  // las del trazo a mano (las del estuche de Dibujo)
  | "colorTrazo"
  | "grosorTrazo"
  | "opacidadTrazo";

type Info = {
  contenedor: HTMLElement;
  /** Plan 21: en el MÓVIL, la barra va abajo (en el sitio de la de herramientas). */
  movil: boolean;
  formas: ExcalidrawElement[];
  texto: ExcalidrawTextElement | null;
  editando: boolean;
  nativas: boolean;
  bloqueadas: boolean;
  /** Flechas o líneas (no las formas de dibujo): su barra, con tipo y puntas. */
  flechas: boolean;
  /** Plan 17: todas son formas en las que la letra se ajusta (su «Tamaño», «Auto» o tope). */
  ajustan: boolean;
  /** Un GRUPO elegido (Plan 8): su barra. Y si está plegado. */
  grupo: boolean;
  plegado: boolean;
  /** Dos o más cosas elegidas: el botón «Agrupar» (también con grupos entre ellas: quedan dentro del nuevo). */
  puedeAgrupar: boolean;
  /** Grupos dentro de grupos: por qué «Agrupar» sale apagado (pasaría de 5 niveles), o `null`. */
  motivoNoAgrupar: string | null;
  /** Hay algún grupo entre lo elegido (entonces no sale «Juntar»: es para cosas sueltas). */
  conGrupos: boolean;
  /** Una MEZCLA sin barra propia (2026-09-29, opción A): Relleno, Borde, Agrupar, Alinear, candado y «⋯». */
  mezcla: boolean;
  /** Solo trazos a mano: Color, Grosor y Opacidad, como el estuche de Dibujo. */
  trazos: boolean;
  /** Solo imágenes (no fichas): Recortar. */
  imagenes: boolean;
  /** Solo fichas (Adjuntar, Redes, web incrustada): Abrir. */
  fichas: boolean;
  /** Plan 13: si se puede alinear (2 o más) y repartir (3 o más). */
  alinear: PuedeAlinear;
  /** Textos SUELTOS (no los de dentro de una forma): su barra, también escribiendo. */
  textos: boolean;
  /**
   * Una MEZCLA en la que todo lleva texto (textos, formas y notas con texto,
   * flechas con texto; 2026-09-29): también Letra y Tamaño, a todos.
   */
  conTexto: boolean;
};

const esNativa = (e: ExcalidrawElement) => !!FORMA_POR_ID.get(formaDe(e) as IdForma)?.nativa;

/** Una flecha o una línea de verdad (las formas de dibujo también son líneas). */
const esFlecha = (e: ExcalidrawElement): e is ExcalidrawLinearElement =>
  (e.type === "arrow" || e.type === "line") && !formaDe(e);

/** Un texto suelto: no el de dentro de una forma ni el de una flecha. */
const esTextoSuelto = (e: ExcalidrawElement): e is ExcalidrawTextElement =>
  e.type === "text" && !(e as ExcalidrawTextElement).containerId;

/** Una FICHA: de «Adjuntar», de «Redes sociales» o una web incrustada de Excalidraw. */
const esFicha = (e: ExcalidrawElement) =>
  e.type === "embeddable" ||
  e.type === "iframe" ||
  (e.type === "image" && (!!datosAdjunto(e.customData) || !!datosPublicacion(e.customData)));

/** Una imagen de verdad (no una ficha, que también es una imagen de Excalidraw). */
const esImagen = (e: ExcalidrawElement) => e.type === "image" && !esFicha(e);

/** El lápiz de un trazo (los de antes del estuche dibujan como el bolígrafo). */
const lapizDe = (e: ExcalidrawElement): PizarraTipoLapiz => {
  const tipo = e.customData?.pizarraLapiz;
  return tipo === "rotulador" || tipo === "subrayador" ? tipo : "boligrafo";
};

/** Lo que admite RELLENO en una mezcla: formas. */
const esRellenable = (e: ExcalidrawElement) => !!formaDe(e);
/** Lo que admite BORDE en una mezcla: formas, flechas y líneas. */
const esBordeable = (e: ExcalidrawElement) => !!formaDe(e) || esFlecha(e);

/**
 * Los elementos por id, UNA vez por escena (AU-31, auditoría 3): la lista de
 * Excalidraw es la misma mientras no cambia lo que hay (lo que se mueve se
 * cambia en el sitio), así que el mapa sirve hasta que llega otra lista. Antes
 * se rehacía (2.000 cosas) en cada movimiento de la vista con algo elegido.
 */
const mapas = new WeakMap<readonly ExcalidrawElement[], Map<string, ExcalidrawElement>>();
const mapaDe = (elementos: readonly ExcalidrawElement[]) => {
  let mapa = mapas.get(elementos);
  if (!mapa) {
    mapa = new Map(elementos.map((e) => [e.id, e] as const));
    mapas.set(elementos, mapa);
  }
  return mapa;
};

/** El texto de dentro de una forma, una nota o una flecha (por su `boundElements`: sin recorrer la pizarra). */
export const textoDentroDe = (api: ExcalidrawImperativeAPI, e: ExcalidrawElement) => {
  const id = e.boundElements?.find((b) => b.type === "text")?.id;
  const t = id ? mapaDe(api.getSceneElements()).get(id) : undefined;
  return t && t.type === "text" && !t.isDeleted ? (t as ExcalidrawTextElement) : null;
};

/** El texto de una cosa: ella misma si es un texto, o el de dentro. */
const textoDe = (api: ExcalidrawImperativeAPI, e: ExcalidrawElement) =>
  e.type === "text" ? (e as ExcalidrawTextElement) : textoDentroDe(api, e);

function leerInfo(api: ExcalidrawImperativeAPI): Info | null {
  const contenedor = document.querySelector<HTMLElement>(".excalidraw");
  if (!contenedor) return null;
  // Plan 21 (opción B de Alejandro): en el móvil también, abajo
  const movil = contenedor.classList.contains("excalidraw--mobile");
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
    // recortando una imagen: lo de Excalidraw (sus asas)
    s.croppingElementId ||
    // arrastrando un punto de una flecha
    s.selectedLinearElement?.isDragging ||
    // con el candado de la herramienta, «Texto» sigue elegido mientras se escribe
    (s.activeTool.type !== "selection" && !(s.activeTool.type === "text" && s.editingTextElement))
  ) {
    return null;
  }
  const ids = new Set(Object.keys(s.selectedElementIds).filter((id) => s.selectedElementIds[id]));
  const editando = s.editingTextElement as ExcalidrawTextElement | null;
  // sin nada elegido, nada que recorrer (AU-31)
  if (!ids.size && !editando) return null;
  const porId = mapaDe(api.getSceneElements());
  // escribiendo, Excalidraw deja la selección vacía: cuenta lo que se escribe (o
  // su forma). Ojo: `editingTextElement` es una foto vieja; el de verdad, `porId`
  if (editando?.containerId) ids.add(editando.containerId);
  else if (editando) ids.add(editando.id);
  const contenedorDe = (e: ExcalidrawElement) => (e.type === "text" ? (e as ExcalidrawTextElement).containerId : null);
  /** El texto de dentro de una forma, una nota o una flecha (el de verdad, de la escena). */
  const textoDentro = (e: ExcalidrawElement) => textoDentroDe(api, e);
  const elegidos = [...ids].map((id) => porId.get(id)).filter((e): e is ExcalidrawElement => !!e);
  // el texto de dentro de una forma elegida no cuenta aparte
  let formas = elegidos.filter((e) => {
    const suyo = contenedorDe(e);
    return !(suyo && ids.has(suyo));
  });
  if (!formas.length) return null;
  const base: Omit<Info, "formas"> = {
    contenedor,
    movil,
    texto: null,
    editando: false,
    nativas: false,
    bloqueadas: false,
    flechas: false,
    ajustan: false,
    grupo: false,
    plegado: false,
    puedeAgrupar: false,
    motivoNoAgrupar: null,
    conGrupos: false,
    mezcla: false,
    trazos: false,
    imagenes: false,
    fichas: false,
    alinear: { alinear: false, repartir: false },
    textos: false,
    conTexto: false,
  };
  // Algo BLOQUEADO, sea lo que sea (forma, texto, dibujo, flecha, imagen): la
  // barra enseña solo el candado. Se elige con un clic (useClicBloqueado).
  if (!editando && formas.every((e) => e.locked)) {
    return { ...base, formas, bloqueadas: true };
  }
  // AU-51 (auditoría 3): con algo bloqueado Y algo libre, la barra es la de lo
  // LIBRE y solo lo cambia a ello (antes pintaba también lo bloqueado). Las
  // acciones de Excalidraw se lo saltan también (vendor `pizarraEjecutarAccion`)
  if (formas.some((e) => e.locked)) formas = formas.filter((e) => !e.locked);
  // «Agrupar» con lo elegido: dónde iría el grupo nuevo (dentro del grupo común,
  // si lo hay) y, si pasaría de 5 niveles de grupos, por qué no (sale apagado)
  const motivoAgrupar = () =>
    pizarraAgruparEn(
      api.getSceneElements().filter((e) => !e.isDeleted),
      formas.map((e) => e.id),
    ).motivo;
  // Un GRUPO (Plan 8): su barra. Con más cosas a la vez, la barrita de las
  // mezclas, con «Agrupar» (grupos dentro de grupos, 2026-11-10: los elegidos
  // quedan dentro del nuevo) pero sin «Juntar»
  if (formas.some(esGrupo)) {
    if (editando) return null;
    if (formas.length === 1) return { ...base, formas, grupo: true, plegado: esPlegado(formas[0]) };
    return {
      ...base,
      formas,
      mezcla: true,
      alinear: puedeAlinear(formas, false),
      puedeAgrupar: true,
      conGrupos: true,
      motivoNoAgrupar: motivoAgrupar(),
    };
  }
  // «Agrupar» (1 A): con dos o más cosas elegidas y sin estar escribiendo
  const puedeAgrupar = !editando && formas.length >= 2;
  if (puedeAgrupar) base.motivoNoAgrupar = motivoAgrupar();
  // «Alinear y repartir» (Plan 13), junto a «Agrupar»
  const alinear = puedeAlinear(formas, !!editando);
  // Flechas y líneas: su barra. Escribiendo su texto, también, con lo del texto
  // (2026-09-29: antes salía el panel de Excalidraw)
  if (formas.every(esFlecha)) {
    // sin escribir, si TODAS llevan texto, lo del texto también (2026-09-29,
    // como una forma con texto): se lee el de la primera
    const suTexto = editando
      ? ((porId.get(editando.id) as ExcalidrawTextElement | undefined) ?? editando)
      : formas.every((e) => textoDentro(e))
        ? textoDentro(formas[0])
        : null;
    return { ...base, formas, texto: suTexto, editando: !!editando, flechas: true, puedeAgrupar, alinear };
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
      alinear,
    };
  }
  // Plan 13: iconos, gráficos o tablas de UNA clase y sin bloquear: su barra es
  // la suya (piezas/BarraPieza.tsx). Mezclados, la barrita de las mezclas
  if (formas.every(esPieza)) {
    const clase = pizarraPiezaDe(formas[0]);
    if (formas.every((e) => pizarraPiezaDe(e) === clase) && !formas.some((e) => e.locked)) return null;
    return { ...base, formas, mezcla: true, puedeAgrupar, alinear };
  }
  // Trazos a mano, imágenes y fichas: su barra (2026-09-29)
  if (formas.every((e) => e.type === "freedraw")) return { ...base, formas, trazos: true, puedeAgrupar, alinear };
  if (formas.every(esImagen)) return { ...base, formas, imagenes: true, puedeAgrupar, alinear };
  if (formas.every(esFicha)) return { ...base, formas, fichas: true, puedeAgrupar, alinear };
  // Una MEZCLA (forma + tabla, texto + flecha…): su barrita (opción A)
  if (!formas.every((e) => formaDe(e))) {
    if (editando) return null;
    // todo con texto (textos sueltos y cosas con texto dentro): Letra y Tamaño
    const textoDe = (e: ExcalidrawElement) => (esTextoSuelto(e) ? e : textoDentro(e));
    const conTexto = formas.every((e) => !!textoDe(e) && !esPieza(e));
    return {
      ...base,
      formas,
      mezcla: true,
      puedeAgrupar,
      alinear,
      conTexto,
      texto: conTexto ? (textoDe(formas[0]) as ExcalidrawTextElement) : null,
    };
  }
  if (editando && !editando.containerId) return null;
  const primera = formas[0];
  const texto = editando && editando.containerId === primera.id ? editando : textoDentro(primera);
  return {
    ...base,
    formas,
    texto,
    editando: !!editando,
    nativas: formas.every(esNativa),
    bloqueadas: formas.every((e) => e.locked),
    ajustan: formas.every(pizarraEncoge),
    puedeAgrupar,
    alinear,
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
    info.movil,
  ].join("|");
}

/** Lo común de todas las formas elegidas (o `null` si varía). */
const comun = <T,>(formas: readonly ExcalidrawElement[], leer: (e: ExcalidrawElement) => T): T | null => {
  if (!formas.length) return null;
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
/** La acción de Excalidraw de cada botón de «Formato». */
const ACCION_MARCA: Record<Marca, string> = {
  negrita: "toggleTextBold",
  cursiva: "toggleTextItalic",
  subrayado: "toggleTextUnderline",
  tachado: "toggleTextStrike",
};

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
    // Plan 21: al pasar a móvil (o volver), Excalidraw cambia su clase sin avisar
    const contenedor = document.querySelector<HTMLElement>(".excalidraw");
    const clase = new MutationObserver(mirar);
    if (contenedor) clase.observe(contenedor, { attributes: true, attributeFilter: ["class"] });
    const quitar = api.onChange(mirar);
    return () => {
      clase.disconnect();
      quitar();
    };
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
  // la barra como estado también, para deslizarla (Plan 21, en el móvil)
  const [elBarra, setElBarra] = useState<HTMLDivElement | null>(null);
  const ponerBarra = useCallback((el: HTMLDivElement | null) => {
    barra.current = el;
    setElBarra(el);
  }, []);
  // AU-1 / AU-11: lo que se abre en la barra (ventanitas, «⋯», letreros), siempre a la vista
  useEncajarAbiertos(barra);
  // Plan 21: en el móvil se desliza con el dedo; por qué lado hay más, en `data-mas`
  useDeslizar(info.movil ? elBarra : null, true, (mas) => {
    const b = barra.current;
    if (!b) return;
    if (mas) b.dataset.mas = mas;
    else delete b.dataset.mas;
  });
  const nombres = useNombreAlPasar();
  const { formas, texto, contenedor } = info;
  // AU-14 (auditoría 3): la ventanita es de ESTA selección entera. Antes solo
  // se cerraba si cambiaba la PRIMERA elegida: con «Cambiar forma» abierta,
  // Ctrl+A y «Círculo» volvían óvalos también un texto, una nota y una flecha
  const primeraId = formas.map((e) => e.id).join(",");
  // una flecha con texto (Ctrl+K le pone el enlace, como a una forma)
  const flechaConTexto = info.flechas && !!info.texto;
  const abierta = ventana?.de === primeraId ? ventana.cual : null;
  const setAbierta = (cual: Ventanita | null | ((antes: Ventanita | null) => Ventanita | null)) =>
    setVentana((antes) => {
      const previa = antes?.de === primeraId ? antes.cual : null;
      const nueva = typeof cual === "function" ? cual(previa) : cual;
      return nueva ? { de: primeraId, cual: nueva } : null;
    });
  // «Ya usados»: recorre toda la pizarra, así que solo con una ventanita abierta (AU-31)
  const usados = useColoresUsados(api, abierta !== null);
  // ¿hay algún texto al que dar formato? (AU-39: si no, lo del texto, apagado con su motivo)
  const hayTexto = info.editando || !!texto || formas.some((e) => !!textoDe(api, e));

  // Escape o un clic fuera cierran la ventanita; Ctrl+K abre la del enlace
  useEffect(() => {
    const alTecla = (e: KeyboardEvent) => {
      if (e.key === "Escape" && abierta) {
        // en una casilla de la ventanita, Escape es suyo: deja lo escrito como
        // estaba y sale de ella; el siguiente Escape ya cierra la ventanita
        // (la misma regla en todas las barras: components/comunes/escape.ts)
        if (esCasillaDe(e.target, barra.current)) return;
        e.preventDefault();
        e.stopPropagation();
        setVentana(null);
        return;
      }
      // escribiendo en los «Apuntes» (Plan 10), Ctrl+K no es de la forma elegida
      const enApuntes = e.target instanceof Element && !!e.target.closest(PANELES_LATERALES);
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k" && !enApuntes) {
        // AU-42 (auditoría 3): Ctrl+K es SOLO el enlace de esta barra. Antes lo
        // atendía también Excalidraw y salían dos cuadros (el suyo tapando la barra)
        e.preventDefault();
        e.stopPropagation();
        if ((info.nativas || info.ajustan || info.textos || (info.flechas && flechaConTexto)) && hayTexto) {
          setVentana({ de: primeraId, cual: "enlace" });
        }
      }
    };
    const alPulsar = (e: PointerEvent) => {
      if (abierta && barra.current && (!barra.current.contains(e.target as Node) || abreUnaLista(e.target))) setVentana(null);
    };
    // «Insertar enlace» del clic derecho: el mismo que el de aquí (vendor actionLink.tsx)
    const alPedirEnlace = () => {
      if (hayTexto) setVentana({ de: primeraId, cual: "enlace" });
    };
    document.addEventListener("keydown", alTecla, true);
    document.addEventListener("pointerdown", alPulsar, true);
    window.addEventListener("pizarra-insertar-enlace", alPedirEnlace);
    return () => {
      document.removeEventListener("keydown", alTecla, true);
      document.removeEventListener("pointerdown", alPulsar, true);
      window.removeEventListener("pizarra-insertar-enlace", alPedirEnlace);
    };
  }, [abierta, info.nativas, info.ajustan, info.textos, info.flechas, flechaConTexto, primeraId, hayTexto]);

  // Mientras se arrastra un «+» (o está su menú), la barra no estorba
  const claveGesto = useSyncExternalStore(suscribirGestoUnir, claveGestoUnir, () => "");
  const escondida = /^(arrastrando|menu):/.test(claveGesto);
  // Plan 13: escribiendo, lo elegido cambia el tamaño que enseña «Tamaño»
  useSyncExternalStore(subscribeActiveRichTextEditor, getActiveRichTextEditorVersion, () => 0);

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
      // Plan 21: en el móvil no va encima de lo elegido: abajo, por CSS
      if (!b || info.movil) return;
      const alto = b.offsetHeight;
      const ancho = b.offsetWidth;
      const encima = arriba - hueco - alto >= MARGEN;
      // AU-1 (auditoría 3): si tampoco cabe debajo (algo alto en una pantalla
      // baja), dentro de la pizarra aunque tape lo elegido (antes se salía)
      const top = Math.round(
        encima
          ? arriba - hueco - alto
          : Math.min(abajo + HUECO_ABAJO, Math.max(MARGEN, contenedor.clientHeight - alto - MARGEN)),
      );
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
    info.ajustan,
    info.grupo,
    info.plegado,
    info.puedeAgrupar,
    info.motivoNoAgrupar,
    info.conGrupos,
    info.mezcla,
    info.trazos,
    info.imagenes,
    info.fichas,
    info.flechas,
    info.editando,
    info.alinear.alinear,
    info.alinear.repartir,
    info.textos,
    info.movil,
  ]);
  const sitio = info.movil
    ? // Plan 21: en el móvil, abajo (lo pone el CSS con `data-movil`)
      escondida
      ? { visibility: "hidden" as const }
      : undefined
    : pos && !escondida
      ? { left: pos.left, top: pos.top }
      : { left: pos?.left ?? centro, top: pos?.top ?? arriba, visibility: "hidden" as const };
  // Lo común de la barra en todas sus variantes. En el móvil: abajo, deslizando
  // con el dedo (`data-mas`, el difuminado) y apartada al encajar (`pizarraMargenes`)
  const raiz = {
    ref: ponerBarra,
    style: sitio,
    "data-movil": info.movil || undefined,
    "data-pizarra-abajo": info.movil ? "" : undefined,
  };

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
  /** Lo mismo, sobre algunas de las elegidas (en una mezcla, las que admiten ese color). */
  const previsualizarEn = (nombreAccion: string, valor: unknown, ids: readonly string[]) => {
    api.pizarraEjecutarAccion(nombreAccion as NombreAccion, valor, ids, { provisional: true });
  };
  /**
   * La opacidad de un trazo (2026-09-29): Excalidraw no deja lanzar su acción
   * desde fuera, así que se cambia aquí. Mientras se arrastra la barra, se VE
   * sin paso de deshacer (EVENTUALLY); al soltar, UN paso desde antes de empezar
   * (el historial compara con su última foto, que lo provisional no mueve).
   */
  const cambiarOpacidad = (opacidad: number, provisional: boolean) => {
    const quiero = new Set(formas.map((e) => e.id));
    const lista = api
      .getSceneElementsIncludingDeleted()
      .map((e) => (quiero.has(e.id) && !e.isDeleted ? newElementWith(e, { opacity: opacidad }) : e));
    if (provisional) api.updateScene({ elements: lista, captureUpdate: CaptureUpdateAction.EVENTUALLY });
    else api.pizarraReemplazarConHistorial(lista);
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
  // Plan 13: la foto de dentro (todas con foto, todas hueco vacío, o ninguna)
  const idsFormas = formas.map((e) => e.id);
  const admiteFoto = !info.mezcla && formas.every((e) => api.pizarraAdmiteFoto(e));
  const fotoDe = (e: ExcalidrawElement) => e.customData?.pizarraFoto as { hueco?: boolean; fileId?: string } | undefined;
  const estadoFoto: EstadoFoto = formas.every((e) => fotoDe(e)?.fileId)
    ? "foto"
    : formas.every((e) => fotoDe(e)?.hueco)
      ? "hueco"
      : "no";
  // En una MEZCLA, el relleno y el borde solo van a lo que los admite
  // (2026-09-29, opción A); si no, a todas
  const rellenables = info.mezcla ? formas.filter(esRellenable) : formas;
  const bordeables = info.mezcla ? formas.filter(esBordeable) : formas;
  const idsRellenables = rellenables.map((e) => e.id);
  const idsBordeables = bordeables.map((e) => e.id);
  /** «Sin borde», a una flecha no (desaparecería). */
  const idsParaBorde = (color: string) =>
    color === "transparent" ? bordeables.filter((e) => !esFlecha(e)).map((e) => e.id) : idsBordeables;
  const relleno = comun(rellenables, (e) => e.backgroundColor);
  const borde = comun(bordeables, (e) => e.strokeColor);
  const grosor = comun(bordeables, (e) => e.strokeWidth);
  const estilo = comun(bordeables, (e) => e.strokeStyle);
  const redondeadas = comun(bordeables, (e) => !!e.roundness);
  // (las de silueta no: su silueta ya es la que es, Plan 13)
  const conEsquinas = bordeables.length > 0 && bordeables.every(
    (e) => (e.type === "rectangle" && !e.customData?.pizarraSilueta) || e.type === "diamond",
  );
  // AU-38 (auditoría 3): con varias cosas con texto, la letra y el tamaño que
  // tienen TODAS, o «—» (antes, los de la primera)
  const textosElegidos =
    !info.editando && formas.length > 1
      ? formas.map((e) => textoDe(api, e)).filter((t): t is ExcalidrawTextElement => !!t)
      : [];
  const variasConTexto = textosElegidos.length > 1;
  const letra = variasConTexto
    ? comun(textosElegidos, (e) => (e as ExcalidrawTextElement).fontFamily)
    : (texto?.fontFamily ?? s.currentItemFontFamily);
  // Plan 13: escribiendo con palabras elegidas, el tamaño de ESAS (`null`: varios)
  // (Plan 17: también dentro de una forma; antes, en una nota no)
  const proporcion = info.editando ? getPizarraTamanoElegido() : undefined;
  const tamanoComun = variasConTexto
    ? comun(textosElegidos, (e) => Math.round((e as ExcalidrawTextElement).fontSize))
    : undefined;
  const tamano =
    tamanoComun ??
    (texto && proporcion ? Math.round(texto.fontSize * proporcion) : texto ? Math.round(texto.fontSize) : s.currentItemFontSize);
  const tamanoMezclado = proporcion === null || tamanoComun === null;
  // Plan 17: el TOPE de las formas: 0 = «Auto» en todas; null = distintos
  const tope = comun(formas, (e) => pizarraTopeDe(e) ?? 0);
  // escribiendo con palabras elegidas, «Tamaño» es el de ESAS palabras (Plan 13)
  const porPalabras = proporcion !== undefined;
  // sin texto todavía: el de dentro de una forma sale centrado (Excalidraw)
  const alinear = (texto?.textAlign ?? "center") as Alinear;
  // lo que tiene puesto (2026-09-29): «Formato» lo marca
  const marcasTexto =
    abierta === "formato" || abierta === "colorTexto" || abierta === "enlace"
      ? getPizarraFormato(api.getSceneElements(), {
          editingTextElement: s.editingTextElement,
          selectedElementIds: Object.fromEntries(formas.map((e) => [e.id, true] as const)),
        })
      : null;
  const formato = marcasTexto && {
    negrita: marcasTexto.bold,
    cursiva: marcasTexto.italic,
    subrayado: marcasTexto.underline,
    tachado: marcasTexto.strike,
    list: marcasTexto.list,
    highlight: marcasTexto.highlight,
    link: marcasTexto.link,
  };
  /**
   * «Automático» en Color del texto: a cada cosa, la letra que se lea sobre su
   * relleno (blanca sobre uno oscuro; si no, la tinta del tema). Escribiendo, a
   * lo elegido de lo que se escribe.
   */
  const ponerLetraLegible = () => {
    const tinta = temaElegido().tinta;
    const letraSobre = (e: ExcalidrawElement) => {
      const fondo = e.type === "text" ? "transparent" : e.backgroundColor;
      const alfa = /^#[0-9a-f]{8}$/i.test(fondo) ? parseInt(fondo.slice(7, 9), 16) / 255 : 1;
      return /^#[0-9a-f]{6}/i.test(fondo) && alfa >= 0.5 && luz(fondo) < 0.3 ? "#ffffff" : tinta;
    };
    if (info.editando) {
      accion("pizarraColorTexto", { color: letraSobre(formas[0]) });
      return;
    }
    const porColor = new Map<string, string[]>();
    for (const e of formas) porColor.set(letraSobre(e), [...(porColor.get(letraSobre(e)) ?? []), e.id]);
    for (const [color, ids] of porColor) accionEn("pizarraColorTexto", { color }, ids);
  };
  // una MEZCLA con texto (2026-09-29): la letra y el tamaño comunes (o «—»)
  const textosMezcla = info.conTexto
    ? formas.map((e) => textoDe(api, e)).filter((t): t is ExcalidrawTextElement => !!t)
    : [];
  const letraMezcla = comun(textosMezcla, (e) => (e as ExcalidrawTextElement).fontFamily);
  const tamanoMezcla = comun(textosMezcla, (e) => Math.round((e as ExcalidrawTextElement).fontSize));
  const colorTexto = texto?.strokeColor ?? s.currentItemStrokeColor;
  // de las flechas (en las formas no se usan)
  const tipoFlecha = comun(formas, (e): IdFlecha =>
    (e as ExcalidrawArrowElement).elbowed ? "codo" : e.roundness ? "curva" : "recta",
  );
  const puntaInicio = comun(formas, (e) => (e as ExcalidrawLinearElement).startArrowhead ?? null);
  const puntaFin = comun(formas, (e) => (e as ExcalidrawLinearElement).endArrowhead ?? null);
  const soloFlechas = formas.every((e) => e.type === "arrow");
  // las puntas, solo en las flechas (una línea de antes no tiene)
  const sinPuntas = soloFlechas
    ? undefined
    : formas.some((e) => e.type === "arrow")
      ? "elige solo flechas: una línea no tiene puntas"
      : "una línea no tiene puntas";
  // de los trazos a mano: su lápiz (el del primero, si son distintos), el
  // grosor como lo cuenta el estuche (px al 100 %) y la opacidad
  const lapiz = LAPICES.find((l) => l.tipo === lapizDe(formas[0])) ?? LAPICES[0];
  const grosorTrazo = comun(formas, (e) => Math.round(e.strokeWidth * PIZARRA_ANCHO_POR_STROKE_WIDTH));
  const opacidadTrazo = comun(formas, (e) => e.opacity);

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
        destino.nativa.tipo !== "ellipse" && !destino.nativa.silueta && cambian.every((e) => !!e.roundness),
        // Plan 13: la silueta (o ninguna, para volver a un rectángulo normal)
        destino.nativa.silueta ?? null,
      );
      return;
    }
    // sustituir pieza a pieza (Plan 7): mismo estilo, y el MISMO id, las mismas
    // flechas, grupo, marco y capa; la caja, la de `cajaAlCambiar` (a cuadrado,
    // lados iguales). En UN paso de deshacer.
    api.pizarraSustituirForma(
      cambian.map((e) => ({
        viejoId: e.id,
        // Plan 13: la foto de dentro (o el hueco) se queda
        nuevo: conFotoDe(
          conEsquinasDe(
            construirForma(destino, cajaAlCambiar(destino, cajaDe(e)), { ...estiloDe(e), roughness: 0 }),
            destino,
            e,
          ),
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
    // solo con el ratón, como en la barra de herramientas y la de las piezas
    // (con el dedo, el nombre se quedaría pegado encima)
    if (!b || e.pointerType !== "mouse" || info.movil) return;
    setNombre({ texto: etiqueta, left: r.left - b.left + r.width / 2 });
  };

  const boton = (
    etiqueta: string,
    icono: ReactNode,
    alPulsar: () => void,
    // `apagado`: se ve pero no se puede usar, y dice por qué al pasar el ratón
    // (decisión 4 A de Alejandro: nada desaparece sin explicación)
    opciones: { pulsado?: boolean; ancho?: boolean; texto?: boolean; ventanita?: Ventanita; apagado?: string } = {},
  ) => (
    <button
      key={etiqueta}
      type="button"
      className={`pizarra-barra-forma__boton${opciones.ancho ? " pizarra-barra-forma__boton--ancho" : ""}${
        opciones.texto ? " pizarra-barra-forma__boton--texto" : ""
      }`}
      aria-label={opciones.apagado ? `${etiqueta}: ${opciones.apagado}` : etiqueta}
      aria-disabled={opciones.apagado ? true : undefined}
      aria-pressed={opciones.pulsado ?? (opciones.ventanita ? abierta === opciones.ventanita : undefined)}
      aria-expanded={opciones.ventanita ? abierta === opciones.ventanita : undefined}
      onMouseDown={sinFoco}
      onPointerEnter={(e) => mostrarNombre(e, opciones.apagado ? `${etiqueta}: ${opciones.apagado}` : etiqueta)}
      onPointerLeave={() => setNombre(null)}
      onClick={() => {
        setNombre(null);
        if (!opciones.apagado) alPulsar();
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
        className="pizarra-barra-forma pizarra-mantener-edicion"
        role="toolbar"
        aria-label="Forma"
        {...raiz}
      >
        {boton("Desbloquear (Ctrl+Mayús+L)", <IconoCandadoCerrado />, () => accionForma("toggleElementLock"), { pulsado: true })}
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
            onClick={() => accionEn("changeStrokeStyle", valor, idsBordeables)}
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
            onClick={() => accionEn("changeStrokeWidth", g, idsBordeables)}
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
        alCambiar={(g) => accionEn("changeStrokeWidth", g, idsBordeables)}
        alPrevisualizar={(g) => previsualizarEn("changeStrokeWidth", g, idsBordeables)}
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
        return (
          <PanelRelleno
            relleno={relleno}
            usados={usados}
            alCambiar={(color) => {
              accionEn("pizarraRelleno", { color }, idsRellenables);
              alLienzo();
            }}
            alPrevisualizar={(color) => previsualizarEn("pizarraRelleno", { color }, idsRellenables)}
            foto={
              // Plan 13: «Hueco para foto», debajo de «Otro color…» (3 B)
              admiteFoto ? (
                <FilasFoto
                  estado={estadoFoto}
                  // AU-59: a las que ya tienen foto, se les deja
                  alHueco={() => void api.pizarraPonerFoto(formas.filter((e) => !fotoDe(e)?.fileId).map((e) => e.id), null)}
                  alElegir={(archivo) => {
                    void api.pizarraPonerFoto(idsFormas, archivo);
                    setAbierta(null);
                    alLienzo();
                  }}
                  alQuitar={() => void api.pizarraPonerFoto(idsFormas, null)}
                />
              ) : null
            }
            conFoto={estadoFoto !== "no"}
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
                      onClick={() => accionEn("changeRoundness", valor ? "round" : "sharp", idsBordeables)}
                    >
                      <IconoEsquina redonda={valor} />
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="pizarra-estuche__titulo">Color del borde</div>
            <Colores
              colores={bordesDe(temaElegido())}
              elegido={borde}
              sinColor="Sin borde"
              lista="comun"
              usados={usados}
              alElegir={(color) => {
                accionEn("pizarraColorBorde", { color }, idsParaBorde(color));
                alLienzo();
              }}
              alPrevisualizar={(color) => previsualizarEn("pizarraColorBorde", { color }, idsParaBorde(color))}
            />
          </>
        );
      case "tipoFlecha":
        // EL menú de la barra, como «Tipo de gráfico» (2026-09-29): el elegido en
        // negro; «En codo» con una línea, apagado con su motivo
        return (
          <div className="pizarra-barra-forma__menu" role="menu">
            {TIPOS.map((t) => {
              const motivo = t.id === "codo" && !soloFlechas ? "solo las flechas pueden ir en codo" : undefined;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={tipoFlecha === t.id}
                  aria-disabled={motivo ? true : undefined}
                  data-nombre={motivo}
                  onMouseDown={sinFoco}
                  onClick={() => {
                    if (motivo) return;
                    cambiarTipoFlecha(t.id);
                    setAbierta(null);
                    alLienzo();
                  }}
                >
                  <IconoTipoFlecha id={t.id} />
                  <span>{t.nombre}</span>
                </button>
              );
            })}
          </div>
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
              colores={bordesDe(temaElegido())}
              elegido={borde}
              lista="comun"
              usados={usados}
              alElegir={(color) => {
                accionForma("pizarraColorBorde", { color });
                alLienzo();
              }}
              alPrevisualizar={(color) => previsualizarForma("pizarraColorBorde", { color })}
            />
          </>
        );
      case "estilo":
        return estiloYGrosor(soloFlechas ? "Estilo de la flecha" : "Estilo de la línea");
      case "formato":
        return (
          <BotonesFormato
            marcas={formato}
            alPulsar={(marca) => accion(ACCION_MARCA[marca])}
            listas={{
              actual: formato?.list ?? null,
              alPulsar: (lista) => accion("changeRichText", { type: "list", list: lista }),
            }}
          />
        );
      case "alinearElementos":
        return (
          <VentanitaAlinear
            puede={info.alinear}
            alPulsar={(nombreAccion) => {
              api.pizarraEjecutarAccion(nombreAccion as NombreAccion);
              alLienzo();
            }}
          />
        );
      case "alinearTexto":
        return (
          <>
            <div className="pizarra-estuche__titulo">Horizontal</div>
            <BotonesAlinear valor={alinear} alPulsar={(valor) => accion("changeTextAlign", valor)} />
            {/* en un texto suelto o en el de una flecha, «arriba/abajo» no hace nada */}
            {!info.textos && !info.flechas && (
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
              colores={textosDe(temaElegido())}
              elegido={colorTexto}
              lista="comun"
              usados={usados}
              alElegir={(color) => {
                accion("pizarraColorTexto", { color });
                alLienzo();
              }}
              // escribiendo va a las palabras elegidas: ahí, sin vista previa
              alPrevisualizar={info.editando ? undefined : (color) => previsualizarForma("pizarraColorTexto", { color })}
              // el que se lea: blanco sobre un relleno oscuro y la tinta del
              // tema en lo demás (decisión 3 A: su muestra, la «A» a medias).
              // Nunca sale MARCADO, a propósito: aquí es una orden (pone UNA vez
              // la letra que se lee), no un estado; un texto negro sobre blanco
              // es «Negro», aunque también sea lo automático. En la tabla sí es
              // un estado (la casilla sin color propio) y sí se marca
              automatico={{
                nombre: "Automático (blanco sobre un fondo oscuro)",
                marcado: false,
                alElegir: () => {
                  ponerLetraLegible();
                  alLienzo();
                },
              }}
            />
            <div className="pizarra-estuche__titulo">Resaltado</div>
            {/* el MISMO que el subrayador del estuche (2026-09-29), y marca el que tiene */}
            <Colores
              colores={resaltadosDe(temaElegido())}
              elegido={formato ? (formato.highlight === undefined ? null : formato.highlight ?? "transparent") : null}
              sinColor="Sin resaltar"
              // Plan 27: los pálidos (resaltado, grupos, fondo del lienzo) tienen su propia lista
              lista="palidos"
              usados={usados}
              alElegir={(c) => accion("changeRichText", { type: "highlight", color: c === "transparent" ? null : c })}
            />
          </>
        );
      case "enlace":
        return (
          <PanelEnlace
            actual={formato?.link}
            alGuardar={(link) => {
              accion("changeRichText", { type: "link", link });
              setAbierta(null);
              alLienzo();
            }}
            alCerrar={() => {
              setAbierta(null);
              alLienzo();
            }}
          />
        );
      case "colorGrupo":
        return (
          <>
            <div className="pizarra-estuche__titulo">Color del grupo</div>
            <Colores
              colores={gruposDe(temaElegido())}
              elegido={relleno}
              lista="palidos"
              usados={usados}
              alElegir={(color) => {
                accionForma("pizarraRelleno", { color });
                alLienzo();
              }}
              alPrevisualizar={(color) => previsualizarForma("pizarraRelleno", { color })}
            />
          </>
        );
      // El trazo a mano: lo mismo que su lápiz en el estuche de Dibujo
      case "colorTrazo":
        return (
          <>
            <div className="pizarra-estuche__titulo">Color</div>
            <Colores
              colores={coloresLapiz(lapiz.tipo, temaElegido())}
              elegido={borde}
              // la lista de SU lápiz (con varios trazos de lápices distintos, la del primero)
              lista={lapiz.tipo}
              usados={usados}
              alElegir={(color) => {
                accionForma("pizarraColorBorde", { color });
                alLienzo();
              }}
              alPrevisualizar={(color) => previsualizarForma("pizarraColorBorde", { color })}
            />
          </>
        );
      case "grosorTrazo":
        return (
          <>
            <div className="pizarra-estuche__titulo">Grosor</div>
            <div className="pizarra-estuche__grosores">
              {lapiz.grosores.map((g, i) => (
                <button
                  key={g}
                  type="button"
                  className="pizarra-estuche__grosor"
                  aria-label={`Grosor ${g}`}
                  data-nombre={`Grosor ${g}`}
                  aria-pressed={g === grosorTrazo}
                  onMouseDown={sinFoco}
                  onClick={() => accionForma("changeStrokeWidth", g / PIZARRA_ANCHO_POR_STROKE_WIDTH)}
                >
                  <i
                    style={{
                      width: PUNTOS_GROSOR[i],
                      height: PUNTOS_GROSOR[i],
                      backgroundColor: borde ?? lapiz.inicial.color,
                    }}
                  />
                </button>
              ))}
            </div>
            <BarraYCasilla
              valor={grosorTrazo ?? lapiz.inicial.grosor}
              min={1}
              max={100}
              etiqueta="Grosor"
              alCambiar={(g) => accionForma("changeStrokeWidth", g / PIZARRA_ANCHO_POR_STROKE_WIDTH)}
              alPrevisualizar={(g) => previsualizarForma("changeStrokeWidth", g / PIZARRA_ANCHO_POR_STROKE_WIDTH)}
            />
          </>
        );
      case "opacidadTrazo":
        return (
          <>
            <div className="pizarra-estuche__titulo">Opacidad</div>
            <BarraYCasilla
              valor={opacidadTrazo ?? 100}
              min={10}
              max={100}
              etiqueta="Opacidad"
              alCambiar={(v) => cambiarOpacidad(v, false)}
              alPrevisualizar={(v) => cambiarOpacidad(v, true)}
            />
          </>
        );
      case "mas":
        return (
          <div className="pizarra-barra-forma__menu" role="menu">
            {opcionesMas({
              // el grupo va siempre debajo de lo suyo: solo duplicar y eliminar
              soloDuplicarYEliminar: !!info.grupo,
              // copiar y pegar estilo, donde hay estilo (no en mezclas, imágenes ni fichas)
              conEstilo: !info.mezcla && !info.imagenes && !info.fichas,
              // lo que resaltó el subrayador en el nombre del grupo (Plan 23)
              quitarResaltado: !!info.grupo && formas.some((e) => pizarraGrupoConResaltado(e)),
            }).map((o) => (
              <button
                key={o.accion}
                type="button"
                role="menuitem"
                className={o.peligro ? "pizarra-menu__peligro" : undefined}
                onMouseDown={sinFoco}
                onClick={() => {
                  // AU-15 (auditoría 3): escribiendo, primero se termina de
                  // escribir (antes, «Eliminar» dejaba el texto vivo y huérfano)
                  if (api.getAppState().editingTextElement) api.pizarraTerminarTexto();
                  if (o.accion === ACCION_QUITAR_RESALTADO) {
                    // UN paso de deshacer, como un botón de Excalidraw
                    const ids = new Set(formas.map((e) => e.id));
                    api.pizarraReemplazarConHistorial(
                      api.getSceneElementsIncludingDeleted().map((e) =>
                        ids.has(e.id) && pizarraGrupoConResaltado(e)
                          ? newElementWith(e, {
                              customData: pizarraDatosGrupoSinResaltado(e, getFrameLikeTitle(e as never)),
                            })
                          : e,
                      ),
                    );
                    setAbierta(null);
                    alLienzo();
                    return;
                  }
                  accionForma(o.accion);
                  setAbierta(null);
                  alLienzo();
                }}
              >
                {o.icono}
                <span>{o.texto}</span>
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
    "alinearElementos",
    "colorTrazo",
    "grosorTrazo",
    "opacidadTrazo",
    // AU-2: del ancho de las demás (medía 230)
    "formato",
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

  // Letra, Tamaño, Formato, Alinear el texto, Insertar enlace y Color del texto:
  // en las formas nativas, los textos sueltos y (2026-09-29) escribiendo el
  // texto de una flecha
  // AU-39 (auditoría 3): una forma SIN texto no tiene a qué dar formato (antes,
  // los botones estaban activos y no hacían nada)
  const sinTexto = hayTexto ? undefined : "primero escribe algo dentro (doble clic)";
  const controlesTexto = (
    <>
      {!info.textos && <div className="pizarra-barra-forma__separador" />}
      {/* la lista propia, la misma de la tabla, el gráfico y el estuche (no la de Windows) */}
      <ListaLetra
        valor={letra}
        alCambiar={(l) => {
          accion("changeFontFamily", { currentItemFontFamily: l });
          alLienzo();
        }}
        apagado={sinTexto}
        alPasar={mostrarNombre}
        alSalir={() => setNombre(null)}
      />
      {/* en una forma (Plan 17; antes, solo en las notas), «Auto» (la letra se
          ajusta sola) o un número FIJO (2026-11-10, punto 9 A): si no cabe, la
          forma crece (vendor actions/actionPizarraTope.ts). Con palabras elegidas
          escribiendo, el tamaño de ESAS palabras (Plan 13) */}
      {info.ajustan && !porPalabras ? (
        <SelectorTamano
          valor={tope || tamano}
          auto={tope === 0}
          alAuto={() => accionForma("pizarraTopeTexto", null)}
          alCambiar={(t) => accionForma("pizarraTopeTexto", t)}
          alTerminar={alLienzo}
          ayudaAuto="La letra se ajusta a la forma"
          ayudaNumeros="Fijo: si no cabe, la forma crece"
          // en una forma, el tamaño es SUYO (no de su texto): se elige también
          // vacía y el texto nace con él (2026-11-10: antes salía apagado y en un
          // círculo vacío no se podía elegir la letra antes de escribir)
          alPasar={mostrarNombre}
          alSalir={() => setNombre(null)}
        />
      ) : (
        <SelectorTamano
          valor={tamano}
          mezclado={tamanoMezclado}
          alCambiar={(t) => {
            accion("changeFontSize", t);
            // un texto suelto entero: los siguientes salen de este tamaño (punto 13 B)
            if (info.textos && !porPalabras) guardarUltimoTamano(t);
          }}
          alTerminar={alLienzo}
          apagado={sinTexto}
          alPasar={mostrarNombre}
          alSalir={() => setNombre(null)}
        />
      )}
      {boton("Formato", <IconBold />, abrir("formato"), { ventanita: "formato", apagado: sinTexto })}
      {boton(
        // Plan 13: «Alinear el texto», que ya hay «Alinear y repartir»
        "Alinear el texto",
        iconoAlinear(alinear),
        abrir("alinearTexto"),
        { ventanita: "alinearTexto", apagado: sinTexto },
      )}
      {/* a la vista, como en Miro (2026-09-28, opción B: en las barras de
          textos, formas y notas; antes iba dentro de «Formato»). Ctrl+K también */}
      {boton("Insertar enlace (Ctrl+K)", <IconLink />, abrir("enlace"), { ventanita: "enlace", apagado: sinTexto })}
      {boton(
        "Color del texto",
        <span className="pizarra-barra-forma__letra" style={{ "--pizarra-color": colorTexto } as CSSProperties}>
          A
        </span>,
        abrir("colorTexto"),
        { ventanita: "colorTexto", apagado: sinTexto },
      )}
    </>
  );

  // «Agrupar» (Plan 8, 1 A): con la palabra, y el atajo al pasar el ratón
  // (grupos dentro de grupos: apagado, con su motivo, si pasaría de 5 niveles)
  const botonAgrupar = boton(
    "Agrupar lo elegido (Ctrl+G)",
    <>
      <IconoGrupo />
      <span>Agrupar</span>
    </>,
    agrupar,
    { texto: true, apagado: info.motivoNoAgrupar ?? undefined },
  );
  // «Juntar» (2026-11-10, punto 3 A): el «Agrupar objetos» de Miro, el grupo
  // INVISIBLE de Excalidraw (se mueven juntas, un clic elige todas, doble clic una
  // sola). Si lo elegido ya está junto, el mismo botón dice «Separar». «Agrupar»
  // (Ctrl+G) sigue siendo el Grupo con nombre y color
  const grupoComun = formas[0]?.groupIds.at(-1);
  const yaJuntas = formas.length >= 2 && !!grupoComun && formas.every((e) => e.groupIds.includes(grupoComun));
  const botonJuntar = yaJuntas
    ? boton(
        "Separar (Ctrl+Alt+Mayús+G)",
        <>
          <IconLayersSubtract />
          <span>Separar</span>
        </>,
        () => {
          setAbierta(null);
          api.pizarraEjecutarAccion("ungroup" as NombreAccion);
          alLienzo();
        },
        { texto: true },
      )
    : boton(
        "Juntar: se mueven juntas (Ctrl+Alt+G)",
        <>
          <IconLayersUnion />
          <span>Juntar</span>
        </>,
        () => {
          setAbierta(null);
          api.pizarraEjecutarAccion("group" as NombreAccion);
          alLienzo();
        },
        { texto: true },
      );
  // «Alinear y repartir» (Plan 13), justo detrás de «Agrupar»
  const botonAlinear =
    info.alinear.alinear &&
    boton("Alinear y repartir", <IconoAlinear />, abrir("alinearElementos"), { ventanita: "alinearElementos" });

  /** Botones en tandas, con una raya entre tanda y tanda (sin tandas vacías). */
  const conRayas = (...tandas: ReactNode[][]) =>
    tandas
      .map((t) => t.filter(Boolean))
      .filter((t) => t.length)
      .flatMap((t, i) => (i ? [<div key={`raya-${i}`} className="pizarra-barra-forma__separador" />, ...t] : t));
  const agruparYAlinear = [
    info.puedeAgrupar && botonAgrupar,
    // «Juntar» es para cosas sueltas: con un grupo entre lo elegido, no
    info.puedeAgrupar && !info.conGrupos && botonJuntar,
    botonAlinear,
  ];
  const candadoYMas = [
    boton("Bloquear (Ctrl+Mayús+L)", <IconoCandadoAbierto />, () => accionForma("toggleElementLock")),
    boton("Más", <IconDots />, abrir("mas"), { ventanita: "mas" }),
  ];
  const muestraRelleno = (
    <span
      className={`pizarra-barra-forma__muestra${!relleno || relleno === "transparent" ? " pizarra-barra-forma__muestra--sin" : ""}`}
      style={{ "--pizarra-color": relleno ?? "transparent" } as CSSProperties}
    />
  );
  const aroBorde = (
    <span
      className={`pizarra-barra-forma__aro${!borde || borde === "transparent" ? " pizarra-barra-forma__aro--sin" : ""}`}
      style={{ "--pizarra-color": borde ?? "#1b1b1f" } as CSSProperties}
    />
  );
  /** Las barras nuevas (2026-09-29): mismo aspecto y sitio que las demás. */
  const barraDe = (etiqueta: string, botones: ReactNode) => (
    <div
      className="pizarra-barra-forma pizarra-mantener-edicion"
      role="toolbar"
      aria-label={etiqueta}
      data-debajo={pos && !pos.encima ? true : undefined}
      {...raiz}
    >
      {botones}
      {cajaVentanita}
      {nombreEncima}
    </div>
  );

  // Una MEZCLA (forma + tabla, texto + flecha…; opción A): Relleno y Borde de
  // lo que los admite, Agrupar, Alinear, candado y «⋯»
  if (info.mezcla) {
    return barraDe(
      "Varias cosas",
      conRayas(
        [
          rellenables.length > 0 &&
            boton("Relleno (color de dentro)", muestraRelleno, abrir("relleno"), { ventanita: "relleno" }),
          bordeables.length > 0 &&
            boton("Borde (color de la raya)", aroBorde, abrir("borde"), { ventanita: "borde" }),
        ],
        // todo con texto (2026-09-29): Letra y Tamaño, a todos (en las formas,
        // el tamaño es su tope: la letra se ajusta a ellas, Plan 17)
        info.conTexto
          ? [
              <ListaLetra
                key="letra"
                valor={letraMezcla}
                alCambiar={(l) => {
                  accion("changeFontFamily", { currentItemFontFamily: l });
                  alLienzo();
                }}
                alPasar={mostrarNombre}
                alSalir={() => setNombre(null)}
              />,
              <SelectorTamano
                key="tamano"
                valor={tamanoMezcla ?? tamano}
                mezclado={tamanoMezcla === null}
                alCambiar={(t) => accion("changeFontSize", t)}
                alTerminar={alLienzo}
                alPasar={mostrarNombre}
                alSalir={() => setNombre(null)}
              />,
            ]
          : [],
        agruparYAlinear,
        candadoYMas,
      ),
    );
  }

  // Un TRAZO a mano: Color, Grosor y Opacidad, los de su lápiz en el estuche
  if (info.trazos) {
    return barraDe(
      "Trazo",
      conRayas(
        [
          boton(
            "Color",
            // una raya: su color, en un aro, como «Borde» (2026-09-29)
            <span
              className="pizarra-barra-forma__aro"
              style={{ "--pizarra-color": borde ?? lapiz.inicial.color } as CSSProperties}
            />,
            abrir("colorTrazo"),
            { ventanita: "colorTrazo" },
          ),
          boton("Grosor", <IconoGrosores />, abrir("grosorTrazo"), { ventanita: "grosorTrazo" }),
          boton("Opacidad", <IconDropletHalf2 />, abrir("opacidadTrazo"), { ventanita: "opacidadTrazo" }),
        ],
        agruparYAlinear,
        candadoYMas,
      ),
    );
  }

  // Una IMAGEN: Recortar (el recorte de Excalidraw, el del doble clic)
  if (info.imagenes) {
    const imagen = formas.length === 1 ? formas[0] : null;
    return barraDe(
      "Imagen",
      conRayas(
        [
          // con varias imágenes, apagado y con su motivo (decisión 4 A)
          boton(
            "Recortar",
            <IconCrop />,
            () => {
              if (!imagen) return;
              setAbierta(null);
              api.updateScene({
                appState: { croppingElementId: imagen.id },
                captureUpdate: CaptureUpdateAction.IMMEDIATELY,
              });
            },
            { apagado: imagen ? undefined : "elige una sola imagen" },
          ),
        ],
        agruparYAlinear,
        candadoYMas,
      ),
    );
  }

  // Una FICHA: Abrir (lo mismo que su ▶, el doble clic o Enter). Una web
  // incrustada de Excalidraw, en una pestaña nueva. Un PDF (Plan 22): «Leer
  // aquí» (encima de la ficha) y «Leer al lado» (el panel de la derecha)
  if (info.fichas) {
    const ficha = formas.length === 1 ? formas[0] : null;
    const web = !!ficha && (ficha.type === "embeddable" || ficha.type === "iframe");
    const adjunto = datosAdjunto(ficha?.customData);
    const fuera = web || adjunto?.tipo === "documento";
    if (ficha && adjunto && formatoDe(adjunto.archivo)?.ext === "pdf") {
      return barraDe(
        "Ficha",
        conRayas(
          [
            boton("Leer aquí", <IconFileText />, () => {
              setAbierta(null);
              abrirFicha(ficha.id, "aqui");
            }),
            boton("Leer al lado", <IconLayoutSidebarRight />, () => {
              setAbierta(null);
              abrirFicha(ficha.id, "lado");
            }),
          ],
          agruparYAlinear,
          candadoYMas,
        ),
      );
    }
    return barraDe(
      "Ficha",
      conRayas(
        [
          // con varias fichas, apagado y con su motivo (decisión 4 A)
          boton(
            "Abrir",
            fuera ? <IconExternalLink /> : <IconPlayerPlay />,
            () => {
              if (!ficha) return;
              setAbierta(null);
              if (!web) {
                abrirFicha(ficha.id);
                return;
              }
              if (ficha.link && /^https?:\/\//i.test(ficha.link)) window.open(ficha.link, "_blank", "noopener,noreferrer");
            },
            { apagado: ficha ? undefined : "elige una sola ficha" },
          ),
        ],
        agruparYAlinear,
        candadoYMas,
      ),
    );
  }

  // Un GRUPO (Plan 8): nombre, color, plegar, desagrupar, candado y «⋯»
  if (info.grupo) {
    const grupo = formas[0];
    return (
      <div
        className="pizarra-barra-forma pizarra-mantener-edicion"
        role="toolbar"
        aria-label="Grupo"
        data-debajo={pos && !pos.encima ? true : undefined}
        {...raiz}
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
        {boton("Bloquear (Ctrl+Mayús+L)", <IconoCandadoAbierto />, () => accionForma("toggleElementLock"))}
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
        className="pizarra-barra-forma pizarra-mantener-edicion"
        role="toolbar"
        aria-label="Flecha"
        data-debajo={pos && !pos.encima ? true : undefined}
        {...raiz}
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
        {/* con una línea elegida, las puntas se APAGAN con su motivo (decisión 4 A;
            antes se escondían) */}
        <div className="pizarra-barra-forma__separador" />
        {boton("Punta del principio", <IconoPunta valor={puntaInicio} lado="inicio" />, abrir("puntaInicio"), {
          ventanita: "puntaInicio",
          ancho: true,
          apagado: sinPuntas,
        })}
        {boton("Dar la vuelta", <IconArrowsLeftRight />, () => accionForma("pizarraInvertirPuntas"), {
          apagado: sinPuntas,
        })}
        {boton("Punta del final", <IconoPunta valor={puntaFin} lado="fin" />, abrir("puntaFin"), {
          ventanita: "puntaFin",
          ancho: true,
          apagado: sinPuntas,
        })}
        <div className="pizarra-barra-forma__separador" />
        {boton(
          "Color",
          // la flecha es una raya: su color, en un aro, como «Borde» (2026-09-29)
          <span className="pizarra-barra-forma__aro" style={{ "--pizarra-color": borde ?? "#1b1b1f" } as CSSProperties} />,
          abrir("color"),
          { ventanita: "color" },
        )}
        {boton("Estilo y grosor", <IconLineDashed />, abrir("estilo"), { ventanita: "estilo" })}
        {/* con texto (escribiéndolo o no, 2026-09-29): lo del texto, como en
            una forma con texto; sin texto, «Texto en la flecha» */}
        {(info.editando || info.texto) && controlesTexto}
        {!info.editando &&
          !info.texto &&
          boton(
            "Texto en la flecha",
            <IconLetterT />,
            () => {
              setAbierta(null);
              api.pizarraEditarTexto(formas[0].id);
            },
            {
              // apagado con su motivo (decisión 4 A; antes se escondía)
              apagado: !soloFlechas ? "una línea no lleva texto" : formas.length !== 1 ? "elige una sola flecha" : undefined,
            },
          )}
        {/* la regla de las rayas de todas las barras: lo propio | Agrupar y
            Alinear | candado y «⋯» (sin rayas sueltas) */}
        {conRayas(["lo propio"], agruparYAlinear, candadoYMas).slice(1)}
        {cajaVentanita}
        {nombreEncima}
      </div>
    );
  }

  return (
    <>
      <div
        className="pizarra-barra-forma pizarra-mantener-edicion"
        role="toolbar"
        aria-label={info.textos ? "Texto" : "Forma"}
        data-debajo={pos && !pos.encima ? true : undefined}
        {...raiz}
      >
        {!info.textos &&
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
            "Relleno (color de dentro)",
            muestraRelleno,
            abrir("relleno"),
            { ventanita: "relleno" },
          )}
        {!info.textos &&
          boton(
            "Borde (color de la raya)",
            aroBorde,
            abrir("borde"),
            { ventanita: "borde" },
          )}
        {(info.nativas || info.textos) && controlesTexto}
        {/* lo propio | Agrupar y Alinear | candado y «⋯» (sin rayas sueltas) */}
        {conRayas(["lo propio"], agruparYAlinear, candadoYMas).slice(1)}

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

/**
 * Relleno: el color de dentro y su opacidad (solo la del relleno). La usa
 * también la barra de un icono (components/piezas/BarraPieza.tsx), sin foto.
 */
export function PanelRelleno({
  relleno,
  usados,
  alCambiar,
  alPrevisualizar,
  foto = null,
  conFoto = false,
}: {
  relleno: string | null;
  usados: Usados;
  alCambiar: (color: string) => void;
  alPrevisualizar: (color: string) => void;
  /** Plan 13: las filas de la foto (debajo de «Otro color…»). */
  foto?: ReactNode;
  /** Con foto o hueco, el color de dentro no se ve: sin la opacidad. */
  conFoto?: boolean;
}) {
  const opacidad = opacidadDe(relleno);
  const sinColor = !relleno || relleno === "transparent";
  return (
    <>
      <div className="pizarra-estuche__titulo">Color de dentro</div>
      <Colores
        colores={rellenosDe(temaElegido())}
        // con foto, ningún color marcado: elegir uno la quita
        elegido={conFoto ? null : relleno}
        sinColor="Sin relleno"
        lista="comun"
        usados={usados}
        alElegir={(color) => alCambiar(conOpacidad(color, color === "transparent" ? 100 : opacidad))}
        alPrevisualizar={(color) => alPrevisualizar(conOpacidad(color, opacidad))}
        despuesDeOtro={foto}
      />
      {!conFoto && (
        <>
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
      )}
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
        // soltar FUERA de la barra también cuenta. Y al soltar, el foco vuelve a
        // la pizarra (AU-26: si no, Escape y los atajos no llegaban y las
        // flechas del teclado movían la barra)
        onPointerDown={() =>
          window.addEventListener(
            "pointerup",
            () => {
              soltar();
              devolverFocoALaPizarra();
            },
            { once: true },
          )
        }
        onPointerUp={soltar}
        onKeyUp={soltar}
        onBlur={soltar}
      />
      <input
        type="number"
        className="pizarra-casilla pizarra-estuche__numero"
        min={min}
        max={max}
        disabled={apagada}
        aria-label={`${etiqueta} exacto`}
        value={texto ?? String(mostrado)}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={confirmar}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") {
            e.currentTarget.blur();
            devolverFocoALaPizarra();
          }
          if (e.key === "Escape") {
            cancelar.current = true;
            e.currentTarget.blur();
            devolverFocoALaPizarra();
          }
        }}
      />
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

/** «Grosor» de un trazo: tres rayas, de fina a gruesa. */
function IconoGrosores() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
      <rect x="4" y="5.5" width="16" height="1" rx="0.5" />
      <rect x="4" y="10.5" width="16" height="2" rx="1" />
      <rect x="4" y="16" width="16" height="3.5" rx="1.75" />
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

/**
 * AU-25 (auditoría 3): la casilla sale con el enlace que YA tiene (antes,
 * vacía), y «Poner» con la casilla vacía no cambia nada (antes lo borraba):
 * quitarlo es «Quitar». `actual`: `undefined` si las palabras tienen varios.
 */
function PanelEnlace({
  actual,
  alGuardar,
  alCerrar,
}: {
  actual: string | null | undefined;
  alGuardar: (link: string | null) => void;
  alCerrar: () => void;
}) {
  const [valor, setValor] = useState(actual ?? "");
  const [error, setError] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // sin correr la pizarra (un `focus()` corre lo de fuera para enseñarlo)
    campo.current?.focus({ preventScroll: true });
    campo.current?.select();
  }, []);
  return (
    <form
      className="pizarra-barra-forma__enlace"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!valor.trim() || valor.trim() === actual) {
          alCerrar();
          return;
        }
        if (!pareceEnlace(valor)) {
          setError(true);
          campo.current?.focus({ preventScroll: true });
          return;
        }
        alGuardar(valor.trim());
      }}
    >
      <div className="pizarra-estuche__titulo">Enlace</div>
      <input
        ref={campo}
        type="text"
        inputMode="url"
        autoComplete="off"
        spellCheck={false}
        className="pizarra-casilla pizarra-barra-forma__enlace-campo"
        placeholder="google.com"
        aria-invalid={error || undefined}
        value={valor}
        onChange={(e) => {
          setValor(e.target.value);
          setError(false);
        }}
        // la regla de Escape de toda la Pizarra: el primero deshace lo tecleado
        // y sale de la casilla; el segundo cierra la ventanita. Y, a
        // diferencia de las demás casillas, SALIR de esta no pone el enlace: un
        // enlace a medio escribir sería un enlace roto; se pone con «Poner» o Enter
        onKeyDown={(e) => {
          if (e.key !== "Escape") return;
          e.preventDefault();
          setValor("");
          setError(false);
          e.currentTarget.blur();
        }}
      />
      {error && (
        <div className="pizarra-barra-forma__error" role="alert">
          Eso no parece una dirección. Prueba con algo como google.com
        </div>
      )}
      {/* los botones de siempre: el principal y el secundario */}
      <div className="pizarra-barra-forma__botones">
        <button type="button" className="pizarra-boton" onMouseDown={sinFoco} onClick={() => alGuardar(null)}>
          Quitar
        </button>
        <button type="submit" className="pizarra-boton pizarra-boton--principal" onMouseDown={sinFoco}>
          Poner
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
            modelo={forma}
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
          // con el dedo no hay «pasar por encima» (Plan 21: los «+» también en el móvil)
          onPointerEnter={(e) => e.pointerType === "mouse" && setEncima(lado)}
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
              tactil: e.pointerType !== "mouse",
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
