// Las herramientas del MCP de la Pizarra (Plan 14). Cada una: su nombre, lo que
// hace (lo lee la IA), lo que recibe (un esquema de zod de lib/mcp/esquemas.ts,
// el MISMO que comprueban el servidor y la pestaña) y cómo se hace.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buscarIconos } from "../components/iconos/buscar.ts";
import { Cambio, Letra, Pieza, TemaMcp, z } from "../lib/mcp/esquemas.ts";
import { abrirYEsperar, direccionDe, esId, ordenar, pedir } from "./cliente.mjs";
import { fuentesDe, leerImagenes } from "./imagenes.mjs";

const Pagina = z.string().describe("Id de una página de la pizarra (lo da `pizarra_leer`); si no, la que está a la vista");
const PizarraRef = z.string().min(1).describe("Id de la pizarra (lo dan `pizarra_crear` y `pizarras_listar`) o su nombre exacto");

/**
 * El id de una pizarra: tal cual, o por su nombre EXACTO (sin importar
 * mayúsculas ni espacios de los lados). Nunca por un trozo del nombre
 * (2026-09-29, auditoría 3, AU-23): con «rutas (borrar)» escribía en
 * «AUDITORÍA rutas (borrar)», y con un nombre parecido podría escribir en otra.
 */
async function idDe(pizarra) {
  if (esId(pizarra)) return pizarra;
  const r = await pedir(`/api/mcp/pizarras?buscar=${encodeURIComponent(pizarra)}`);
  const lista = r.datos?.pizarras ?? [];
  const exactas = lista.filter((p) => p.nombre.trim().toLowerCase() === pizarra.trim().toLowerCase());
  if (exactas.length === 1) return exactas[0].id;
  if (exactas.length > 1) throw new Error(`Hay ${exactas.length} pizarras que se llaman «${pizarra}»: usa su id (\`pizarras_listar\`).`);
  if (!lista.length) throw new Error(`No hay ninguna pizarra que se llame «${pizarra}» (mira \`pizarras_listar\`).`);
  const parecidas = lista.slice(0, 5).map((p) => `«${p.nombre}» (${p.id})`).join(", ");
  throw new Error(`No hay ninguna pizarra que se llame exactamente «${pizarra}». Parecidas: ${parecidas}. Usa su id.`);
}

const texto = (valor) => ({ content: [{ type: "text", text: typeof valor === "string" ? valor : JSON.stringify(valor, null, 1) }] });

/** Plan 18: las imágenes de unas piezas o unos cambios, leídas aquí (mcp/imagenes.mjs), para la orden. */
async function conImagenes(orden, lista) {
  const fuentes = fuentesDe(lista);
  return fuentes.length ? { ...orden, imagenes: await leerImagenes(fuentes) } : orden;
}

/** El índice de los iconos de la Pizarra (public/iconos, lo hace scripts/preparar-iconos.mjs). */
let indiceIconos = null;
function iconos() {
  if (indiceIconos) return indiceIconos;
  try {
    const ruta = fileURLToPath(new URL("../public/iconos/indice.json", import.meta.url));
    return (indiceIconos = JSON.parse(readFileSync(ruta, "utf8")).iconos);
  } catch {
    throw new Error("No encuentro los iconos de la Pizarra (public/iconos): arranca la Pizarra una vez con «npm run dev».");
  }
}

