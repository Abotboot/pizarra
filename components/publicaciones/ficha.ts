import type { DatosPublicacion, Publicacion, Red } from "@/lib/publicaciones";
import { aWebP, icono, lienzo, recortado } from "../adjuntar/ficha";

/**
 * La FICHA de una publicación (Plan 11), dibujada con Canvas: la IMAGEN que
 * Excalidraw pone en la pizarra (y guarda, exporta y enseña en la miniatura).
 * Opción B de la maqueta, «como en su red»: YouTube y TikTok, solo el vídeo;
 * Instagram y X, como su tarjeta. Así, al darle al play, el reproductor oficial
 * aparece encima con el mismo aspecto.
 *
 * - El tamaño es el del reproductor SIN zoom (`base`): el de Instagram MEDIDO
 *   el 2026-09-28 (a 340 de ancho mide 1,25 × 340 + 189 con una foto vertical,
 *   614; a 360, 639). El de X depende del texto: se calcula, y el reproductor
 *   ajusta su alto al abrirse (CapaPublicaciones).
 * - Doble resolución y WebP, como las fichas de «Adjuntar».
 * - El ▶ (`play`), en proporciones: donde se hace clic para reproducir.
 */

export type FichaPublicacion = {
  dataURL: string;
  /** Tamaño en la pizarra: el mismo con cualquier zoom, el que tiene al 100 %. */
  ancho: number;
  alto: number;
  datos: DatosPublicacion;
};

const SISTEMA = '-apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const TINTA = "#0f1419";
const GRIS = "#737373";
const RAYA = "#efefef";

/** Los iconos de Tabler (MIT), en una caja de 24: los logos y los de las tarjetas. */
const LOGO: Record<Red, string[]> = {
  instagram: [
    "M4 8a4 4 0 0 1 4 -4h8a4 4 0 0 1 4 4v8a4 4 0 0 1 -4 4h-8a4 4 0 0 1 -4 -4l0 -8",
    "M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0",
    "M16.5 7.5v.01",
  ],
  tiktok: [
    "M21 7.917v4.034a9.948 9.948 0 0 1 -5 -1.951v4.5a6.5 6.5 0 1 1 -8 -6.326v4.326a2.5 2.5 0 1 0 4 2v-11.5h4.083a6.005 6.005 0 0 0 4.917 4.917",
  ],
  youtube: ["M2 8a4 4 0 0 1 4 -4h12a4 4 0 0 1 4 4v8a4 4 0 0 1 -4 4h-12a4 4 0 0 1 -4 -4v-8", "M10 9l5 3l-5 3l0 -6"],
  x: ["M4 4l11.733 16h4.267l-11.733 -16l-4.267 0", "M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772"],
  loom: [
    "M17.464 6.518a6 6 0 1 0 -3.023 7.965",
    "M17.482 17.464a6 6 0 1 0 -7.965 -3.023",
    "M6.54 17.482a6 6 0 1 0 3.024 -7.965",
    "M6.518 6.54a6 6 0 1 0 7.965 3.024",
  ],
};
const CORAZON = ["M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572"];
const BOCADILLO = [
  "M3 20l1.3 -3.9c-2.324 -3.437 -1.426 -7.872 2.1 -10.374c3.526 -2.501 8.59 -2.296 11.845 .48c3.255 2.777 3.695 7.266 1.029 10.501c-2.666 3.235 -7.615 4.215 -11.574 2.293l-4.7 1",
];
const AVION = ["M10 14l11 -11", "M21 3l-6.5 18a.55 .55 0 0 1 -1 0l-3.5 -7l-7 -3.5a.55 .55 0 0 1 0 -1l18 -6.5"];
const MARCADOR = ["M18 7v14l-6 -4l-6 4v-14a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4"];
const FLECHA = ["M9 6l6 6l-6 6"];
const TRIANGULO = ["M7 4v16l13 -8l-13 -8"];

const cifra = (n: number) => n.toLocaleString("es-ES");
/** «4:43 a. m. · 2 abr. 2026», como la pone X. */
function fechaX(iso: string) {
  const f = new Date(iso);
  const hora = new Intl.DateTimeFormat("es-ES", { hour: "numeric", minute: "2-digit", hour12: true }).format(f);
  const dia = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric" }).format(f);
  return `${hora} · ${dia}`;
}
const corta = (n: number) => new Intl.NumberFormat("es-ES", { notation: "compact", maximumFractionDigits: 1 }).format(n);
const limitar = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function cargar(dataURL: string | null): Promise<HTMLImageElement | null> {
  if (!dataURL) return Promise.resolve(null);
  return new Promise((resolver) => {
    const img = new Image();
    img.onload = () => resolver(img);
    img.onerror = () => resolver(null);
    img.src = dataURL;
  });
}

