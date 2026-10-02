/**
 * El «Contexto» de una pizarra (Plan 23, 2026-10-02): CÓMO y POR QUÉ se montó.
 * De dónde salió el contenido (el enlace y el texto de un vídeo, un artículo…),
 * qué pidió la persona, qué se decidió, qué se dejó fuera a propósito y qué se
 * añadió que NO viene de la fuente. Así, meses después, una persona o una IA
 * puede preguntar por la pizarra sin tener la conversación original.
 *
 * Vive en SU columna, `wb_pizarras.contexto` (migración 0006), APARTE del
 * dibujo y de los «Apuntes» (que son las notas de la persona: `notas`).
 *
 * PURO (sin imports): lo usan el servidor (las rutas y `lib/pizarras.ts`), el
 * navegador (el panel `components/contexto/`) y las pruebas
 * (`npm run probar:contexto`). `lib/mcp/contexto.ts` repite los números de
 * `LIMITES` porque solo puede importar zod (lo carga el programa MCP); la
 * prueba comprueba que coinciden.
 *
 * Privacidad (regla de oro #9): no se pide al listar ni al abrir una pizarra,
 * no se copia con sus páginas y no sale en lo que se exporta. Si algún día se
 * comparte una pizarra, el Contexto NO va con ella salvo que su dueño lo active.
 */

export const TIPOS_FUENTE = ["video", "articulo", "documento", "conversacion", "nota", "otro"] as const;

/** Una fuente de la que salió el contenido. Lo que no se conoce se conserva (regla de oro #3). */
export type Fuente = {
  /** `f1`, `f2`… lo pone el servidor si falta */
  id: string;
  tipo: string;
  titulo: string;
  enlace?: string;
  /** el texto ENTERO (la transcripción, el artículo): hasta `LIMITES.texto` */
  texto?: string;
  [clave: string]: unknown;
};

/** Cuándo y quién: la fecha la pone el SERVIDOR; `por` es «a mano» o «IA (Claude Code)». */
export type Autoria = { fecha: string; por: string };

export type Contexto = {
  version: 1;
  /** cuántas veces se ha guardado: lo pone el SERVIDOR (como `Notas.rev`) */
  rev?: number;
  fuentes: Fuente[];
  /** Qué se pidió */
  peticion: string;
  /** Decisiones, una por línea, con su motivo */
  decisiones: string;
  /** Lo que se dejó fuera, y por qué */
  fuera: string;
  /** Lo que se añadió y NO viene de la fuente */
  anadido: string;
  creado?: Autoria;
  actualizado?: Autoria;
  [clave: string]: unknown;
};

export const APARTADOS = ["peticion", "decisiones", "fuera", "anadido"] as const;
export type Apartado = (typeof APARTADOS)[number];

export const NOMBRE_APARTADO: Record<Apartado, string> = {
  peticion: "Qué se pidió",
  decisiones: "Decisiones",
  fuera: "Lo que se dejó fuera",
  anadido: "Lo que se añadió (no viene de la fuente)",
};

export const LIMITES = {
  /** caracteres por apartado */
  apartado: 20_000,
  titulo: 300,
  enlace: 2_000,
  /** caracteres de texto por fuente (~3 h de vídeo hablado: una estimación, no medida) */
  texto: 200_000,
  fuentes: 10,
  /** bytes del JSON entero (por debajo de los 10 MB que deja pasar el proxy de Next) */
  bytes: 4 * 1024 * 1024,
  /** la copia en el navegador (localStorage) solo se hace si cabe en esto */
  copiaLocal: 1024 * 1024,
  /** cuánto de cada apartado se enseña en un resumen */
  recorte: 800,
  /** cuánto del texto de una fuente se enseña sin `completo` */
  extracto: 300,
} as const;

/** Lo que tarda el servidor entre el último dibujo y el Contexto sin que cuente como «cambió después». */
export const MARGEN_ANTICUADO_MS = 5_000;

const esObjeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const esTexto = (v: unknown): v is string => typeof v === "string";
const esAutoria = (v: unknown): v is Autoria => esObjeto(v) && esTexto(v.fecha) && esTexto(v.por);

/**
 * `f1`, `f2`… para las fuentes sin id (o con el id repetido), a partir del
 * número más alto que ya haya (o de `desde`: el más alto que ya se usó, para no
 * repetir el id de una fuente que se quitó).
 */
export function conIds(fuentes: readonly Fuente[], desde = 0): Fuente[] {
  let mayor = desde;
  for (const f of fuentes) {
    const m = typeof f.id === "string" ? /^f(\d+)$/.exec(f.id) : null;
    if (m) mayor = Math.max(mayor, Number(m[1]));
  }
  const vistos = new Set<string>();
  return fuentes.map((f) => {
    if (typeof f.id === "string" && f.id && !vistos.has(f.id)) {
      vistos.add(f.id);
      return f;
    }
    mayor++;
    const id = `f${mayor}`;
    vistos.add(id);
    return { ...f, id };
  });
}

