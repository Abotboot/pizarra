"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useRef } from "react";
import { Orden } from "@/lib/mcp/esquemas";
import type { ControlPaginas } from "../paginas/usePaginas";
import { enCola } from "./cola";
import { crearTurno, type Turno } from "./eleccion";
import { ejecutar, ErrorMcp } from "./ejecutar";

/**
 * El CANAL del MCP en la pestaña (Plan 14): recibe las órdenes que Claude Code
 * o Codex mandan a ESTA pizarra, las hace una detrás de otra con las funciones
 * de siempre (components/mcp/ejecutar.ts) y contesta (`/api/mcp/respuesta`). No
 * pinta nada.
 *
 * UNA conexión por navegador (2026-09-29, auditoría 3, AU-56): el navegador solo
 * deja 6 conexiones con el mismo servidor, y con una por pestaña, 6 pestañas de
 * la Pizarra se quedaban sin ninguna para guardar. Ahora:
 *  - Las pestañas se hablan entre ellas (`BroadcastChannel`): cada una dice qué
 *    pizarra tiene y cuándo la miraste por última vez.
 *  - Una sola, la que tiene el «candado» del navegador (`navigator.locks`),
 *    abre el canal (`/api/mcp/canal?pizarras=…`) por TODAS, y le pasa cada orden
 *    a la pestaña de su pizarra (con dos de la misma, a la que miraste la
 *    última). Si se cierra, el candado pasa solo a otra.
 *  - Si la conexión se corta con un error del servidor, se vuelve a abrir sola
 *    (antes se quedaba cerrada para siempre: S-78).
 *  - Sin candado (2026-11-02): `navigator.locks` solo existe en direcciones
 *    seguras, y por el enlace de Tailscale (`http://100.79.70.74:3000`) no está.
 *    Antes cada pestaña abría entonces su canal y con 8 se quedaba TODO
 *    cargando; ahora las pestañas se turnan hablando por el `BroadcastChannel`
 *    (components/mcp/eleccion.ts). El canal se pide con `turno=1`: el servidor
 *    solo abre uno sin cabeceras de origen a quien se turna (lib/mcp/canal.ts).
 * Las órdenes llegan también con la pestaña oculta.
 */

const CANAL = "pizarra-mcp";
const CANDADO = "pizarra-mcp-canal";
/** Cada cuánto la pestaña del canal pregunta quién sigue abierto. */
const PASAR_LISTA_MS = 30_000;
/** Una pestaña que no contesta en dos listas seguidas se da por cerrada. */
const OLVIDAR_MS = 2 * PASAR_LISTA_MS + 5_000;

type Mensaje =
  | { tipo: "soy"; pestana: string; pizarra: string; foco: number }
  | { tipo: "adios"; pestana: string }
  | { tipo: "lista?" }
  | { tipo: "orden"; destino: string; id: string; pizarra: string; orden: unknown };

type Otra = { pizarra: string; foco: number; visto: number };

