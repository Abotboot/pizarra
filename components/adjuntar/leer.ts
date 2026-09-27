import type * as PdfJs from "pdfjs-dist";
import { ONDA_MAX_SEGUNDOS, PORTADA_MAX_BYTES, type TipoAdjunto } from "@/lib/adjuntos";

/**
 * Lo que la FICHA necesita saber de un archivo, sacado en el navegador (el
 * archivo no ha salido todavía de tu ordenador):
 * - vídeo: duración, tamaño y un fotograma;
 * - audio: duración y su onda;
 * - PDF: cuántas páginas tiene y su portada.
 * Todo con un tiempo máximo: si algo no se puede leer (un MOV de iPhone en
 * HEVC, un PDF con contraseña…), la ficha sale igual, con un icono.
 */

export type Lectura =
  | { tipo: "video"; duracion: number | null; ancho: number; alto: number; fotograma: HTMLCanvasElement | null }
  | { tipo: "audio"; duracion: number | null; onda: number[] | null }
  | { tipo: "documento"; paginas: number | null; portada: HTMLCanvasElement | null };

/** El lado largo, en píxeles, de lo que se dibuja dentro de la ficha (a doble resolución). */
const LADO_IMAGEN = 640;
/** Cuántas barras tiene la onda de un audio. */
export const BARRAS_ONDA = 44;

export async function leerArchivo(archivo: File, tipo: TipoAdjunto, ext: string): Promise<Lectura> {
  if (tipo === "video") return leerVideo(archivo);
  if (tipo === "audio") return leerAudio(archivo);
  return {
    tipo: "documento",
    ...(ext === "pdf" && archivo.size <= PORTADA_MAX_BYTES ? await leerPdf(archivo) : { paginas: null, portada: null }),
  };
}

/** Espera a un evento de un `<video>`/`<audio>`, con un tiempo máximo. */
function esperar(el: HTMLMediaElement, evento: string, ms: number): Promise<boolean> {
  return new Promise((resolver) => {
    const fin = (ok: boolean) => {
      el.removeEventListener(evento, bien);
      el.removeEventListener("error", mal);
      window.clearTimeout(reloj);
      resolver(ok);
    };
    const bien = () => fin(true);
    const mal = () => fin(false);
    const reloj = window.setTimeout(() => fin(false), ms);
    el.addEventListener(evento, bien, { once: true });
    el.addEventListener("error", mal, { once: true });
  });
}

/**
 * La duración de verdad. Los WebM que graba el navegador dicen «infinita»
 * hasta que se salta al final: se salta, se lee y se vuelve.
 */
async function duracionDe(el: HTMLMediaElement): Promise<number | null> {
  if (Number.isFinite(el.duration) && el.duration > 0) return el.duration;
  const cambio = esperar(el, "durationchange", 4000);
  el.currentTime = 1e101;
  await cambio;
  const d = el.duration;
  el.currentTime = 0;
  return Number.isFinite(d) && d > 0 ? d : null;
}

/**
 * Chrome NO carga vídeos ni audios en una pestaña oculta (medido el
 * 2026-09-27: se quedan en «stalled» sin leer ni un dato). Si adjuntas un vídeo
 * y cambias de pestaña, la ficha espera a que vuelvas, en vez de salir sin
 * fotograma. (El audio no espera: su onda y su duración salen sin cargarlo.)
 */
function cuandoVisible(): Promise<void> {
  if (document.visibilityState === "visible") return Promise.resolve();
  return new Promise((resolver) => {
    const mirar = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", mirar);
      resolver();
    };
    document.addEventListener("visibilitychange", mirar);
  });
}

