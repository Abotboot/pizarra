// PIZARRA: el formato del texto, como en Miro (Plan 4). En el panel de la
// izquierda, debajo de Fuente y Tamaño: Formato (B I U S), Resaltado y
// «Listas y enlace». Cómo actúa:
//   - ESCRIBIENDO: sobre las palabras seleccionadas (o sobre lo que se escriba
//     a continuación, si no hay ninguna), a través del editor activo.
//   - Con la CAJA seleccionada, sin escribir: sobre TODO su texto (también el
//     de dentro de formas y flechas).
// Atajos sin escribir: Ctrl+B, Ctrl+I, Ctrl+U, Ctrl+Mayús+S y Ctrl+K. Escribiendo
// los atiende el propio editor (richTextEditor.ts).
import * as Popover from "@radix-ui/react-popover";
import clsx from "clsx";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { JSX } from "react";

import { ColorPicker } from "../components/ColorPicker/ColorPicker";
import { DEFAULT_ELEMENT_BACKGROUND_COLOR_PALETTE } from "../colors";
import type { ColorTuple } from "../colors";
import { useExcalidrawContainer } from "../components/App";
import { PropertiesPopover } from "../components/PropertiesPopover";
import {
  BoldIcon,
  BulletListIcon,
  ItalicIcon,
  OrderedListIcon,
  StrikethroughIcon,
  TextLinkIcon,
  TextUnlinkIcon,
  UnderlineIcon,
} from "../components/pizarraIcons";
import { isTextElement, redrawTextBoundingBox } from "../element";
import { updateBoundElements } from "../element/binding";
import { mutateElement, newElementWith } from "../element/mutateElement";
import { refreshTextDimensions } from "../element/newElement";
import {
  cleanRichTextLink,
  getRichTextListEverywhere,
  isRichTextMarkEverywhere,
  setRichTextListEverywhere,
  setRichTextMarkEverywhere,
} from "../element/richText";
import type {
  RichTextList,
  RichTextToggleMark,
  RichTextValueMark,
} from "../element/richText";
import {
  getActiveRichTextEditor,
  getActiveRichTextEditorVersion,
  getRichTextLinkRequests,
  requestRichTextLinkEditor,
  subscribeActiveRichTextEditor,
} from "../element/richTextEditor";
import type {
  ExcalidrawElement,
  ExcalidrawTextElement,
  NonDeletedSceneElementsMap,
} from "../element/types";
import { KEYS } from "../keys";
import { CaptureUpdateAction } from "../store";
import type { AppClassProperties, AppState } from "../types";
import { arrayToMap } from "../utils";

import { changeProperty } from "./actionProperties";
import {
  getEditingRichTextHandle,
  getRichTextTargets,
  hasRichTextShortcutTargets,
} from "./pizarraTextTargets";
import { register } from "./register";
import type { ActionResult } from "./types";

import "./actionPizarraText.scss";

/** Los del resaltado: sin resaltar y los cuatro claros de la maqueta. */
const HIGHLIGHT_PICKS: ColorTuple = [
  "transparent",
  "#ffec99",
  "#b2f2bb",
  "#a5d8ff",
  "#ffc9c9",
];

const MARKS: { mark: RichTextToggleMark; label: string; icon: JSX.Element }[] =
  [
    { mark: "bold", label: "Negrita (Ctrl+B)", icon: BoldIcon },
    { mark: "italic", label: "Cursiva (Ctrl+I)", icon: ItalicIcon },
    { mark: "underline", label: "Subrayado (Ctrl+U)", icon: UnderlineIcon },
    { mark: "strike", label: "Tachado (Ctrl+Mayús+S)", icon: StrikethroughIcon },
  ];

export type RichTextChange =
  | { type: "mark"; mark: RichTextToggleMark }
  | { type: "highlight"; color: string | null }
  | { type: "list"; list: RichTextList }
  | { type: "link"; link: string | null };

// -----------------------------------------------------------------------------
// A qué textos se aplica
// -----------------------------------------------------------------------------

// -----------------------------------------------------------------------------
// Aplicar un cambio
// -----------------------------------------------------------------------------

/** Vuelve a medir la caja (la negrita ensancha, una lista sangra). */
const remeasure = (
  prevElement: ExcalidrawTextElement,
  nextElement: ExcalidrawTextElement,
  app: AppClassProperties,
) => {
  const elementsMap = app.scene.getNonDeletedElementsMap();
  const container = app.scene.getContainerElement(prevElement);
  if (container) {
    redrawTextBoundingBox(nextElement, container, elementsMap);
  } else {
    const dimensions = refreshTextDimensions(
      nextElement,
      null,
      elementsMap,
      nextElement.originalText,
    );
    if (dimensions) {
      mutateElement(nextElement, dimensions, false);
    }
  }
  return nextElement;
};

