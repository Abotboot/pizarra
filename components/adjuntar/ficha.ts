import { duracionTexto, paginasTexto, type DatosAdjunto } from "@/lib/adjuntos";
import type { Lectura } from "./leer";

/**
 * La FICHA de un adjunto, dibujada con Canvas: es la IMAGEN que Excalidraw pone
 * en la pizarra (y guarda, exporta y enseña en la miniatura como cualquier otra).
 * Calcada de la maqueta aprobada (panel A, documento D) y con los colores del
 * estuche: blanco, borde gris claro, esquinas de 8 y letra Assistant (la de la
 * interfaz de Excalidraw).
 *
 * Se dibuja a DOBLE resolución y se guarda en WebP: ligera (la Pizarra descarga
 * todas sus imágenes al abrirse) y nítida con zoom. En tema oscuro Excalidraw no
 * invierte las imágenes: la ficha se ve igual, blanca, como una foto.
 *
 * Devuelve también dónde están el ▶, el vídeo y la onda, en PROPORCIONES de la
 * ficha: con ella estirada o girada, el reproductor y el clic las encuentran.
 */

export type Ficha = {
  dataURL: string;
  /** Tamaño en la pizarra: el mismo con cualquier zoom, el que tiene al 100 %. */
  ancho: number;
  alto: number;
  zonas: Pick<DatosAdjunto, "play" | "medio" | "onda" | "picos">;
};

const NITIDEZ = 2;
const RADIO = 8;
const TINTA = "#1b1b1f";
const GRIS = "#8a8a93";
const BORDE = "#e0e0e6";
const FONDO_SUAVE = "#f4f4f7";
const LETRA = "Assistant, system-ui, sans-serif";

/** Los iconos de Tabler (MIT), los mismos del panel: rutas en una caja de 24. */
const ICONOS = {
  pelicula: [
    "M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12",
    "M8 4l0 16",
    "M16 4l0 16",
    "M4 8l4 0",
    "M4 16l4 0",
    "M4 12l16 0",
    "M16 8l4 0",
    "M16 16l4 0",
  ],
  documento: [
    "M14 3v4a1 1 0 0 0 1 1h4",
    "M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2",
    "M9 9l1 0",
    "M9 13l6 0",
    "M9 17l6 0",
  ],
  word: [
    "M14 3v4a1 1 0 0 0 1 1h4",
    "M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2",
    "M9 12l1.333 5l1.667 -4l1.667 4l1.333 -5",
  ],
  play: ["M7 4v16l13 -8l-13 -8"],
};

export function icono(pincel: CanvasRenderingContext2D, rutas: string[], x: number, y: number, lado: number, color: string, relleno = false) {
  pincel.save();
  pincel.translate(x, y);
  pincel.scale(lado / 24, lado / 24);
  pincel.lineWidth = 1.6;
  pincel.lineCap = "round";
  pincel.lineJoin = "round";
  pincel.strokeStyle = color;
  pincel.fillStyle = color;
  for (const d of rutas) {
    const ruta = new Path2D(d);
    if (relleno) pincel.fill(ruta);
    pincel.stroke(ruta);
  }
  pincel.restore();
}

/** Un texto recortado con «…» si no cabe. */
export function recortado(pincel: CanvasRenderingContext2D, texto: string, ancho: number): string {
  if (pincel.measureText(texto).width <= ancho) return texto;
  let fin = texto.length;
  while (fin > 1 && pincel.measureText(`${texto.slice(0, fin)}…`).width > ancho) fin--;
  return `${texto.slice(0, fin)}…`;
}

export function lienzo(ancho: number, alto: number) {
  const c = document.createElement("canvas");
  c.width = Math.round(ancho * NITIDEZ);
  c.height = Math.round(alto * NITIDEZ);
  const pincel = c.getContext("2d")!;
  pincel.scale(NITIDEZ, NITIDEZ);
  pincel.textBaseline = "middle";
  return { c, pincel };
}

/** El fondo blanco con su borde; lo de dentro queda recortado a las esquinas. */
function tarjeta(pincel: CanvasRenderingContext2D, ancho: number, alto: number) {
  pincel.beginPath();
  pincel.roundRect(0.5, 0.5, ancho - 1, alto - 1, RADIO);
  pincel.fillStyle = "#ffffff";
  pincel.fill();
  pincel.save();
  pincel.clip();
}

function borde(pincel: CanvasRenderingContext2D, ancho: number, alto: number) {
  pincel.restore();
  pincel.beginPath();
  pincel.roundRect(0.5, 0.5, ancho - 1, alto - 1, RADIO);
  pincel.strokeStyle = BORDE;
  pincel.lineWidth = 1;
  pincel.stroke();
}

