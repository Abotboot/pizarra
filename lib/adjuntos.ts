/**
 * Los ADJUNTOS de la Pizarra (vídeos, audios y documentos; las imágenes van
 * por Excalidraw, como siempre): qué se admite, cuánto puede pesar, cómo se
 * llama cada archivo en el almacén y qué lleva dentro cada ficha.
 *
 * Lo usan el navegador (components/adjuntar/) y el servidor (las rutas de
 * app/api/pizarras/[id]/adjuntos). PURO y SIN imports a propósito: así se
 * prueba con node sin compilar (`npm run probar:adjuntos`), como
 * components/formasPerfectas/reconocer.ts.
 *
 * El TIPO de cada archivo lo decide su EXTENSIÓN, nunca lo que diga el
 * navegador: Windows dice `audio/x-m4a` de un .m4a y nada de un .md. El
 * servidor guarda y sirve siempre el tipo de esta lista (y la migración 0002
 * solo admite estos en el espacio `wb-archivos`).
 */

export type TipoAdjunto = "video" | "audio" | "documento";

type Formato = { tipo: TipoAdjunto; mime: string; nombre: string };

/**
 * Solo lo que Chrome sabe reproducir o enseñar. Fuera AVI y MPEG: Chrome no
 * los reproduce (AI Studio los acepta y tampoco).
 */
export const FORMATOS: Readonly<Record<string, Formato>> = {
  mp4: { tipo: "video", mime: "video/mp4", nombre: "MP4" },
  mov: { tipo: "video", mime: "video/quicktime", nombre: "MOV" },
  webm: { tipo: "video", mime: "video/webm", nombre: "WebM" },
  mp3: { tipo: "audio", mime: "audio/mpeg", nombre: "MP3" },
  wav: { tipo: "audio", mime: "audio/wav", nombre: "WAV" },
  m4a: { tipo: "audio", mime: "audio/mp4", nombre: "M4A" },
  aac: { tipo: "audio", mime: "audio/aac", nombre: "AAC" },
  ogg: { tipo: "audio", mime: "audio/ogg", nombre: "OGG" },
  flac: { tipo: "audio", mime: "audio/flac", nombre: "FLAC" },
  pdf: { tipo: "documento", mime: "application/pdf", nombre: "PDF" },
  docx: {
    tipo: "documento",
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    nombre: "Word",
  },
  txt: { tipo: "documento", mime: "text/plain", nombre: "TXT" },
  md: { tipo: "documento", mime: "text/markdown", nombre: "MD" },
};

/**
 * 500 MB por archivo: como el espacio `uploads` de AI Studio, y el tope de
 * Supabase para todo el proyecto (mirado en su panel el 2026-09-27).
 */
export const LIMITE_BYTES = 500 * 1024 * 1024;

/** Los trozos de la subida: Supabase los pide de 6 MB exactos (menos el último). */
export const TROZO_BYTES = 6 * 1024 * 1024;

/** Más largo que esto, la onda de un audio gastaría demasiada memoria: barras iguales. */
export const ONDA_MAX_SEGUNDOS = 20 * 60;

/** Un PDF más grande que esto no se abre para sacar la portada: icono. */
export const PORTADA_MAX_BYTES = 100 * 1024 * 1024;

/** La extensión, en minúsculas, o "" si no tiene. */
export function extension(nombre: string): string {
  const punto = nombre.lastIndexOf(".");
  if (punto <= 0 || punto === nombre.length - 1) return "";
  return nombre.slice(punto + 1).toLowerCase();
}

/** Qué es un archivo, por su extensión, o `null` si no se admite. */
export function formatoDe(nombre: string): (Formato & { ext: string }) | null {
  const ext = extension(nombre);
  const f = Object.prototype.hasOwnProperty.call(FORMATOS, ext) ? FORMATOS[ext] : null;
  return f ? { ...f, ext } : null;
}

/** Para el `accept` del `<input type=file>` de cada fila del panel. */
export function aceptarPara(tipo: TipoAdjunto): string {
  return Object.entries(FORMATOS)
    .filter(([, f]) => f.tipo === tipo)
    .flatMap(([ext, f]) => [`.${ext}`, f.mime])
    .join(",");
}