export const HERRAMIENTAS = [
  {
    nombre: "pizarras_listar",
    descripcion: "Lista las pizarras del usuario (sin la papelera), las más recientes primero: id, nombre y fecha.",
    esquema: z.object({ buscar: z.string().max(120).optional().describe("Parte del nombre, sin importar tildes ni mayúsculas") }),
    async hacer({ buscar }) {
      const r = await pedir(`/api/mcp/pizarras${buscar ? `?buscar=${encodeURIComponent(buscar)}` : ""}`);
      if (r.estado !== 200) throw new Error(`No se pudieron listar (error ${r.estado}).`);
      return texto({ ...r.datos, pizarras: r.datos.pizarras.map((p) => ({ ...p, direccion: direccionDe(p.id) })) });
    },
  },
  {
    nombre: "pizarra_crear",
    descripcion: "Crea una pizarra nueva y vacía con ese nombre y la abre en el navegador del usuario (verá cómo se construye). Devuelve su id.",
    esquema: z.object({ nombre: z.string().min(1).max(120) }),
    async hacer({ nombre }) {
      const r = await pedir("/api/mcp/pizarras", { method: "POST", cuerpo: { nombre } });
      if (r.estado !== 200) throw new Error(`No se pudo crear (error ${r.estado}).`);
      const estado = await abrirYEsperar(r.datos.id);
      return texto({ id: r.datos.id, nombre, direccion: direccionDe(r.datos.id), pagina: estado?.pagina });
    },
  },
  {
    nombre: "pizarra_abrir",
    descripcion: "Abre una pizarra en el navegador del usuario (si no lo está ya) y espera a que esté lista. Las demás herramientas la abren solas si hace falta.",
    esquema: z.object({ pizarra: PizarraRef }),
    async hacer({ pizarra }) {
      const id = await idDe(pizarra);
      const r = await pedir("/api/mcp/orden", { method: "POST", cuerpo: { pizarra: id, orden: { tipo: "estado" } } });
      const estado = r.estado === 200 ? r.datos.resultado : await abrirYEsperar(id);
      return texto({ id, direccion: direccionDe(id), ...estado });
    },
  },
  {
    nombre: "pizarra_leer",
    descripcion:
      "Lo que hay en una página: sus páginas, el tema de colores y cada pieza con id, tipo (forma:rectangulo, texto, flecha, grupo, icono:house, grafico:barras, tabla, imagen…), caja (x, y, ancho, alto), texto, colores, grupo al que pertenece, la foto de una forma, los datos de un gráfico, las filas de una tabla y, en las flechas, qué piezas une.",
    esquema: z.object({ pizarra: PizarraRef, pagina: Pagina.optional() }),
    async hacer({ pizarra, pagina }) {
      return texto(await ordenar(await idDe(pizarra), { tipo: "leer", ...(pagina ? { pagina } : {}) }));
    },
  },
  {
    nombre: "pagina_crear",
    descripcion: "Añade una página nueva (vacía) al final de la pizarra y se pone en ella. Devuelve su id.",
    esquema: z.object({ pizarra: PizarraRef, titulo: z.string().min(1).max(120).optional() }),
    async hacer({ pizarra, titulo }) {
      return texto(await ordenar(await idDe(pizarra), { tipo: "crearPagina", ...(titulo ? { titulo } : {}) }));
    },
  },
  {
    nombre: "piezas_anadir",
    descripcion:
      "Añade piezas a una página, TODAS DE UNA VEZ (un solo paso de deshacer para el usuario): formas (con texto o una foto dentro), textos con formato, notas, flechas enganchadas entre piezas, grupos, iconos, gráficos, tablas e imágenes (de un archivo del ordenador o de una dirección web). Usa `ref` para unir con flechas o agrupar piezas de la misma tanda. Devuelve el id y la caja REAL de cada pieza, y avisos (piezas que se pisan, texto que no cabía, una imagen que no se pudo leer…). Lee la guía del servidor para medidas y estilo.",
    esquema: z.object({ pizarra: PizarraRef, pagina: Pagina.optional(), piezas: z.array(Pieza).min(1).max(400) }),
    // AU-22 (auditoría 3): lo que se ACEPTA es más suelto que lo que se enseña:
    // cada pieza la comprueba la pestaña una a una (la que no vale, con su aviso;
    // las demás, puestas). Antes una sola pieza mala tumbaba la tanda entera
    entrada: z.object({ pizarra: PizarraRef, pagina: Pagina.optional(), piezas: z.array(z.unknown()).min(1).max(400) }),
    async hacer({ pizarra, pagina, piezas }) {
      const id = await idDe(pizarra);
      return texto(await ordenar(id, await conImagenes({ tipo: "anadir", ...(pagina ? { pagina } : {}), piezas }, piezas)));
    },
  },
  {
    nombre: "piezas_cambiar",
    descripcion:
      "Cambia piezas que ya están (por su id): sitio, tamaño, texto (se vuelve a medir y centrar), colores, letra, tamaño de letra, nombre de un grupo, la foto de una forma, el dibujo de un icono, los datos de un gráfico y las filas de una tabla. Las flechas enganchadas siguen a la pieza; un grupo crece si algo se le sale. Un solo paso de deshacer.",
    esquema: z.object({ pizarra: PizarraRef, pagina: Pagina.optional(), cambios: z.array(Cambio).min(1).max(400) }),
    async hacer({ pizarra, pagina, cambios }) {
      const id = await idDe(pizarra);
      return texto(await ordenar(id, await conImagenes({ tipo: "cambiar", ...(pagina ? { pagina } : {}), cambios }, cambios)));
    },
  },
  {
    nombre: "piezas_borrar",
    descripcion: "Borra piezas por su id (con su texto de dentro). El usuario puede recuperarlas con Ctrl+Z.",
    esquema: z.object({ pizarra: PizarraRef, pagina: Pagina.optional(), ids: z.array(z.string().min(1)).min(1).max(400) }),
    async hacer({ pizarra, pagina, ids }) {
      return texto(await ordenar(await idDe(pizarra), { tipo: "borrar", ...(pagina ? { pagina } : {}), ids }));
    },
  },
  {
    nombre: "diagrama_mermaid",
    descripcion:
      "Dibuja un diagrama escrito en Mermaid (flowchart, sequenceDiagram, classDiagram, erDiagram…), COLOCADO SOLO, con el estilo de la Pizarra (trazo recto, letra limpia). Ideal para diagramas de flujo con muchas cajas y flechas. Esquina en x, y (o en el centro de la vista).",
    esquema: z.object({
      pizarra: PizarraRef,
      pagina: Pagina.optional(),
      mermaid: z.string().min(1).max(20000),
      x: z.number().optional(),
      y: z.number().optional(),
      letra: Letra.optional(),
    }),
    async hacer({ pizarra, pagina, ...resto }) {
      return texto(await ordenar(await idDe(pizarra), { tipo: "mermaid", ...(pagina ? { pagina } : {}), ...resto }));
    },
  },
  {
    nombre: "pizarra_ver",
    descripcion: "Una IMAGEN de la página tal como se ve, para comprobar el diseño (textos cortados, piezas pisadas, alineación) y corregirlo.",
    esquema: z.object({ pizarra: PizarraRef, pagina: Pagina.optional(), ancho: z.number().int().min(200).max(2000).optional().describe("Ancho de la imagen en px (1400 por defecto)") }),
    async hacer({ pizarra, pagina, ancho }) {
      const r = await ordenar(await idDe(pizarra), { tipo: "ver", ...(pagina ? { pagina } : {}), ...(ancho ? { ancho } : {}) });
      if (r?.vacia) return texto("La página está vacía.");
      return { content: [{ type: "image", data: r.png, mimeType: "image/png" }] };
    },
  },
  {
    nombre: "iconos_buscar",
    descripcion:
      "Busca iconos (los de la Pizarra: Phosphor, ~1.400) por una palabra en español o en inglés. Devuelve sus nombres, del que más encaja al que menos; se usan en la pieza «icono». No hace falta tener la pizarra abierta.",
    esquema: z.object({ buscar: z.string().min(1).max(60), cuantos: z.number().int().min(1).max(60).optional().describe("Cuántos, 20 por defecto") }),
    async hacer({ buscar, cuantos }) {
      const nombres = buscarIconos(iconos(), buscar, null, cuantos ?? 20);
      return texto(nombres.length ? { iconos: nombres } : `Ningún icono encaja con «${buscar}»: prueba con otra palabra (en inglés hay más).`);
    },
  },
  {
    nombre: "pizarra_tema",
    descripcion:
      "Cambia el TEMA DE COLORES de toda la pizarra (todas las páginas, menos las bloqueadas), como «Tema de colores» del menú: cada color pasa al de su mismo papel en el tema nuevo y el fondo cambia. El usuario lo deshace con el aviso «Deshacer». Lo que se ponga después sale con los colores del tema.",
    esquema: z.object({ pizarra: PizarraRef, tema: TemaMcp }),
    async hacer({ pizarra, tema }) {
      return texto(await ordenar(await idDe(pizarra), { tipo: "tema", tema }));
    },
  },
  {
    nombre: "pizarra_encajar",
    descripcion: "«Encajar todo»: mueve la vista del usuario para que se vea todo lo dibujado en la página.",
    esquema: z.object({ pizarra: PizarraRef, pagina: Pagina.optional() }),
    async hacer({ pizarra, pagina }) {
      return texto(await ordenar(await idDe(pizarra), { tipo: "encajar", ...(pagina ? { pagina } : {}) }));
    },
  },
];

/** El esquema JSON de lo que recibe una herramienta (para `tools/list`). */
export function esquemaJson(esquema) {
  const json = z.toJSONSchema(esquema, { io: "input", unrepresentable: "any" });
  delete json.$schema;
  return json;
}