/** Un Contexto sin nada escrito. */
export const contextoVacio = (): Contexto => ({
  version: 1,
  fuentes: [],
  peticion: "",
  decisiones: "",
  fuera: "",
  anadido: "",
});

/**
 * Lo que llega (de la base de datos o de una petición) comprobado: un Contexto
 * válido o `null`. Los apartados que faltan quedan vacíos y las fuentes sin id
 * lo reciben. **Los campos que no se conocen SOBREVIVEN**, en el Contexto y en
 * cada fuente (regla de oro #3): un cliente más viejo que el servidor no los
 * borra al guardar.
 */
export function comoContexto(valor: unknown): Contexto | null {
  if (!esObjeto(valor) || valor.version !== 1) return null;
  const salida: Record<string, unknown> = { ...valor };

  for (const apartado of APARTADOS) {
    const v = valor[apartado];
    if (v !== undefined && !esTexto(v)) return null;
    salida[apartado] = v ?? "";
  }

  const crudas = valor.fuentes ?? [];
  if (!Array.isArray(crudas)) return null;
  const fuentes: Fuente[] = [];
  for (const cruda of crudas) {
    if (!esObjeto(cruda)) return null;
    const { id, tipo, titulo, enlace, texto } = cruda;
    if (id !== undefined && !esTexto(id)) return null;
    if (tipo !== undefined && !esTexto(tipo)) return null;
    if (titulo !== undefined && !esTexto(titulo)) return null;
    if (enlace !== undefined && !esTexto(enlace)) return null;
    if (texto !== undefined && !esTexto(texto)) return null;
    fuentes.push({ ...cruda, id: id ?? "", tipo: tipo ?? "otro", titulo: titulo ?? "" });
  }
  salida.fuentes = conIds(fuentes);

  for (const clave of ["creado", "actualizado"] as const) {
    const v = valor[clave];
    if (v === undefined) delete salida[clave];
    else if (!esAutoria(v)) return null;
  }

  const { rev } = valor;
  if (typeof rev === "number" && Number.isInteger(rev) && rev >= 0) salida.rev = rev;
  else delete salida.rev;

  return salida as Contexto;
}

/** La versión guardada (0 si nunca se guardó con versión). */
export const revDeContexto = (c: Contexto | null | undefined) => c?.rev ?? 0;

/** Una frase en español por cada límite que se pasa (vacío = vale). */
export function fallosContexto(c: Contexto): string[] {
  const fallos: string[] = [];
  const n = (x: number) => x.toLocaleString("es-ES");
  for (const apartado of APARTADOS) {
    const largo = c[apartado].length;
    if (largo > LIMITES.apartado) {
      fallos.push(`«${NOMBRE_APARTADO[apartado]}» tiene ${n(largo)} caracteres: el máximo son ${n(LIMITES.apartado)}.`);
    }
  }
  if (c.fuentes.length > LIMITES.fuentes) {
    fallos.push(`Hay ${c.fuentes.length} fuentes: el máximo son ${LIMITES.fuentes}.`);
  }
  c.fuentes.forEach((f, i) => {
    const quien = `La fuente ${i + 1}`;
    if (f.titulo.length > LIMITES.titulo) fallos.push(`${quien}: el título pasa de ${n(LIMITES.titulo)} caracteres.`);
    if ((f.enlace?.length ?? 0) > LIMITES.enlace) fallos.push(`${quien}: el enlace pasa de ${n(LIMITES.enlace)} caracteres.`);
    if ((f.texto?.length ?? 0) > LIMITES.texto) {
      fallos.push(`${quien}: el texto tiene ${n(f.texto!.length)} caracteres y el máximo son ${n(LIMITES.texto)}.`);
    }
  });
  if (new TextEncoder().encode(JSON.stringify(c)).length > LIMITES.bytes) {
    fallos.push(`El Contexto entero pesa más de ${LIMITES.bytes / 1024 / 1024} MB: acorta los textos de las fuentes.`);
  }
  return fallos;
}

/** JSON con las claves en orden (jsonb cambia su orden): lo mismo tiene que compararse como lo mismo. */
export function canonicoContexto(valor: unknown): string {
  if (Array.isArray(valor)) return `[${valor.map(canonicoContexto).join(",")}]`;
  if (valor && typeof valor === "object") {
    const o = valor as Record<string, unknown>;
    const claves = Object.keys(o).filter((k) => o[k] !== undefined).sort();
    return `{${claves.map((k) => `${JSON.stringify(k)}:${canonicoContexto(o[k])}`).join(",")}}`;
  }
  return JSON.stringify(valor ?? null);
}