async function leerVideo(archivo: File): Promise<Lectura> {
  await cuandoVisible();
  const url = URL.createObjectURL(archivo);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = url;
  try {
    if (!(await esperar(video, "loadedmetadata", 10000))) {
      return { tipo: "video", duracion: null, ancho: 16, alto: 9, fotograma: null };
    }
    const duracion = await duracionDe(video);
    const ancho = video.videoWidth || 16;
    const alto = video.videoHeight || 9;
    if (!video.videoWidth) return { tipo: "video", duracion, ancho, alto, fotograma: null };
    // Un fotograma de verdad: a 1 s, o a un tercio si es más corto
    const momento = duracion ? Math.min(1, duracion / 3) : 0;
    const salto = esperar(video, "seeked", 6000);
    video.currentTime = momento;
    if (!(await salto) && video.readyState < 2) return { tipo: "video", duracion, ancho, alto, fotograma: null };
    const escala = Math.min(1, LADO_IMAGEN / Math.max(ancho, alto));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.max(1, Math.round(ancho * escala));
    lienzo.height = Math.max(1, Math.round(alto * escala));
    lienzo.getContext("2d")!.drawImage(video, 0, 0, lienzo.width, lienzo.height);
    return { tipo: "video", duracion, ancho, alto, fotograma: lienzo };
  } catch {
    return { tipo: "video", duracion: null, ancho: 16, alto: 9, fotograma: null };
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}

async function leerAudio(archivo: File): Promise<Lectura> {
  let duracion: number | null = null;
  // Oculta, Chrome no lo cargaría: la duración saldrá de la onda
  if (document.visibilityState === "visible") {
    const url = URL.createObjectURL(archivo);
    const audio = new Audio();
    audio.preload = "metadata";
    audio.src = url;
    try {
      if (await esperar(audio, "loadedmetadata", 10000)) duracion = await duracionDe(audio);
    } catch {
      // sin duración: se intenta con la onda
    } finally {
      audio.removeAttribute("src");
      audio.load();
      URL.revokeObjectURL(url);
    }
  }
  // La onda solo si es corto: el audio se descodifica ENTERO en memoria.
  const corto = duracion !== null ? duracion <= ONDA_MAX_SEGUNDOS : archivo.size <= 30 * 1024 * 1024;
  if (!corto) return { tipo: "audio", duracion, onda: null };
  try {
    // A 3000 muestras por segundo (lo mínimo que admite el navegador): sobra
    // para dibujar 44 barras y gasta poca memoria.
    const contexto = new OfflineAudioContext(1, 1, 3000);
    const buffer = await contexto.decodeAudioData(await archivo.arrayBuffer());
    return { tipo: "audio", duracion: duracion ?? buffer.duration, onda: picos(buffer, BARRAS_ONDA) };
  } catch {
    return { tipo: "audio", duracion, onda: null };
  }
}

/** La altura de cada barra (0 a 1): el pico de su trozo, con los canales juntos. */
function picos(buffer: AudioBuffer, barras: number): number[] {
  const largo = buffer.length;
  const canales = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
  const alturas: number[] = [];
  for (let b = 0; b < barras; b++) {
    const desde = Math.floor((b * largo) / barras);
    const hasta = Math.max(desde + 1, Math.floor(((b + 1) * largo) / barras));
    let pico = 0;
    for (const datos of canales) {
      for (let i = desde; i < hasta && i < largo; i++) pico = Math.max(pico, Math.abs(datos[i]));
    }
    alturas.push(pico);
  }
  const maximo = Math.max(...alturas, 1e-6);
  // raíz: los audios con poco volumen no quedan como una raya
  return alturas.map((a) => Math.sqrt(a / maximo));
}

/**
 * pdf.js, cargado desde /pdfjs (lo copia scripts/copiar-pdfjs.mjs) y solo
 * cuando llega un PDF. `webpackIgnore`: que Turbopack no lo meta en el código de
 * la Pizarra (así la librería y su «worker» son siempre de la misma versión).
 */
let pdfjs: Promise<typeof PdfJs> | null = null;
function cargarPdfjs(): Promise<typeof PdfJs> {
  pdfjs ??= import(/* webpackIgnore: true */ /* turbopackIgnore: true */ "/pdfjs/pdf.min.mjs" as string).then(
    (m: typeof PdfJs) => {
      m.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
      return m;
    },
  );
  return pdfjs;
}

async function leerPdf(archivo: File): Promise<{ paginas: number | null; portada: HTMLCanvasElement | null }> {
  let tarea: PdfJs.PDFDocumentLoadingTask | null = null;
  let paginas: number | null = null;
  try {
    const libreria = await cargarPdfjs();
    tarea = libreria.getDocument({
      data: new Uint8Array(await archivo.arrayBuffer()),
      // Todo lo que pide, desde la Pizarra: ni una petición fuera
      cMapUrl: "/pdfjs/cmaps/",
      cMapPacked: true,
      standardFontDataUrl: "/pdfjs/standard_fonts/",
      wasmUrl: "/pdfjs/wasm/",
      iccUrl: "/pdfjs/iccs/",
      enableXfa: false,
    });
    const documento = await tarea.promise;
    paginas = documento.numPages;
    const pagina = await documento.getPage(1);
    const base = pagina.getViewport({ scale: 1 });
    const escala = LADO_IMAGEN / Math.max(base.width, base.height);
    const vista = pagina.getViewport({ scale: escala });
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.max(1, Math.round(vista.width));
    lienzo.height = Math.max(1, Math.round(vista.height));
    const pincel = lienzo.getContext("2d")!;
    pincel.fillStyle = "#ffffff"; // los PDF sin fondo, sobre blanco (como en papel)
    pincel.fillRect(0, 0, lienzo.width, lienzo.height);
    // `intent: "print"`: así pdf.js no espera a los fotogramas de la pantalla
    // (`requestAnimationFrame`), que Chrome congela en una pestaña oculta: la
    // portada se pintaría solo al volver a la pestaña
    await pagina.render({ canvas: lienzo, canvasContext: pincel, viewport: vista, intent: "print" }).promise;
    return { paginas, portada: lienzo };
  } catch {
    // con contraseña, roto o raro: ficha con icono
    return { paginas, portada: null };
  } finally {
    await tarea?.destroy().catch(() => {});
  }
}
