"use client";

import {
  convertToExcalidrawElements,
  exportToBlob,
  FONT_FAMILY,
  getCommonBounds,
  newElementWith,
} from "@excalidraw/excalidraw";
import type {
  ExcalidrawElement,
  ExcalidrawFreeDrawElement,
  ExcalidrawTextElement,
} from "@excalidraw/excalidraw/element/types";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useState } from "react";
import { getPasarATexto } from "./interruptor";
import { alCambiarDePagina } from "../paginas/eventos";

/**
 * «Pasar a texto» (fase 2 del Plan 5): lo que escribes a mano con el bolígrafo
 * o el rotulador se vuelve texto de verdad.
 *
 * 1. Cada trazo del bolígrafo o del rotulador que se dibuja con el interruptor
 *    encendido queda PENDIENTE. El subrayador, nunca.
 * 2. Un segundo después de soltar (pulsar otra vez vuelve a empezar la cuenta),
 *    los pendientes se juntan por cercanía (una palabra, una frase, varias
 *    líneas) y de cada grupo se hace una imagen en negro sobre blanco
 *    (`exportToBlob`) que va al servidor de la Pizarra, y de ahí a Gemini
 *    (`app/api/pizarras/[id]/escritura`). Mientras, sale «Leyendo…» debajo.
 * 3. Si era texto, los trazos se cambian por un texto en su sitio, del color del
 *    lápiz, en UN paso de deshacer (Ctrl+Z devuelve lo escrito a mano). Cómo
 *    sale lo elige el estuche: «Como lo escribo» (del tamaño de lo escrito, con
 *    la letra a mano de la Pizarra, Excalifont) o «A mi gusto» (la letra y el
 *    tamaño elegidos). Se mira al convertir, no al escribir.
 *
 * Solo se cambia si todo sigue igual: los trazos en la misma versión, sin nada
 * nuevo escrito al lado (entonces se vuelve a leer TODO junto) y sin estar
 * dibujando o escribiendo en ese momento (se espera un poco). Si no era texto
 * (un dibujo, una forma), o la lectura falla, lo escrito se queda como está y no
 * se vuelve a mandar.
 *
 * Vive en `Pizarra.tsx` y no en el estuche: escribir y pulsar Escape (el estuche
 * se cierra) no debe perder la lectura.
 */

const ESPERA_MS = 1000;
const LAPICES = new Set(["boligrafo", "rotulador"]);
/** La imagen: como mucho 1024 px de lado; lo pequeño se agranda hasta ×4. */
const LADO_IMAGEN = 1024;
const AUMENTO_MAX = 4;
const MARGEN_IMAGEN = 24;
/** Si al volver la respuesta estás dibujando, se reintenta cada 250 ms, hasta 10 s. */
const REINTENTO_MS = 250;
const REINTENTOS = 40;
/** Dos trazos son del mismo grupo si los separa menos de 1,5 veces la altura típica. */
const CERCA_POR_ALTURA = 1.5;
const CERCA_MINIMO_PX = 30;
const AVISO_CADA_MS = 20_000;

type Caja = [number, number, number, number];
type Respuesta = { esTexto: boolean; texto: string } | { error: string };
type Lectura = {
  numero: number;
  versiones: Map<string, number>;
  caja: Caja;
  cerca: number;
  obsoleta: boolean;
};

/** Lo que se está leyendo, para enseñar «Leyendo…» (coordenadas del lienzo). */
export type Leyendo = { numero: number; caja: Caja };

const separacion = (a: Caja, b: Caja) =>
  Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]), Math.max(0, a[1] - b[3], b[1] - a[3]));

const cajaDe = (elementos: readonly ExcalidrawElement[]): Caja => {
  const [x1, y1, x2, y2] = getCommonBounds(elementos);
  return [x1, y1, x2, y2];
};

