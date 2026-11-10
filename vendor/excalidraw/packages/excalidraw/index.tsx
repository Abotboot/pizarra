import React, { useEffect } from "react";
import { InitializeApp } from "./components/InitializeApp";
import App from "./components/App";
import { isShallowEqual } from "./utils";
import polyfill from "./polyfill";

import "./css/app.scss";
import "./css/styles.scss";
import "./fonts/fonts.css";

import type { AppProps, ExcalidrawProps } from "./types";
import { defaultLang } from "./i18n";
import { DEFAULT_UI_OPTIONS } from "./constants";
import { EditorJotaiProvider, editorJotaiStore } from "./editor-jotai";
import Footer from "./components/footer/FooterCenter";
import MainMenu from "./components/main-menu/MainMenu";
import WelcomeScreen from "./components/welcome-screen/WelcomeScreen";
import LiveCollaborationTrigger from "./components/live-collaboration/LiveCollaborationTrigger";

polyfill();

const ExcalidrawBase = (props: ExcalidrawProps) => {
  const {
    onChange,
    initialData,
    excalidrawAPI,
    isCollaborating = false,
    onPointerUpdate,
    renderTopRightUI,
    langCode = defaultLang.code,
    viewModeEnabled,
    zenModeEnabled,
    gridModeEnabled,
    libraryReturnUrl,
    theme,
    name,
    renderCustomStats,
    onPaste,
    detectScroll = true,
    handleKeyboardGlobally = false,
    onLibraryChange,
    autoFocus = false,
    generateIdForFile,
    onLinkOpen,
    generateLinkForSelection,
    onPointerDown,
    onPointerUp,
    onScrollChange,
    onDuplicate,
    children,
    validateEmbeddable,
    renderEmbeddable,
    aiEnabled,
    showDeprecatedFonts,
  } = props;

  const canvasActions = props.UIOptions?.canvasActions;

  // FIXME normalize/set defaults in parent component so that the memo resolver
  // compares the same values
  const UIOptions: AppProps["UIOptions"] = {
    ...props.UIOptions,
    canvasActions: {
      ...DEFAULT_UI_OPTIONS.canvasActions,
      ...canvasActions,
    },
    tools: {
      image: props.UIOptions?.tools?.image ?? true,
    },
  };

  if (canvasActions?.export) {
    UIOptions.canvasActions.export.saveFileToDisk =
      canvasActions.export?.saveFileToDisk ??
      DEFAULT_UI_OPTIONS.canvasActions.export.saveFileToDisk;
  }

  if (
    UIOptions.canvasActions.toggleTheme === null &&
    typeof theme === "undefined"
  ) {
    UIOptions.canvasActions.toggleTheme = true;
  }

  useEffect(() => {
    const importPolyfill = async () => {
      //@ts-ignore
      await import("canvas-roundrect-polyfill");
    };

    importPolyfill();

    // Block pinch-zooming on iOS outside of the content area
    const handleTouchMove = (event: TouchEvent) => {
      // @ts-ignore
      if (typeof event.scale === "number" && event.scale !== 1) {
        event.preventDefault();
      }
    };

    document.addEventListener("touchmove", handleTouchMove, {
      passive: false,
    });

    return () => {
      document.removeEventListener("touchmove", handleTouchMove);
    };
  }, []);

  return (
    <EditorJotaiProvider store={editorJotaiStore}>
      <InitializeApp langCode={langCode} theme={theme}>
        <App
          onChange={onChange}
          initialData={initialData}
          excalidrawAPI={excalidrawAPI}
          isCollaborating={isCollaborating}
          onPointerUpdate={onPointerUpdate}
          renderTopRightUI={renderTopRightUI}
          langCode={langCode}
          viewModeEnabled={viewModeEnabled}
          zenModeEnabled={zenModeEnabled}
          gridModeEnabled={gridModeEnabled}
          libraryReturnUrl={libraryReturnUrl}
          theme={theme}
          name={name}
          renderCustomStats={renderCustomStats}
          UIOptions={UIOptions}
          onPaste={onPaste}
          detectScroll={detectScroll}
          handleKeyboardGlobally={handleKeyboardGlobally}
          onLibraryChange={onLibraryChange}
          autoFocus={autoFocus}
          generateIdForFile={generateIdForFile}
          onLinkOpen={onLinkOpen}
          generateLinkForSelection={generateLinkForSelection}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onScrollChange={onScrollChange}
          onDuplicate={onDuplicate}
          validateEmbeddable={validateEmbeddable}
          renderEmbeddable={renderEmbeddable}
          aiEnabled={aiEnabled !== false}
          showDeprecatedFonts={showDeprecatedFonts}
        >
          {children}
        </App>
      </InitializeApp>
    </EditorJotaiProvider>
  );
};

