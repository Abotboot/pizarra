import { magnetIcon } from "../components/icons";
import { CaptureUpdateAction } from "../store";
import { register } from "./register";

export const actionToggleObjectsSnapMode = register({
  name: "objectsSnapMode",
  label: "buttons.objectsSnapMode",
  icon: magnetIcon,
  viewMode: false,
  trackEvent: {
    category: "canvas",
    predicate: (appState) => !appState.objectsSnapModeEnabled,
  },
  perform(elements, appState) {
    return {
      appState: {
        ...appState,
        objectsSnapModeEnabled: !this.checked!(appState),
        gridModeEnabled: false,
      },
      captureUpdate: CaptureUpdateAction.EVENTUALLY,
    };
  },
  checked: (appState) => appState.objectsSnapModeEnabled,
  // PIZARRA (2026-09-28): las guías de alinear, SIEMPRE encendidas («siempre
  // tienen que estar encendidas», Alejandro): ni en el menú del clic derecho
  // («Ajustar a objetos»), ni en la paleta de comandos, ni con Alt+S (el
  // atajo no mira `predicate`: por eso también `keyTest`). Para mover suelto,
  // Control a mitad del arrastre, como siempre
  predicate: () => false,
  keyTest: () => false,
});