export function dibujarPlay(pincel: CanvasRenderingContext2D, cx: number, cy: number, r: number, fondo: string, tinta: string) {
  pincel.beginPath();
  pincel.arc(cx, cy, r, 0, Math.PI * 2);
  pincel.fillStyle = fondo;
  pincel.fill();
  const lado = r * 0.95;
  icono(pincel, ICONOS.play, cx - lado / 2 + r * 0.08, cy - lado / 2, lado, tinta, true);
}

/** Mientras se carga la letra de la interfaz, se espera (si no, saldría otra). */
async function letraLista() {
  try {
    await Promise.all([document.fonts.load(`500 12px ${LETRA}`), document.fonts.load(`400 11px ${LETRA}`)]);
  } catch {
    // sin la letra: la del sistema
  }
}

export function aWebP(c: HTMLCanvasElement): string {
  const webp = c.toDataURL("image/webp", 0.9);
  // Si el navegador no sabe WebP, devuelve PNG: vale igual
  return webp.startsWith("data:image/webp") ? webp : c.toDataURL("image/png");
}

// ── Vídeo ────────────────────────────────────────────────────────────────────

const TIRA = 32;

function fichaVideo(lectura: Extract<Lectura, { tipo: "video" }>, nombre: string): Ficha {
  // El fotograma respeta la forma del vídeo: el lado largo, 320
  const proporcion = lectura.ancho / lectura.alto;
  const anchoVideo = Math.round(Math.min(320, Math.max(180, proporcion >= 1 ? 320 : 320 * proporcion)));
  const altoVideo = Math.round(Math.min(360, Math.max(100, proporcion >= 1 ? 320 / proporcion : 320)));
  const ancho = anchoVideo;
  const alto = altoVideo + TIRA;
  const { c, pincel } = lienzo(ancho, alto);
  tarjeta(pincel, ancho, alto);

  pincel.fillStyle = "#3a3a40";
  pincel.fillRect(0, 0, anchoVideo, altoVideo);
  if (lectura.fotograma) {
    // entero, sin recortar (si la forma se ajustó, con bandas oscuras)
    const f = lectura.fotograma;
    const escala = Math.min(anchoVideo / f.width, altoVideo / f.height);
    const w = f.width * escala;
    const h = f.height * escala;
    pincel.fillStyle = "#111114";
    pincel.fillRect(0, 0, anchoVideo, altoVideo);
    pincel.drawImage(f, (anchoVideo - w) / 2, (altoVideo - h) / 2, w, h);
  } else {
    // Sin fotograma: el ▶ en medio y el aviso debajo
    pincel.font = `400 11px ${LETRA}`;
    pincel.fillStyle = "rgba(255,255,255,0.75)";
    pincel.textAlign = "center";
    pincel.fillText("Sin vista previa", anchoVideo / 2, altoVideo / 2 + 36);
    pincel.textAlign = "left";
  }
  const r = 22;
  const cx = anchoVideo / 2;
  const cy = altoVideo / 2;
  dibujarPlay(pincel, cx, cy, r, "#ffffff", TINTA);

  // La tira de abajo: icono, nombre y duración
  const medio = altoVideo + TIRA / 2;
  icono(pincel, ICONOS.pelicula, 10, medio - 7, 14, TINTA);
  const duracion = duracionTexto(lectura.duracion);
  pincel.font = `400 11px ${LETRA}`;
  const anchoDuracion = duracion ? pincel.measureText(duracion).width + 8 : 0;
  pincel.fillStyle = GRIS;
  pincel.textAlign = "right";
  if (duracion) pincel.fillText(duracion, ancho - 10, medio);
  pincel.textAlign = "left";
  pincel.font = `500 12px ${LETRA}`;
  pincel.fillStyle = TINTA;
  pincel.fillText(recortado(pincel, nombre, ancho - 10 - 30 - anchoDuracion), 30, medio);
  borde(pincel, ancho, alto);

  return {
    dataURL: aWebP(c),
    ancho,
    alto,
    zonas: { play: [cx / ancho, cy / alto, r / ancho], medio: [0, 0, 1, altoVideo / alto] },
  };
}

// ── Audio ────────────────────────────────────────────────────────────────────

