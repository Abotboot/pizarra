/**
 * Las PUBLICACIONES de las redes sociales (Plan 11, 2026-09-28): pegar el enlace
 * de un vídeo, un reel, un carrusel o un tuit de Instagram, TikTok, X o YouTube
 * (y, desde el 2026-10-01, un vídeo de Loom) y verlo en la pizarra como una FICHA que se reproduce con el reproductor
 * oficial de su red.
 *
 * Lo usan el navegador (components/publicaciones/) y el servidor
 * (lib/redes.ts y su ruta). PURO y SIN imports a propósito: se prueba con node
 * sin compilar (`npm run probar:publicaciones`), como lib/adjuntos.ts.
 *
 * - `reconocerEnlace`: de qué red es un enlace y qué publicación es (o por qué
 *   no vale). Las formas de enlace vienen de AI Studio (lib/media/enlace-post.ts
 *   y youtube-thumb.ts), COPIADAS: la Pizarra no depende de AI Studio.
 * - `datosPublicacion`: lo que lleva cada ficha (`customData.pizarraPublicacion`),
 *   comprobado a rajatabla, como `datosAdjunto`.
 * - `reproductorDe`: la dirección del reproductor oficial se construye SOLO con
 *   la red y el id (nunca con una dirección guardada): un documento manipulado
 *   no puede meter en la pizarra un reproductor de otra web.
 * - Lo que el servidor necesita y se puede probar sin red: el `token` de X, qué
 *   dominios de imágenes se aceptan para la portada, leer la página de inserción
 *   de Instagram y medir una imagen por sus bytes.
 */

export type Red = "instagram" | "tiktok" | "youtube" | "x" | "loom";
export const REDES: readonly Red[] = ["instagram", "tiktok", "x", "youtube", "loom"];

export const NOMBRE_RED: Readonly<Record<Red, string>> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  x: "X",
  loom: "Loom",
};

/** Qué es, por lo que se ve en el enlace (el servidor lo afina al leerla). */
export type TipoPublicacion = "video" | "foto" | "carrusel" | "tuit" | "short" | "publicacion";

// ── Reconocer un enlace ─────────────────────────────────────────────────────

export type MotivoEnlace = "vacio" | "no-enlace" | "otra-red" | "perfil";

export type Reconocido =
  | { ok: true; red: Red; id: string; tipo: TipoPublicacion; usuario: string; enlace: string }
  /** Un enlace corto de TikTok (el de «Compartir» del móvil): lo sigue el servidor. */
  | { ok: true; red: "tiktok"; corto: true; enlace: string }
  | { ok: false; motivo: MotivoEnlace };

const ID = {
  instagram: /^[A-Za-z0-9_-]{5,40}$/,
  tiktok: /^\d{8,25}$/,
  youtube: /^[A-Za-z0-9_-]{11}$/,
  x: /^\d{1,25}$/,
  // Loom: 32 cifras hexadecimales (el final de `loom.com/share/…`)
  loom: /^[0-9a-f]{32}$/,
} as const;

const USUARIO = /^[A-Za-z0-9_.]{1,40}$/;

export const esIdPublicacion = (red: Red, id: string) => ID[red].test(id);

/** Las redes que AÚN no (Facebook, LinkedIn, Pinterest, Threads…): «todavía no». */
const OTRAS = /(^|\.)(facebook\.com|fb\.watch|linkedin\.com|pinterest\.[a-z.]+|pin\.it|threads\.(net|com)|reddit\.com|snapchat\.com|vimeo\.com)$/;