const areEqual = (prevProps: ExcalidrawProps, nextProps: ExcalidrawProps) => {
  // short-circuit early
  if (prevProps.children !== nextProps.children) {
    return false;
  }

  const {
    initialData: prevInitialData,
    UIOptions: prevUIOptions = {},
    ...prev
  } = prevProps;
  const {
    initialData: nextInitialData,
    UIOptions: nextUIOptions = {},
    ...next
  } = nextProps;

  // comparing UIOptions
  const prevUIOptionsKeys = Object.keys(prevUIOptions) as (keyof Partial<
    typeof DEFAULT_UI_OPTIONS
  >)[];
  const nextUIOptionsKeys = Object.keys(nextUIOptions) as (keyof Partial<
    typeof DEFAULT_UI_OPTIONS
  >)[];

  if (prevUIOptionsKeys.length !== nextUIOptionsKeys.length) {
    return false;
  }

  const isUIOptionsSame = prevUIOptionsKeys.every((key) => {
    if (key === "canvasActions") {
      const canvasOptionKeys = Object.keys(
        prevUIOptions.canvasActions!,
      ) as (keyof Partial<typeof DEFAULT_UI_OPTIONS.canvasActions>)[];
      return canvasOptionKeys.every((key) => {
        if (
          key === "export" &&
          prevUIOptions?.canvasActions?.export &&
          nextUIOptions?.canvasActions?.export
        ) {
          return (
            prevUIOptions.canvasActions.export.saveFileToDisk ===
            nextUIOptions.canvasActions.export.saveFileToDisk
          );
        }
        return (
          prevUIOptions?.canvasActions?.[key] ===
          nextUIOptions?.canvasActions?.[key]
        );
      });
    }
    return prevUIOptions[key] === nextUIOptions[key];
  });

  return isUIOptionsSame && isShallowEqual(prev, next);
};

export const Excalidraw = React.memo(ExcalidrawBase, areEqual);
Excalidraw.displayName = "Excalidraw";

export {
  getSceneVersion,
  hashElementsVersion,
  hashString,
  isInvisiblySmallElement,
  getNonDeletedElements,
  getTextFromElements,
} from "./element";
export { defaultLang, useI18n, languages } from "./i18n";
export {
  restore,
  restoreAppState,
  restoreElements,
  restoreLibraryItems,
} from "./data/restore";

export { reconcileElements } from "./data/reconcile";

export {
  exportToCanvas,
  exportToBlob,
  exportToSvg,
  exportToClipboard,
} from "@excalidraw/utils/export";

