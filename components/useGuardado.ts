"use client";

import { exportToBlob, hashElementsVersion, serializeAsJSON } from "@excalidraw/excalidraw";
import type {
  AppState,
  BinaryFileData,
  BinaryFiles,
  ExcalidrawImperativeAPI,
  ExcalidrawProps,
} from "@excalidraw/excalidraw/types";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Documento, Vista } from "@/lib/tipos-pizarra";

/**
 * GUARDAR SOLO — la pizarra abierta se guarda en Supabase sin pulsar nada.
 *
 * El navegador NO habla con Supabase: habla con el servidor de la Pizarra
 * (/api/pizarras/…), y solo este habla con Supabase (Golden Rule #7).
 *
 * Cómo:
 *  1. Cada cambio de Excalidraw pasa por `alCambiar`. Los que no cambian nada
 *     (mover el ratón, seleccionar) se descartan comparando la huella de los
 *     elementos (`hashElementsVersion`) y la vista (posición y zoom).
 *  2. Se guarda 1 s después del ÚLTIMO cambio. Antes, las imágenes nuevas, una
 *     a una; luego el documento, en el formato de base de datos de Excalidraw
 *     (`serializeAsJSON(…, "database")`).
 *  3. Nunca se pisa: se guarda diciendo «partía de la versión N». Si otra
 *     pestaña se adelantó, el servidor dice 409 y aquí se para en seco y se
 *     avisa: no se vuelve a intentar hasta recargar. (Si lo que se adelantó
 *     era este MISMO dibujo —pasa al recargar rápido—, el servidor lo da por
 *     guardado: ver `guardarPizarra` en lib/pizarras.ts.)
 *  4. Nada se pierde al cerrar de golpe: mientras un cambio no se ha subido,
 *     hay una COPIA en este navegador (localStorage). Al volver a abrir, si la
 *     copia partía de la misma versión que tiene el servidor, se usa y se sube.
 *     Si el servidor ya va por otra versión, la copia se descarta (lo guardado
 *     en el servidor manda).
 *  5. La MINIATURA de la tarjeta del panel se rehace tras guardar, como mucho
 *     cada 20 s, y al salir con «← Mis pizarras» (`salir()`).
 *  6. Si la pizarra se tira a la papelera mientras está abierta (otra pestaña),
 *     el servidor dice 404: se avisa «En la papelera» y se deja de intentar.
 *
 * ⚠️ Límites conocidos:
 *  - La copia del navegador NO lleva imágenes. Una imagen pegada justo antes de
 *    cerrar de golpe puede perderse (el dibujo se salva; esa imagen, no).
 *  - Si se cierra con un guardado A MEDIAS, los cambios hechos durante ese
 *    segundo pueden perderse: la copia partía de la versión anterior y se
 *    descarta al ver que el servidor ya avanzó.
 */

export type EstadoGuardado =
  | "guardado"
  | "pendiente"
  | "guardando"
  | "sin-conexion"
  | "conflicto"
  | "papelera";

type Elementos = Parameters<NonNullable<ExcalidrawProps["onChange"]>>[0];

const ESPERA_MS = 1000; // guardar 1 s después del último cambio
const REINTENTO_MS = 5000; // sin conexión: volver a probar cada 5 s
const COPIA_CADA_MS = 300; // la copia del navegador, como mucho cada 300 ms
const MAX_KEEPALIVE = 60 * 1024; // el navegador no deja mandar más al cerrar
const MINIATURA_CADA_MS = 20_000; // la miniatura del panel, como mucho cada 20 s
const MINIATURA_PX = 480;

const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Copia = { version: number; documento: Documento; vista: Vista | null; hora: number };

const claveCopia = (id: string) => `pizarra:copia:${id}`;

/**
 * La copia del navegador de esta pizarra, SOLO si parte de la misma versión
 * que tiene el servidor. Si no, se borra: el servidor ya va por delante.
 */