const idPestana = () => `pestana-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function CanalMcp({
  api,
  pizarraId,
  paginas,
}: {
  api: ExcalidrawImperativeAPI | null;
  pizarraId: string;
  paginas: ControlPaginas;
}) {
  // el control de páginas cambia en cada pintado: la orden lee siempre el último
  const control = useRef(paginas);
  useEffect(() => {
    control.current = paginas;
  }, [paginas]);

  useEffect(() => {
    if (!api) return;
    const yo = idPestana();
    const canal = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CANAL) : null;
    let foco = document.visibilityState === "visible" ? Date.now() : 0;
    let cerrado = false;

    const contestar = (orden: string, cuerpo: Record<string, unknown>) =>
      fetch("/api/mcp/respuesta", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ pizarra: pizarraId, orden, ...cuerpo }),
      }).catch(() => {
        // sin conexión: el MCP verá que se pasa de tiempo
      });

    /** Hace una orden de ESTA pizarra (de una en una, en el orden en que llegan). */
    const hacer = (id: string, bruta: unknown) => {
      let orden: Orden;
      try {
        orden = Orden.parse(bruta);
      } catch {
        void contestar(id, { ok: false, motivo: "orden que no se entiende" });
        return;
      }
      void enCola(async () => {
        try {
          const resultado = await ejecutar({ api, pizarraId, paginas: () => control.current }, orden);
          await contestar(id, { ok: true, resultado });
        } catch (error) {
          const motivo =
            error instanceof ErrorMcp ? error.message : `fallo en la pestaña: ${error instanceof Error ? error.message : String(error)}`;
          if (!(error instanceof ErrorMcp)) console.warn("[mcp]", error);
          await contestar(id, { ok: false, motivo });
        }
      });
    };

    const decir = (m: Mensaje) => {
      try {
        canal?.postMessage(m);
      } catch {
        // canal cerrado
      }
    };
    const presentarme = () => decir({ tipo: "soy", pestana: yo, pizarra: pizarraId, foco });

    // ── La pestaña del canal (solo una por navegador) ─────────────────────────
    const otras = new Map<string, Otra>();
    let soyElCanal = false;
    let fuente: EventSource | null = null;
    let lista = "";
    let reconectar: ReturnType<typeof setTimeout> | null = null;
    let espera = 1000;
    let pasarLista: ReturnType<typeof setInterval> | null = null;

    const pizarrasAbiertas = () => {
      const ahora = Date.now();
      for (const [id, o] of otras) if (ahora - o.visto > OLVIDAR_MS) otras.delete(id);
      return [...new Set([pizarraId, ...[...otras.values()].map((o) => o.pizarra)])].sort();
    };

    const abrirCanal = () => {
      if (cerrado || !soyElCanal) return;
      const nuevas = pizarrasAbiertas().join(",");
      if (fuente && nuevas === lista && fuente.readyState !== EventSource.CLOSED) return;
      fuente?.close();
      lista = nuevas;
      const f = new EventSource(`/api/mcp/canal?pizarras=${encodeURIComponent(nuevas)}&turno=1`);
      fuente = f;
      f.addEventListener("hola", () => {
        espera = 1000;
      });
      f.addEventListener("orden", ((evento: MessageEvent<string>) => {
        let datos: { id: string; orden: unknown; pizarra?: string };
        try {
          datos = JSON.parse(evento.data);
        } catch {
          return;
        }
        const suya = datos.pizarra ?? pizarraId;
        if (suya === pizarraId) {
          // con dos pestañas de la misma pizarra: la que miraste la última
          const otraMasNueva = [...otras.entries()].find(([, o]) => o.pizarra === suya && o.foco > foco);
          if (!otraMasNueva) return hacer(datos.id, datos.orden);
        }
        const destino = [...otras.entries()]
          .filter(([, o]) => o.pizarra === suya)
          .sort((a, b) => b[1].foco - a[1].foco)[0]?.[0];
        if (destino) decir({ tipo: "orden", destino, id: datos.id, pizarra: suya, orden: datos.orden });
        else if (suya === pizarraId) hacer(datos.id, datos.orden);
        else
          void fetch("/api/mcp/respuesta", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ pizarra: suya, orden: datos.id, ok: false, motivo: "esa pizarra ya no está abierta en ninguna pestaña" }),
          }).catch(() => {});
      }) as EventListener);
      f.onerror = () => {
        // un error del servidor (403, 404, 500) cierra el EventSource para
        // siempre: se vuelve a abrir, cada vez esperando un poco más (S-78)
        if (f.readyState === EventSource.CLOSED && fuente === f && !cerrado) {
          if (reconectar) clearTimeout(reconectar);
          reconectar = setTimeout(() => {
            reconectar = null;
            fuente = null;
            abrirCanal();
          }, espera);
          espera = Math.min(espera * 2, 30_000);
        }
      };
    };

    let cambioLista: ReturnType<typeof setTimeout> | null = null;
    const listaCambiada = () => {
      if (!soyElCanal) return;
      if (cambioLista) clearTimeout(cambioLista);
      cambioLista = setTimeout(() => {
        cambioLista = null;
        abrirCanal();
      }, 300);
    };

    // ── Lo que dicen las demás pestañas ───────────────────────────────────────
    let turno: Turno | null = null;
    if (canal) {
      canal.onmessage = (e: MessageEvent<Mensaje>) => {
        const m = e.data;
        if (!m || typeof m !== "object") return;
        turno?.recibir(m);
        if (m.tipo === "soy") {
          const antes = otras.get(m.pestana)?.pizarra;
          otras.set(m.pestana, { pizarra: m.pizarra, foco: m.foco, visto: Date.now() });
          if (antes !== m.pizarra) listaCambiada();
        } else if (m.tipo === "adios") {
          if (otras.delete(m.pestana)) listaCambiada();
        } else if (m.tipo === "lista?") {
          presentarme();
        } else if (m.tipo === "orden" && m.destino === yo) {
          hacer(m.id, m.orden);
        }
      };
    }

    // ── El candado: quien lo tiene abre el canal ──────────────────────────────
    const soltar = new AbortController();
    let dejarCandado: (() => void) | null = null;
    const tomarCanal = () => {
      soyElCanal = true;
      decir({ tipo: "lista?" });
      if (pasarLista) clearInterval(pasarLista);
      pasarLista = setInterval(() => {
        decir({ tipo: "lista?" });
        listaCambiada();
      }, PASAR_LISTA_MS);
      abrirCanal();
    };
    /** Sin candado: lo lleva otra pestaña (o esta se congela): se cierra el canal. */
    const soltarCanal = () => {
      soyElCanal = false;
      if (pasarLista) clearInterval(pasarLista);
      if (reconectar) clearTimeout(reconectar);
      if (cambioLista) clearTimeout(cambioLista);
      pasarLista = reconectar = cambioLista = null;
      fuente?.close();
      fuente = null;
      lista = "";
      espera = 1000;
    };
    if (typeof navigator !== "undefined" && navigator.locks) {
      navigator.locks
        .request(CANDADO, { signal: soltar.signal }, () => {
          if (cerrado) return;
          tomarCanal();
          return new Promise<void>((r) => (dejarCandado = r));
        })
        .catch(() => {
          // se cerró la pestaña antes de tenerlo
        });
    } else if (canal) {
      // sin candado (http: Tailscale, el iPhone, la tablet): se turnan
      turno = crearTurno({
        pestana: yo,
        nacio: Date.now(),
        decir: (m) => canal.postMessage(m),
        reloj: { poner: (fn, ms) => setTimeout(fn, ms), quitar: (id) => clearTimeout(id as ReturnType<typeof setTimeout>), ahora: Date.now },
        alTomar: tomarCanal,
        alSoltar: soltarCanal,
      });
    } else {
      tomarCanal(); // ni candado ni BroadcastChannel (navegador viejo): cada pestaña el suyo, como antes
    }
    // si Chrome la congela o la guarda en su caché, la que se turna suelta el canal antes
    const alCongelar = () => turno?.soltar();
    const alVolver = () => turno?.volver();
    const alMostrarse = (e: PageTransitionEvent) => {
      if (e.persisted) turno?.volver();
    };
    document.addEventListener("freeze", alCongelar);
    document.addEventListener("resume", alVolver);
    window.addEventListener("pageshow", alMostrarse);

    // ── Cuándo la miraste por última vez ──────────────────────────────────────
    const alVerse = () => {
      if (document.visibilityState !== "visible") return;
      foco = Date.now();
      presentarme();
    };
    const alIrse = () => {
      decir({ tipo: "adios", pestana: yo });
      turno?.soltar();
    };
    document.addEventListener("visibilitychange", alVerse);
    window.addEventListener("focus", alVerse);
    window.addEventListener("pagehide", alIrse);
    presentarme();

    return () => {
      cerrado = true;
      alIrse();
      document.removeEventListener("visibilitychange", alVerse);
      window.removeEventListener("focus", alVerse);
      window.removeEventListener("pagehide", alIrse);
      document.removeEventListener("freeze", alCongelar);
      document.removeEventListener("resume", alVolver);
      window.removeEventListener("pageshow", alMostrarse);
      turno?.cerrar();
      if (pasarLista) clearInterval(pasarLista);
      if (reconectar) clearTimeout(reconectar);
      if (cambioLista) clearTimeout(cambioLista);
      fuente?.close();
      soltar.abort();
      dejarCandado?.();
      canal?.close();
    };
  }, [api, pizarraId]);

  return null;
}