export { serializeAsJSON, serializeLibraryAsJSON } from "./data/json";
export {
  loadFromBlob,
  loadSceneOrLibraryFromBlob,
  loadLibraryFromBlob,
} from "./data/blob";
export { getFreeDrawSvgPath } from "./renderer/renderElement";
// PIZARRA: los lápices del estuche de Dibujo (barra nueva de la Pizarra)
export { getPizarraTrazoMuestra } from "./renderer/renderElement";
export {
  setPizarraLapiz,
  getPizarraLapiz,
  PIZARRA_ANCHO_POR_STROKE_WIDTH,
} from "./element/pizarraLapiz";
// PIZARRA: el puntero láser con los ajustes de su panel (2026-09-28)
export { setPizarraLaser, getPizarraLaser } from "./pizarraLaser";
export type { PizarraLaser } from "./pizarraLaser";
// PIZARRA (Plan 17): el borrador «A trozos» con los ajustes de su panel
export { setPizarraBorrador, getPizarraBorrador } from "./pizarraBorrador";
export type { PizarraBorrador } from "./pizarraBorrador";
// PIZARRA (Plan 17): la letra que se ajusta a la forma (antes, las notas)
export {
  pizarraEncoge,
  pizarraTopeDe,
  pizarraLetraMaxima,
  pizarraMigrarAjuste,
  PIZARRA_TINTA_OSCURA,
} from "./element/pizarraAjuste";
export { pizarraCrecerConSuTexto } from "./element/textElement";
// PIZARRA (2026-09-30): flechas y líneas siempre rectas
export { pizarraSinTemblor } from "./element/pizarraRecto";
// PIZARRA: formas perfectas y subrayado inteligente (Plan 5)
export { pizarraEngancharFlecha } from "./element/pizarraFormas";
export { getPizarraSubrayadoTexto } from "./element/pizarraSubrayado";
// PIZARRA (Plan 23): el subrayador en tablas, gráficos y nombres de grupo, y
// «Quitar resaltado»
export { getPizarraSubrayadoPieza } from "./renderer/pizarraSubrayadoPiezas";
export { getFrameLikeTitle } from "./frame";
export {
  pizarraDatosGrupoConResaltado,
  pizarraDatosGrupoSinResaltado,
  pizarraGrupoConResaltado,
} from "./element/pizarraGrupo";
// PIZARRA (grupos dentro de grupos, 2026-11-10): el árbol de los grupos (la
// lista de grupos, la barra, el MCP)
export {
  PIZARRA_GRUPOS_MAX_NIVELES,
  pizarraAgruparEn,
  pizarraAlturaGrupo,
  pizarraAntepasadosGrupo,
  pizarraCuentasDeGrupos,
  pizarraDescendientesDeGrupos,
  pizarraDescendientesGrupo,
  pizarraGrupoComun,
  pizarraGrupoMasInterior,
  pizarraHijosPorGrupo,
  pizarraMotivoNoPuedeIrDentro,
  pizarraPadreGrupo,
  pizarraProfundidadGrupo,
  pizarraTextoCuentaGrupo,
} from "./element/pizarraGruposArbol";
export type {
  PizarraCuentaGrupo,
  PizarraNodoGrupo,
} from "./element/pizarraGruposArbol";
export {
  pizarraGraficoConResaltado,
  pizarraResaltadoDeClave,
  pizarraResaltadosSin,
  pizarraResaltadosSinDato,
  pizarraResaltadosSinSerie,
} from "./element/pizarraGrafico";
export {
  pizarraCeldaConResaltado,
  pizarraCeldaSinResaltado,
  pizarraResaltadosDeCelda,
  pizarraTablaConResaltado,
  pizarraTablaRebasada,
} from "./element/pizarraTabla";
// PIZARRA: «Pasar a texto» elige letra y tamaño con las mismas listas que el
// panel (los grupos del selector de fuentes y los tamaños de Miro)
export { PIZARRA_FONT_CATEGORY } from "./fonts/Pizarra/familias";
export type { PizarraFontCategory } from "./fonts/Pizarra/familias";
export {
  PIZARRA_FONT_SIZES,
  PIZARRA_FONT_SIZE_MIN,
  PIZARRA_FONT_SIZE_MAX,
} from "./components/PizarraFontSize";
export type {
  PizarraLapiz,
  PizarraTipoLapiz,
} from "./element/pizarraLapiz";
// PIZARRA: el tamaño de un texto suelto nuevo (botón «Texto», opción 3 B)
export { setPizarraTamanoTextoNuevo } from "./element/pizarraTexto";
// PIZARRA (páginas): duplicar y pegar una página con ids nuevos (también los de
// sus grupos, textos de dentro, flechas enganchadas y marcos)
export { duplicateElements } from "./element/newElement";
export type { PizarraTamanoTextoNuevo } from "./element/pizarraTexto";
// PIZARRA (Plan 13): las 6 formas de silueta (los dibujos de la cuadrícula)
export {
  PIZARRA_SILUETAS,
  esPizarraSiluetaId,
  pizarraSiluetaDe,
  pizarraSiluetaPoligono,
  pizarraSiluetaRuta,
  pizarraSiluetaTramos,
  pizarraVolteoDe,
} from "./element/pizarraSilueta";
export type {
  PizarraSiluetaId,
  PizarraVolteo,
} from "./element/pizarraSilueta";
// PIZARRA (Plan 13): las piezas de «Más elementos» (icono, gráfico, tabla):
// qué es cada una y sus cuentas (las mismas que las dibujan)
export {
  esPizarraPieza,
  pizarraPiezaDe,
  pizarraIconoDe,
  PIZARRA_LETRA_PIEZAS,
} from "./element/pizarraPiezas";
export type { PizarraPieza, PizarraIcono } from "./element/pizarraPiezas";
export {
  PIZARRA_TIPOS_GRAFICO,
  PIZARRA_GRAFICO_COLORES,
  PIZARRA_GRAFICO_MAX_DATOS,
  PIZARRA_GRAFICO_MAX_SERIES,
  pizarraGraficoDe,
  pizarraNumero,
  pizarraValoresDe,
  pizarraTamGrafico,
  pizarraAltoProgreso,
} from "./element/pizarraGrafico";
export type {
  PizarraGrafico,
  PizarraTipoGrafico,
  PizarraDatoGrafico,
  PizarraSerie,
} from "./element/pizarraGrafico";
export {
  PIZARRA_ESTILO_TABLA,
  PIZARRA_TABLA_INTERLINEADO,
  PIZARRA_TABLA_MAX,
  PIZARRA_TIPOS_COLUMNA,
  pizarraColorEstado,
  pizarraTablaAltosNecesarios,
  pizarraTablaDe,
  pizarraTablaMedidas,
  pizarraTablaOscuro,
  pizarraTablaRaya,
  pizarraTablaRelleno,
  // PIZARRA (2026-11-10, punto 5 B): tamaño y formato por casilla y por palabra
  PIZARRA_MARCAS_TROZO,
  pizarraTamDeCelda,
  pizarraTamVistoDeCelda,
  pizarraTrozosDeCelda,
  pizarraTrozosLimpios,
  pizarraCeldaConTrozos,
  pizarraCeldaSinMarcasDeTrozo,
  pizarraCeldaConMarca,
} from "./element/pizarraTabla";
export type {
  PizarraTrozoCelda,
  PizarraMarcaTrozo,
  PizarraTabla,
  PizarraCelda,
  PizarraEstiloTabla,
  PizarraDatosTabla,
  PizarraTipoColumna,
  PizarraAlinear,
  PizarraLado,
  PizarraRaya,
} from "./element/pizarraTabla";
export { pizarraLetraDeFamilia } from "./renderer/pizarraPiezas";
// PIZARRA (2026-09-29): lo que tiene puesto un texto, para marcarlo en «Formato»
export { getPizarraFormato } from "./actions/actionPizarraText";
// la foto dentro de una forma
export {
  PIZARRA_FOTO_RELLENO,
  pizarraFotoDe,
  pizarraArchivoDe,
} from "./element/pizarraFoto";
// PIZARRA (Plan 13): el tamaño de las palabras elegidas mientras se escribe
// (la barra de encima lo enseña), y cuándo cambia
export {
  getActiveRichTextEditorVersion,
  getPizarraTamanoElegido,
  subscribeActiveRichTextEditor,
} from "./element/richTextEditor";
export { mergeLibraryItems, getLibraryItemsHash } from "./data/library";
export { isLinearElement } from "./element/typeChecks";