export function leerCopiaLocal(id: string, versionServidor: number): Copia | null {
  try {
    const texto = localStorage.getItem(claveCopia(id));
    if (!texto) return null;
    const copia = JSON.parse(texto) as Copia;
    if (copia.version === versionServidor) return copia;
    localStorage.removeItem(claveCopia(id));
    console.warn(
      `[guardado] Había cambios sin subir de la versión ${copia.version}, pero el servidor ya va por la ${versionServidor}: se descartan.`,
    );
  } catch {
    // almacenamiento bloqueado o copia rota: se ignora
  }
  return null;
}

function escribirCopia(id: string, copia: Copia) {
  try {
    localStorage.setItem(claveCopia(id), JSON.stringify(copia));
  } catch {
    // lleno o bloqueado: nos quedamos sin red de seguridad, pero se sigue guardando
  }
}

function borrarCopia(id: string) {
  try {
    localStorage.removeItem(claveCopia(id));
  } catch {
    // nada que hacer
  }
}

const redondear = (n: number, decimales: number) => Math.round(n * 10 ** decimales) / 10 ** decimales;

function vistaDe(appState: AppState): Vista {
  return {
    scrollX: redondear(appState.scrollX, 1),
    scrollY: redondear(appState.scrollY, 1),
    // 4 cifras, no 3 decimales: con el zoom hasta el 1 % (2026-09-28), 0,0149
    // se guardaba 0,015 y al volver la pizarra salía otra
    zoom: Number(appState.zoom.value.toPrecision(4)),
  };
}

function documentoDe(elementos: Elementos, appState: AppState, files: BinaryFiles): Documento {
  return JSON.parse(serializeAsJSON(elementos, appState, files, "database")) as Documento;
}

/** Los ids de las imágenes que usa un documento guardado. */
function idsDeImagenes(documento: Documento): string[] {
  const ids = new Set<string>();
  for (const el of documento.elements as { type?: string; fileId?: string | null; isDeleted?: boolean }[]) {
    if (el.type === "image" && el.fileId && !el.isDeleted) ids.add(el.fileId);
  }
  return [...ids];
}

const aDataURL = (blob: Blob) =>
  new Promise<string>((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onload = () => resolver(String(lector.result));
    lector.onerror = () => rechazar(lector.error);
    lector.readAsDataURL(blob);
  });