function url(texto: string): URL | null {
  const t = texto.trim();
  if (!/^https?:\/\//i.test(t)) {
    // «www.instagram.com/p/…» o «youtu.be/…» sin el https: también
    if (!/^([a-z0-9-]+\.)+[a-z]{2,}\//i.test(t)) return null;
    return url(`https://${t}`);
  }
  try {
    return new URL(t);
  } catch {
    return null;
  }
}

/** ¿Es un enlace corto de TikTok (`vm.`/`vt.tiktok.com/…`, `tiktok.com/t/…`)? */
export function esEnlaceCorto(texto: string): boolean {
  const u = url(texto);
  if (!u) return false;
  const host = u.hostname.replace(/^(www|m)\./, "").toLowerCase();
  const trozos = u.pathname.split("/").filter(Boolean);
  if (host === "vm.tiktok.com" || host === "vt.tiktok.com") return trozos.length > 0;
  return host === "tiktok.com" && trozos[0] === "t" && !!trozos[1];
}

export function reconocerEnlace(texto: string): Reconocido {
  if (!texto.trim()) return { ok: false, motivo: "vacio" };
  // Un solo enlace: con espacios o saltos de línea en medio, no
  if (/\s/.test(texto.trim())) return { ok: false, motivo: "no-enlace" };
  const u = url(texto);
  if (!u || (u.protocol !== "https:" && u.protocol !== "http:")) return { ok: false, motivo: "no-enlace" };
  const host = u.hostname.replace(/^(www|m|mobile)\./, "").toLowerCase();
  const trozos = u.pathname.split("/").filter(Boolean);
  const nada = { ok: false, motivo: "perfil" } as const;

  if (host === "instagram.com") {
    // /p|reel|reels|tv/<código>/, también con el usuario delante
    const i = ["p", "reel", "reels", "tv"].includes(trozos[0]) ? 0 : ["p", "reel", "reels", "tv"].includes(trozos[1]) ? 1 : -1;
    const id = i >= 0 ? trozos[i + 1] : undefined;
    if (!id || !esIdPublicacion("instagram", id)) return nada;
    const ruta = trozos[i];
    const usuario = i === 1 && USUARIO.test(trozos[0]) ? trozos[0] : "";
    const tipo: TipoPublicacion = ruta === "p" ? "publicacion" : "video";
    return { ok: true, red: "instagram", id, tipo, usuario, enlace: `https://www.instagram.com/${ruta === "p" ? "p" : "reel"}/${id}/` };
  }

  if (host === "tiktok.com" || host === "vm.tiktok.com" || host === "vt.tiktok.com") {
    if (esEnlaceCorto(u.href)) return { ok: true, red: "tiktok", corto: true, enlace: `${u.origin}${u.pathname}` };
    // /@<usuario>/video|photo/<id>
    if (trozos[0]?.startsWith("@") && (trozos[1] === "video" || trozos[1] === "photo") && trozos[2]) {
      const id = trozos[2];
      if (!esIdPublicacion("tiktok", id)) return nada;
      const usuario = trozos[0].slice(1);
      const tipo: TipoPublicacion = trozos[1] === "photo" ? "carrusel" : "video";
      return {
        ok: true,
        red: "tiktok",
        id,
        tipo,
        usuario: USUARIO.test(usuario) ? usuario : "",
        enlace: `https://www.tiktok.com/@${USUARIO.test(usuario) ? usuario : ""}/${trozos[1]}/${id}`,
      };
    }
    return nada;
  }

  if (host === "youtu.be" || host === "youtube.com" || host === "music.youtube.com") {
    let id = "";
    let tipo: TipoPublicacion = "video";
    if (host === "youtu.be") id = trozos[0] ?? "";
    else if (trozos[0] === "watch") id = u.searchParams.get("v") ?? "";
    else if (["shorts", "live", "embed"].includes(trozos[0])) {
      id = trozos[1] ?? "";
      if (trozos[0] === "shorts") tipo = "short";
    }
    if (!esIdPublicacion("youtube", id)) return nada;
    return {
      ok: true,
      red: "youtube",
      id,
      tipo,
      usuario: "",
      enlace: tipo === "short" ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`,
    };
  }

  if (host === "x.com" || host === "twitter.com") {
    // /<usuario>/status/<id>
    if (trozos[1] === "status" && trozos[2] && esIdPublicacion("x", trozos[2])) {
      const usuario = USUARIO.test(trozos[0]) && trozos[0] !== "i" ? trozos[0] : "";
      return { ok: true, red: "x", id: trozos[2], tipo: "tuit", usuario, enlace: `https://x.com/${usuario || "i"}/status/${trozos[2]}` };
    }
    return nada;
  }

  if (host === "loom.com") {
    // /share/<id> o /embed/<id> (a veces con el título delante: «mi-video-<id>»)
    const id = ["share", "embed"].includes(trozos[0]) ? /(?:^|-)([0-9a-f]{32})$/.exec(trozos[1] ?? "")?.[1] : undefined;
    if (!id) return nada;
    return { ok: true, red: "loom", id, tipo: "video", usuario: "", enlace: `https://www.loom.com/share/${id}` };
  }

  return { ok: false, motivo: OTRAS.test(host) ? "otra-red" : "no-enlace" };
}

/** Lo que se dice en el panel al reconocer un enlace: «Reel de Instagram». */
export function queEs(red: Red, tipo: TipoPublicacion): string {
  if (red === "x") return "Tuit de X";
  if (red === "loom") return "Vídeo de Loom";
  if (red === "youtube") return tipo === "short" ? "Short de YouTube" : "Vídeo de YouTube";
  if (red === "tiktok") return tipo === "carrusel" ? "Carrusel de TikTok" : tipo === "foto" ? "Foto de TikTok" : "Vídeo de TikTok";
  if (tipo === "video") return "Reel de Instagram";
  if (tipo === "carrusel") return "Carrusel de Instagram";
  if (tipo === "foto") return "Foto de Instagram";
  return "Publicación de Instagram";
}

/** Las frases de lo que no vale (también las que manda el servidor). */
export const MENSAJES: Readonly<Record<string, string>> = {
  vacio: "Pega el enlace de una publicación",
  "no-enlace": "Ese enlace no es de Instagram, TikTok, X, YouTube ni Loom",
  "otra-red": "Todavía no: de momento, Instagram, TikTok, X, YouTube y Loom",
  perfil: "Ese enlace es de un perfil o un canal: pega el de una publicación",
  "no-disponible": "No se puede ver esa publicación: puede que sea privada o que la hayan borrado",
  limite: "Demasiadas seguidas: espera un minuto",
  caido: "La red no responde ahora: prueba en un momento",
  papelera: "Esta pizarra está en la papelera",
  "sin-conexion": "Sin conexión: prueba en un momento",
};

// ── Lo que lleva cada ficha ─────────────────────────────────────────────────

export type TipoFicha = "video" | "foto" | "carrusel" | "tuit";

export type DatosPublicacion = {
  v: 1;
  red: Red;
  id: string;
  tipo: TipoFicha;
  /** Sin @. Vacío si no se sabe. */
  usuario?: string;
  /** Instagram: `p` o `reel`, para el enlace de «Abrir en Instagram». */
  ruta?: "p" | "reel";
  /** El tamaño del reproductor sin zoom (px): se escala con la ficha. */
  base: [number, number];
  /** El ▶: centro y radio, en proporciones de la ficha (el radio, del ancho). */
  play: [number, number, number];
};

const esProporcion = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1;
const lista = (x: unknown, largo: number): x is number[] => Array.isArray(x) && x.length === largo;

export function datosPublicacion(customData: unknown): DatosPublicacion | null {
  const d = (customData as { pizarraPublicacion?: unknown } | null | undefined)?.pizarraPublicacion as
    | Record<string, unknown>
    | undefined;
  if (!d || typeof d !== "object" || d.v !== 1) return null;
  const red = d.red as Red;
  if (!REDES.includes(red)) return null;
  if (typeof d.id !== "string" || !esIdPublicacion(red, d.id)) return null;
  if (!["video", "foto", "carrusel", "tuit"].includes(d.tipo as string)) return null;
  if (d.usuario !== undefined && (typeof d.usuario !== "string" || (d.usuario !== "" && !USUARIO.test(d.usuario)))) {
    return null;
  }
  if (d.ruta !== undefined && d.ruta !== "p" && d.ruta !== "reel") return null;
  if (!lista(d.base, 2) || !d.base.every((n) => Number.isFinite(n) && n >= 80 && n <= 1600)) return null;
  if (!lista(d.play, 3) || !d.play.every(esProporcion)) return null;
  return {
    v: 1,
    red,
    id: d.id,
    tipo: d.tipo as TipoFicha,
    ...(d.usuario ? { usuario: d.usuario as string } : {}),
    ...(d.ruta ? { ruta: d.ruta as "p" | "reel" } : {}),
    base: [d.base[0], d.base[1]],
    play: [d.play[0], d.play[1], d.play[2]],
  };
}

/**
 * El reproductor oficial, hecho SOLO con la red y el id. `origen` (la dirección
 * de la Pizarra): con él, YouTube avisa de lo que hace (`enablejsapi`), para
 * enseñarlo cuando el vídeo ya se ve. `desde` (segundos, 2026-11-10, punto 7):
 * vuelve a abrirse donde iba (solo YouTube lo admite en la dirección; TikTok, con
 * su `seekTo` al estar listo).
 */
export function reproductorDe(d: Pick<DatosPublicacion, "red" | "id">, origen?: string, desde?: number): string {
  const inicio = desde && desde >= 1 ? Math.floor(desde) : 0;
  switch (d.red) {
    case "youtube":
      return `https://www.youtube-nocookie.com/embed/${d.id}?autoplay=1&rel=0&playsinline=1${
        origen ? `&enablejsapi=1&origin=${encodeURIComponent(origen)}` : ""
      }${inicio ? `&start=${inicio}` : ""}`;
    case "tiktok":
      return `https://www.tiktok.com/player/v1/${d.id}?autoplay=1&rel=0`;
    case "instagram":
      return `https://www.instagram.com/p/${d.id}/embed/`;
    case "x":
      return `https://platform.twitter.com/embed/Tweet.html?id=${d.id}&dnt=true&lang=es`;
    case "loom":
      // sin su barra de arriba: «Abrir en Loom» ya está en los mandos de la Pizarra
      return `https://www.loom.com/embed/${d.id}?autoplay=1&hideEmbedTopBar=true`;
  }
}

/** La publicación en su web («Abrir en Instagram ↗»). */
export function enlaceDe(d: Pick<DatosPublicacion, "red" | "id" | "tipo" | "usuario" | "ruta">): string {
  switch (d.red) {
    case "youtube":
      return `https://www.youtube.com/watch?v=${d.id}`;
    case "tiktok":
      return `https://www.tiktok.com/@${d.usuario ?? ""}/${d.tipo === "carrusel" || d.tipo === "foto" ? "photo" : "video"}/${d.id}`;
    case "instagram":
      return `https://www.instagram.com/${d.ruta === "reel" ? "reel" : "p"}/${d.id}/`;
    case "x":
      return `https://x.com/${d.usuario || "i"}/status/${d.id}`;
    case "loom":
      return `https://www.loom.com/share/${d.id}`;
  }
}

/** Lo que el servidor contesta de una publicación (lib/redes.ts → la ficha). */
export type Publicacion = {
  red: Red;
  id: string;
  tipo: TipoFicha;
  usuario: string;
  /** El nombre que enseña X (en Instagram, TikTok y YouTube, el usuario o el canal). */
  nombre: string;
  /** Instagram: `p` o `reel`. */
  ruta?: "p" | "reel";
  texto: string;
  meGusta: number | null;
  comentarios: number | null;
  /** Las fotos de un carrusel (0 si no lo es). */
  piezas: number;
  /** Cuándo se publicó (ISO), si se sabe (X). */
  fecha?: string;
  /** La forma de lo que se ve (foto o vídeo), si se sabe. */
  ancho: number | null;
  alto: number | null;
  /** `data:image/…;base64,…` */
  portada: string | null;
  avatar: string | null;
};

// ── Para el servidor (puro: se prueba sin red) ──────────────────────────────

/** El `token` que pide la página pública de un tuit (el mismo cálculo que su web). */
export function tokenX(id: string): string {
  return ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, "");
}