/** Por cercanía: cada grupo es lo que se lee de una vez. */
function agrupar(trazos: ExcalidrawFreeDrawElement[], zoom: number) {
  const cajas = trazos.map((t) => cajaDe([t]));
  const alturas = cajas.map((c) => c[3] - c[1]).sort((a, b) => a - b);
  const cerca = Math.max(alturas[Math.floor(alturas.length / 2)] * CERCA_POR_ALTURA, CERCA_MINIMO_PX / zoom);
  const jefe = trazos.map((_, i) => i);
  const raiz = (i: number): number => (jefe[i] === i ? i : (jefe[i] = raiz(jefe[i])));
  for (let i = 0; i < trazos.length; i++) {
    for (let j = i + 1; j < trazos.length; j++) {
      if (separacion(cajas[i], cajas[j]) <= cerca) jefe[raiz(i)] = raiz(j);
    }
  }
  const grupos = new Map<number, ExcalidrawFreeDrawElement[]>();
  trazos.forEach((t, i) => grupos.set(raiz(i), [...(grupos.get(raiz(i)) ?? []), t]));
  return { grupos: [...grupos.values()], cerca };
}

/** La imagen que se manda: los trazos en negro sobre blanco, sin nada más. */
function imagenDe(trazos: ExcalidrawFreeDrawElement[]) {
  const [x1, y1, x2, y2] = cajaDe(trazos);
  const lado = Math.max(x2 - x1, y2 - y1) + 2 * MARGEN_IMAGEN;
  const escala = Math.min(AUMENTO_MAX, LADO_IMAGEN / lado);
  return exportToBlob({
    elements: trazos.map((t) => ({ ...t, strokeColor: "#000000", opacity: 100 })),
    appState: { exportBackground: true, viewBackgroundColor: "#ffffff", exportWithDarkMode: false },
    files: null,
    mimeType: "image/png",
    exportPadding: MARGEN_IMAGEN,
    getDimensions: (ancho: number, alto: number) => ({
      width: Math.round(ancho * escala),
      height: Math.round(alto * escala),
      scale: escala,
    }),
  });
}

/** El texto que sustituye a los trazos: en su sitio, como se haya elegido. */
function textoPara(trazos: ExcalidrawFreeDrawElement[], texto: string): ExcalidrawElement {
  const [x1, y1, , y2] = cajaDe(trazos);
  const lineas = texto.split("\n").length;
  const { modo, letra, tamano } = getPasarATexto();
  // «Como lo escribo»: la altura de lo escrito por línea ≈ el tamaño de letra
  // (de lo alto de la «h» a lo bajo de la «p»), con la letra a mano.
  const aMiGusto = modo === "gusto";
  const fontSize = aMiGusto ? tamano : Math.min(400, Math.max(8, Math.round((y2 - y1) / lineas)));
  const fontFamily = aMiGusto ? letra : FONT_FAMILY.Excalifont;
  const marcos = new Set(trazos.map((t) => t.frameId));
  const [elemento] = convertToExcalidrawElements(
    [
      {
        type: "text",
        x: x1,
        y: y1,
        text: texto,
        fontSize,
        fontFamily,
        textAlign: "left",
        strokeColor: trazos[0].strokeColor,
        opacity: trazos[0].opacity,
        frameId: marcos.size === 1 ? trazos[0].frameId : null,
      },
    ],
    { regenerateIds: true },
  );
  // centrado en vertical sobre lo escrito
  const t = elemento as ExcalidrawTextElement;
  return { ...t, y: (y1 + y2) / 2 - t.height / 2 };
}

const MENSAJES: Record<string, string> = {
  "sin-clave": "Pasar a texto: falta la clave de Gemini. Lo escrito se queda a mano.",
  cuota: "Pasar a texto: Gemini está saturado. Lo escrito se queda a mano.",
  limite: "Pasar a texto: demasiadas lecturas seguidas. Espera un momento.",
};
const MENSAJE_FALLO = "Pasar a texto: no se pudo leer. Lo escrito se queda a mano.";

