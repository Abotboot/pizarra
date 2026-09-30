"use client";

import {
  CaptureUpdateAction,
  duplicateElements,
  exportToBlob,
  hashElementsVersion,
  newElementWith,
  pizarraMigrarAjuste,
  pizarraSinTemblor,
  restoreElements,
  serializeAsJSON,
} from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type {
  AppState,
  ExcalidrawImperativeAPI,
  ExcalidrawInitialDataState,
} from "@excalidraw/excalidraw/types";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { nombreDescarga, ordenarPaginas, vecinaAlQuitar } from "@/lib/paginas";
import type { Documento, Pagina, PaginaResumen, PizarraConPaginas, Vista } from "@/lib/tipos-pizarra";
import { avisarCambioDePagina, numeroPeticion, ponerPaginaBloqueada } from "./eventos";
import { documentoDe, GuardadoPaginas, vistaDe, type CopiaEnDuda, type EstadoGuardado } from "./guardado";
import { cargarImagenes } from "./imagenes";

/**
 * Las PÁGINAS de la pizarra abierta (2026-09-28, como Canva): cuál se ve, la
 * lista de la franja y todo lo del menú «⋯». UN solo Excalidraw para todas: al
 * cambiar de página se cambia la escena entera (vendor `pizarraCambiarPagina`,
 * que también guarda aparte el deshacer de cada una); nunca se vuelve a montar.
 *
 * Todas las páginas se cargan al abrir (siempre frescas, desde el navegador);
 * las de las páginas visitadas se guardan tal cual se dejaron (borrados
 * incluidos) para devolverles su deshacer. El guardado va por páginas
 * (./guardado.ts).
 */

type Memoria = {
  resumen: PaginaResumen;
  /** Lo último que se sabe de su dibujo (del servidor, de una copia o de cuando se dejó). */
  documento: Documento | null;
  vista: Vista | null;
  /** Los elementos EXACTOS de cuando se dejó (para devolverle su deshacer). */
  elementos?: readonly ExcalidrawElement[];
  /** Otra pestaña la cambió: pedirla antes de enseñarla. */
  desactualizada?: boolean;
};

/** La página copiada con «Copiar» (en este navegador, para pegarla aquí o en otra pizarra). */
type Copiada = { pizarraId: string; paginaId: string; titulo: string; hora: number };
const CLAVE_COPIADA = "pizarra-pagina-copiada";

function leerCopiada(): Copiada | null {
  try {
    const texto = localStorage.getItem(CLAVE_COPIADA);
    return texto ? (JSON.parse(texto) as Copiada) : null;
  } catch {
    return null;
  }
}

export type AvisoPaginas =
  | { tipo: "eliminada"; paginaId: string; titulo: string }
  // Plan 13: «Tema aplicado · Deshacer» (lo quita de todas las páginas)
  | { tipo: "tema"; paginaId: "tema"; mensaje: string };

/**
 * El aviso que PIDE DECIDIR («Esta página se borró en otra pestaña ·
 * Recuperarla · Dejarla borrada») va aparte de los demás (2026-09-29, auditoría
 * 3, AU-46): antes, un aviso nuevo (un tema, una página eliminada) lo pisaba y
 * ya no había forma de salvar lo dibujado. Se queda hasta que se elige.
 */
export type DecisionPaginas = { tipo: "borrada-fuera"; paginaId: string };

/**
 * Plan 13: un cambio a TODAS las páginas (un tema de colores): de sus
 * elementos y su fondo, a los nuevos.
 */
export type CambioTodas = (
  elementos: readonly ExcalidrawElement[],
  fondo: string,
) => { elementos: ExcalidrawElement[]; fondo: string };
/**
 * `cambiarTodas`. `preparar` (Plan 20), si viene, recibe lo de TODAS las páginas
 * que se van a cambiar antes de cambiar ninguna (cargar las letras que el
 * cambio va a medir: `cambio` no puede esperar).
 */
export type CambiarTodas = (
  cambio: CambioTodas,
  mensaje: string,
  alDeshacer?: () => void,
  preparar?: (paginas: readonly (readonly ExcalidrawElement[])[]) => Promise<void>,
) => Promise<boolean>;

/** Un respiro para que Excalidraw asiente lo último (sin el freno de las pestañas ocultas). */
const respiro = () =>
  new Promise<void>((r) => {
    const canal = new MessageChannel();
    canal.port1.onmessage = () => r();
    canal.port2.postMessage(0);
  });

/** ¿Está a mitad de algo que no se puede cortar? (lo mismo que mira el vendor) */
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

/** Los ajustes del lienzo de un documento (lo que Excalidraw guarda con el dibujo). */
const ajustesDe = (documento: Documento) => {
  const a = documento.appState as Partial<AppState>;
  return {
    ...(a.viewBackgroundColor !== undefined ? { viewBackgroundColor: a.viewBackgroundColor } : {}),
    ...(a.gridModeEnabled !== undefined ? { gridModeEnabled: a.gridModeEnabled } : {}),
    ...(a.gridSize !== undefined ? { gridSize: a.gridSize } : {}),
    ...(a.gridStep !== undefined ? { gridStep: a.gridStep } : {}),
  };
};

/** Lo de la franja de una página (sin su dibujo). */
const resumenDe = (p: Pagina | PaginaResumen): PaginaResumen => ({
  id: p.id,
  orden: p.orden,
  titulo: p.titulo,
  bloqueada: p.bloqueada,
  version: p.version,
});