/** Una imagen que llena su caja: recortada (`cubrir`) o entera con bandas (`caber`). */
function pintarImagen(p: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, modo: "cubrir" | "caber") {
  const escala = modo === "cubrir" ? Math.max(w / img.width, h / img.height) : Math.min(w / img.width, h / img.height);
  const iw = img.width * escala;
  const ih = img.height * escala;
  p.save();
  p.beginPath();
  p.rect(x, y, w, h);
  p.clip();
  p.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  p.restore();
}

function avatar(p: CanvasRenderingContext2D, img: HTMLImageElement | null, cx: number, cy: number, r: number, letra: string) {
  p.save();
  p.beginPath();
  p.arc(cx, cy, r, 0, Math.PI * 2);
  p.clip();
  if (img) pintarImagen(p, img, cx - r, cy - r, r * 2, r * 2, "cubrir");
  else {
    p.fillStyle = "#e4e6eb";
    p.fillRect(cx - r, cy - r, r * 2, r * 2);
    p.fillStyle = "#65676b";
    p.font = `600 ${Math.round(r)}px ${SISTEMA}`;
    p.textAlign = "center";
    p.fillText((letra || "?").slice(0, 1).toUpperCase(), cx, cy + 1);
    p.textAlign = "left";
  }
  p.restore();
}

/** Los puntitos de un carrusel (el primero, marcado) y su flecha a la derecha. */
function carrusel(p: CanvasRenderingContext2D, piezas: number, x: number, y: number, w: number, h: number, azul: string) {
  const n = Math.min(piezas, 10);
  const paso = 7;
  const inicio = x + w / 2 - ((n - 1) * paso) / 2;
  for (let i = 0; i < n; i++) {
    p.beginPath();
    p.arc(inicio + i * paso, y + h - 12, 2.4, 0, Math.PI * 2);
    p.fillStyle = i === 0 ? azul : "rgba(255,255,255,0.7)";
    p.fill();
  }
  p.beginPath();
  p.arc(x + w - 22, y + h / 2, 12, 0, Math.PI * 2);
  p.fillStyle = "rgba(255,255,255,0.85)";
  p.fill();
  icono(p, FLECHA, x + w - 30, y + h / 2 - 8, 16, "#262626");
}

/** Un texto partido en líneas (como mucho `maximo`, la última con «…»). */
function lineas(p: CanvasRenderingContext2D, texto: string, ancho: number, maximo: number): string[] {
  const salida: string[] = [];
  for (const parrafo of texto.split(/\n+/)) {
    let actual = "";
    for (const palabra of parrafo.split(/\s+/).filter(Boolean)) {
      const prueba = actual ? `${actual} ${palabra}` : palabra;
      if (p.measureText(prueba).width <= ancho || !actual) actual = prueba;
      else {
        salida.push(actual);
        actual = palabra;
      }
    }
    if (actual) salida.push(actual);
  }
  if (salida.length > maximo) {
    const cortadas = salida.slice(0, maximo);
    cortadas[maximo - 1] = recortado(p, `${cortadas[maximo - 1]} …`, ancho);
    return cortadas;
  }
  return salida;
}

// ── YouTube, TikTok y Loom: solo el vídeo ───────────────────────────────────