export {
  FONT_FAMILY,
  THEME,
  MIME_TYPES,
  ROUNDNESS,
  DEFAULT_LASER_COLOR,
  UserIdleState,
} from "./constants";

export {
  mutateElement,
  newElementWith,
  bumpVersion,
} from "./element/mutateElement";

export { CaptureUpdateAction } from "./store";

export { parseLibraryTokensFromUrl, useHandleLibrary } from "./data/library";

export {
  sceneCoordsToViewportCoords,
  viewportCoordsToSceneCoords,
} from "./utils";

export { Sidebar } from "./components/Sidebar/Sidebar";
export { Button } from "./components/Button";
export { Footer };
export { MainMenu };
export { useDevice } from "./components/App";
export { WelcomeScreen };
export { LiveCollaborationTrigger };
export { Stats } from "./components/Stats";

export { DefaultSidebar } from "./components/DefaultSidebar";
export { TTDDialog } from "./components/TTDDialog/TTDDialog";
export { TTDDialogTrigger } from "./components/TTDDialog/TTDDialogTrigger";

export { normalizeLink } from "./data/url";
export { zoomToFitBounds } from "./actions/actionCanvas";
export { convertToExcalidrawElements } from "./data/transform";
export { getCommonBounds, getVisibleSceneBounds } from "./element/bounds";

export {
  elementsOverlappingBBox,
  isElementInsideBBox,
  elementPartiallyOverlapsWithOrContainsBBox,
} from "@excalidraw/utils/withinBounds";

export { DiagramToCodePlugin } from "./components/DiagramToCodePlugin/DiagramToCodePlugin";
export { getDataURL } from "./data/blob";
export { isElementLink } from "./element/elementLink";

export { setCustomTextMetricsProvider } from "./element/textMeasurements";
