"use client";

/**
 * «Pegar» en el menú del CLIC DERECHO, compartido (Plan 21). Excalidraw lee el
 * portapapeles él mismo (su acción `paste`), así que un Ctrl+V que la Pizarra
 * coge en `window` no le sirve aquí: se coge el CLIC en la opción antes que él,
 * se lee el texto del portapapeles y se le ofrece a cada capa que pega cosas
 * suyas (las publicaciones de las redes, los datos de una hoja de cálculo). La
 * primera que lo quiere, lo pega (y cierra el menú); si ninguna, se le devuelve
 * el clic a Excalidraw tal cual.
 */

type Punto = { x: number; y: number };
/** Pega `texto` en `punto` (de la pantalla) si es suyo; `true` = lo ha pegado. */
export type PegadorDelMenu = (texto: string, punto: Punto) => boolean;

const pegadores: PegadorDelMenu[] = [];
/** Los clics que se le vuelven a mandar al menú de Excalidraw: no se cogen otra vez. */
const reenviados = new WeakSet<Event>();
let instalado = false;
let menu: Punto | null = null;
let puntero: Punto | null = null;

function instalar() {
  instalado = true;
  // el clic derecho: dónde, para pegar ahí
  window.addEventListener(
    "contextmenu",
    (e) => {
      if (e.target instanceof HTMLCanvasElement && e.target.closest(".excalidraw")) menu = { x: e.clientX, y: e.clientY };
    },
    true,
  );
  window.addEventListener("pointermove", (e) => (puntero = { x: e.clientX, y: e.clientY }), { capture: true, passive: true });
  window.addEventListener(
    "click",
    (e) => {
      if (reenviados.has(e) || !pegadores.length) return;
      const opcion = e.target instanceof Element ? e.target.closest<HTMLElement>('.context-menu li[data-testid="paste"]') : null;
      if (!opcion) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const devolver = () => {
        const otro = new MouseEvent("click", { bubbles: true, cancelable: true });
        reenviados.add(otro);
        opcion.dispatchEvent(otro);
      };
      void navigator.clipboard
        .readText()
        .then((texto) => {
          if (!opcion.isConnected) return devolver();
          const donde = menu ?? puntero ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 };
          if (!pegadores.some((pegar) => pegar(texto, donde))) devolver();
        })
        .catch(devolver);
    },
    true,
  );
}

/** Una capa que pega cosas suyas desde el menú del clic derecho. Devuelve cómo quitarla. */
export function registrarPegadorDelMenu(pegar: PegadorDelMenu): () => void {
  if (!instalado) instalar();
  pegadores.push(pegar);
  return () => {
    const i = pegadores.indexOf(pegar);
    if (i >= 0) pegadores.splice(i, 1);
  };
}