function video(pub: Publicacion, portada: HTMLImageElement | null) {
  const proporcion = pub.ancho && pub.alto ? pub.alto / pub.ancho : pub.red === "tiktok" ? 16 / 9 : 9 / 16;
  // TikTok: su reproductor es siempre vertical (9:16)
  const vertical = pub.red === "tiktok" || proporcion > 1;
  const ancho = vertical ? 200 : 320;
  const alto = pub.red === "tiktok" ? 356 : Math.round(vertical ? 200 * Math.min(proporcion, 16 / 9) : 320 * Math.max(proporcion, 9 / 16));
  const { c, pincel: p } = lienzo(ancho, alto);
  p.beginPath();
  p.roundRect(0, 0, ancho, alto, 10);
  p.save();
  p.clip();
  p.fillStyle = "#111114";
  p.fillRect(0, 0, ancho, alto);
  if (portada) pintarImagen(p, portada, 0, 0, ancho, alto, pub.red === "tiktok" ? "cubrir" : "caber");
  // Arriba, como su reproductor: quién (y en YouTube, el título)
  p.fillStyle = "rgba(0,0,0,0.45)";
  p.fillRect(0, 0, ancho, 34);
  icono(p, LOGO[pub.red], 9, 8, 18, "#ffffff");
  p.font = `500 12px ${SISTEMA}`;
  p.fillStyle = "#ffffff";
  const arriba =
    pub.red === "youtube"
      ? pub.texto || pub.nombre || "YouTube"
      : pub.red === "loom"
        ? pub.texto || "Loom"
        : pub.usuario
          ? `@${pub.usuario}`
          : "TikTok";
  p.fillText(recortado(p, arriba, ancho - 42), 34, 17);
  if (pub.red === "tiktok" && pub.tipo === "carrusel" && pub.piezas > 1) carrusel(p, pub.piezas, 0, 0, ancho, alto, "#ffffff");
  p.restore();
  // El ▶: en YouTube su botón (rectángulo redondeado), en TikTok un círculo
  const cx = ancho / 2;
  const cy = alto / 2;
  if (pub.red === "youtube") {
    p.beginPath();
    p.roundRect(cx - 34, cy - 24, 68, 48, 14);
    p.fillStyle = "rgba(33,33,33,0.85)";
    p.fill();
    icono(p, TRIANGULO, cx - 10, cy - 11, 22, "#ffffff", true);
  } else {
    p.beginPath();
    p.arc(cx, cy, 26, 0, Math.PI * 2);
    p.fillStyle = "rgba(0,0,0,0.45)";
    p.fill();
    icono(p, TRIANGULO, cx - 11, cy - 12, 24, "#ffffff", true);
  }
  return { c, ancho, alto, play: [cx / ancho, cy / alto, 34 / ancho] as [number, number, number] };
}

// ── Instagram: su tarjeta ───────────────────────────────────────────────────

const IG_ANCHO = 340;
const IG_CABEZA = 54;
/** Lo que su reproductor pone además de la foto (medido: 614 − 1,25 × 340). */
const IG_EXTRA = 189;
const IG_AZUL = "#0095f6";

function instagram(pub: Publicacion, portada: HTMLImageElement | null, cara: HTMLImageElement | null) {
  const ancho = IG_ANCHO;
  const proporcion = pub.ancho && pub.alto ? pub.alto / pub.ancho : 1.25;
  const altoFoto = Math.round(ancho * limitar(proporcion, 1 / 1.91, 1.25));
  const alto = altoFoto + IG_EXTRA;
  const { c, pincel: p } = lienzo(ancho, alto);
  p.beginPath();
  p.roundRect(0.5, 0.5, ancho - 1, alto - 1, 4);
  p.fillStyle = "#ffffff";
  p.fill();
  p.save();
  p.clip();
  // Cabeza: foto de perfil, usuario y «Ver perfil»
  avatar(p, cara, 12 + 16, IG_CABEZA / 2, 16, pub.usuario);
  p.font = `600 14px ${SISTEMA}`;
  p.fillStyle = "#262626";
  p.fillText(recortado(p, pub.usuario || "Instagram", ancho - 54 - 100), 54, IG_CABEZA / 2);
  p.beginPath();
  p.roundRect(ancho - 12 - 78, IG_CABEZA / 2 - 15, 78, 30, 8);
  p.fillStyle = "#4a5df9";
  p.fill();
  p.font = `600 13px ${SISTEMA}`;
  p.fillStyle = "#ffffff";
  p.textAlign = "center";
  p.fillText("Ver perfil", ancho - 12 - 39, IG_CABEZA / 2);
  p.textAlign = "left";
  // La foto (el vídeo, entero con bandas negras, como su reproductor)
  const y0 = IG_CABEZA;
  p.fillStyle = pub.tipo === "video" ? "#000000" : "#fafafa";
  p.fillRect(0, y0, ancho, altoFoto);
  if (portada) pintarImagen(p, portada, 0, y0, ancho, altoFoto, pub.tipo === "video" ? "caber" : "cubrir");
  else {
    icono(p, LOGO.instagram, ancho / 2 - 24, y0 + altoFoto / 2 - 44, 48, "#c7c7c7");
    p.font = `400 13px ${SISTEMA}`;
    p.fillStyle = GRIS;
    p.textAlign = "center";
    p.fillText("Publicación de Instagram", ancho / 2, y0 + altoFoto / 2 + 22);
    p.textAlign = "left";
  }
  if (pub.tipo === "carrusel" && pub.piezas > 1) carrusel(p, pub.piezas, 0, y0, ancho, altoFoto, IG_AZUL);
  const cx = ancho / 2;
  const cy = y0 + altoFoto / 2;
  if (pub.tipo === "video") {
    p.shadowColor = "rgba(0,0,0,0.35)";
    p.shadowBlur = 8;
    icono(p, TRIANGULO, cx - 26, cy - 28, 56, "#ffffff", true);
    p.shadowBlur = 0;
    p.shadowColor = "transparent";
  }
  // El pie: «Ver más en Instagram», los iconos, los «me gusta» y comentar
  let y = y0 + altoFoto;
  p.font = `600 14px ${SISTEMA}`;
  p.fillStyle = "#00376b";
  p.fillText("Ver más en Instagram", 12, y + 20);
  y += 40;
  p.fillStyle = RAYA;
  p.fillRect(12, y, ancho - 24, 1);
  y += 6;
  for (const [i, rutas] of [CORAZON, BOCADILLO, AVION].entries()) icono(p, rutas, 12 + i * 34, y + 4, 24, "#262626");
  icono(p, MARCADOR, ancho - 12 - 24, y + 4, 24, "#262626");
  y += 34;
  p.font = `600 14px ${SISTEMA}`;
  p.fillStyle = "#262626";
  if (pub.meGusta !== null) p.fillText(`${cifra(pub.meGusta)} Me gusta`, 12, y + 10);
  y += 26;
  p.fillStyle = RAYA;
  p.fillRect(0, y, ancho, 1);
  p.font = `400 14px ${SISTEMA}`;
  p.fillStyle = GRIS;
  p.fillText("Añade un comentario...", 12, y + (alto - y) / 2);
  icono(p, LOGO.instagram, ancho - 12 - 22, y + (alto - y) / 2 - 11, 22, "#262626");
  p.restore();
  p.beginPath();
  p.roundRect(0.5, 0.5, ancho - 1, alto - 1, 4);
  p.strokeStyle = "#dbdbdb";
  p.lineWidth = 1;
  p.stroke();
  const r = pub.tipo === "video" ? 40 / ancho : 0.42;
  return { c, ancho, alto, play: [cx / ancho, cy / alto, r] as [number, number, number] };
}

