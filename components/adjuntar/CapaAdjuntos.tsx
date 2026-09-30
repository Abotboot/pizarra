"use client";

import { CaptureUpdateAction, viewportCoordsToSceneCoords } from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { IconPlayerPause, IconPlayerPlay } from "@tabler/icons-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type WheelEvent as EventoRueda } from "react";
import { createPortal } from "react-dom";
import { direccionAdjunto, formatoDe, type DatosAdjunto } from "@/lib/adjuntos";
import "./adjuntar.css";
import { cajaEnPantalla, enPlay, enZona, estiloZona, fichaDe, fichaEnPunto } from "./geometria";
import { estaEscondido, gruposPlegados } from "../grupos/catalogo";
import { adjuntar, esImagen } from "./insertar";
import { BARRAS_ONDA } from "./leer";
import { estadoSubida, reintentarSubida, suscribirSubidas, urlLocal, versionSubidas } from "./subidas";
import { paginaBloqueada } from "../paginas/eventos";
import { alSonarOtro, avisarQueSuena } from "../reproduciendo";
import { alAbrirFicha, type ModoAbrir } from "../abrirFicha";
import { cerrarPdf, leerPdf, paginaDe, pdfAbierto, recordarPagina, usePdfAbierto } from "../pdf/abierto";
import { VisorPdf } from "../pdf/VisorPdf";

/**
 * Todo lo que pasa ALREDEDOR de las fichas de adjuntos (components/adjuntar),
 * por fuera de Excalidraw (Golden Rule #1). Una línea en `Pizarra.tsx`.
 *
 * - SOLTAR archivos y PEGARLOS (Ctrl+V): vídeos, audios y documentos se vuelven
 *   fichas; las imágenes siguen yendo a Excalidraw (una por una: al soltar, él
 *   solo coge la primera). Escuchadores en CAPTURA en `window`: llegan antes que
 *   los de Excalidraw, que están en su contenedor y en `document`. La prop
 *   `onPaste` no sirve: la llama tras un `await`, con el portapapeles ya vacío.
 * - REPRODUCIR: un clic en el ▶ (de menos de 4 px, como `useClicBloqueado`),
 *   mirado en la propia ficha (esté elegida o no, también bloqueada); un doble
 *   clic o Enter (en vez de RECORTAR, que es lo que hace Excalidraw con una
 *   imagen). El vídeo se pone encima de su ficha, girado con ella y siguiendo
 *   al tablero; se para con Escape, con un clic fuera o si se borra la ficha.
 *   El audio: ▶/⏸ y la onda avanza (un clic en ella salta ahí).
 * - Las fichas NO se recortan ni se voltean (la letra saldría al revés): si
 *   algo abre el recorte, se cierra al momento; Mayúsculas+H/V no hacen nada; y
 *   sus botones se esconden (CSS, con la marca `.pizarra-adjunto-elegido`).
 * - «Subiendo 45 %» y «Reintentar», encima de cada ficha que sube.
 * - LEER un PDF (Plan 22, 2026-10-01): doble clic, Enter o «Leer aquí» lo abren
 *   ENCIMA de su ficha (components/pdf/VisorPdf.tsx), como el vídeo; «Leer al
 *   lado», en el panel de la derecha (components/pdf/PanelPdf.tsx), y aquí solo
 *   se marca su ficha. Se cierra solo al borrarla, al cambiar de página o al
 *   plegar su grupo. Word y TXT, como antes: se descargan o van a otra pestaña.
 */

type Activo = { id: string; tipo: "video" | "audio" };

const UMBRAL_CLIC = 4;
/** Los eventos que la Pizarra le vuelve a mandar a Excalidraw: no se cogen otra vez. */
const reenviados = new WeakSet<Event>();

const editable = (t: EventTarget | null) =>
  t instanceof HTMLElement && !!t.closest("input, textarea, select, [contenteditable='true']");

const elegidos = (s: AppState) => Object.keys(s.selectedElementIds).filter((id) => s.selectedElementIds[id]);

/** De dónde se reproduce: de tu ordenador si se adjuntó aquí (aún subiendo), si no del servidor. */
const fuente = (d: DatosAdjunto) => urlLocal(d.pizarra, d.archivo) ?? direccionAdjunto(d);