export function useGuardado({
  api,
  pizarraId,
  versionInicial,
  documentoInicial,
  recuperada,
}: {
  api: ExcalidrawImperativeAPI | null;
  pizarraId: string;
  versionInicial: number;
  documentoInicial: Documento;
  /** true si se abrió con la copia del navegador: hay que subirla ya. */
  recuperada: boolean;
}) {
  const [estado, setEstado] = useState<EstadoGuardado>(recuperada ? "pendiente" : "guardado");

  const version = useRef(versionInicial);
  const huellaGuardada = useRef<number | null>(null); // null = aún no ha llegado el primer cambio
  const vistaGuardada = useRef<string | null>(null);
  const hayPendiente = useRef(recuperada);
  const imagenesSubidas = useRef(new Set<string>());
  const guardando = useRef(false);
  const repetir = useRef(false);
  const parado = useRef(false); // conflicto: no se vuelve a guardar
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ultimaCopia = useRef(0);
  // La huella del dibujo que tiene la copia del navegador. Solo se reescribe
  // cuando el DIBUJO cambia: medido el 2026-09-26, sin esto cualquier aviso de
  // Excalidraw (pasar el ratón, abrir un menú, perder el foco) la reescribía
  // entera mientras hubiera algo sin subir.
  const huellaCopiada = useRef<number | null>(null);
  const copiaRetrasada = useRef<ReturnType<typeof setTimeout> | null>(null);
  // La miniatura del panel: huella del dibujo que tiene y cuándo se hizo.
  const huellaMiniatura = useRef<number | null>(null);
  const ultimaMiniatura = useRef(0);

  const cambiarEstado = useCallback((nuevo: EstadoGuardado) => {
    // Otra pestaña se adelantó, o la pizarra está en la papelera: no se vuelve
    // a guardar desde aquí (se pisaría, o se escribiría en algo tirado).
    if (nuevo === "conflicto" || nuevo === "papelera") parado.current = true;
    setEstado(nuevo);
  }, []);

  /**
   * Rehace la miniatura de la tarjeta del panel (exportToBlob de Excalidraw,
   * 480 px como mucho). Como mucho cada 20 s, salvo que se fuerce al salir.
   * Si la pizarra se queda vacía, se borra (que no enseñe el dibujo viejo).
   * No es crítica: si falla, se avisa en consola y ya está.
   */
  const generarMiniatura = useCallback(
    async (forzar: boolean) => {
      if (!api || parado.current) return;
      const huella = hashElementsVersion(api.getSceneElementsIncludingDeleted());
      if (huella === huellaMiniatura.current) return;
      if (!forzar && Date.now() - ultimaMiniatura.current < MINIATURA_CADA_MS) return;
      ultimaMiniatura.current = Date.now();
      try {
        const elementos = api.getSceneElements();
        const direccion = `/api/pizarras/${pizarraId}/miniatura`;
        if (elementos.length === 0) {
          await fetch(direccion, { method: "DELETE" });
        } else {
          const imagen = await exportToBlob({
            elements: elementos,
            appState: {
              exportBackground: true,
              exportWithDarkMode: false,
              viewBackgroundColor: api.getAppState().viewBackgroundColor,
            },
            files: api.getFiles(),
            maxWidthOrHeight: MINIATURA_PX,
            mimeType: "image/png",
            exportPadding: 16,
          });
          const respuesta = await fetch(direccion, {
            method: "POST",
            headers: { "content-type": "image/png" },
            body: imagen,
          });
          if (!respuesta.ok) throw new Error(`La miniatura no se pudo subir (${respuesta.status})`);
        }
        huellaMiniatura.current = huella;
      } catch (error) {
        console.warn("[miniatura]", error);
      }
    },
    [api, pizarraId],
  );

  const copiaAhora = useCallback(() => {
    if (!api) return;
    if (copiaRetrasada.current) clearTimeout(copiaRetrasada.current);
    copiaRetrasada.current = null;
    const elementos = api.getSceneElementsIncludingDeleted();
    ultimaCopia.current = Date.now();
    huellaCopiada.current = hashElementsVersion(elementos);
    escribirCopia(pizarraId, {
      version: version.current,
      documento: documentoDe(elementos, api.getAppState(), api.getFiles()),
      vista: vistaDe(api.getAppState()),
      hora: Date.now(),
    });
  }, [api, pizarraId]);

  /**
   * Copia del navegador cuando el dibujo cambia: como mucho cada 300 ms, y si
   * el último cambio cae dentro de esa pausa, se copia al acabarla (que nunca
   * se quede fuera el último trazo).
   */
  const copiarSiCambio = useCallback(
    (huella: number) => {
      if (huella === huellaCopiada.current) return;
      const espera = COPIA_CADA_MS - (Date.now() - ultimaCopia.current);
      if (espera <= 0) {
        copiaAhora();
      } else if (!copiaRetrasada.current) {
        copiaRetrasada.current = setTimeout(copiaAhora, espera);
      }
    },
    [copiaAhora],
  );

  const subirImagen = useCallback(
    async (archivo: BinaryFileData) => {
      const bytes = await (await fetch(archivo.dataURL)).blob(); // dataURL local: no sale a la red
      const respuesta = await fetch(`/api/pizarras/${pizarraId}/imagenes`, {
        method: "POST",
        headers: { "content-type": archivo.mimeType, "x-imagen-id": archivo.id },
        body: bytes,
      });
      if (!respuesta.ok) throw new Error(`La imagen no se pudo subir (${respuesta.status})`);
    },
    [pizarraId],
  );

  // El guardado se programa a sí mismo (reintentos, cambios hechos mientras
  // guardaba). Para eso el temporizador llama SIEMPRE a la última versión de
  // `guardar` a través de esta referencia, en vez de que la función se nombre
  // a sí misma dentro de su propio cuerpo.
  const guardarRef = useRef<() => Promise<void>>(async () => {});
  const programar = useCallback((ms: number) => {
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => void guardarRef.current(), ms);
  }, []);

  const guardar = useCallback(async () => {
    if (!api || parado.current) return;
    if (guardando.current) {
      repetir.current = true;
      return;
    }
    guardando.current = true;
    cambiarEstado("guardando");
    try {
      const elementos = api.getSceneElementsIncludingDeleted();
      const appState = api.getAppState();
      const files = api.getFiles();
      const huella = hashElementsVersion(elementos);
      const vista = vistaDe(appState);

      // 1. Las imágenes nuevas, antes que el documento que las usa.
      for (const el of elementos) {
        if (el.isDeleted || el.type !== "image" || !el.fileId) continue;
        if (imagenesSubidas.current.has(el.fileId)) continue;
        const archivo = files[el.fileId];
        if (!archivo) continue; // aún cargándose
        await subirImagen(archivo);
        imagenesSubidas.current.add(el.fileId);
      }

      // 2. El documento.
      const respuesta = await fetch(`/api/pizarras/${pizarraId}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          version: version.current,
          documento: documentoDe(elementos, appState, files),
          vista,
        }),
      });
      if (respuesta.status === 409) {
        cambiarEstado("conflicto");
        return;
      }
      if (respuesta.status === 404) {
        // No existe o está en la papelera (se tiró desde otra pestaña).
        cambiarEstado("papelera");
        return;
      }
      if (!respuesta.ok) throw new Error(`No se pudo guardar (${respuesta.status})`);
      version.current = ((await respuesta.json()) as { version: number }).version;
      huellaGuardada.current = huella;
      vistaGuardada.current = JSON.stringify(vista);

      // ¿Cambió algo MIENTRAS se guardaba? Entonces la copia del navegador se
      // reescribe con la versión nueva (si no, al abrir se descartaría) y se
      // vuelve a guardar. Si no cambió nada, la copia sobra.
      const cambioDurante =
        hashElementsVersion(api.getSceneElementsIncludingDeleted()) !== huella ||
        JSON.stringify(vistaDe(api.getAppState())) !== vistaGuardada.current;
      if (cambioDurante) {
        copiaAhora();
        repetir.current = true;
      } else {
        // Todo subido: la copia sobra, y una copia retrasada que aún estuviera
        // en cola no debe resucitarla.
        if (copiaRetrasada.current) clearTimeout(copiaRetrasada.current);
        copiaRetrasada.current = null;
        huellaCopiada.current = null;
        borrarCopia(pizarraId);
        hayPendiente.current = false;
        void generarMiniatura(false); // como mucho cada 20 s
      }
      cambiarEstado(cambioDurante ? "pendiente" : "guardado");
    } catch (error) {
      console.warn("[guardado]", error);
      cambiarEstado("sin-conexion");
      programar(REINTENTO_MS);
    } finally {
      guardando.current = false;
      if (repetir.current && !parado.current) {
        repetir.current = false;
        programar(ESPERA_MS);
      }
    }
  }, [api, pizarraId, subirImagen, copiaAhora, cambiarEstado, programar, generarMiniatura]);

  useEffect(() => {
    guardarRef.current = guardar;
  }, [guardar]);

  /**
   * Antes de salir con «← Mis pizarras»: sube lo que falte (sin esperar al
   * segundo de pausa) y rehace la miniatura para que la tarjeta salga al día.
   */
  const salir = useCallback(async () => {
    if (temporizador.current) clearTimeout(temporizador.current);
    while (guardando.current) await pausa(50);
    if (hayPendiente.current && !parado.current) await guardarRef.current();
    while (guardando.current) await pausa(50);
    await generarMiniatura(true);
  }, [generarMiniatura]);

  /** Para la prop `onChange` de Excalidraw. */
  const alCambiar = useCallback<NonNullable<ExcalidrawProps["onChange"]>>(
    (elementos, appState) => {
      if (parado.current) return;
      const huella = hashElementsVersion(elementos);
      const vista = JSON.stringify(vistaDe(appState));

      // El primer aviso llega al cargar: es el punto de partida, no un cambio.
      if (huellaGuardada.current === null) {
        huellaGuardada.current = huella;
        vistaGuardada.current = vista;
        if (recuperada) programar(0); // abrió con la copia del navegador: a subirla
        return;
      }

      const cambioDibujo = huella !== huellaGuardada.current;
      const cambioVista = vista !== vistaGuardada.current;
      if (!cambioDibujo && !cambioVista) return;

      hayPendiente.current = true;
      if (cambioDibujo) {
        copiarSiCambio(huella);
        setEstado((e) => (e === "sin-conexion" ? e : "pendiente"));
      }
      programar(ESPERA_MS);
    },
    [recuperada, programar, copiarSiCambio],
  );

  // Las imágenes de la pizarra se piden al abrirla, una a una, al servidor.
  useEffect(() => {
    if (!api) return;
    let cancelado = false;
    const ids = idsDeImagenes(documentoInicial);
    void (async () => {
      const cargadas: BinaryFileData[] = [];
      for (const id of ids) {
        try {
          const respuesta = await fetch(`/api/pizarras/${pizarraId}/imagenes/${encodeURIComponent(id)}`);
          if (!respuesta.ok) {
            console.warn(`[guardado] La imagen ${id} no está en el servidor (${respuesta.status})`);
            continue;
          }
          const blob = await respuesta.blob();
          cargadas.push({
            id: id as BinaryFileData["id"],
            mimeType: (blob.type || "image/png") as BinaryFileData["mimeType"],
            dataURL: (await aDataURL(blob)) as BinaryFileData["dataURL"],
            created: Date.now(),
          });
          imagenesSubidas.current.add(id);
        } catch (error) {
          console.warn(`[guardado] No se pudo cargar la imagen ${id}`, error);
        }
      }
      if (!cancelado && cargadas.length > 0) api.addFiles(cargadas);
    })();
    return () => {
      cancelado = true;
    };
  }, [api, pizarraId, documentoInicial]);

  // Al cerrar o cambiar de pestaña con algo sin subir: último intento. Si no
  // cabe o no llega, la copia del navegador lo cubre en la próxima apertura.
  useEffect(() => {
    if (!api) return;
    const alSalir = () => {
      if (!hayPendiente.current || parado.current) return;
      // Primero, que la copia del navegador tenga el ÚLTIMO trazo: si se cierra
      // dentro de la pausa de 300 ms, la copia retrasada no llegaría a correr.
      const huella = hashElementsVersion(api.getSceneElementsIncludingDeleted());
      if (huella !== huellaGuardada.current && huella !== huellaCopiada.current) copiaAhora();
      if (guardando.current) return;
      const cuerpo = JSON.stringify({
        version: version.current,
        documento: documentoDe(api.getSceneElementsIncludingDeleted(), api.getAppState(), api.getFiles()),
        vista: vistaDe(api.getAppState()),
      });
      if (cuerpo.length > MAX_KEEPALIVE) return;
      void fetch(`/api/pizarras/${pizarraId}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: cuerpo,
        keepalive: true,
      }).catch(() => {});
    };
    window.addEventListener("pagehide", alSalir);
    return () => window.removeEventListener("pagehide", alSalir);
  }, [api, pizarraId, copiaAhora]);

  // Al desmontar, que no quede un guardado programado colgando.
  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current);
      if (copiaRetrasada.current) clearTimeout(copiaRetrasada.current);
    },
    [],
  );

  return { estado, alCambiar, salir };
}