const applyToWholeText = (
  elements: readonly ExcalidrawElement[],
  appState: AppState,
  app: AppClassProperties,
  change: RichTextChange,
): ActionResult => {
  const targets = getRichTextTargets(elements, appState);
  if (!targets.length) {
    return false;
  }

  // los botones de quitar y poner: si TODOS lo tienen, se quita
  let markValue: boolean | string | null = null;
  let list: RichTextList | null = null;
  switch (change.type) {
    case "mark":
      markValue = !targets.every((element) =>
        isRichTextMarkEverywhere(element.richText, change.mark),
      );
      break;
    case "list":
      list = targets.every(
        (element) => getRichTextListEverywhere(element.richText) === change.list,
      )
        ? null
        : change.list;
      break;
    case "highlight":
      markValue = change.color;
      break;
    case "link":
      markValue = cleanRichTextLink(change.link) ?? null;
      break;
  }

  const targetIds = new Set(targets.map((element) => element.id));
  const nextElements = changeProperty(
    elements,
    appState,
    (element) => {
      if (!isTextElement(element) || !targetIds.has(element.id)) {
        return element;
      }
      const richText =
        change.type === "list"
          ? setRichTextListEverywhere(
              element.richText,
              element.originalText,
              list,
            )
          : setRichTextMarkEverywhere(
              element.richText,
              element.originalText,
              change.type === "mark" ? change.mark : change.type,
              markValue,
            );
      return remeasure(element, newElementWith(element, { richText }), app);
    },
    true,
  );

  // las flechas pegadas a los textos, a su nuevo tamaño
  const nextElementsMap = arrayToMap(nextElements) as NonDeletedSceneElementsMap;
  targets.forEach((element) => {
    const next = nextElementsMap.get(element.id);
    if (next) {
      updateBoundElements(next, nextElementsMap);
    }
  });

  return {
    elements: nextElements,
    appState,
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  };
};

export const applyRichTextChange = (
  elements: readonly ExcalidrawElement[],
  appState: AppState,
  app: AppClassProperties,
  change: RichTextChange,
): ActionResult => {
  const handle = getEditingRichTextHandle(appState);
  if (!handle) {
    return applyToWholeText(elements, appState, app, change);
  }
  // escribiendo: el editor cambia el texto y avisa él mismo (onChange)
  switch (change.type) {
    case "mark":
      handle.toggleMark(change.mark);
      break;
    case "highlight":
      handle.setHighlight(change.color);
      break;
    case "list":
      handle.toggleList(change.list);
      break;
    case "link":
      handle.setLink(change.link);
      break;
  }
  return { captureUpdate: CaptureUpdateAction.EVENTUALLY };
};

// -----------------------------------------------------------------------------
// Lo que se ve en el panel
// -----------------------------------------------------------------------------

/** Un valor si es el mismo en todas las palabras de todos los textos. */
const getCommonValue = (
  targets: readonly ExcalidrawTextElement[],
  mark: RichTextValueMark,
): string | null | undefined => {
  const values = new Set<string | null>();
  for (const element of targets) {
    const runs = element.richText?.paragraphs.flatMap((p) => p.runs) ?? [];
    if (!runs.length) {
      values.add(null);
    }
    runs.forEach((run) => values.add(run[mark] ?? null));
  }
  // undefined = hay varios distintos
  return values.size === 1 ? [...values][0] : undefined;
};

type PanelState = {
  isEditing: boolean;
  marks: Record<RichTextToggleMark, boolean>;
  /** undefined = varios distintos */
  highlight: string | null | undefined;
  list: RichTextList | null;
  link: string | null | undefined;
};

const getPanelState = (
  elements: readonly ExcalidrawElement[],
  appState: AppState,
): PanelState | null => {
  const handle = getEditingRichTextHandle(appState);
  if (handle) {
    return {
      isEditing: true,
      marks: {
        bold: handle.isMarkActive("bold"),
        italic: handle.isMarkActive("italic"),
        underline: handle.isMarkActive("underline"),
        strike: handle.isMarkActive("strike"),
      },
      highlight: handle.getHighlight(),
      list: handle.getList(),
      link: handle.getLink(),
    };
  }
  const targets = getRichTextTargets(elements, appState);
  if (!targets.length) {
    return null;
  }
  const lists = new Set(
    targets.map((element) => getRichTextListEverywhere(element.richText)),
  );
  const every = (mark: RichTextToggleMark) =>
    targets.every((element) => isRichTextMarkEverywhere(element.richText, mark));
  return {
    isEditing: false,
    marks: {
      bold: every("bold"),
      italic: every("italic"),
      underline: every("underline"),
      strike: every("strike"),
    },
    highlight: getCommonValue(targets, "highlight"),
    list: lists.size === 1 ? [...lists][0] : null,
    link: getCommonValue(targets, "link"),
  };
};