/** ¿Dicen lo mismo? (sin mirar su versión ni sus fechas: «esto ya lo tengo»). */
export function mismoContenido(a: Contexto | null, b: Contexto | null): boolean {
  const sinMarcas = (c: Contexto | null) => {
    if (!c) return null;
    const copia: Record<string, unknown> = { ...c };
    delete copia.rev;
    delete copia.creado;
    delete copia.actualizado;
    return copia;
  };
  return canonicoContexto(sinMarcas(a)) === canonicoContexto(sinMarcas(b));
}

/** Pone la versión y las fechas: `creado` solo si faltaba; `actualizado`, siempre. */
export function conAutoria(c: Contexto, por: string, ahora: string, rev: number): Contexto {
  return { ...c, rev, creado: c.creado ?? { fecha: ahora, por }, actualizado: { fecha: ahora, por } };
}

/** Lo que `contexto_escribir` puede mandar: solo lo que da cambia; lo que no, se queda. */
export type CambioFuente = { id?: string; tipo: string; titulo: string; enlace?: string; texto?: string };
export type CambiosContexto = {
  fuentes?: CambioFuente[];
  peticion?: string;
  decisiones?: string;
  fuera?: string;
  anadido?: string;
};

/**
 * El Contexto guardado con los cambios encima (sin tocar versión ni fechas:
 * eso lo pone `conAutoria`). Los apartados que se dan SUSTITUYEN a los
 * guardados; los que no, se quedan. `fuentes` es la lista ENTERA: una fuente
 * con un `id` que ya existe conserva lo que no se le diga (su texto, su enlace
 * y sus campos desconocidos; un texto o enlace vacío «» lo quita); una sin id
 * es nueva y recibe el siguiente.
 */
export function fusionarContexto(actual: Contexto | null, cambios: CambiosContexto): Contexto {
  const base = actual ?? contextoVacio();
  const salida: Contexto = { ...base };
  for (const apartado of APARTADOS) {
    const v = cambios[apartado];
    if (v !== undefined) salida[apartado] = v;
  }
  if (cambios.fuentes) {
    const previas = new Map(base.fuentes.map((f) => [f.id, f]));
    // el id de una fuente que se quita no se vuelve a dar: se sigue por el más alto de las guardadas
    const mayorGuardado = Math.max(0, ...base.fuentes.map((f) => Number(/^f(\d+)$/.exec(f.id)?.[1] ?? 0)));
    salida.fuentes = conIds(
      cambios.fuentes.map((c) => {
        const previa = c.id ? previas.get(c.id) : undefined;
        const fuente: Fuente = { ...(previa ?? {}), id: previa ? previa.id : "", tipo: c.tipo, titulo: c.titulo };
        for (const clave of ["enlace", "texto"] as const) {
          const v = c[clave];
          if (v === undefined) continue;
          if (v === "") delete fuente[clave];
          else fuente[clave] = v;
        }
        return fuente;
      }),
      mayorGuardado,
    );
  }
  return salida;
}

/** Una fuente para LEER sin su texto entero: cuánto pesa y su principio. */
export type FuenteVista = {
  id: string;
  tipo: string;
  titulo: string;
  enlace?: string;
  caracteres: number;
  extracto?: string;
};

export type ContextoVista = {
  version: 1;
  rev?: number;
  fuentes: FuenteVista[];
  peticion: string;
  decisiones: string;
  fuera: string;
  anadido: string;
  creado?: Autoria;
  actualizado?: Autoria;
};

/** Corta sin partir un carácter de dos piezas (emoji…). */
function cortar(texto: string, max: number): string {
  if (texto.length <= max) return texto;
  const fin = /[\uD800-\uDBFF]/.test(texto[max - 1] ?? "") ? max - 1 : max;
  return texto.slice(0, fin);
}

const vistaDe = (f: Fuente): FuenteVista => ({
  id: f.id,
  tipo: f.tipo,
  titulo: f.titulo,
  ...(f.enlace ? { enlace: f.enlace } : {}),
  caracteres: f.texto?.length ?? 0,
  ...(f.texto ? { extracto: cortar(f.texto, LIMITES.extracto) + (f.texto.length > LIMITES.extracto ? "…" : "") } : {}),
});

/**
 * El Contexto SIN el texto entero de las fuentes: de cada una, cuánto pesa y
 * su principio. La IA lo lee así por defecto (no se llena de texto) y nunca
 * recibe un texto recortado que luego pudiera devolver como si fuera el entero.
 */
export function sinTextos(c: Contexto): ContextoVista {
  const { version, rev, peticion, decisiones, fuera, anadido, creado, actualizado } = c;
  return {
    version,
    ...(rev !== undefined ? { rev } : {}),
    fuentes: c.fuentes.map(vistaDe),
    peticion,
    decisiones,
    fuera,
    anadido,
    ...(creado ? { creado } : {}),
    ...(actualizado ? { actualizado } : {}),
  };
}

