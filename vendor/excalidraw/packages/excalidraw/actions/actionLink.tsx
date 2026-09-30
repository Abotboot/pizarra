import { getContextMenuLabel } from "../components/hyperlink/Hyperlink";
import { LinkIcon } from "../components/icons";
import { ToolButton } from "../components/ToolButton";
import { isEmbeddableElement } from "../element/typeChecks";
import { t } from "../i18n";
import { KEYS } from "../keys";
import { getSelectedElements } from "../scene";
import { CaptureUpdateAction } from "../store";
import { getShortcutKey } from "../utils";
import { register } from "./register";
import { hasRichTextShortcutTargets } from "./pizarraTextTargets"; // PIZARRA

export const actionLink = register({
  name: "hyperlink",
  label: (elements, appState) => getContextMenuLabel(elements, appState),
  icon: LinkIcon,
  perform: (elements, appState) => {
    if (appState.showHyperlinkPopup === "editor") {
      return false;
    }
    // PIZARRA (auditoría 3, AU-42 y AU-9): con texto, «Insertar enlace» del clic
    // derecho es el MISMO que el de la barra de encima (el enlace de sus
    // palabras): se le pide a ella (components/formas/BarraForma.tsx)
    if (hasRichTextShortcutTargets(elements, appState)) {
      window.dispatchEvent(new CustomEvent("pizarra-insertar-enlace"));
      return false;
    }

    return {
      elements,
      appState: {
        ...appState,
        showHyperlinkPopup: "editor",
        openMenu: null,
      },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    };
  },
  trackEvent: { category: "hyperlink", action: "click" },
  // PIZARRA (auditoría 3, AU-42): Ctrl+K es SOLO el de la barra de encima (el
  // enlace de las palabras). Antes salían los dos cuadros, el de aquí tapando la
  // barra, y se quedaba abierto para lo siguiente que se eligiera
  keyTest: () => false,
  predicate: (elements, appState) => {
    const selectedElements = getSelectedElements(elements, appState);
    return selectedElements.length === 1;
  },
  PanelComponent: ({ elements, appState, updateData }) => {
    const selectedElements = getSelectedElements(elements, appState);

    return (
      <ToolButton
        type="button"
        icon={LinkIcon}
        aria-label={t(getContextMenuLabel(elements, appState))}
        title={`${
          isEmbeddableElement(elements[0])
            ? t("labels.link.labelEmbed")
            : t("labels.link.label")
        } - ${getShortcutKey("CtrlOrCmd+K")}`}
        onClick={() => updateData(null)}
        selected={selectedElements.length === 1 && !!selectedElements[0].link}
      />
    );
  },
});
