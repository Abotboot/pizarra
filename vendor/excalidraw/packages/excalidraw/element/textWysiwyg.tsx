// PIZARRA: este archivo es el de Excalidraw con UN cambio de fondo: la caja de
// texto simple (<textarea>) es ahora un editor con formato (richTextEditor.ts).
// Todo lo demás se conserva: cómo se coloca y escala con el zoom, cómo crece
// la forma que lo contiene, Escape y Ctrl+Enter para terminar, y que pulsar el
// panel de la izquierda no lo cierra. Los cambios van marcados con PIZARRA.
import { KEYS } from "../keys";
import {
  isWritableElement,
  getFontString,
  getFontFamilyString,
  isTestEnv,
} from "../utils";
import Scene from "../scene/Scene";
import {
  isArrowElement,
  isBoundToContainer,
  isTextElement,
} from "./typeChecks";
// PIZARRA: las notas adhesivas
// PIZARRA (Plan 17): la letra se ajusta a la forma (antes, solo en las notas)
import { pizarraAjustaLetra } from "./pizarraAjuste";
import { CLASSES, POINTER_BUTTON } from "../constants";
import type {
  ExcalidrawElement,
  ExcalidrawLinearElement,
  ExcalidrawTextElementWithContainer,
  ExcalidrawTextElement,
  RichText,
} from "./types";
import type { AppState } from "../types";
import { bumpVersion, mutateElement } from "./mutateElement";
import {
  getBoundTextElementId,
  getContainerElement,
  getTextElementAngle,
  redrawTextBoundingBox,
  getBoundTextMaxHeight,
  getBoundTextMaxWidth,
  computeContainerDimensionForBoundText,
  computeBoundTextPosition,
} from "./textElement";
import {
  actionDecreaseFontSize,
  actionIncreaseFontSize,
} from "../actions/actionProperties";
import {
  actionResetZoom,
  actionZoomIn,
  actionZoomOut,
} from "../actions/actionCanvas";
import type App from "../components/App";
import { LinearElementEditor } from "./linearElementEditor";
import {
  originalContainerCache,
  updateOriginalContainerCache,
} from "./containerCache";
import {
  createRichTextEditor,
  setActiveRichTextEditor,
} from "./richTextEditor";

const getTransform = (
  width: number,
  height: number,
  angle: number,
  appState: AppState,
  maxWidth: number,
  maxHeight: number,
) => {
  const { zoom } = appState;
  const degree = (180 * angle) / Math.PI;
  let translateX = (width * (zoom.value - 1)) / 2;
  let translateY = (height * (zoom.value - 1)) / 2;
  if (width > maxWidth && zoom.value !== 1) {
    translateX = (maxWidth * (zoom.value - 1)) / 2;
  }
  if (height > maxHeight && zoom.value !== 1) {
    translateY = (maxHeight * (zoom.value - 1)) / 2;
  }
  return `translate(${translateX}px, ${translateY}px) scale(${zoom.value}) rotate(${degree}deg)`;
};