/** Los dominios de donde se aceptan las portadas (https): nada más. */
const DOMINIOS_PORTADA = [
  /^i\.ytimg\.com$/,
  /^i[0-9]?\.ytimg\.com$/,
  /^[a-z0-9-]+\.tiktokcdn(-[a-z]+)?\.com$/,
  /^[a-z0-9-]+\.cdninstagram\.com$/,
  /^scontent[a-z0-9.-]*\.fbcdn\.net$/,
  /^pbs\.twimg\.com$/,
  /^cdn\.loom\.com$/,
];

export function portadaPermitida(direccion: string): boolean {
  try {
    const u = new URL(direccion);
    return u.protocol === "https:" && !u.port && DOMINIOS_PORTADA.some((d) => d.test(u.hostname.toLowerCase()));
  } catch {
    return false;
  }
}

/** Lo que trae la página de inserción de Instagram (`contextJSON` → `shortcode_media`). */
export type DatosInstagram = {
  tipo: TipoFicha;
  usuario: string;
  avatar: string | null;
  portada: string | null;
  ancho: number | null;
  alto: number | null;
  meGusta: number | null;
  comentarios: number | null;
  piezas: number;
  texto: string;
};

export function leerInstagram(html: string): DatosInstagram | null {
  const m = /"contextJSON":"((?:[^"\\]|\\.)*)"/.exec(html);
  if (!m) return null;
  let sm: Record<string, unknown> | undefined;
  try {
    const texto = JSON.parse(`"${m[1]}"`) as string;
    sm = (JSON.parse(texto) as { gql_data?: { shortcode_media?: Record<string, unknown> } })?.gql_data?.shortcode_media;
  } catch {
    return null;
  }
  if (!sm) return null;
  const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : null);
  const hijos = ((sm.edge_sidecar_to_children as { edges?: unknown[] } | undefined)?.edges ?? []).length;
  const dim = sm.dimensions as { width?: unknown; height?: unknown } | undefined;
  const cuenta = (k: string) => n((sm![k] as { count?: unknown } | undefined)?.count);
  const leyenda = (sm.edge_media_to_caption as { edges?: { node?: { text?: unknown } }[] } | undefined)?.edges?.[0]?.node?.text;
  const dueno = sm.owner as { username?: unknown; profile_pic_url?: unknown } | undefined;
  const usuario = dueno?.username;
  return {
    tipo: hijos > 0 ? "carrusel" : sm.is_video ? "video" : "foto",
    usuario: typeof usuario === "string" && USUARIO.test(usuario) ? usuario : "",
    avatar: typeof dueno?.profile_pic_url === "string" ? dueno.profile_pic_url : null,
    portada: typeof sm.display_url === "string" ? sm.display_url : null,
    ancho: n(dim?.width),
    alto: n(dim?.height),
    meGusta: cuenta("edge_liked_by") ?? cuenta("edge_media_preview_like"),
    comentarios: cuenta("edge_media_to_comment"),
    piezas: hijos,
    texto: typeof leyenda === "string" ? leyenda.slice(0, 500) : "",
  };
}