function fichaAudio(lectura: Extract<Lectura, { tipo: "audio" }>, nombre: string, barras: number): Ficha {
  const ancho = 260;
  const alto = 64;
  const { c, pincel } = lienzo(ancho, alto);
  tarjeta(pincel, ancho, alto);
  const r = 17;
  const cx = 12 + r;
  const cy = alto / 2;
  dibujarPlay(pincel, cx, cy, r, TINTA, "#ffffff");

  const izquierda = 56;
  const derecha = ancho - 12;
  const duracion = duracionTexto(lectura.duracion);
  pincel.font = `400 11px ${LETRA}`;
  const anchoDuracion = duracion ? pincel.measureText(duracion).width + 8 : 0;
  pincel.fillStyle = GRIS;
  pincel.textAlign = "right";
  if (duracion) pincel.fillText(duracion, derecha, 20);
  pincel.textAlign = "left";
  pincel.font = `500 12px ${LETRA}`;
  pincel.fillStyle = TINTA;
  pincel.fillText(recortado(pincel, nombre, derecha - izquierda - anchoDuracion), izquierda, 20);

  // La onda: la de verdad, o barras iguales si no se pudo sacar
  const ondaY = 32;
  const ondaAlto = 22;
  const paso = (derecha - izquierda) / barras;
  pincel.fillStyle = "#a9a9b3";
  for (let i = 0; i < barras; i++) {
    const h = Math.max(2, (lectura.onda?.[i] ?? 0.4) * ondaAlto);
    pincel.beginPath();
    pincel.roundRect(izquierda + i * paso + paso * 0.2, ondaY + (ondaAlto - h) / 2, paso * 0.6, h, 1);
    pincel.fill();
  }
  borde(pincel, ancho, alto);
  return {
    dataURL: aWebP(c),
    ancho,
    alto,
    zonas: {
      play: [cx / ancho, cy / alto, r / ancho],
      onda: [izquierda / ancho, ondaY / alto, (derecha - izquierda) / ancho, ondaAlto / alto],
      ...(lectura.onda ? { picos: lectura.onda.map((a) => Math.round(a * 100) / 100) } : {}),
    },
  };
}

// ── Documento ────────────────────────────────────────────────────────────────

const SUBTITULO: Record<string, string> = { docx: "Documento de Word", txt: "Texto", md: "Markdown" };

function fichaDocumento(lectura: Extract<Lectura, { tipo: "documento" }>, nombre: string, ext: string): Ficha {
  const ancho = 200;
  const margen = 10;
  // La portada entera, con su forma (vertical u horizontal), en 180 × 230 como mucho
  let portadaAncho = 180;
  let portadaAlto = 120;
  if (lectura.portada) {
    const escala = Math.min(180 / lectura.portada.width, 230 / lectura.portada.height);
    portadaAncho = Math.round(lectura.portada.width * escala);
    portadaAlto = Math.round(lectura.portada.height * escala);
  }
  const zonaAlto = portadaAlto + margen * 2;
  const alto = zonaAlto + 46;
  const { c, pincel } = lienzo(ancho, alto);
  tarjeta(pincel, ancho, alto);

  pincel.fillStyle = FONDO_SUAVE;
  pincel.fillRect(0, 0, ancho, zonaAlto);
  const px = (ancho - portadaAncho) / 2;
  if (lectura.portada) {
    pincel.drawImage(lectura.portada, px, margen, portadaAncho, portadaAlto);
    pincel.strokeStyle = BORDE;
    pincel.lineWidth = 1;
    pincel.strokeRect(px + 0.5, margen + 0.5, portadaAncho - 1, portadaAlto - 1);
  } else {
    icono(pincel, ext === "docx" ? ICONOS.word : ICONOS.documento, ancho / 2 - 24, zonaAlto / 2 - 24, 48, GRIS);
  }

  icono(pincel, ext === "docx" ? ICONOS.word : ICONOS.documento, margen, zonaAlto + 8, 14, TINTA);
  pincel.font = `500 12px ${LETRA}`;
  pincel.fillStyle = TINTA;
  pincel.fillText(recortado(pincel, nombre, ancho - margen - 30), 30, zonaAlto + 15);
  pincel.font = `400 11px ${LETRA}`;
  pincel.fillStyle = GRIS;
  const subtitulo = lectura.paginas ? paginasTexto(lectura.paginas) : (SUBTITULO[ext] ?? "PDF");
  pincel.fillText(subtitulo, 30, zonaAlto + 32);
  borde(pincel, ancho, alto);
  return { dataURL: aWebP(c), ancho, alto, zonas: {} };
}

export async function dibujarFicha(lectura: Lectura, nombre: string, ext: string, barras: number): Promise<Ficha> {
  await letraLista();
  if (lectura.tipo === "video") return fichaVideo(lectura, nombre);
  if (lectura.tipo === "audio") return fichaAudio(lectura, nombre, barras);
  return fichaDocumento(lectura, nombre, ext);
}
