/**
 * El CHIVATO de los clics (2026-10-06, SOLO en `npm run dev`).
 *
 * Alejandro: «muchas veces, al hacer clic en una página, no funciona; no sé
 * por qué». Se encontró y arregló una causa (el botón derecho dejaba
 * `cursorButton` en «down» y el cambio de página se negaba en silencio: ver
 * docs/auto-blindaje.md), pero este chivato se queda por si hay otra: apunta, de
 * cada pulsar → soltar sobre el lienzo o sobre una miniatura de la franja en que
 * NO pasa nada, qué había bajo el dedo o el ratón y en qué estado estaba la
 * pizarra. Se lee en la terminal del servidor: Next 16 reenvía los
 * `console.warn` del navegador como `[browser] [chivato] …` (el iPhone y la
 * tablet también) y los guarda en `.next/dev/logs/next-development.log`.
 *
 * - Solo mira: oyentes pasivos en captura, nunca `preventDefault` ni
 *   `stopPropagation`, todo en `try/catch`.
 * - Franja: se apunta si el clic (menos de 12 px de recorrido) NO cambia de
 *   página (soltar en la página que ya está a la vista no cuenta). Lienzo: solo
 *   si había algo raro al pulsar (`cursorButton` «down», un gesto a medias,
 *   página bloqueada, lápiz…) o el evento ya venía cancelado; con
 *   `localStorage.chivato = "todo"`, todos los que no cambian nada.
 * - Tope: 5 por segundo y 300 por sesión. Lo último, en `window.__chivato`.
 * - Se quita borrando esta carpeta y su `useEffect` de components/Pizarra.tsx.
 */

type Foto = ReturnType<typeof foto>;

type Pulsacion = {
  t0: number;
  x: number;
  y: number;
  id: number;
  boton: number;
  botones: number;
  tipo: string;
  primario: boolean;
  destino: "lienzo" | "franja";
  /** la página sobre la que se pulsó (solo franja) */
  pagina: string | null;
  objetivo: string;
  enPunto: string;
  antes: Foto;
  maxDist: number;
  visible: string;
};

const PREFIJO = "[chivato] ";
const POR_SEGUNDO = 5;
const POR_SESION = 300;

/** El camino de un elemento hacia arriba: etiqueta.clase[data-algo=valor] < … */
const ruta = (t: EventTarget | null) => {
  const nodos: string[] = [];
  let e = t instanceof Element ? t : null;
  for (let i = 0; e && i < 8; i++, e = e.parentElement) {
    const clases = typeof e.className === "string" ? e.className.split(/\s+/).filter(Boolean).slice(0, 2).join(".") : "";
    const datos = [...e.attributes]
      .filter((a) => a.name.startsWith("data-"))
      .slice(0, 2)
      .map((a) => `[${a.name}=${a.value.slice(0, 10)}]`)
      .join("");
    nodos.push(`${e.tagName.toLowerCase()}${clases ? "." + clases : ""}${datos}`);
  }
  return nodos.join(" < ");
};

const paginaActual = () =>
  document.querySelector(".pizarra-franja [data-pagina][data-actual='true']")?.getAttribute("data-pagina") ?? null;

/** Lo que cuenta como «ha pasado algo»: página, selección, dibujo, vista, herramienta y menús. */
function foto() {
  const api = window.__pizarra;
  const s = api?.getAppState();
  let escena = "";
  if (api) {
    let suma = 0;
    const todos = api.getSceneElementsIncludingDeleted();
    for (const e of todos) suma += e.version;
    escena = `${todos.length}:${suma}`;
  }
  const seleccion = s
    ? Object.keys(s.selectedElementIds)
        .filter((k) => s.selectedElementIds[k])
        .sort()
        .join(",")
    : "";
  return {
    pagina: paginaActual(),
    seleccion,
    escena,
    vista: s ? `${Math.round(s.scrollX)},${Math.round(s.scrollY)},${s.zoom.value.toFixed(4)}` : "",
    herramienta: s?.activeTool.type ?? "",
    menus: s
      ? [s.contextMenu ? "contexto" : "", s.openMenu ?? "", s.openPopup ?? "", s.openDialog?.name ?? ""].join("|")
      : "",
    // lo de abajo no cuenta como cambio: es el estado en que estaba
    cursorButton: s?.cursorButton ?? "",
    ocupado: s
      ? [
          s.newElement && "newElement",
          s.multiElement && "multiElement",
          s.selectionElement && "selectionElement",
          s.editingTextElement && "editingTextElement",
          s.editingLinearElement && "editingLinearElement",
          s.isResizing && "isResizing",
          s.isRotating && "isRotating",
          s.selectedElementsAreBeingDragged && "arrastrando",
          s.viewModeEnabled && "viewMode",
          s.penMode && "penMode",
        ]
          .filter(Boolean)
          .join(",")
      : "",
  };
}

const cambio = (a: Foto, b: Foto) =>
  a.pagina !== b.pagina ||
  a.seleccion !== b.seleccion ||
  a.escena !== b.escena ||
  a.vista !== b.vista ||
  a.herramienta !== b.herramienta ||
  a.menus !== b.menus;