/** Abre un documento: el texto, en otra pestaña; el Word, se descarga (el PDF se lee aquí). */
function abrirDocumento(d: DatosAdjunto) {
  const local = urlLocal(d.pizarra, d.archivo);
  if (formatoDe(d.archivo)?.ext === "docx") {
    const enlace = document.createElement("a");
    enlace.href = local ?? `${direccionAdjunto(d)}?nombre=${encodeURIComponent(d.nombre)}`;
    enlace.download = d.nombre;
    enlace.click();
    return;
  }
  window.open(local ?? direccionAdjunto(d), "_blank", "noopener");
}

export function CapaAdjuntos({ api, pizarraId }: { api: ExcalidrawImperativeAPI | null; pizarraId: string }) {
  const [activo, setActivo] = useState<Activo | null>(null);
  const [marca, setMarca] = useState(false);
  const [, setVista] = useState("");
  const [sonando, setSonando] = useState(false);
  const [avance, setAvance] = useState(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const activoRef = useRef<Activo | null>(null);
  useEffect(() => {
    activoRef.current = activo;
  }, [activo]);
  useSyncExternalStore(suscribirSubidas, versionSubidas, () => 0);

  // ── Reproducir, parar y abrir ─────────────────────────────────────────────
  const parar = useCallback(() => {
    audio.current?.pause();
    audio.current = null;
    activoRef.current = null;
    setSonando(false);
    setAvance(0);
    setActivo(null);
  }, []);

  const accion = useCallback(
    (e: ExcalidrawElement, d: DatosAdjunto, salto?: number, modo?: ModoAbrir) => {
      if (!api) return;
      if (d.tipo === "documento") {
        if (formatoDe(d.archivo)?.ext !== "pdf") {
          abrirDocumento(d);
          return;
        }
        // Plan 22: el PDF se lee en la pizarra. Sin modo (doble clic, Enter), donde
        // ya se estaba leyendo ese mismo o, si no, encima de la ficha
        const ya = pdfAbierto();
        leerPdf(e.id, modo === "lado" ? "lado" : modo === "aqui" ? "ficha" : ya?.id === e.id ? ya.modo : "ficha");
        return;
      }
      // Una sola cosa sonando: si suena una publicación (Plan 11), se para
      avisarQueSuena("adjuntos");
      if (d.tipo === "video") {
        audio.current?.pause();
        audio.current = null;
        activoRef.current = { id: e.id, tipo: "video" };
        setActivo(activoRef.current);
        return;
      }
      // Audio: el mismo alterna ▶/⏸ (o salta); otro, empieza de cero
      if (activoRef.current?.id === e.id && audio.current) {
        const a = audio.current;
        if (salto !== undefined && Number.isFinite(a.duration)) {
          a.currentTime = salto * a.duration;
          void a.play().catch(() => {});
        } else if (a.paused) void a.play().catch(() => {});
        else a.pause();
        return;
      }
      audio.current?.pause();
      const a = new Audio(fuente(d));
      audio.current = a;
      a.addEventListener("play", () => setSonando(true));
      a.addEventListener("pause", () => setSonando(false));
      a.addEventListener("timeupdate", () => setAvance(Number.isFinite(a.duration) ? a.currentTime / a.duration : 0));
      a.addEventListener("ended", () => setAvance(1));
      a.addEventListener("error", () => void noSeReproduce(api, d, parar));
      if (salto !== undefined) {
        a.addEventListener(
          "loadedmetadata",
          () => {
            if (Number.isFinite(a.duration)) a.currentTime = salto * a.duration;
          },
          { once: true },
        );
      }
      activoRef.current = { id: e.id, tipo: "audio" };
      setActivo(activoRef.current);
      setAvance(0);
      void a.play().catch(() => {});
    },
    [api, parar],
  );

  // Se para al desmontar (salir de la pizarra); y el PDF que se leía se cierra
  // (lo abierto vive fuera de React: al volver a la pizarra se abría solo)
  useEffect(
    () => () => {
      audio.current?.pause();
      cerrarPdf();
    },
    [],
  );

  // Y si empieza a sonar una publicación (Plan 11)
  useEffect(() => alSonarOtro("adjuntos", parar), [parar]);

  // «Abrir» en la barra de encima de la ficha: lo mismo que el ▶ o Enter
  useEffect(() => {
    if (!api) return;
    return alAbrirFicha((id, modo) => {
      const e = api.getSceneElements().find((el) => el.id === id);
      const d = fichaDe(e);
      if (e && d) accion(e, d, undefined, modo);
    });
  }, [api, accion]);

  // ── Lo que cambia en la pizarra ───────────────────────────────────────────
  useEffect(() => {
    if (!api) return;
    return api.onChange((elementos, s) => {
      // Recortar una ficha: se cierra al momento (sin paso de deshacer: si no,
      // Ctrl+Z lo volvería a abrir)
      if (s.croppingElementId && fichaDe(elementos.find((e) => e.id === s.croppingElementId))) {
        api.updateScene({
          appState: { croppingElementId: null, isCropping: false },
          captureUpdate: CaptureUpdateAction.NEVER,
        });
      }
      const ids = new Set(elegidos(s));
      setMarca(elementos.some((e) => ids.has(e.id) && !!fichaDe(e)));
      const a = activoRef.current;
      if (a && !fichaDe(elementos.find((e) => e.id === a.id))) parar(); // la borraron
      // El PDF que se lee: se cierra si su ficha ya no está (borrada, deshecha, otra
      // página) o se esconde (su grupo, plegado)
      const l = pdfAbierto();
      const pdf = l ? elementos.find((e) => e.id === l.id) : undefined;
      if (l && (!pdf || !fichaDe(pdf) || estaEscondido(pdf, gruposPlegados(elementos)))) cerrarPdf();
      // Recolocar lo que va encima: solo si hay algo encima
      const encima = a ? elementos.find((e) => e.id === a.id) : null;
      const caja = (e: ExcalidrawElement | null | undefined) => (e ? `${e.x}|${e.y}|${e.width}|${e.height}|${e.angle}` : "");
      setVista(
        encima || pdf || hayEnCurso(elementos)
          ? `${s.scrollX}|${s.scrollY}|${s.zoom.value}|${elementos.length}|${caja(encima)}|${caja(pdf)}`
          : "",
      );
    });
  }, [api, parar]);

  // ── Ratón, teclado, soltar y pegar ────────────────────────────────────────
  useEffect(() => {
    if (!api) return;
    const contenedor = () => document.querySelector<HTMLElement>(".excalidraw");
    let pulsado: { x: number; y: number; id: number } | null = null;
    let puntero: { x: number; y: number } | null = null;

    const escena = (clientX: number, clientY: number) => viewportCoordsToSceneCoords({ clientX, clientY }, api.getAppState());
    const herramientaDeMirar = () => {
      const s = api.getAppState();
      return s.viewModeEnabled || s.activeTool.type === "selection" || s.activeTool.type === "hand";
    };

    const alPulsar = (e: PointerEvent) => {
      pulsado = null;
      if (e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!(e.target instanceof HTMLCanvasElement) || !e.target.closest(".excalidraw")) return;
      pulsado = { x: e.clientX, y: e.clientY, id: e.pointerId };
      // Un clic fuera del vídeo que suena, lo para
      const a = activoRef.current;
      if (a?.tipo === "video") {
        const { x, y } = escena(e.clientX, e.clientY);
        const ficha = fichaEnPunto(api.getSceneElements(), x, y);
        if (ficha?.elemento.id !== a.id) parar();
      }
      // Y el PDF abierto encima de su ficha (el de al lado se queda: se trabaja con él abierto)
      const l = pdfAbierto();
      if (l?.modo === "ficha") {
        const { x, y } = escena(e.clientX, e.clientY);
        if (fichaEnPunto(api.getSceneElements(), x, y)?.elemento.id !== l.id) cerrarPdf();
      }
    };

    const alSoltarRaton = (e: PointerEvent) => {
      const p = pulsado;
      pulsado = null;
      if (!p || e.pointerId !== p.id || Math.hypot(e.clientX - p.x, e.clientY - p.y) >= UMBRAL_CLIC) return;
      if (!herramientaDeMirar()) return;
      const { x, y } = escena(e.clientX, e.clientY);
      // Después de que Excalidraw cierre SU clic (la ficha queda elegida)
      window.setTimeout(() => {
        const ficha = fichaEnPunto(api.getSceneElements(), x, y);
        if (!ficha) return;
        const { elemento, datos, u, v } = ficha;
        if (enPlay(elemento, datos, u, v)) accion(elemento, datos);
        else if (datos.tipo === "audio" && enZona(datos.onda, u, v) && datos.onda) {
          accion(elemento, datos, (u - datos.onda[0]) / datos.onda[2]);
        }
      }, 0);
    };

    const alDobleClic = (e: MouseEvent) => {
      if (!(e.target instanceof HTMLCanvasElement) || !e.target.closest(".excalidraw") || !herramientaDeMirar()) return;
      const { x, y } = escena(e.clientX, e.clientY);
      const ficha = fichaEnPunto(api.getSceneElements(), x, y);
      if (!ficha) return;
      // En vez de recortar (Excalidraw): reproducir o abrir
      e.preventDefault();
      e.stopImmediatePropagation();
      if (activoRef.current?.id !== ficha.elemento.id || ficha.datos.tipo === "documento") {
        accion(ficha.elemento, ficha.datos);
      }
    };

    const alTeclear = (e: KeyboardEvent) => {
      if (editable(e.target)) return;
      // Dentro del visor de un PDF, sus teclas (Escape lo cierra él)
      if (e.target instanceof Element && e.target.closest("[data-pizarra-visor-pdf]")) return;
      if (e.key === "Escape" && activoRef.current) {
        parar();
        return;
      }
      if (e.key === "Escape" && pdfAbierto()?.modo === "ficha") {
        cerrarPdf();
        return;
      }
      const s = api.getAppState();
      const ids = elegidos(s);
      const fichas = api
        .getSceneElements()
        .filter((el) => ids.includes(el.id))
        .map((el) => ({ el, d: fichaDe(el) }));
      if (!fichas.some((f) => f.d)) return;
      // Voltear una ficha: la letra saldría al revés
      if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === "KeyH" || e.code === "KeyV")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      // Enter con UNA ficha: reproducir o abrir (en Excalidraw, recortar)
      if (e.key === "Enter" && fichas.length === 1 && fichas[0].d) {
        e.preventDefault();
        e.stopImmediatePropagation();
        accion(fichas[0].el, fichas[0].d);
      }
    };

    const alSoltarArchivos = (e: DragEvent) => {
      if (reenviados.has(e)) return;
      const c = contenedor();
      if (!c || !(e.target instanceof Node) || !c.contains(e.target)) return;
      const ficheros = [...(e.dataTransfer?.files ?? [])];
      if (!ficheros.length) return;
      if (paginaBloqueada()) {
        // página bloqueada (solo mirar): nada entra, tampoco las imágenes de Excalidraw
        e.preventDefault();
        e.stopImmediatePropagation();
        api.setToast({ message: "Esta página está bloqueada: desbloquéala para añadir cosas", closable: true, duration: 4000 });
        return;
      }
      const imagenes = ficheros.filter(esImagen);
      const escenas = ficheros.filter((f) => /\.(excalidraw|excalidrawlib|json)$/i.test(f.name));
      const resto = ficheros.filter((f) => !esImagen(f));
      // Una imagen sola o una escena sola: lo de siempre, de Excalidraw
      if (ficheros.length === 1 && (imagenes.length === 1 || escenas.length === 1)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      void adjuntar(api, pizarraId, resto, escena(e.clientX, e.clientY));
      // Cada imagen, a Excalidraw por separado (él solo coge el primer archivo)
      imagenes.forEach((imagen, i) => {
        const dt = new DataTransfer();
        dt.items.add(imagen);
        const otro = new DragEvent("drop", {
          bubbles: true,
          cancelable: true,
          clientX: e.clientX + (i + 1) * 24,
          clientY: e.clientY + (i + 1) * 24,
          dataTransfer: dt,
        });
        reenviados.add(otro);
        e.target!.dispatchEvent(otro);
      });
    };

    const alPegar = (e: ClipboardEvent) => {
      if (reenviados.has(e)) return;
      const ficheros = [...(e.clipboardData?.files ?? [])];
      if (paginaBloqueada()) {
        // página bloqueada (solo mirar): ningún archivo entra
        if (ficheros.length) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
        return;
      }
      const resto = ficheros.filter((f) => !esImagen(f));
      if (!resto.length) return; // nada nuestro: lo de siempre
      // Las mismas condiciones que Excalidraw: foco en la pizarra, ratón encima
      const c = contenedor();
      if (!c || !c.contains(document.activeElement) || editable(document.activeElement)) return;
      if (!puntero || !(document.elementFromPoint(puntero.x, puntero.y) instanceof HTMLCanvasElement)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      void adjuntar(api, pizarraId, resto, escena(puntero.x, puntero.y));
      for (const imagen of ficheros.filter(esImagen)) {
        const dt = new DataTransfer();
        dt.items.add(imagen);
        const otro = new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true });
        reenviados.add(otro);
        document.dispatchEvent(otro);
      }
    };

    const alMover = (e: PointerEvent) => {
      puntero = { x: e.clientX, y: e.clientY };
    };

    window.addEventListener("pointerdown", alPulsar, true);
    window.addEventListener("pointerup", alSoltarRaton, true);
    window.addEventListener("dblclick", alDobleClic, true);
    window.addEventListener("keydown", alTeclear, true);
    window.addEventListener("drop", alSoltarArchivos, true);
    window.addEventListener("paste", alPegar, true);
    window.addEventListener("pointermove", alMover, { capture: true, passive: true });
    return () => {
      window.removeEventListener("pointerdown", alPulsar, true);
      window.removeEventListener("pointerup", alSoltarRaton, true);
      window.removeEventListener("dblclick", alDobleClic, true);
      window.removeEventListener("keydown", alTeclear, true);
      window.removeEventListener("drop", alSoltarArchivos, true);
      window.removeEventListener("paste", alPegar, true);
      window.removeEventListener("pointermove", alMover, true);
    };
  }, [api, pizarraId, accion, parar]);

  const lectura = usePdfAbierto();
  const contenedor = typeof document === "undefined" ? null : document.querySelector<HTMLElement>(".excalidraw");
  if (!api || !contenedor) return null;
  const s = api.getAppState();
  // Plan 8: lo de dentro de un grupo plegado no se ve (ni su vídeo ni su subida)
  const plegados = gruposPlegados(api.getSceneElements());
  const elementos = api.getSceneElements().filter((e) => !estaEscondido(e, plegados));
  const encima = activo ? elementos.find((e) => e.id === activo.id) : undefined;
  const datosEncima = fichaDe(encima);
  const barras = datosEncima?.picos?.length ?? BARRAS_ONDA;
  const pdfEncima = lectura ? elementos.find((e) => e.id === lectura.id) : undefined;
  const datosPdf = fichaDe(pdfEncima);

  // La rueda encima del vídeo: al tablero (Excalidraw solo la escucha en su lienzo)
  const reenviarRueda = (e: EventoRueda) => {
    const lienzo = contenedor.querySelector<HTMLCanvasElement>("canvas.interactive");
    if (!lienzo) return;
    lienzo.dispatchEvent(
      new WheelEvent("wheel", {
        bubbles: true,
        cancelable: true,
        clientX: e.clientX,
        clientY: e.clientY,
        deltaX: e.deltaX,
        deltaY: e.deltaY,
        deltaMode: e.deltaMode,
        ctrlKey: e.ctrlKey,
        shiftKey: e.shiftKey,
        metaKey: e.metaKey,
      }),
    );
  };

  return createPortal(
    <>
      {marca && <i className="pizarra-adjunto-elegido" hidden />}
      {elementos.map((e) => {
        const d = fichaDe(e);
        const subida = d ? estadoSubida(d.pizarra, d.archivo) : null;
        if (!d || !subida || subida.estado === "hecho") return null;
        return (
          <div key={`subida-${e.id}`} className="pizarra-adjunto__caja" style={cajaEnPantalla(e, s)}>
            {subida.estado === "subiendo" ? (
              <span className="pizarra-adjunto__subida" role="status">
                Subiendo {Math.floor((subida.hecho / subida.bytes) * 100)} %
              </span>
            ) : (
              <span className="pizarra-adjunto__subida pizarra-adjunto__subida--error" role="alert">
                No se pudo subir: {subida.motivo}
                {subida.motivo === "se cortó la conexión" && (
                  <button type="button" onClick={() => reintentarSubida(d.pizarra, d.archivo)}>
                    Reintentar
                  </button>
                )}
              </span>
            )}
          </div>
        );
      })}
      {pdfEncima && datosPdf && lectura?.modo === "ficha" && (
        <div className="pizarra-adjunto__caja" style={cajaEnPantalla(pdfEncima, s)}>
          <VisorPdf
            key={`pdf-${pdfEncima.id}`}
            url={fuente(datosPdf)}
            nombre={datosPdf.nombre}
            modo="ficha"
            paginaInicial={paginaDe(pdfEncima.id)}
            alPagina={(n) => recordarPagina(pdfEncima.id, n)}
            alOtroModo={() => leerPdf(pdfEncima.id, "lado")}
            alCerrar={cerrarPdf}
            alRuedaConCtrl={reenviarRueda}
          />
        </div>
      )}
      {pdfEncima && lectura?.modo === "lado" && (
        <div className="pizarra-adjunto__caja pizarra-pdf__marca" style={cajaEnPantalla(pdfEncima, s)} />
      )}
      {encima && datosEncima && activo?.tipo === "video" && datosEncima.medio && (
        <div className="pizarra-adjunto__caja" style={cajaEnPantalla(encima, s)}>
          <video
            key={encima.id}
            className="pizarra-adjunto__video"
            style={estiloZona(datosEncima.medio)}
            src={fuente(datosEncima)}
            controls
            autoPlay
            playsInline
            onWheel={reenviarRueda}
            onError={() => void noSeReproduce(api, datosEncima, () => parar())}
          />
        </div>
      )}
      {encima && datosEncima && activo?.tipo === "audio" && datosEncima.play && datosEncima.onda && (
        <div className="pizarra-adjunto__caja" style={cajaEnPantalla(encima, s)}>
          <button
            type="button"
            className="pizarra-adjunto__pausa"
            aria-label={sonando ? "Pausa" : "Reproducir"}
            style={{
              left: `${(datosEncima.play[0] - datosEncima.play[2]) * 100}%`,
              top: `calc(${datosEncima.play[1] * 100}% - ${(datosEncima.play[2] * encima.width * s.zoom.value)}px)`,
              width: `${datosEncima.play[2] * 2 * 100}%`,
              aspectRatio: "1",
            }}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => accion(encima, datosEncima)}
          >
            {sonando ? <IconPlayerPause /> : <IconPlayerPlay />}
          </button>
          <div
            className="pizarra-adjunto__onda"
            style={estiloZona(datosEncima.onda)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              // `offsetX` se mide en la onda SIN girar (aunque la ficha esté girada)
              const salto = Math.min(1, Math.max(0, e.nativeEvent.offsetX / e.currentTarget.offsetWidth));
              accion(encima, datosEncima, salto);
            }}
          >
            {Array.from({ length: barras }, (_, i) => (
              <span key={i}>
                <i
                  style={{
                    height: `${Math.max(9, (datosEncima.picos?.[i] ?? 0.4) * 100)}%`,
                    opacity: (i + 0.5) / barras <= avance ? 1 : 0,
                  }}
                />
              </span>
            ))}
          </div>
        </div>
      )}
    </>,
    contenedor,
  );
}

/** ¿Hay alguna ficha subiéndose o con error? (hay algo que pintar encima) */
function hayEnCurso(elementos: readonly ExcalidrawElement[]) {
  return elementos.some((e) => {
    const d = fichaDe(e);
    const s = d ? estadoSubida(d.pizarra, d.archivo) : null;
    return !!s && s.estado !== "hecho";
  });
}

/** Un vídeo o un audio que no se puede reproducir: ¿no llegó a subirse, o el navegador no sabe? */
async function noSeReproduce(api: ExcalidrawImperativeAPI, d: DatosAdjunto, cerrar: () => void) {
  cerrar();
  let falta = false;
  if (!urlLocal(d.pizarra, d.archivo)) {
    try {
      const r = await fetch(direccionAdjunto(d), { headers: { range: "bytes=0-0" } });
      falta = r.status === 404;
      await r.body?.cancel();
    } catch {
      // sin red: se dice lo segundo
    }
  }
  api.setToast({
    message: falta
      ? `«${d.nombre}» no llegó a subirse`
      : `«${d.nombre}» no se puede reproducir en el navegador (prueba con MP4)`,
    closable: true,
    duration: 5000,
  });
}