export const textWysiwyg = ({
  id,
  onChange,
  onSubmit,
  getViewportCoords,
  element,
  canvas,
  excalidrawContainer,
  app,
  autoSelect = true,
}: {
  id: ExcalidrawElement["id"];
  /**
   * textWysiwyg only deals with `originalText`
   *
   * Note: `text`, which can be wrapped and therefore different from `originalText`,
   *       is derived from `originalText`
   *
   * PIZARRA: + el formato (`null` si el texto no lleva ninguno)
   */
  onChange?: (nextOriginalText: string, nextRichText: RichText | null) => void;
  onSubmit: (data: {
    viaKeyboard: boolean;
    nextOriginalText: string;
    nextRichText: RichText | null;
  }) => void;
  getViewportCoords: (x: number, y: number) => [number, number];
  element: ExcalidrawTextElement;
  canvas: HTMLCanvasElement;
  excalidrawContainer: HTMLDivElement | null;
  app: App;
  autoSelect?: boolean;
}) => {
  const textPropertiesUpdated = (
    updatedTextElement: ExcalidrawTextElement,
    editable: HTMLElement,
  ) => {
    if (!editable.style.fontFamily || !editable.style.fontSize) {
      return false;
    }
    const currentFont = editable.style.fontFamily.replace(/"/g, "");
    if (
      getFontFamilyString({ fontFamily: updatedTextElement.fontFamily }) !==
      currentFont
    ) {
      return true;
    }
    if (`${updatedTextElement.fontSize}px` !== editable.style.fontSize) {
      return true;
    }
    return false;
  };

  const updateWysiwygStyle = () => {
    const appState = app.state;
    const updatedTextElement =
      Scene.getScene(element)?.getElement<ExcalidrawTextElement>(id);

    if (!updatedTextElement) {
      return;
    }
    const { textAlign, verticalAlign } = updatedTextElement;
    const elementsMap = app.scene.getNonDeletedElementsMap();
    if (updatedTextElement && isTextElement(updatedTextElement)) {
      let coordX = updatedTextElement.x;
      let coordY = updatedTextElement.y;
      const container = getContainerElement(
        updatedTextElement,
        app.scene.getNonDeletedElementsMap(),
      );

      let width = updatedTextElement.width;

      // set to element height by default since that's
      // what is going to be used for unbounded text
      let height = updatedTextElement.height;

      let maxWidth = updatedTextElement.width;
      let maxHeight = updatedTextElement.height;

      if (container && updatedTextElement.containerId) {
        if (isArrowElement(container)) {
          const boundTextCoords =
            LinearElementEditor.getBoundTextElementPosition(
              container,
              updatedTextElement as ExcalidrawTextElementWithContainer,
              elementsMap,
            );
          coordX = boundTextCoords.x;
          coordY = boundTextCoords.y;
        }
        const propertiesUpdated = textPropertiesUpdated(
          updatedTextElement,
          editable,
        );

        let originalContainerData;
        if (propertiesUpdated) {
          originalContainerData = updateOriginalContainerCache(
            container.id,
            container.height,
          );
        } else {
          originalContainerData = originalContainerCache[container.id];
          if (!originalContainerData) {
            originalContainerData = updateOriginalContainerCache(
              container.id,
              container.height,
            );
          }
        }

        maxWidth = getBoundTextMaxWidth(container, updatedTextElement);

        maxHeight = getBoundTextMaxHeight(
          container,
          updatedTextElement as ExcalidrawTextElementWithContainer,
        );

        // autogrow container height if text exceeds
        // PIZARRA (Plan 17): una forma no crece ni encoge (la letra se ajusta:
        // pizarraAjuste.ts; antes, solo las notas)
        // (2026-11-10: con tamaño fijo sí crece, y encoge al borrar)
        const esNota = pizarraAjustaLetra(container);
        if (!esNota && !isArrowElement(container) && height > maxHeight) {
          const targetContainerHeight = computeContainerDimensionForBoundText(
            height,
            container.type,
            // PIZARRA (Plan 13): una forma de silueta crece lo que pide su silueta
            { contenedor: container, eje: "alto" },
          );

          mutateElement(container, { height: targetContainerHeight });
          return;
        } else if (
          // autoshrink container height until original container height
          // is reached when text is removed
          !esNota &&
          !isArrowElement(container) &&
          container.height > originalContainerData.height &&
          height < maxHeight
        ) {
          const targetContainerHeight = computeContainerDimensionForBoundText(
            height,
            container.type,
            // PIZARRA (Plan 13): una forma de silueta crece lo que pide su silueta
            { contenedor: container, eje: "alto" },
          );
          mutateElement(container, { height: targetContainerHeight });
        } else {
          const { y } = computeBoundTextPosition(
            container,
            updatedTextElement as ExcalidrawTextElementWithContainer,
            elementsMap,
          );
          coordY = y;
        }
      }
      const [viewportX, viewportY] = getViewportCoords(coordX, coordY);

      // PIZARRA: el editor con formato conserva solo el cursor al cambiar de
      // tamaño; no hace falta recolocarlo como en la caja de texto simple.

      if (!container) {
        maxWidth = (appState.width - 8 - viewportX) / appState.zoom.value;
        width = Math.min(width, maxWidth);
      } else {
        width += 0.5;
      }

      // add 5% buffer otherwise it causes wysiwyg to jump
      height *= 1.05;

      const font = getFontString(updatedTextElement);

      // Make sure text editor height doesn't go beyond viewport
      const editorMaxHeight =
        (appState.height - viewportY) / appState.zoom.value;
      Object.assign(editable.style, {
        font,
        // must be defined *after* font ¯\_(ツ)_/¯
        lineHeight: updatedTextElement.lineHeight,
        width: `${width}px`,
        height: `${height}px`,
        left: `${viewportX}px`,
        top: `${viewportY}px`,
        transform: getTransform(
          width,
          height,
          getTextElementAngle(updatedTextElement, container),
          appState,
          maxWidth,
          editorMaxHeight,
        ),
        textAlign,
        verticalAlign,
        color: updatedTextElement.strokeColor,
        opacity: updatedTextElement.opacity / 100,
        filter: "var(--theme-filter)",
        maxHeight: `${editorMaxHeight}px`,
      });
      editable.scrollTop = 0;
      // For some reason updating font attribute doesn't set font family
      // hence updating font family explicitly for test environment
      if (isTestEnv()) {
        editable.style.fontFamily = getFontFamilyString(updatedTextElement);
      }

      mutateElement(updatedTextElement, { x: coordX, y: coordY });
    }
  };

  // PIZARRA: la caja que se coloca (antes, el propio <textarea>) y, dentro,
  // el editor con formato.
  const editable = document.createElement("div");

  editable.dir = "auto";
  editable.dataset.type = "wysiwyg";
  editable.classList.add("excalidraw-wysiwyg");

  let whiteSpace = "pre";
  let wordBreak = "normal";

  if (isBoundToContainer(element) || !element.autoResize) {
    whiteSpace = "pre-wrap";
    wordBreak = "break-word";
  }
  Object.assign(editable.style, {
    position: "absolute",
    display: "inline-block",
    minHeight: "1em",
    backfaceVisibility: "hidden",
    margin: 0,
    padding: 0,
    border: 0,
    outline: 0,
    resize: "none",
    background: "transparent",
    overflow: "hidden",
    // must be specified because in dark mode canvas creates a stacking context
    zIndex: "var(--zIndex-wysiwyg)",
    wordBreak,
    // prevent line wrapping (`whitespace: nowrap` doesn't work on FF)
    whiteSpace,
    overflowWrap: "break-word",
    boxSizing: "content-box",
    // PIZARRA: el texto se escribe desde arriba, como en la caja simple
    textAlign: "left",
  });

  // PIZARRA: se crea el editor con el formato del texto (o su texto plano).
  // Excalidraw a veces lo abre en un elemento con el texto ya actualizado;
  // se lee siempre el de la escena por si acaso.
  const initialElement =
    Scene.getScene(element)?.getElement<ExcalidrawTextElement>(id) ?? element;
  let submittedViaKeyboard = false;
  const editor = createRichTextEditor({
    mount: editable,
    richText: initialElement.richText,
    plainText: initialElement.originalText,
    onUpdate: ({ plainText, richText }) => {
      onChange?.(plainText, richText);
    },
    onKeyDown: (event) => {
      if (!event.shiftKey && actionZoomIn.keyTest(event)) {
        event.preventDefault();
        app.actionManager.executeAction(actionZoomIn);
        updateWysiwygStyle();
        return true;
      } else if (!event.shiftKey && actionZoomOut.keyTest(event)) {
        event.preventDefault();
        app.actionManager.executeAction(actionZoomOut);
        updateWysiwygStyle();
        return true;
      } else if (!event.shiftKey && actionResetZoom.keyTest(event)) {
        event.preventDefault();
        app.actionManager.executeAction(actionResetZoom);
        updateWysiwygStyle();
        return true;
      } else if (actionDecreaseFontSize.keyTest(event)) {
        app.actionManager.executeAction(actionDecreaseFontSize);
        return true;
      } else if (actionIncreaseFontSize.keyTest(event)) {
        app.actionManager.executeAction(actionIncreaseFontSize);
        return true;
      } else if (event.key === KEYS.ESCAPE) {
        event.preventDefault();
        submittedViaKeyboard = true;
        handleSubmit();
        return true;
      } else if (event.key === KEYS.ENTER && event[KEYS.CTRL_OR_CMD]) {
        event.preventDefault();
        if (event.isComposing || event.keyCode === 229) {
          return true;
        }
        submittedViaKeyboard = true;
        handleSubmit();
        return true;
      }
      return false;
    },
  });
  const editorRoot = editor.root;
  editorRoot.tabIndex = 0;
  Object.assign(editorRoot.style, { whiteSpace, wordBreak });
  setActiveRichTextEditor({
    elementId: element.id,
    handle: editor,
    // PIZARRA: terminar de escribir desde fuera, como un Escape (el Tab de las
    // notas: api.pizarraTerminarTexto)
    submit: () => {
      submittedViaKeyboard = true;
      handleSubmit();
    },
  });

  updateWysiwygStyle();

  const stopEvent = (event: Event) => {
    if (event.target instanceof HTMLCanvasElement) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  // using a state variable instead of passing it to the handleSubmit callback
  // so that we don't need to create separate a callback for event handlers
  const handleSubmit = () => {
    // prevent double submit
    if (isDestroyed) {
      return;
    }
    isDestroyed = true;
    // PIZARRA: el valor se lee ANTES de destruir el editor
    const { plainText, richText } = editor.getValue();
    // cleanup must be run before onSubmit otherwise when app blurs the wysiwyg
    // it'd get stuck in an infinite loop of blur→onSubmit after we re-focus the
    // wysiwyg on update
    cleanup();
    const updateElement = Scene.getScene(element)?.getElement(
      element.id,
    ) as ExcalidrawTextElement;
    if (!updateElement) {
      return;
    }
    const container = getContainerElement(
      updateElement,
      app.scene.getNonDeletedElementsMap(),
    );

    if (container) {
      if (plainText.trim()) {
        const boundTextElementId = getBoundTextElementId(container);
        if (!boundTextElementId || boundTextElementId !== element.id) {
          mutateElement(container, {
            boundElements: (container.boundElements || []).concat({
              type: "text",
              id: element.id,
            }),
          });
        } else if (isArrowElement(container)) {
          // updating an arrow label may change bounds, prevent stale cache:
          bumpVersion(container);
        }
      } else {
        mutateElement(container, {
          boundElements: container.boundElements?.filter(
            (ele) =>
              !isTextElement(
                ele as ExcalidrawTextElement | ExcalidrawLinearElement,
              ),
          ),
        });
      }
      redrawTextBoundingBox(
        updateElement,
        container,
        app.scene.getNonDeletedElementsMap(),
      );
    }

    onSubmit({
      viaKeyboard: submittedViaKeyboard,
      nextOriginalText: plainText,
      nextRichText: richText,
    });
  };

  const cleanup = () => {
    // remove events to ensure they don't late-fire
    editorRoot.onblur = null;

    if (observer) {
      observer.disconnect();
    }

    window.removeEventListener("resize", updateWysiwygStyle);
    window.removeEventListener("wheel", stopEvent, true);
    window.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("pointerup", bindBlurEvent);
    window.removeEventListener("blur", handleSubmit);
    window.removeEventListener("beforeunload", handleSubmit);
    unbindUpdate();
    unbindOnScroll();

    // PIZARRA: el editor fuera del panel, y destruido
    setActiveRichTextEditor(null);
    editor.destroy();
    editable.remove();
  };

  // PIZARRA: si el foco se va al panel (la casilla del enlace con Ctrl+K, la
  // del tamaño; en el móvil, su menú y el botón que lo abre), se sigue
  // escribiendo: el panel se lo devuelve al acabar. Un clic en el lienzo
  // sigue terminando (onPointerDown).
  const handleBlur = (event: FocusEvent) => {
    const next = event.relatedTarget;
    if (
      next instanceof Element &&
      next.closest(
        `.properties-content, .${CLASSES.SHAPE_ACTIONS_MENU}, .App-mobile-menu, .pizarra-mantener-edicion`,
      )
    ) {
      return;
    }
    handleSubmit();
  };

  const bindBlurEvent = (event?: MouseEvent) => {
    window.removeEventListener("pointerup", bindBlurEvent);
    // Deferred so that the pointerdown that initiates the wysiwyg doesn't
    // trigger the blur on ensuing pointerup.
    // Also to handle cases such as picking a color which would trigger a blur
    // in that same tick.
    const target = event?.target;

    const isPropertiesTrigger =
      target instanceof HTMLElement &&
      target.classList.contains("properties-trigger");

    setTimeout(() => {
      if (isDestroyed) {
        return;
      }
      editorRoot.onblur = handleBlur;

      // case: clicking on the same property → no change → no update → no focus
      if (!isPropertiesTrigger) {
        editor.focus();
      }
    });
  };

  const temporarilyDisableSubmit = () => {
    editorRoot.onblur = null;
    window.addEventListener("pointerup", bindBlurEvent);
    // handle edge-case where pointerup doesn't fire e.g. due to user
    // alt-tabbing away
    window.addEventListener("blur", handleSubmit);
  };

  // prevent blur when changing properties from the menu
  const onPointerDown = (event: MouseEvent) => {
    const target = event?.target;

    // panning canvas
    if (event.button === POINTER_BUTTON.WHEEL) {
      // trying to pan by clicking inside text area itself -> handle here
      // PIZARRA: dentro del editor (antes, «si es el textarea»)
      if (target instanceof Node && editable.contains(target)) {
        event.preventDefault();
        app.handleCanvasPanUsingWheelOrSpaceDrag(event);
      }
      temporarilyDisableSubmit();
      return;
    }

    const isPropertiesTrigger =
      target instanceof HTMLElement &&
      target.classList.contains("properties-trigger");

    if (
      ((event.target instanceof HTMLElement ||
        event.target instanceof SVGElement) &&
        event.target.closest(
          `.${CLASSES.SHAPE_ACTIONS_MENU}, .${CLASSES.ZOOM_ACTIONS}`,
        ) &&
        !isWritableElement(event.target)) ||
      isPropertiesTrigger
    ) {
      temporarilyDisableSubmit();
    } else if (
      event.target instanceof HTMLCanvasElement &&
      // Vitest simply ignores stopPropagation, capture-mode, or rAF
      // so without introducing crazier hacks, nothing we can do
      !isTestEnv()
    ) {
      // On mobile, blur event doesn't seem to always fire correctly,
      // so we want to also submit on pointerdown outside the wysiwyg.
      // Done in the next frame to prevent pointerdown from creating a new text
      // immediately (if tools locked) so that users on mobile have chance
      // to submit first (to hide virtual keyboard).
      // Note: revisit if we want to differ this behavior on Desktop
      requestAnimationFrame(() => {
        handleSubmit();
      });
    }
  };

  // handle updates of textElement properties of editing element
  const unbindUpdate = app.scene.onUpdate(() => {
    updateWysiwygStyle();
    const isPopupOpened = !!document.activeElement?.closest(
      ".properties-content",
    );
    // PIZARRA: tampoco si se está escribiendo en una casilla del panel
    // (el tamaño de la letra o un enlace): se le robaría el foco
    // (y en la barra de las formas, Plan 6: `.pizarra-mantener-edicion`)
    const isPanelInputFocused =
      document.activeElement instanceof HTMLInputElement &&
      !!document.activeElement.closest(
        `.${CLASSES.SHAPE_ACTIONS_MENU}, .pizarra-mantener-edicion`,
      );
    if (!isPopupOpened && !isPanelInputFocused && !isDestroyed) {
      editor.focus();
    }
  });

  const unbindOnScroll = app.onScrollChangeEmitter.on(() => {
    updateWysiwygStyle();
  });

  // ---------------------------------------------------------------------------

  let isDestroyed = false;

  if (autoSelect) {
    // select on init (focusing is done separately inside the bindBlurEvent()
    // because we need it to happen *after* the blur event from `pointerdown`)
    editor.selectAll();
  }
  bindBlurEvent();

  // reposition wysiwyg in case of canvas is resized. Using ResizeObserver
  // is preferred so we catch changes from host, where window may not resize.
  let observer: ResizeObserver | null = null;
  if (canvas && "ResizeObserver" in window) {
    observer = new window.ResizeObserver(() => {
      updateWysiwygStyle();
    });
    observer.observe(canvas);
  } else {
    window.addEventListener("resize", updateWysiwygStyle);
  }

  editable.onpointerdown = (event) => event.stopPropagation();

  // rAF (+ capture to by doubly sure) so we don't catch te pointerdown that
  // triggered the wysiwyg
  requestAnimationFrame(() => {
    window.addEventListener("pointerdown", onPointerDown, { capture: true });
  });
  window.addEventListener("beforeunload", handleSubmit);
  excalidrawContainer
    ?.querySelector(".excalidraw-textEditorContainer")!
    .appendChild(editable);
};