/**
 * PIZARRA (2026-09-29, auditoría de coherencia): lo que tiene puesto el texto
 * (negrita, cursiva, subrayado, tachado, la lista y el resaltado), para que «Formato» de la
 * barra de encima lo MARQUE. Escribiendo, lo de las palabras elegidas; si no,
 * lo que tienen TODAS las palabras de los textos elegidos. `null`: sin textos.
 */
export const getPizarraFormato = (
  elements: readonly ExcalidrawElement[],
  appState: Pick<AppState, "editingTextElement" | "selectedElementIds">,
) => {
  const estado = getPanelState(elements, appState as AppState);
  // y el resaltado (undefined = varios distintos), para marcarlo en su paleta;
  // y el enlace (auditoría 3, AU-25: la casilla sale con el que ya tiene)
  return estado
    ? { ...estado.marks, list: estado.list, highlight: estado.highlight, link: estado.link }
    : null;
};

/** Un botón del panel que NO quita el foco al texto que se está escribiendo. */
const FormatButton = ({
  label,
  icon,
  active,
  testId,
  className,
  onClick,
}: {
  label: string;
  icon: JSX.Element;
  active: boolean;
  testId: string;
  className?: string;
  onClick: () => void;
}) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    aria-pressed={active}
    data-testid={testId}
    className={clsx(className, { active })}
    onMouseDown={(event) => event.preventDefault()}
    onClick={onClick}
  >
    {icon}
  </button>
);

const LinkButton = ({
  link,
  onApply,
}: {
  /** undefined = varios distintos */
  link: string | null | undefined;
  onApply: (link: string | null) => void;
}) => {
  const { container } = useExcalidrawContainer();
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const open = () => {
    setDraft(link ?? "");
    setError(false);
    setIsOpen(true);
  };

  // Ctrl+K (escribiendo o con la caja seleccionada) abre el recuadro
  const linkRequests = useSyncExternalStore(
    subscribeActiveRichTextEditor,
    getRichTextLinkRequests,
  );
  const seenRequests = useRef(linkRequests);
  useEffect(() => {
    if (linkRequests !== seenRequests.current) {
      seenRequests.current = linkRequests;
      open();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkRequests]);

  const close = () => {
    setIsOpen(false);
    // si se estaba escribiendo, el texto recupera el foco
    getActiveRichTextEditor()?.handle.focus();
  };

  const apply = () => {
    if (!draft.trim()) {
      onApply(null);
      close();
      return;
    }
    const clean = cleanRichTextLink(draft);
    if (!clean) {
      setError(true);
      inputRef.current?.focus();
      return;
    }
    onApply(clean);
    close();
  };

  return (
    <Popover.Root
      open={isOpen}
      onOpenChange={(next) => (next ? open() : close())}
    >
      <Popover.Trigger asChild>
        <button
          type="button"
          title="Enlace (Ctrl+K)"
          aria-label="Enlace (Ctrl+K)"
          aria-pressed={!!link}
          data-testid="pizarra-text-link"
          className={clsx("properties-trigger", { active: !!link })}
          onMouseDown={(event) => event.preventDefault()}
        >
          {TextLinkIcon}
        </button>
      </Popover.Trigger>
      {isOpen && (
        <PropertiesPopover
          className="properties-content pizarra-text-link"
          container={container}
          style={{ width: "17rem" }}
          onClose={() => setIsOpen(false)}
        >
          <form
            className="pizarra-text-link__form"
            onSubmit={(event) => {
              event.preventDefault();
              apply();
            }}
          >
            <input
              ref={inputRef}
              autoFocus
              type="text"
              inputMode="url"
              className={clsx("pizarra-text-link__input", { error })}
              placeholder="https://…"
              aria-label="Dirección del enlace"
              data-testid="pizarra-text-link-input"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setError(false);
              }}
              onKeyDown={(event) => {
                if (event.key === KEYS.ESCAPE) {
                  event.preventDefault();
                  event.stopPropagation();
                  close();
                }
              }}
            />
            {error && (
              <div className="pizarra-text-link__error">
                Tiene que ser una dirección web o un correo
              </div>
            )}
            <div className="pizarra-text-link__actions">
              {!!link && (
                <button
                  type="button"
                  className="pizarra-text-link__remove"
                  data-testid="pizarra-text-link-remove"
                  onClick={() => {
                    onApply(null);
                    close();
                  }}
                >
                  {TextUnlinkIcon}
                  Quitar
                </button>
              )}
              <button
                type="submit"
                className="pizarra-text-link__apply"
                data-testid="pizarra-text-link-apply"
              >
                Aplicar
              </button>
            </div>
          </form>
        </PropertiesPopover>
      )}
    </Popover.Root>
  );
};