/** «MP4, MOV, WebM»: los formatos de un tipo, para el panel. */
export function formatosDe(tipo: TipoAdjunto): string {
  return Object.values(FORMATOS)
    .filter((f) => f.tipo === tipo)
    .map((f) => f.nombre)
    .join(", ");
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const ARCHIVO = new RegExp(`^adjunto-${UUID}\\.(${Object.keys(FORMATOS).join("|")})$`);
const PIZARRA = new RegExp(`^${UUID}$`);

/**
 * El nombre del archivo en el almacén: `adjunto-<uuid>.<ext>`, suelto dentro
 * de la carpeta de la pizarra. PLANO a propósito: «Eliminar para siempre»
 * solo recorre el primer nivel de `<pizarra>/` (lib/pizarras.ts).
 */
export function nombreArchivo(uuid: string, ext: string): string {
  return `adjunto-${uuid.toLowerCase()}.${ext}`;
}

export function esArchivoAdjunto(archivo: string): boolean {
  return ARCHIVO.test(archivo);
}

export function esIdPizarraAdjunto(id: string): boolean {
  return PIZARRA.test(id);
}

/** «0:32», «12:05», «1:02:09». Sin duración conocida, "". */
export function duracionTexto(segundos: number | null | undefined): string {
  if (segundos == null || !Number.isFinite(segundos) || segundos < 0) return "";
  const total = Math.round(segundos);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const dos = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${dos(m)}:${dos(s)}` : `${m}:${dos(s)}`;
}

/** «1 página», «12 páginas». */
export function paginasTexto(paginas: number): string {
  return paginas === 1 ? "1 página" : `${paginas} páginas`;
}

/**
 * Lo que lleva cada FICHA en `customData.pizarraAdjunto`. Las zonas van en
 * PROPORCIONES de la ficha (0 a 1), para encontrarlas con la ficha estirada o
 * girada:
 * - `play`: el círculo del ▶ (centro x, centro y, radio en proporción del ANCHO).
 * - `medio`: el fotograma de un vídeo, donde se reproduce (x, y, ancho, alto).
 * - `onda`: la onda de un audio, donde se salta con un clic (x, y, ancho, alto).
 * - `picos`: las alturas de sus barras (0 a 1), para pintar encima lo que ya
 *   ha sonado mientras se reproduce.
 */
export type DatosAdjunto = {
  v: 1;
  tipo: TipoAdjunto;
  /** La pizarra donde se SUBIÓ (una copia pegada en otra sigue apuntando ahí). */
  pizarra: string;
  archivo: string;
  nombre: string;
  bytes: number;
  duracion?: number;
  paginas?: number;
  play?: [number, number, number];
  medio?: [number, number, number, number];
  onda?: [number, number, number, number];
  picos?: number[];
};

const entre01 = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1;
const zona = (z: unknown, largo: number) => Array.isArray(z) && z.length === largo && z.every(entre01);

/**
 * El `customData.pizarraAdjunto` de un elemento, comprobado (viene del
 * documento guardado: puede traer cualquier cosa), o `null` si no es una ficha.
 */
export function datosAdjunto(customData: unknown): DatosAdjunto | null {
  if (!customData || typeof customData !== "object") return null;
  const d = (customData as Record<string, unknown>).pizarraAdjunto as Record<string, unknown> | undefined;
  if (!d || typeof d !== "object" || d.v !== 1) return null;
  if (d.tipo !== "video" && d.tipo !== "audio" && d.tipo !== "documento") return null;
  if (typeof d.pizarra !== "string" || !esIdPizarraAdjunto(d.pizarra)) return null;
  if (typeof d.archivo !== "string" || !esArchivoAdjunto(d.archivo)) return null;
  if (typeof d.nombre !== "string" || typeof d.bytes !== "number") return null;
  if (d.play !== undefined && !zona(d.play, 3)) return null;
  if (d.medio !== undefined && !zona(d.medio, 4)) return null;
  if (d.onda !== undefined && !zona(d.onda, 4)) return null;
  if (d.picos !== undefined && !(Array.isArray(d.picos) && d.picos.length <= 64 && d.picos.every(entre01))) return null;
  return d as unknown as DatosAdjunto;
}

/** Dónde se lee un adjunto desde el navegador (siempre a través del servidor de la Pizarra). */
export function direccionAdjunto(d: Pick<DatosAdjunto, "pizarra" | "archivo">): string {
  return `/api/pizarras/${d.pizarra}/adjuntos/${d.archivo}`;
}