const cuerpo = (datos: unknown) => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(datos),
});

export function usePaginas({
  api,
  datos,
  paginaPedida,
  elementoPedido,
  alPonerTema,
}: {
  api: ExcalidrawImperativeAPI | null;
  datos: PizarraConPaginas;
  /** `?pagina=` de la dirección. */
  paginaPedida: string | null;
  /** `?element=`: un enlace a un elemento abre la página donde está. */
  elementoPedido: string | null;
  /** Los ajustes que Pizarra.tsx añade a la escena inicial (tema, imán…). */
  alPonerTema: (appState: Partial<AppState>) => Partial<AppState>;
}) {
  const pizarraId = datos.id;

  // ── La memoria de las páginas, la inicial y el guardado (una vez, al abrir) ──
  const [inicio] = useState(() => {
    const memoria = new Map<string, Memoria>();
    for (const p of datos.paginas) memoria.set(p.id, { resumen: resumenDe(p), documento: p.documento, vista: p.vista });
    const conElemento = elementoPedido
      ? datos.paginas.find((p) => (p.documento.elements as { id?: string }[]).some((e) => e.id === elementoPedido))
      : undefined;
    const inicial =
      conElemento?.id ?? (paginaPedida && memoria.has(paginaPedida) ? paginaPedida : null) ?? datos.paginas[0]?.id;
    // El guardado por páginas. Sus avisos se conectan después de pintar (abajo).
    const guardado = new GuardadoPaginas(
      pizarraId,
      datos.paginas.map((p) => ({ id: p.id, version: p.version, documento: p.documento })),
      inicial,
    );
    // Las copias del navegador (lo que no se llegó a subir): antes de enseñar nada.
    // Las que van por detrás de otra pestaña, se preguntan (AU-41, opción B)
    const { recuperadas, enDuda } = guardado.recuperarCopias();
    for (const [id, copia] of recuperadas) {
      const m = memoria.get(id);
      if (m) {
        m.documento = copia.documento;
        m.vista = copia.vista ?? m.vista;
      }
    }
    return { memoria, inicial, guardado, recuperadas: recuperadas.size > 0, enDuda };
  });
  const { memoria, guardado } = inicio;

  const [estado, setEstado] = useState<EstadoGuardado>(inicio.recuperadas ? "pendiente" : "guardado");
  const [lista, setLista] = useState<PaginaResumen[]>(() => datos.paginas.map(resumenDe));
  const [actual, setActual] = useState<string>(inicio.inicial);
  const [aviso, setAviso] = useState<AvisoPaginas | null>(null);
  const [decision, setDecision] = useState<DecisionPaginas | null>(null);
  // AU-41 (B): las páginas cuya copia de esta pestaña va por detrás de otra
  const [dudas, setDudas] = useState<CopiaEnDuda[]>(inicio.enDuda);
  const [versionDibujos, setVersionDibujos] = useState(0);
  const [copiada, setCopiada] = useState<Copiada | null>(() => leerCopiada());
  const listaRef = useRef(lista);
  const cambiando = useRef(false);
  /** La petición más nueva cuya lista ya se aplicó (ver `numeroPeticion`). */
  const aplicada = useRef(0);
  /** Las que se están eliminando ahora mismo: no se puede ir a ellas. */
  const eliminando = useRef(new Set<string>());
  const tocarDibujos = useCallback(() => setVersionDibujos((v) => v + 1), []);
  useLayoutEffect(() => {
    listaRef.current = lista;
  }, [lista]);

  /** La escena con la que arranca Excalidraw (si se volviera a montar, la de la página ACTUAL). */
  const escenaInicial = useCallback((): ExcalidrawInitialDataState => {
    const id = guardado.paginaActual();
    const m = memoria.get(id);
    const documento = m?.documento ?? { type: "excalidraw", version: 2, elements: [], appState: {} };
    const vista = m?.vista ?? null;
    return {
      elements: (m?.elementos ?? documento.elements) as ExcalidrawInitialDataState["elements"],
      appState: alPonerTema({
        ...(documento.appState as Partial<AppState>),
        ...(vista ? { scrollX: vista.scrollX, scrollY: vista.scrollY, zoom: { value: vista.zoom } as AppState["zoom"] } : {}),
      }),
      scrollToContent: !vista,
    };
  }, [guardado, memoria, alPonerTema]);

  // ── Lo que dice el servidor (cada guardado trae la lista: dos pestañas) ────
  const reconciliar = useCallback((paginas: PaginaResumen[], numero?: number) => {
    // una pizarra siempre tiene páginas: una lista vacía es «no lo sé» (el
    // servidor guardó pero no pudo leerla), no «se borraron todas»
    if (!paginas.length) return;
    // la respuesta de una petición más vieja que la última aplicada, fuera
    if (numero !== undefined) {
      if (numero < aplicada.current) return;
      aplicada.current = numero;
    }
    const actualId = guardado.paginaActual();
    for (const p of paginas) {
      const m = memoria.get(p.id);
      if (!m) {
        // una página nueva de otra pestaña: se pide cuando haga falta
        memoria.set(p.id, { resumen: p, documento: null, vista: null, desactualizada: true });
        continue;
      }
      if (p.version > m.resumen.version && p.id !== actualId && !guardado.tieneCambios(p.id)) {
        m.desactualizada = true; // otra pestaña la guardó: se pide antes de enseñarla
      }
      m.resumen = { ...p, version: Math.max(p.version, m.resumen.version) };
    }
    const vivas = new Set(paginas.map((p) => p.id));
    // la de la vista no se quita aunque se haya borrado fuera (se avisa al guardar)
    const nueva = ordenarPaginas(
      [...paginas.map((p) => memoria.get(p.id)!.resumen)].concat(
        vivas.has(actualId) || !memoria.get(actualId) ? [] : [memoria.get(actualId)!.resumen],
      ),
    );
    listaRef.current = nueva;
    setLista(nueva);
  }, [guardado, memoria]);

  // Los avisos del guardado, conectados aquí (después de pintar).
  useLayoutEffect(() => {
    guardado.ponerAvisos({
      alEstado: (e) => setEstado(e),
      alPaginas: reconciliar,
      alBorradaFuera: (paginaId) => setDecision({ tipo: "borrada-fuera", paginaId }),
      primera: () => listaRef.current[0]?.id ?? null,
      dibujoDe: (paginaId) => {
        const m = memoria.get(paginaId);
        if (!m?.documento) return null;
        const elementos = (m.elementos ?? (m.documento.elements as ExcalidrawElement[])).filter((e) => !e.isDeleted);
        const fondo = String((m.documento.appState as { viewBackgroundColor?: string }).viewBackgroundColor ?? "#ffffff");
        return { elementos, fondo };
      },
    });
  }, [guardado, memoria, reconciliar]);

  // ── Cambiar de página ──────────────────────────────────────────────────────
  const irA = useCallback(
    async (destino: string) => {
      if (!api || cambiando.current || eliminando.current.has(destino)) return false;
      const desde = guardado.paginaActual();
      if (destino === desde) return true;
      const mem = memoria.get(destino);
      if (!mem) return false;
      cambiando.current = true;
      try {
        // 0) su dibujo, al día (nueva de otra pestaña, o cambiada en otra)
        if (!mem.documento || mem.desactualizada) {
          const r = await fetch(`/api/pizarras/${pizarraId}/paginas/${destino}`, { cache: "no-store" });
          if (!r.ok) return false;
          const { pagina } = (await r.json()) as { pagina: Pagina };
          mem.documento = pagina.documento;
          mem.vista = pagina.vista;
          mem.elementos = undefined;
          mem.desactualizada = false;
          mem.resumen = { ...mem.resumen, version: pagina.version };
          if (!guardado.ponerAlDia(destino, pagina.version, pagina.documento)) {
            guardado.anadirPagina(destino, pagina.version, pagina.documento);
          }
        }
        // 1) lo que esté a medias: el texto, una línea de varios puntos
        api.pizarraTerminarTexto();
        if (api.getAppState().multiElement || api.getAppState().editingLinearElement) {
          api.pizarraEjecutarAccion("finalize");
        }
        // que React y Excalidraw asienten eso ANTES de cambiar (su paso de deshacer,
        // el de siempre: si no, el cambio de página lo apuntaría aparte)
        await respiro();
        for (let i = 0; i < 40 && ocupado(api.getAppState()); i++) await respiro();
        if (ocupado(api.getAppState())) return false; // a mitad de un gesto: no se corta
        if (guardado.paginaActual() !== desde) return false; // otro cambio se adelantó

        // 2) DESDE AQUÍ, SÍNCRONO: avisar, fotografiar la que se deja y poner la nueva
        avisarCambioDePagina();
        const dejada = memoria.get(desde);
        const elementosDejados = api.getSceneElementsIncludingDeleted();
        const appState = api.getAppState();
        guardado.soltarPagina();
        if (dejada) {
          dejada.elementos = elementosDejados;
          dejada.documento = documentoDe(elementosDejados, appState, api.getFiles());
          dejada.vista = vistaDe(appState);
        }
        const documento = mem.documento as Documento;
        const elementos =
          mem.elementos ??
          restoreElements(documento.elements as ExcalidrawElement[], null, { repairBindings: true });
        guardado.tomarPagina(destino);
        const puesto = api.pizarraCambiarPagina({
          dejar: desde,
          poner: destino,
          elementos,
          vista: mem.vista,
          appState: ajustesDe(documento),
        });
        if (!puesto) {
          guardado.tomarPagina(desde); // no debería pasar: se comprobó justo antes
          return false;
        }
        mem.elementos = undefined;
        ponerPaginaBloqueada(mem.resumen.bloqueada);
        setActual(destino);
        // la dirección: recargar vuelve a esta página
        try {
          const url = new URL(window.location.href);
          url.searchParams.delete("element");
          if (listaRef.current[0]?.id === destino) url.searchParams.delete("pagina");
          else url.searchParams.set("pagina", destino);
          window.history.replaceState(window.history.state, "", url);
        } catch {
          // sin dirección al día: no pasa nada
        }
        tocarDibujos();
        // 3) sus imágenes (las que falten); con ellas, otra vez su miniatura
        void cargarImagenes(api, pizarraId, documento, guardado.imagenesSubidas).then(tocarDibujos);
        return true;
      } finally {
        cambiando.current = false;
      }
    },
    [api, guardado, memoria, pizarraId, tocarDibujos],
  );

  // ── Conectar con Excalidraw ────────────────────────────────────────────────
  useEffect(() => {
    guardado.conectar(api);
    if (!api) return;
    ponerPaginaBloqueada(memoria.get(guardado.paginaActual())?.resumen.bloqueada ?? false);
    // las imágenes: primero las de la página a la vista, luego las demás (miniaturas)
    let cancelado = false;
    void (async () => {
      const primera = memoria.get(guardado.paginaActual())?.documento;
      if (primera) await cargarImagenes(api, pizarraId, primera, guardado.imagenesSubidas);
      for (const [id, m] of memoria) {
        if (cancelado) return;
        if (id !== guardado.paginaActual() && m.documento) {
          await cargarImagenes(api, pizarraId, m.documento, guardado.imagenesSubidas);
        }
      }
      if (!cancelado) tocarDibujos();
    })();
    const alCerrar = () => guardado.alCerrar();
    // AU-13: con una imagen aún sin subir, el navegador pregunta antes de cerrar
    // (lo demás ya va en la copia del navegador y en el último envío)
    const antesDeCerrar = (e: BeforeUnloadEvent) => {
      if (guardado.hayImagenesSinSubir()) e.preventDefault();
    };
    window.addEventListener("pagehide", alCerrar);
    window.addEventListener("beforeunload", antesDeCerrar);
    return () => {
      cancelado = true;
      window.removeEventListener("pagehide", alCerrar);
      window.removeEventListener("beforeunload", antesDeCerrar);
    };
  }, [api, guardado, memoria, pizarraId, tocarDibujos]);

  // ANTES de que se vaya Excalidraw (la limpieza de un `useLayoutEffect` de
  // aquí va antes que la de Excalidraw, que está dentro): al salir, lo pendiente
  // se manda con su escena todavía entera (ver `ultimoAviso` en guardado.ts)
  useLayoutEffect(() => () => guardado.cerrar(), [guardado]);

  // lo que mira «soltar y pegar archivos»: el candado de la página a la vista,
  // también cuando lo cambia otra pestaña (llega con la lista)
  const bloqueadaAhora = lista.find((p) => p.id === actual)?.bloqueada ?? false;
  useEffect(() => {
    ponerPaginaBloqueada(bloqueadaAhora);
  }, [bloqueadaAhora]);

  useEffect(() => {
    const alGuardarOtra = (e: StorageEvent) => {
      if (e.key === CLAVE_COPIADA) setCopiada(leerCopiada());
    };
    window.addEventListener("storage", alGuardarOtra);
    return () => window.removeEventListener("storage", alGuardarOtra);
  }, []);

  // ── Lo del menú «⋯» y el «+» ───────────────────────────────────────────────
  const toast = useCallback((mensaje: string) => api?.setToast({ message: mensaje, closable: true, duration: 4000 }), [api]);

  /** El dibujo más reciente de una página: en vivo si está a la vista. */
  const elementosDe = useCallback(
    (id: string): { elementos: readonly ExcalidrawElement[]; documento: Documento } | null => {
      if (!api) return null;
      if (id === guardado.paginaActual()) {
        const elementos = api.getSceneElementsIncludingDeleted();
        return { elementos, documento: documentoDe(elementos, api.getAppState(), api.getFiles()) };
      }
      const m = memoria.get(id);
      if (!m?.documento) return null;
      return { elementos: m.elementos ?? (m.documento.elements as ExcalidrawElement[]), documento: m.documento };
    },
    [api, guardado, memoria],
  );

  /** Trae del servidor el dibujo de una página que esta pestaña aún no tiene (o tiene viejo). */
  const asegurarDibujo = useCallback(
    async (id: string) => {
      const m = memoria.get(id);
      if (!m || (m.documento && !m.desactualizada) || id === guardado.paginaActual()) return !!m;
      const r = await fetch(`/api/pizarras/${pizarraId}/paginas/${id}`, { cache: "no-store" });
      if (!r.ok) return false;
      const { pagina } = (await r.json()) as { pagina: Pagina };
      m.documento = pagina.documento;
      m.vista = pagina.vista;
      m.elementos = undefined;
      m.desactualizada = false;
      m.resumen = { ...m.resumen, version: pagina.version };
      if (!guardado.ponerAlDia(id, pagina.version, pagina.documento)) guardado.anadirPagina(id, pagina.version, pagina.documento);
      return true;
    },
    [guardado, memoria, pizarraId],
  );

  /** Un documento con los mismos dibujos y los ids NUEVOS (duplicar y pegar). */
  const conIdsNuevos = useCallback(
    (elementos: readonly ExcalidrawElement[], documento: Documento): Documento => {
      const vivos = restoreElements(
        elementos.filter((e) => !e.isDeleted) as ExcalidrawElement[],
        null,
        { repairBindings: true },
      );
      const nuevos = duplicateElements(vivos);
      const appState = { ...(api?.getAppState() ?? {}), ...(documento.appState as Partial<AppState>) } as AppState;
      return JSON.parse(serializeAsJSON(nuevos, appState, {}, "database")) as Documento;
    },
    [api],
  );

  /** Mete en la lista y en la memoria una página que devolvió el servidor, y va a ella. */
  const recibirNueva = useCallback(
    async (pagina: Pagina, paginas: PaginaResumen[], numero: number) => {
      const { documento, vista, ...resumen } = pagina;
      memoria.set(pagina.id, { resumen, documento, vista });
      guardado.anadirPagina(pagina.id, pagina.version, documento);
      reconciliar(paginas, numero);
      tocarDibujos();
      await irA(pagina.id);
    },
    [guardado, irA, memoria, reconciliar, tocarDibujos],
  );

  const crear = useCallback(
    async (despuesDe?: string) => {
      try {
        const numero = numeroPeticion();
        const r = await fetch(`/api/pizarras/${pizarraId}/paginas`, cuerpo({ despuesDe: despuesDe ?? listaRef.current.at(-1)?.id ?? null }));
        if (!r.ok) throw new Error(String(r.status));
        const { pagina, paginas } = (await r.json()) as { pagina: Pagina; paginas: PaginaResumen[] };
        await recibirNueva(pagina, paginas, numero);
      } catch {
        toast("No se pudo añadir la página (¿sin conexión?)");
      }
    },
    [pizarraId, recibirNueva, toast],
  );

  const duplicar = useCallback(
    async (id: string) => {
      if (!(await asegurarDibujo(id))) {
        toast("No se pudo duplicar la página (¿sin conexión?)");
        return;
      }
      const origen = elementosDe(id);
      const m = memoria.get(id);
      if (!origen || !m) return;
      try {
        const numero = numeroPeticion();
        const r = await fetch(
          `/api/pizarras/${pizarraId}/paginas`,
          cuerpo({ despuesDe: id, titulo: m.resumen.titulo, documento: conIdsNuevos(origen.elementos, origen.documento), vista: id === guardado.paginaActual() && api ? vistaDe(api.getAppState()) : m.vista }),
        );
        if (!r.ok) throw new Error(String(r.status));
        const { pagina, paginas } = (await r.json()) as { pagina: Pagina; paginas: PaginaResumen[] };
        await recibirNueva(pagina, paginas, numero);
      } catch {
        toast("No se pudo duplicar la página (¿sin conexión?)");
      }
    },
    [api, asegurarDibujo, conIdsNuevos, elementosDe, guardado, memoria, pizarraId, recibirNueva, toast],
  );

  const copiar = useCallback(
    async (id: string) => {
      await guardado.vaciar(); // que lo que se pegue sea lo último
      const m = memoria.get(id);
      const nueva: Copiada = { pizarraId, paginaId: id, titulo: m?.resumen.titulo ?? "", hora: Date.now() };
      try {
        localStorage.setItem(CLAVE_COPIADA, JSON.stringify(nueva));
      } catch {
        // sin almacenamiento: se pega solo en esta pestaña
      }
      setCopiada(nueva);
      toast("Página copiada: «Pegar» la pone detrás de la que elijas, aquí o en otra pizarra");
    },
    [guardado, memoria, pizarraId, toast],
  );

  const pegar = useCallback(
    async (despuesDe: string) => {
      const c = copiada ?? leerCopiada();
      if (!c) return;
      try {
        let elementos: readonly ExcalidrawElement[];
        let documento: Documento;
        let vista: Vista | null = null;
        if (c.pizarraId === pizarraId && memoria.has(c.paginaId)) {
          if (!(await asegurarDibujo(c.paginaId))) throw new Error("sin dibujo");
          const origen = elementosDe(c.paginaId);
          if (!origen) return;
          ({ elementos, documento } = origen);
          vista = memoria.get(c.paginaId)?.vista ?? null;
        } else {
          const r = await fetch(`/api/pizarras/${c.pizarraId}/paginas/${c.paginaId}`, { cache: "no-store" });
          if (!r.ok) {
            toast("La página copiada ya no existe");
            return;
          }
          const { pagina } = (await r.json()) as { pagina: Pagina };
          documento = pagina.documento;
          elementos = pagina.documento.elements as ExcalidrawElement[];
          vista = pagina.vista;
        }
        const numero = numeroPeticion();
        const r = await fetch(
          `/api/pizarras/${pizarraId}/paginas`,
          cuerpo({
            despuesDe,
            titulo: c.titulo,
            documento: conIdsNuevos(elementos, documento),
            vista,
            copiarDe: c.pizarraId === pizarraId ? null : c.pizarraId,
          }),
        );
        if (!r.ok) throw new Error(String(r.status));
        const { pagina, paginas } = (await r.json()) as { pagina: Pagina; paginas: PaginaResumen[] };
        await recibirNueva(pagina, paginas, numero);
      } catch {
        toast("No se pudo pegar la página (¿sin conexión?)");
      }
    },
    [asegurarDibujo, conIdsNuevos, copiada, elementosDe, memoria, pizarraId, recibirNueva, toast],
  );

  const eliminar = useCallback(
    async (id: string) => {
      if (listaRef.current.length <= 1) return;
      const m = memoria.get(id);
      if (!m || eliminando.current.has(id)) return;
      // Si es la que se ve, primero a su vecina (la siguiente; si no, la anterior)
      if (id === guardado.paginaActual()) {
        const vecina = vecinaAlQuitar(listaRef.current.map((p) => p.id), id);
        if (!vecina || !(await irA(vecina))) return;
      }
      eliminando.current.add(id); // desde aquí no se puede volver a ella
      try {
        // lo suyo, subido ANTES: «Deshacer» la devuelve tal cual. Si no se pudo
        // (sin conexión), no se elimina: se perdería lo último
        if (!(await guardado.vaciar()) && guardado.tieneCambios(id)) {
          toast("No se pudo eliminar la página: no se pudo guardar lo último (¿sin conexión?)");
          return;
        }
        const numero = numeroPeticion();
        const r = await fetch(`/api/pizarras/${pizarraId}/paginas/${id}`, { method: "DELETE" });
        if (!r.ok) throw new Error(String(r.status));
        const { paginas } = (await r.json()) as { paginas: PaginaResumen[] };
        guardado.quitarPagina(id);
        api?.pizarraOlvidarPagina(id);
        reconciliar(paginas, numero);
        memoria.delete(id);
        setAviso({ tipo: "eliminada", paginaId: id, titulo: m.resumen.titulo });
        void guardado.miniatura(true); // quizá era la primera
      } catch {
        toast("No se pudo eliminar la página (¿sin conexión?)");
      } finally {
        eliminando.current.delete(id);
      }
    },
    [api, guardado, irA, memoria, pizarraId, reconciliar, toast],
  );

  /** «Deshacer» del aviso: la página vuelve tal cual (mismo id, mismo sitio). */
  const deshacerEliminar = useCallback(
    async (id: string) => {
      setAviso(null);
      try {
        const numero = numeroPeticion();
        const r = await fetch(`/api/pizarras/${pizarraId}/paginas/${id}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ restaurar: true }),
        });
        if (!r.ok) throw new Error(String(r.status));
        const { pagina, paginas } = (await r.json()) as { pagina: Pagina; paginas: PaginaResumen[] };
        await recibirNueva(pagina, paginas, numero);
        void guardado.miniatura(true);
      } catch {
        toast("No se pudo recuperar la página (¿sin conexión?)");
      }
    },
    [guardado, pizarraId, recibirNueva, toast],
  );

  /** La página de la vista se borró en otra pestaña: «Recuperarla» (con lo de aquí). */
  const recuperarBorrada = useCallback(
    async (id: string) => {
      setDecision(null);
      try {
        const numero = numeroPeticion();
        const r = await fetch(`/api/pizarras/${pizarraId}/paginas/${id}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ restaurar: true }),
        });
        if (!r.ok) throw new Error(String(r.status));
        const { pagina, paginas } = (await r.json()) as { pagina: Pagina; paginas: PaginaResumen[] };
        guardado.recuperada(id, pagina.version);
        reconciliar(paginas, numero);
      } catch {
        setDecision({ tipo: "borrada-fuera", paginaId: id });
        toast("No se pudo recuperar la página (¿sin conexión?)");
      }
    },
    [guardado, pizarraId, reconciliar, toast],
  );

  /**
   * La página de la vista se borró en otra pestaña y se elige «Dejarla borrada»:
   * a su vecina, y aquí se olvida (lo de esta pestaña en ella, también).
   */
  const dejarBorrada = useCallback(
    async (id: string) => {
      if (id === guardado.paginaActual()) {
        const vivas = listaRef.current.filter((p) => p.id !== id);
        const vecina = vecinaAlQuitar(listaRef.current.map((p) => p.id), id) ?? vivas[0]?.id;
        if (!vecina || !(await irA(vecina))) return;
      }
      setDecision(null);
      guardado.quitarPagina(id);
      api?.pizarraOlvidarPagina(id);
      memoria.delete(id);
      const nueva = listaRef.current.filter((p) => p.id !== id);
      listaRef.current = nueva;
      setLista(nueva);
    },
    [api, guardado, irA, memoria],
  );

  const cambiar = useCallback(
    async (id: string, cambio: { titulo?: string; bloqueada?: boolean; posicion?: number }) => {
      try {
        const numero = numeroPeticion();
        const r = await fetch(`/api/pizarras/${pizarraId}/paginas/${id}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(cambio),
        });
        if (!r.ok) throw new Error(String(r.status));
        const { paginas } = (await r.json()) as { paginas: PaginaResumen[] };
        const primeraAntes = listaRef.current[0]?.id;
        reconciliar(paginas, numero);
        if (cambio.bloqueada !== undefined && id === guardado.paginaActual()) ponerPaginaBloqueada(cambio.bloqueada);
        if (cambio.posicion !== undefined && paginas[0]?.id !== primeraAntes) {
          // la primera cambió: su miniatura en el panel (con sus imágenes)
          const primera = memoria.get(paginas[0].id)?.documento;
          if (api && primera) await cargarImagenes(api, pizarraId, primera, guardado.imagenesSubidas);
          void guardado.miniatura(true);
        }
        return true;
      } catch {
        toast("No se pudo cambiar la página (¿sin conexión?)");
        return false;
      }
    },
    [api, guardado, memoria, pizarraId, reconciliar, toast],
  );

  const descargar = useCallback(
    async (id: string) => {
      if (!(await asegurarDibujo(id))) {
        toast("No se pudo descargar la página (¿sin conexión?)");
        return;
      }
      const origen = elementosDe(id);
      if (!api || !origen) return;
      await cargarImagenes(api, pizarraId, origen.documento, guardado.imagenesSubidas);
      const vivos = origen.elementos.filter((e) => !e.isDeleted);
      if (!vivos.length) {
        toast("Esta página está vacía");
        return;
      }
      const fondo = String((origen.documento.appState as { viewBackgroundColor?: string }).viewBackgroundColor ?? "#ffffff");
      const imagen = await exportToBlob({
        elements: vivos,
        appState: { exportBackground: true, exportWithDarkMode: false, viewBackgroundColor: fondo },
        files: api.getFiles(),
        mimeType: "image/png",
        exportPadding: 24,
        exportScale: 2,
      } as Parameters<typeof exportToBlob>[0]);
      const numero = listaRef.current.findIndex((p) => p.id === id) + 1;
      const enlace = document.createElement("a");
      enlace.href = URL.createObjectURL(imagen);
      enlace.download = nombreDescarga(datos.nombre, memoria.get(id)?.resumen.titulo ?? "", numero);
      enlace.click();
      setTimeout(() => URL.revokeObjectURL(enlace.href), 10_000);
    },
    [api, asegurarDibujo, datos.nombre, elementosDe, guardado, memoria, pizarraId, toast],
  );

  const copiarEnlace = useCallback(
    async (id: string) => {
      const url = new URL(`/p/${pizarraId}`, window.location.origin);
      url.searchParams.set("pagina", id);
      try {
        await navigator.clipboard.writeText(url.toString());
        toast("Enlace a esta página copiado");
      } catch {
        toast(url.toString());
      }
    },
    [pizarraId, toast],
  );

  /** Para las miniaturas de la franja: el dibujo vivo de cada página y su fondo. */
  const dibujoDe = useCallback(
    (id: string) => {
      if (api && id === guardado.paginaActual()) {
        // la de la vista, en vivo y sin serializar nada (se llama a menudo)
        return { elementos: api.getSceneElements(), fondo: api.getAppState().viewBackgroundColor };
      }
      const origen = elementosDe(id);
      if (!origen) return null;
      const fondo = String((origen.documento.appState as { viewBackgroundColor?: string }).viewBackgroundColor ?? "#ffffff");
      return { elementos: origen.elementos.filter((e) => !e.isDeleted), fondo };
    },
    [api, elementosDe, guardado],
  );

  // ── Plan 13: un cambio a TODAS las páginas (un tema de colores) ─────────────
  /** Lo de antes de cada página, para «Deshacer» del aviso. */
  const antesDeTodas = useRef<{
    paginas: { id: string; antes: readonly ExcalidrawElement[]; despues: readonly ExcalidrawElement[]; fondo: string }[];
    alDeshacer?: () => void;
    /** La huella de la página a la vista JUSTO después del tema (AU-49). */
    huellaVista?: string;
  } | null>(null);

  /**
   * Aplica `cambio` a todas las páginas: en la de la vista, en UN paso de
   * deshacer (con su fondo); en las demás, a su dibujo (se pide antes al
   * servidor si esta pestaña no lo tenía) y se suben solas. Una página en
   * conflicto o borrada en otra pestaña se salta. Deja el aviso con «Deshacer».
   */
  const cambiarTodas = useCallback(
    async (...[cambio, mensajeTema, alDeshacer, preparar]: Parameters<CambiarTodas>) => {
      let mensaje = mensajeTema;
      if (!api) return false;
      // AU-34 (auditoría 3): una página BLOQUEADA no se toca (y ahí no hay Ctrl+Z)
      const bloqueadas = new Set(listaRef.current.filter((p) => p.bloqueada).map((p) => p.id));
      const ids = listaRef.current.map((p) => p.id).filter((id) => !bloqueadas.has(id));
      for (const id of ids) {
        if (id !== guardado.paginaActual()) await asegurarDibujo(id);
      }
      if (preparar) {
        await preparar(
          ids.map((id) => {
            if (id === guardado.paginaActual()) return api.getSceneElements();
            const m = memoria.get(id);
            return ((m?.elementos ?? m?.documento?.elements) ?? []) as readonly ExcalidrawElement[];
          }),
        );
      }
      const registro: NonNullable<typeof antesDeTodas.current>["paginas"] = [];
      const actualId = guardado.paginaActual();
      let huellaVista: string | undefined;
      if (!bloqueadas.has(actualId)) {
        const escena = api.getSceneElementsIncludingDeleted();
        const fondoVista = api.getAppState().viewBackgroundColor;
        const vista = cambio(escena, fondoVista);
        api.pizarraReemplazarConHistorial(vista.elementos, { viewBackgroundColor: vista.fondo });
        registro.push({ id: actualId, antes: escena, despues: vista.elementos, fondo: fondoVista });
        huellaVista = `${hashElementsVersion(api.getSceneElementsIncludingDeleted())}|${vista.fondo}`;
      }
      if (bloqueadas.size) mensaje = `${mensaje} (sin ${bloqueadas.size === 1 ? "la página bloqueada" : `las ${bloqueadas.size} páginas bloqueadas`})`;
      for (const id of ids) {
        if (id === actualId) continue;
        const m = memoria.get(id);
        if (!m?.documento) continue;
        const elementos = (m.elementos ?? (m.documento.elements as ExcalidrawElement[])) as readonly ExcalidrawElement[];
        const fondo = String((m.documento.appState as { viewBackgroundColor?: string }).viewBackgroundColor ?? "#ffffff");
        const hecho = cambio(elementos, fondo);
        const documento = {
          ...m.documento,
          elements: JSON.parse(JSON.stringify(hecho.elementos)),
          appState: { ...m.documento.appState, viewBackgroundColor: hecho.fondo },
        } as Documento;
        if (!guardado.cambiarFuera(id, documento, m.vista)) continue;
        registro.push({ id, antes: elementos, despues: hecho.elementos, fondo });
        m.documento = documento;
        m.elementos = hecho.elementos;
      }
      antesDeTodas.current = { paginas: registro, alDeshacer, huellaVista };
      tocarDibujos();
      setAviso({ tipo: "tema", paginaId: "tema", mensaje });
      return true;
    },
    [api, asegurarDibujo, guardado, memoria, tocarDibujos],
  );

  /**
   * «Deshacer» del aviso: cada página vuelve a como estaba. Lo que se cambió
   * DESPUÉS (un elemento con otra versión que la del tema), se queda.
   */
  const deshacerTodas = useCallback(() => {
    const hecho = antesDeTodas.current;
    antesDeTodas.current = null;
    setAviso(null);
    if (!api || !hecho) return;
    const registro = hecho.paginas;
    hecho.alDeshacer?.();
    const volver = (actuales: readonly ExcalidrawElement[], r: (typeof registro)[number]) => {
      const antes = new Map(r.antes.map((e) => [e.id, e] as const));
      const despues = new Map(r.despues.map((e) => [e.id, e.version] as const));
      return actuales.map((e) => {
        const previo = antes.get(e.id);
        if (!previo) {
          // Plan 20: lo que NACIÓ con el cambio (un texto de dentro rehecho con
          // otra letra lleva id nuevo) se va, si nadie lo ha tocado después; si
          // no, quedaría encima del viejo resucitado
          return despues.get(e.id) === e.version && !e.isDeleted ? newElementWith(e, { isDeleted: true }) : e;
        }
        return despues.get(e.id) === e.version && previo.version !== e.version ? newElementWith(previo, {}) : e;
      });
    };
    for (const r of registro) {
      if (r.id === guardado.paginaActual()) {
        // AU-49 (auditoría 3): si no se ha tocado nada desde el tema, su paso de
        // deshacer se DESHACE (sale de la pila): antes se apuntaba un paso nuevo y
        // el siguiente Ctrl+Z volvía a poner el tema
        const ahora = `${hashElementsVersion(api.getSceneElementsIncludingDeleted())}|${api.getAppState().viewBackgroundColor}`;
        if (hecho.huellaVista && ahora === hecho.huellaVista && api.pizarraHistorial().deshacer) {
          api.pizarraEjecutarAccion("undo");
        } else {
          api.pizarraReemplazarConHistorial(volver(api.getSceneElementsIncludingDeleted(), r), { viewBackgroundColor: r.fondo });
        }
        continue;
      }
      const m = memoria.get(r.id);
      if (!m?.documento) continue;
      const elementos = volver((m.elementos ?? (m.documento.elements as ExcalidrawElement[])) as readonly ExcalidrawElement[], r);
      const documento = {
        ...m.documento,
        elements: JSON.parse(JSON.stringify(elementos)),
        appState: { ...m.documento.appState, viewBackgroundColor: r.fondo },
      } as Documento;
      if (guardado.cambiarFuera(r.id, documento, m.vista)) {
        m.documento = documento;
        m.elementos = elementos;
      }
    }
    tocarDibujos();
  }, [api, guardado, memoria, tocarDibujos]);

  /**
   * AU-41 (opción B de Alejandro): la copia de esta pestaña va por detrás de lo
   * que guardó otra. «La mía» la sube encima; «la de la otra pestaña», la tira.
   */
  const resolverDuda = useCallback(
    (mia: boolean) => {
      const d = dudas[0];
      if (!d) return;
      setDudas((r) => r.slice(1));
      if (!mia) {
        guardado.descartarCopia(d.pagina);
        return;
      }
      const m = memoria.get(d.pagina);
      if (m) {
        m.documento = d.documento;
        m.elementos = undefined;
        m.vista = d.vista ?? m.vista;
      }
      if (api && d.pagina === guardado.paginaActual()) {
        api.updateScene({
          // Plan 17: las notas y las formas de antes, a lo de ahora (sin pasar
          // por el `restore` de Excalidraw, que es quien lo hace siempre); y
          // las flechas y líneas con temblor, rectas (2026-09-30)
          elements: pizarraSinTemblor(
            pizarraMigrarAjuste(
              d.documento.elements as NonNullable<Parameters<typeof api.updateScene>[0]["elements"]>,
            ),
          ),
          captureUpdate: CaptureUpdateAction.NEVER,
        });
      }
      if (api) void cargarImagenes(api, pizarraId, d.documento, guardado.imagenesSubidas).then(tocarDibujos);
      guardado.usarCopia(d.pagina, d.documento, d.vista);
      tocarDibujos();
    },
    [api, dudas, guardado, memoria, pizarraId, tocarDibujos],
  );

  const bloqueada = lista.find((p) => p.id === actual)?.bloqueada ?? false;

  return {
    estado,
    alCambiar: guardado.alCambiar,
    salir: () => guardado.salir(),
    escenaInicial,
    recuperadas: inicio.recuperadas,
    lista,
    actual,
    bloqueada,
    aviso,
    cerrarAviso: () => setAviso(null),
    decision,
    duda: dudas[0] ?? null,
    resolverDuda,
    copiada: !!copiada,
    versionDibujos,
    dibujoDe,
    irA,
    crear,
    duplicar,
    copiar,
    pegar,
    eliminar,
    deshacerEliminar,
    recuperarBorrada,
    dejarBorrada,
    renombrar: (id: string, titulo: string) => cambiar(id, { titulo }),
    bloquear: (id: string, valor: boolean) => cambiar(id, { bloqueada: valor }),
    mover: (id: string, posicion: number) => cambiar(id, { posicion }),
    descargar,
    copiarEnlace,
    cambiarTodas,
    deshacerTodas,
  };
}

export type ControlPaginas = ReturnType<typeof usePaginas>;