/** El ancho y el alto de una imagen, por sus primeros bytes (JPEG, PNG, WebP y GIF). */
export function medidasImagen(b: Uint8Array): { ancho: number; alto: number } | null {
  const u16be = (i: number) => (b[i] << 8) | b[i + 1];
  const u16le = (i: number) => b[i] | (b[i + 1] << 8);
  const u32be = (i: number) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
  // PNG
  if (b.length > 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    return { ancho: u32be(16), alto: u32be(20) };
  }
  // GIF
  if (b.length > 10 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return { ancho: u16le(6), alto: u16le(8) };
  // WebP (VP8, VP8L, VP8X)
  if (b.length > 30 && b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45) {
    const tipo = String.fromCharCode(b[12], b[13], b[14], b[15]);
    if (tipo === "VP8 ") return { ancho: u16le(26) & 0x3fff, alto: u16le(28) & 0x3fff };
    if (tipo === "VP8L") {
      const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
      return { ancho: (bits & 0x3fff) + 1, alto: ((bits >> 14) & 0x3fff) + 1 };
    }
    if (tipo === "VP8X") {
      return { ancho: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), alto: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)) };
    }
    return null;
  }
  // JPEG: buscar el marcador SOF
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) {
        i++;
        continue;
      }
      const marca = b[i + 1];
      if (marca >= 0xc0 && marca <= 0xcf && marca !== 0xc4 && marca !== 0xc8 && marca !== 0xcc) {
        return { ancho: u16be(i + 7), alto: u16be(i + 5) };
      }
      if (marca === 0xd8 || marca === 0x01 || (marca >= 0xd0 && marca <= 0xd7)) {
        i += 2;
        continue;
      }
      i += 2 + u16be(i + 2);
    }
  }
  return null;
}