/** «5 de octubre de 2026» (el navegador y Node tienen los nombres en español). */
export function describirFecha(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return iso;
  return new Date(t).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
}

/**
 * Si la pizarra se dibujó DESPUÉS de escribir el Contexto: la fecha de ese
 * último dibujo (si no, `null`). `ultimoDibujo` es el máximo de
 * `wb_paginas.actualizada_en`: solo lo mueve guardar un dibujo (no mover la
 * vista, renombrar ni escribir Apuntes). Con un margen de unos segundos: la
 * IA escribe el Contexto justo después de montar.
 */
export function anticuado(c: Contexto | null, ultimoDibujo: string | null): string | null {
  if (!c?.actualizado || !ultimoDibujo) return null;
  const escrito = Date.parse(c.actualizado.fecha);
  const dibujado = Date.parse(ultimoDibujo);
  if (Number.isNaN(escrito) || Number.isNaN(dibujado)) return null;
  return dibujado > escrito + MARGEN_ANTICUADO_MS ? ultimoDibujo : null;
}

/** El aviso, con su fecha, o `null`. */
export function avisoAnticuado(c: Contexto | null, ultimoDibujo: string | null, fmt = describirFecha): string | null {
  const fecha = anticuado(c, ultimoDibujo);
  return fecha ? `La pizarra cambió después de escribir esto (${fmt(fecha)}): puede estar anticuado.` : null;
}

const recortar = (texto: string) =>
  texto.length > LIMITES.recorte ? `${cortar(texto, LIMITES.recorte)}… (${texto.length.toLocaleString("es-ES")} caracteres en total)` : texto;

/**
 * Lo que se cuenta de un vistazo (lo que lleva `pizarra_leer`): cada apartado
 * recortado, las fuentes sin texto, quién y cuándo y el aviso de si ya está
 * anticuado. El resto, con `contexto_leer`.
 */
export function resumenContexto(c: Contexto, ultimoDibujo: string | null) {
  const aviso = avisoAnticuado(c, ultimoDibujo);
  return {
    peticion: recortar(c.peticion),
    decisiones: recortar(c.decisiones),
    fuera: recortar(c.fuera),
    anadido: recortar(c.anadido),
    fuentes: c.fuentes.map((f) => ({
      id: f.id,
      tipo: f.tipo,
      titulo: f.titulo,
      ...(f.enlace ? { enlace: f.enlace } : {}),
      caracteres: f.texto?.length ?? 0,
    })),
    ...(c.creado ? { creado: c.creado } : {}),
    ...(c.actualizado ? { actualizado: c.actualizado } : {}),
    ...(aviso ? { aviso } : {}),
    mas: "`contexto_leer` da cada apartado entero; con `completo: true`, también el texto entero de las fuentes",
  };
}

/** Quién escribe, por el nombre del programa que se conectó al MCP (Claude Code, Codex…). */
export function autorDeCliente(nombre?: string | null): string {
  const limpio = (nombre ?? "").trim();
  if (!limpio) return "IA";
  const minusculas = limpio.toLowerCase();
  if (minusculas.includes("claude")) return "IA (Claude Code)";
  if (minusculas.includes("codex")) return "IA (Codex)";
  return `IA (${cortar(limpio, 40)})`;
}

/**
 * «Escrito por IA (Claude Code) el 2 de octubre de 2026 · editado a mano el 5 de octubre de 2026».
 * Quien lo cambió después es otro: se nombra. Es el mismo: solo se dice si es otro día.
 */
export function lineaAutoria(c: Contexto | null, fmt = describirFecha): string | null {
  if (!c?.creado) return null;
  const { creado, actualizado } = c;
  const escrito = creado.por === "a mano" ? "Escrito a mano" : `Escrito por ${creado.por}`;
  let linea = `${escrito} el ${fmt(creado.fecha)}`;
  if (actualizado && actualizado.fecha !== creado.fecha) {
    if (actualizado.por !== creado.por) {
      linea +=
        actualizado.por === "a mano"
          ? ` · editado a mano el ${fmt(actualizado.fecha)}`
          : ` · actualizado por ${actualizado.por} el ${fmt(actualizado.fecha)}`;
    } else if (fmt(actualizado.fecha) !== fmt(creado.fecha)) {
      // el mismo de antes, otro día: «Escrito … el 2 de octubre · actualizado el 9 de octubre». El mismo y el mismo día no repite nada
      linea += ` · actualizado el ${fmt(actualizado.fecha)}`;
    }
  }
  return linea;
}

/** ¿Hay algo escrito? (el panel enseña una ayuda si no.) */
export const hayContexto = (c: Contexto | null | undefined) =>
  !!c && (c.fuentes.length > 0 || APARTADOS.some((a) => c[a].trim() !== ""));
