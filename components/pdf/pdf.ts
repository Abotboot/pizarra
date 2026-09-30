import type * as PdfJs from "pdfjs-dist";

/**
 * Leer PDF en el navegador con pdf.js (Plan 22, 2026-10-01). Lo comparten la
 * PORTADA de la ficha (components/adjuntar/leer.ts) y el VISOR (VisorPdf.tsx).
 *
 * pdf.js se carga desde /pdfjs (lo copia scripts/copiar-pdfjs.mjs) y solo cuando
 * hace falta. `webpackIgnore`: que Turbopack no lo meta en el código de la
 * Pizarra (así la librería y su «worker» son siempre de la misma versión). Todo
 * lo que pide (fuentes, mapas de letras, wasm) sale también de /pdfjs: ni una
 * petición fuera de la Pizarra.
 */

let pdfjs: Promise<typeof PdfJs> | null = null;
export function cargarPdfjs(): Promise<typeof PdfJs> {
  pdfjs ??= import(/* webpackIgnore: true */ /* turbopackIgnore: true */ "/pdfjs/pdf.min.mjs" as string).then(
    (m: typeof PdfJs) => {
      m.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
      return m;
    },
  );
  return pdfjs;
}

/** Lo que pdf.js necesita de fuera, desde la Pizarra. */
export const OPCIONES_PDF = {
  cMapUrl: "/pdfjs/cmaps/",
  cMapPacked: true,
  standardFontDataUrl: "/pdfjs/standard_fonts/",
  wasmUrl: "/pdfjs/wasm/",
  iccUrl: "/pdfjs/iccs/",
  enableXfa: false,
} as const;

// ── Los documentos abiertos por el visor ───────────────────────────────────
// Uno por dirección, compartido: pasar de «encima de la ficha» a «al lado»
// desmonta un visor y monta otro, y el documento no se vuelve a pedir. Se
// suelta un poco después de que nadie lo use.

type Abierto = { tarea: Promise<PdfJs.PDFDocumentLoadingTask>; usos: number; soltar?: number };
const abiertos = new Map<string, Abierto>();
const SOLTAR_MS = 4000;

/**
 * Abre el PDF de esa dirección POR TROZOS (la ruta de los adjuntos contesta a
 * rangos, 206): un PDF grande enseña sus primeras páginas sin bajarse entero.
 * Cada `abrirPdf` va con su `soltarPdf`.
 */
export async function abrirPdf(url: string): Promise<PdfJs.PDFDocumentProxy> {
  let a = abiertos.get(url);
  if (!a) {
    a = {
      tarea: cargarPdfjs().then((libreria) =>
        // `disableStream` y `disableAutoFetch`: SOLO los trozos que hacen falta. Sin
        // ellos, pdf.js pide trozos y ADEMÁS se baja el archivo entero por detrás
        // (medido: un PDF de 11 MB, una petición de 11 MB)
        libreria.getDocument({ url, ...OPCIONES_PDF, disableStream: true, disableAutoFetch: true, rangeChunkSize: 256 * 1024 }),
      ),
      usos: 0,
    };
    abiertos.set(url, a);
  }
  window.clearTimeout(a.soltar);
  a.usos++;
  return (await a.tarea).promise;
}

export function soltarPdf(url: string) {
  const a = abiertos.get(url);
  if (!a || --a.usos > 0) return;
  a.soltar = window.setTimeout(() => {
    if (abiertos.get(url) !== a || a.usos > 0) return;
    abiertos.delete(url);
    void a.tarea.then((t) => t.destroy()).catch(() => {});
  }, SOLTAR_MS);
}

/** Alto ÷ ancho de una página. */
export async function proporcionPagina(doc: PdfJs.PDFDocumentProxy, n: number): Promise<number> {
  const vista = (await doc.getPage(n)).getViewport({ scale: 1 });
  return vista.height / vista.width;
}

/**
 * Pinta la página `n` (desde 1) en el lienzo, a `anchoPx` píxeles de ancho (el
 * lienzo se estira por CSS). Sobre blanco, como en papel. Cancelable: si la
 * página sale de la vista a medio pintar, se deja.
 *
 * `intent: "print"`: así pdf.js no espera a los fotogramas de la pantalla
 * (`requestAnimationFrame`), que Chrome congela en una pestaña oculta.
 */
export function pintarPagina(
  doc: PdfJs.PDFDocumentProxy,
  n: number,
  lienzo: HTMLCanvasElement,
  anchoPx: number,
): { hecho: Promise<number>; cancelar: () => void } {
  let cancelado = false;
  let tarea: PdfJs.RenderTask | null = null;
  const hecho = (async () => {
    const pagina = await doc.getPage(n);
    if (cancelado) throw new Error("cancelado");
    const base = pagina.getViewport({ scale: 1 });
    const vista = pagina.getViewport({ scale: anchoPx / base.width });
    // Se pinta en uno aparte y se copia al final: el de la página nunca se ve a medias
    const aparte = document.createElement("canvas");
    aparte.width = Math.max(1, Math.round(vista.width));
    aparte.height = Math.max(1, Math.round(vista.height));
    const pincel = aparte.getContext("2d")!;
    pincel.fillStyle = "#ffffff";
    pincel.fillRect(0, 0, aparte.width, aparte.height);
    tarea = pagina.render({ canvas: aparte, canvasContext: pincel, viewport: vista, intent: "print" });
    await tarea.promise;
    if (cancelado) throw new Error("cancelado");
    lienzo.width = aparte.width;
    lienzo.height = aparte.height;
    lienzo.getContext("2d")!.drawImage(aparte, 0, 0);
    return base.height / base.width;
  })();
  return {
    hecho,
    cancelar: () => {
      cancelado = true;
      tarea?.cancel();
    },
  };
}