export function usePasarATexto(api: ExcalidrawImperativeAPI | null, pizarraId: string): Leyendo[] {
  const [leyendo, setLeyendo] = useState<Leyendo[]>([]);

  useEffect(() => {
    if (!api) return;
    let vivo = true;
    /** Trazos esperando a leerse. */
    const pendientes = new Set<string>();
    /** Trazo → la lectura en marcha que lo incluye. */
    const enLectura = new Map<string, Lectura>();
    /** El trazo que se está dibujando ahora. */
    let enCurso: string | null = null;
    let pulsado = false;
    let temporizador = 0;
    let numero = 0;
    const ultimoAviso = new Map<string, number>();

    const actualizar = () => {
      const lecturas = new Set([...enLectura.values()].filter((l) => !l.obsoleta));
      setLeyendo([...lecturas].map((l) => ({ numero: l.numero, caja: l.caja })));
    };

    const avisar = (codigo: string) => {
      const ahora = Date.now();
      if (ahora - (ultimoAviso.get(codigo) ?? 0) < AVISO_CADA_MS) return;
      ultimoAviso.set(codigo, ahora);
      api.setToast({ message: MENSAJES[codigo] ?? MENSAJE_FALLO, closable: true, duration: 5000 });
    };

    const programar = () => {
      window.clearTimeout(temporizador);
      if (vivo && !pulsado && pendientes.size) temporizador = window.setTimeout(leer, ESPERA_MS);
    };

    /** La lectura deja de mandar sobre sus trazos (siguen pendientes o no, según `soltar`). */
    const cerrar = (lectura: Lectura, soltar: boolean) => {
      for (const id of lectura.versiones.keys()) {
        if (enLectura.get(id) === lectura) enLectura.delete(id);
        if (soltar) pendientes.delete(id);
      }
    };

    const sustituir = (lectura: Lectura, texto: string) => {
      const escena = api.getSceneElementsIncludingDeleted();
      const porId = new Map(escena.map((e) => [e.id, e]));
      const trazos: ExcalidrawFreeDrawElement[] = [];
      for (const [id, version] of lectura.versiones) {
        const t = porId.get(id);
        // se movieron, se borraron o se deshicieron: no se toca nada
        if (!t || t.isDeleted || t.version !== version || t.type !== "freedraw") return;
        trazos.push(t as ExcalidrawFreeDrawElement);
      }
      const nuevo = textoPara(trazos, texto);
      const borrar = new Set(lectura.versiones.keys());
      // el texto va donde el último trazo (por encima de lo que ya había)
      let ultimo = -1;
      escena.forEach((e, i) => {
        if (borrar.has(e.id)) ultimo = i;
      });
      const lista = escena.flatMap((e, i) => {
        const cambiado = borrar.has(e.id) ? newElementWith(e, { isDeleted: true }) : e;
        return i === ultimo ? [cambiado, nuevo] : [cambiado];
      });
      // un paso de deshacer propio, como las formas perfectas
      api.pizarraReemplazarConHistorial(lista);
    };

    const terminar = (lectura: Lectura, respuesta: Respuesta, intento = 0) => {
      if (!vivo || lectura.obsoleta) return;
      const s = api.getAppState();
      const ocupado = pulsado || !!s.newElement || !!s.editingTextElement;
      if ("esTexto" in respuesta && respuesta.esTexto && ocupado) {
        if (intento < REINTENTOS) {
          window.setTimeout(() => terminar(lectura, respuesta, intento + 1), REINTENTO_MS);
          return;
        }
        respuesta = { esTexto: false, texto: "" }; // mucho rato ocupado: se queda a mano
      }
      // ¿Se siguió escribiendo al lado? Entonces esta lectura se queda corta: se
      // vuelve a leer todo junto (sus trazos siguen pendientes).
      const escena = new Map(api.getSceneElements().map((e) => [e.id, e]));
      const alLado = [...pendientes].some((id) => {
        const t = escena.get(id);
        return !lectura.versiones.has(id) && !!t && separacion(cajaDe([t]), lectura.caja) <= lectura.cerca;
      });
      if (alLado) {
        lectura.obsoleta = true;
        cerrar(lectura, false);
        actualizar();
        programar();
        return;
      }
      cerrar(lectura, true);
      actualizar();
      if ("error" in respuesta) {
        avisar(respuesta.error);
      } else if (respuesta.esTexto && respuesta.texto) {
        sustituir(lectura, respuesta.texto);
      }
    };

    const lanzar = async (grupo: ExcalidrawFreeDrawElement[], cerca: number) => {
      const lectura: Lectura = {
        numero: ++numero,
        versiones: new Map(grupo.map((t) => [t.id, t.version])),
        caja: cajaDe(grupo),
        cerca,
        obsoleta: false,
      };
      grupo.forEach((t) => enLectura.set(t.id, lectura));
      actualizar();
      let respuesta: Respuesta;
      try {
        const imagen = await imagenDe(grupo);
        const r = await fetch(`/api/pizarras/${pizarraId}/escritura`, {
          method: "POST",
          headers: { "content-type": "image/png" },
          body: imagen,
        });
        const datos = await r.json().catch(() => null);
        respuesta =
          r.ok && datos && typeof datos.esTexto === "boolean"
            ? { esTexto: datos.esTexto, texto: String(datos.texto ?? "") }
            : { error: typeof datos?.error === "string" ? datos.error : "caido" };
      } catch {
        respuesta = { error: "caido" };
      }
      terminar(lectura, respuesta);
    };

    const leer = () => {
      if (!vivo) return;
      const s = api.getAppState();
      if (pulsado || s.newElement) {
        programar();
        return;
      }
      const escena = new Map(api.getSceneElements().map((e) => [e.id, e]));
      const trazos: ExcalidrawFreeDrawElement[] = [];
      for (const id of [...pendientes]) {
        const t = escena.get(id);
        if (t?.type === "freedraw") {
          trazos.push(t as ExcalidrawFreeDrawElement);
        } else {
          pendientes.delete(id); // borrado o convertido en forma perfecta
          enLectura.delete(id);
        }
      }
      if (!trazos.length) {
        actualizar();
        return;
      }
      const { grupos, cerca } = agrupar(trazos, s.zoom.value);
      for (const grupo of grupos) {
        const lecturas = new Set(grupo.map((t) => enLectura.get(t.id)));
        const [unica] = lecturas;
        if (
          lecturas.size === 1 &&
          unica &&
          !unica.obsoleta &&
          unica.versiones.size === grupo.length &&
          grupo.every((t) => unica.versiones.get(t.id) === t.version)
        ) {
          continue; // ya se está leyendo tal cual
        }
        lecturas.forEach((l) => {
          if (l) l.obsoleta = true; // la sustituye una lectura con todo el grupo
        });
        void lanzar(grupo, cerca);
      }
    };

    const desuscribir = api.onChange((elementos, s: AppState) => {
      const nuevo = s.newElement;
      if (nuevo) {
        if (nuevo.type === "freedraw") enCurso = nuevo.id;
        return;
      }
      if (!enCurso) return;
      // el trazo que se dibujaba ya está cerrado
      const id = enCurso;
      enCurso = null;
      const trazo = elementos.find((e) => e.id === id);
      const lapiz = trazo?.customData?.pizarraLapiz;
      if (!trazo || trazo.isDeleted || !getPasarATexto().activo || typeof lapiz !== "string" || !LAPICES.has(lapiz)) {
        return;
      }
      pendientes.add(id);
      programar();
    });

    const alPulsar = () => {
      pulsado = true;
      window.clearTimeout(temporizador);
    };
    const alSoltar = () => {
      pulsado = false;
      programar();
    };
    window.addEventListener("pointerdown", alPulsar, true);
    window.addEventListener("pointerup", alSoltar, true);
    window.addEventListener("pointercancel", alSoltar, true);

    // Al cambiar de página (2026-09-28), lo que se estaba leyendo se descarta:
    // sus trazos se quedan a mano en SU página y «Leyendo…» se va
    const dejarDeEscuchar = alCambiarDePagina(() => {
      window.clearTimeout(temporizador);
      for (const lectura of enLectura.values()) lectura.obsoleta = true;
      enLectura.clear();
      pendientes.clear();
      enCurso = null;
      actualizar();
    });
    return () => {
      vivo = false;
      dejarDeEscuchar();
      desuscribir();
      window.clearTimeout(temporizador);
      window.removeEventListener("pointerdown", alPulsar, true);
      window.removeEventListener("pointerup", alSoltar, true);
      window.removeEventListener("pointercancel", alSoltar, true);
    };
  }, [api, pizarraId]);

  return leyendo;
}