export function iniciarChivato(): () => void {
  if (process.env.NODE_ENV !== "development" || typeof window === "undefined") return () => {};

  const activas = new Map<number, Pulsacion>();
  const guardados: unknown[] = [];
  const marcas: number[] = [];
  let total = 0;
  (window as unknown as { __chivato?: unknown[] }).__chivato = guardados;

  const informar = (registro: Record<string, unknown>) => {
    const ahora = Date.now();
    while (marcas.length && ahora - marcas[0] > 1000) marcas.shift();
    if (marcas.length >= POR_SEGUNDO || total >= POR_SESION) return;
    marcas.push(ahora);
    total++;
    guardados.push(registro);
    if (guardados.length > 100) guardados.shift();
    console.warn(PREFIJO + JSON.stringify(registro));
  };

  const todo = () => {
    try {
      return window.localStorage.getItem("chivato") === "todo";
    } catch {
      return false;
    }
  };

  const alPulsar = (e: PointerEvent) => {
    try {
      const t = e.target instanceof Element ? e.target : null;
      const enLienzo = t instanceof HTMLCanvasElement && !!t.closest(".excalidraw") && t.classList.contains("interactive");
      const miniatura = t?.closest(".pizarra-franja [data-pagina]") ?? null;
      if (!enLienzo && !miniatura) return;
      const enPunto = document.elementFromPoint(e.clientX, e.clientY);
      activas.set(e.pointerId, {
        t0: performance.now(),
        x: Math.round(e.clientX),
        y: Math.round(e.clientY),
        id: e.pointerId,
        boton: e.button,
        botones: e.buttons,
        tipo: e.pointerType,
        primario: e.isPrimary,
        destino: miniatura ? "franja" : "lienzo",
        pagina: miniatura?.getAttribute("data-pagina") ?? null,
        objetivo: ruta(e.target),
        enPunto: ruta(enPunto),
        antes: foto(),
        maxDist: 0,
        visible: document.visibilityState + (document.hasFocus() ? "" : ",sinFoco"),
      });
    } catch {
      /* el chivato nunca rompe nada */
    }
  };

  const alMover = (e: PointerEvent) => {
    const p = activas.get(e.pointerId);
    if (p) p.maxDist = Math.max(p.maxDist, Math.hypot(e.clientX - p.x, e.clientY - p.y));
  };

  const alSoltar = (e: PointerEvent) => {
    try {
      const p = activas.get(e.pointerId);
      if (!p) return;
      activas.delete(e.pointerId);
      const dur = Math.round(performance.now() - p.t0);
      const cancelado = e.defaultPrevented;
      // lo que se busca: un CLIC (poco recorrido) con el botón principal o con el dedo
      if (p.boton !== 0 || p.maxDist >= 12) return;
      // soltar la página que ya está a la vista no tiene que cambiar nada
      if (p.destino === "franja" && p.pagina === p.antes.pagina) return;
      const sospechoso =
        p.destino === "franja" ||
        p.antes.cursorButton === "down" ||
        p.antes.ocupado !== "" ||
        cancelado ||
        !p.primario ||
        todo();
      if (!sospechoso) return;
      const registro = (despues: Foto, fin: string) => ({
        hora: new Date().toISOString().slice(11, 23),
        destino: p.destino,
        tipo: p.tipo,
        id: p.id,
        primario: p.primario,
        boton: p.boton,
        botones: p.botones,
        fin: fin + (e.type === "pointercancel" ? "(cancel)" : ""),
        dur,
        maxDist: Math.round(p.maxDist),
        cancelado,
        objetivo: p.objetivo,
        enPunto: p.enPunto,
        visible: p.visible,
        antes: p.antes,
        despues: { cursorButton: despues.cursorButton, ocupado: despues.ocupado, pagina: despues.pagina },
        ventana: `${window.innerWidth}x${window.innerHeight}`,
      });
      if (p.destino === "lienzo") {
        window.setTimeout(() => {
          const despues = foto();
          if (!cambio(p.antes, despues)) informar(registro(despues, "nada"));
        }, 150);
        return;
      }
      // franja: se espera hasta 1,2 s a que la página cambie
      let esperado = 0;
      const mirar = () => {
        try {
          const despues = foto();
          if (cambio(p.antes, despues)) return;
          esperado += 60;
          if (esperado >= 1200) informar(registro(despues, "sin-cambio-de-pagina"));
          else window.setTimeout(mirar, 60);
        } catch {
          /* nada */
        }
      };
      window.setTimeout(mirar, 60);
    } catch {
      /* el chivato nunca rompe nada */
    }
  };

  const opciones = { capture: true, passive: true } as const;
  window.addEventListener("pointerdown", alPulsar, opciones);
  window.addEventListener("pointermove", alMover, opciones);
  window.addEventListener("pointerup", alSoltar, opciones);
  window.addEventListener("pointercancel", alSoltar, opciones);
  console.warn(
    PREFIJO +
      "on " +
      JSON.stringify({
        ua: navigator.userAgent.slice(0, 90),
        ventana: `${window.innerWidth}x${window.innerHeight}`,
        tactil: window.matchMedia("(pointer: coarse)").matches,
      }),
  );
  return () => {
    window.removeEventListener("pointerdown", alPulsar, opciones);
    window.removeEventListener("pointermove", alMover, opciones);
    window.removeEventListener("pointerup", alSoltar, opciones);
    window.removeEventListener("pointercancel", alSoltar, opciones);
    delete (window as unknown as { __chivato?: unknown[] }).__chivato;
  };
}