// -----------------------------------------------------------------------------
// La acción del panel
// -----------------------------------------------------------------------------

export const actionChangeRichText = register({
  name: "changeRichText",
  label: "Formato del texto",
  trackEvent: false,
  perform: (elements, appState, value, app) => {
    // la paleta del resaltado se abre y se cierra por aquí
    if (value && "openPopup" in value) {
      return {
        appState: { ...appState, openPopup: value.openPopup },
        captureUpdate: CaptureUpdateAction.EVENTUALLY,
      };
    }
    return applyRichTextChange(elements, appState, app, value as RichTextChange);
  },
  PanelComponent: ({ elements, appState, updateData }) => {
    // se vuelve a pintar con cada cambio del editor (selección, marcas…)
    useSyncExternalStore(
      subscribeActiveRichTextEditor,
      getActiveRichTextEditorVersion,
    );
    const state = getPanelState(elements, appState);
    if (!state) {
      return null;
    }
    const change = (next: RichTextChange) => updateData(next);

    return (
      <>
        <fieldset>
          <legend>Formato</legend>
          <div className="buttonList pizarra-text-buttons">
            {MARKS.map(({ mark, label, icon }) => (
              <FormatButton
                key={mark}
                label={label}
                icon={icon}
                active={state.marks[mark]}
                testId={`pizarra-text-${mark}`}
                onClick={() => change({ type: "mark", mark })}
              />
            ))}
          </div>
        </fieldset>
        <div>
          <h3 aria-hidden="true">Resaltado</h3>
          <ColorPicker
            type="textHighlight"
            topPicks={HIGHLIGHT_PICKS}
            palette={DEFAULT_ELEMENT_BACKGROUND_COLOR_PALETTE}
            label="Resaltado"
            color={
              state.highlight === undefined
                ? ""
                : state.highlight ?? "transparent"
            }
            onChange={(color) =>
              change({
                type: "highlight",
                color: color === "transparent" ? null : color,
              })
            }
            elements={elements}
            appState={appState}
            updateData={updateData}
          />
        </div>
        <fieldset>
          <legend>Listas y enlace</legend>
          <div className="buttonList pizarra-text-buttons">
            <FormatButton
              label="Lista con viñetas"
              icon={BulletListIcon}
              active={state.list === "bullet"}
              testId="pizarra-text-bullet-list"
              onClick={() => change({ type: "list", list: "bullet" })}
            />
            <FormatButton
              label="Lista numerada"
              icon={OrderedListIcon}
              active={state.list === "ordered"}
              testId="pizarra-text-ordered-list"
              onClick={() => change({ type: "list", list: "ordered" })}
            />
            <LinkButton
              link={state.link}
              onApply={(link) => change({ type: "link", link })}
            />
          </div>
        </fieldset>
      </>
    );
  },
});

// -----------------------------------------------------------------------------
// Los atajos con la caja seleccionada (escribiendo los atiende el editor)
// -----------------------------------------------------------------------------

const isShortcut = (
  event: React.KeyboardEvent | KeyboardEvent,
  key: string,
  shift = false,
) =>
  event[KEYS.CTRL_OR_CMD] &&
  !event.altKey &&
  event.shiftKey === shift &&
  event.key.toLowerCase() === key;

const markShortcut = (
  name:
    | "toggleTextBold"
    | "toggleTextItalic"
    | "toggleTextUnderline"
    | "toggleTextStrike",
  mark: RichTextToggleMark,
  key: string,
  shift = false,
) =>
  register({
    name,
    label: "Formato del texto",
    trackEvent: false,
    keyPriority: 10,
    keyTest: (event, appState, elements) =>
      isShortcut(event, key, shift) &&
      hasRichTextShortcutTargets(elements, appState),
    perform: (elements, appState, _, app) =>
      applyRichTextChange(elements, appState, app, { type: "mark", mark }),
  });

export const actionToggleTextBold = markShortcut(
  "toggleTextBold",
  "bold",
  "b",
);
export const actionToggleTextItalic = markShortcut(
  "toggleTextItalic",
  "italic",
  KEYS.I,
);
export const actionToggleTextUnderline = markShortcut(
  "toggleTextUnderline",
  "underline",
  "u",
);
export const actionToggleTextStrike = markShortcut(
  "toggleTextStrike",
  "strike",
  KEYS.S,
  true,
);

export const actionTextLink = register({
  name: "textLink",
  label: "Enlace",
  trackEvent: false,
  keyPriority: 10,
  keyTest: (event, appState, elements) =>
    isShortcut(event, KEYS.K) && hasRichTextShortcutTargets(elements, appState),
  perform: () => {
    requestRichTextLinkEditor();
    return { captureUpdate: CaptureUpdateAction.EVENTUALLY };
  },
});