// ── X: su tarjeta ───────────────────────────────────────────────────────────

const X_ANCHO = 340;
const X_MARGEN = 16;

function x(pub: Publicacion, portada: HTMLImageElement | null, cara: HTMLImageElement | null) {
  const ancho = X_ANCHO;
  const dentro = ancho - X_MARGEN * 2;
  // Primero se mide (el texto decide el alto) y luego se dibuja
  const medir = lienzo(1, 1).pincel;
  medir.font = `400 15px ${SISTEMA}`;
  const texto = lineas(medir, pub.texto, dentro, 10);
  const proporcion = pub.ancho && pub.alto ? pub.alto / pub.ancho : 9 / 16;
  const altoFoto = portada || pub.tipo === "video" ? Math.round(dentro * limitar(proporcion, 9 / 16, 1.25)) : 0;
  const cabeza = 64;
  const altoTexto = texto.length * 20;
  // El pie, como el de su reproductor (medido con el tuit de vídeo de @NASA:
  // su reproductor mide 490; sin la fecha ni el botón de las respuestas, la
  // tarjeta se quedaba en 461)
  const respuestas = pub.comentarios ? 8 + 32 : 0;
  const alto = cabeza + altoTexto + (altoFoto ? 12 + altoFoto : 0) + 12 + 20 + 12 + 34 + respuestas + 3;
  const { c, pincel: p } = lienzo(ancho, alto);
  p.beginPath();
  p.roundRect(0.5, 0.5, ancho - 1, alto - 1, 12);
  p.fillStyle = "#ffffff";
  p.fill();
  p.save();
  p.clip();
  // Cabeza: foto, nombre, @usuario y el logo
  avatar(p, cara, X_MARGEN + 20, X_MARGEN + 20, 20, pub.nombre || pub.usuario);
  p.font = `700 15px ${SISTEMA}`;
  p.fillStyle = TINTA;
  p.fillText(recortado(p, pub.nombre || pub.usuario || "X", dentro - 80), X_MARGEN + 50, X_MARGEN + 11);
  p.font = `400 14px ${SISTEMA}`;
  p.fillStyle = "#536471";
  p.fillText(recortado(p, pub.usuario ? `@${pub.usuario}` : "", dentro - 80), X_MARGEN + 50, X_MARGEN + 30);
  icono(p, LOGO.x, ancho - X_MARGEN - 20, X_MARGEN, 20, TINTA);
  // El texto
  let y = cabeza + 10;
  p.font = `400 15px ${SISTEMA}`;
  p.fillStyle = TINTA;
  for (const linea of texto) {
    p.fillText(linea, X_MARGEN, y);
    y += 20;
  }
  y -= 10;
  // La foto o el vídeo
  let cx = ancho / 2;
  let cy = alto / 2;
  let r = 0.45;
  if (altoFoto) {
    y += 12;
    p.save();
    p.beginPath();
    p.roundRect(X_MARGEN, y, dentro, altoFoto, 16);
    p.clip();
    p.fillStyle = "#000000";
    p.fillRect(X_MARGEN, y, dentro, altoFoto);
    if (portada) pintarImagen(p, portada, X_MARGEN, y, dentro, altoFoto, "cubrir");
    if (pub.tipo === "carrusel" && pub.piezas > 1) carrusel(p, pub.piezas, X_MARGEN, y, dentro, altoFoto, "#1d9bf0");
    p.restore();
    cx = ancho / 2;
    cy = y + altoFoto / 2;
    r = 0.4;
    if (pub.tipo === "video") {
      p.beginPath();
      p.arc(cx, cy, 26, 0, Math.PI * 2);
      p.fillStyle = "#1d9bf0";
      p.fill();
      p.strokeStyle = "#ffffff";
      p.lineWidth = 3;
      p.stroke();
      icono(p, TRIANGULO, cx - 10, cy - 11, 22, "#ffffff", true);
      r = 32 / ancho;
    }
    y += altoFoto;
  }
  // Pie, como su reproductor: la fecha, los «me gusta» y «Responder», y el
  // botón de las respuestas
  y += 12;
  p.font = `400 14px ${SISTEMA}`;
  p.fillStyle = "#536471";
  p.fillText(pub.fecha ? fechaX(pub.fecha) : "Ver en X", X_MARGEN, y + 10);
  y += 20 + 12;
  p.fillStyle = "#eff3f4";
  p.fillRect(X_MARGEN, y - 6, dentro, 1);
  p.font = `600 14px ${SISTEMA}`;
  icono(p, CORAZON, X_MARGEN, y + 7, 20, "#f91880");
  p.fillStyle = "#536471";
  const gustos = pub.meGusta === null ? "" : corta(pub.meGusta);
  p.fillText(gustos, X_MARGEN + 26, y + 17);
  const tras = X_MARGEN + 26 + p.measureText(gustos).width + 22;
  icono(p, BOCADILLO, tras, y + 7, 20, "#1d9bf0");
  p.fillText("Responder", tras + 26, y + 17);
  y += 34;
  if (pub.comentarios) {
    y += 8;
    p.beginPath();
    p.roundRect(X_MARGEN, y, dentro, 32, 16);
    p.strokeStyle = "#cfd9de";
    p.lineWidth = 1;
    p.stroke();
    p.font = `700 14px ${SISTEMA}`;
    p.fillStyle = "#1d9bf0";
    p.textAlign = "center";
    p.fillText(`Leer ${corta(pub.comentarios)} respuestas`, ancho / 2, y + 16);
    p.textAlign = "left";
  }
  p.restore();
  p.beginPath();
  p.roundRect(0.5, 0.5, ancho - 1, alto - 1, 12);
  p.strokeStyle = "#cfd9de";
  p.lineWidth = 1;
  p.stroke();
  return { c, ancho, alto, play: [cx / ancho, cy / alto, r] as [number, number, number] };
}

/** Dibuja la ficha de una publicación (con su portada y su foto de perfil ya descargadas). */
export async function dibujarPublicacion(pub: Publicacion): Promise<FichaPublicacion> {
  const [portada, cara] = await Promise.all([cargar(pub.portada), cargar(pub.avatar)]);
  const hecha =
    pub.red === "instagram" ? instagram(pub, portada, cara) : pub.red === "x" ? x(pub, portada, cara) : video(pub, portada);
  return {
    dataURL: aWebP(hecha.c),
    ancho: hecha.ancho,
    alto: hecha.alto,
    datos: {
      v: 1,
      red: pub.red,
      id: pub.id,
      tipo: pub.tipo,
      ...(pub.usuario ? { usuario: pub.usuario } : {}),
      ...(pub.red === "instagram" && pub.ruta ? { ruta: pub.ruta } : {}),
      base: [hecha.ancho, hecha.alto],
      play: hecha.play.map((n) => Math.round(limitar(n, 0, 1) * 10000) / 10000) as [number, number, number],
    },
  };
}
