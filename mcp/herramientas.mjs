// Las herramientas del MCP de la Pizarra (Plan 14). Cada una: su nombre, lo que
// hace (lo lee la IA), lo que recibe (un esquema de zod de lib/mcp/esquemas.ts,
// el MISMO que comprueban el servidor y la pestaña) y cómo se hace.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buscarIconos } from "../components/iconos/buscar.ts";
import { CambiosContextoMcp } from "../lib/mcp/contexto.ts";
import { Cambio, CONTENIDOS, EstiloMcp, Letra, Pieza, PLANTILLAS_MCP, TemaMcp, z } from "../lib/mcp/esquemas.ts";
import { EJEMPLOS, PLANTILLAS_INFO } from "../lib/plantillas/ejemplos.ts";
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

/**
 * Plan 20: los estilos (de fábrica y los del usuario), para elegir con cuál montar
 * (`pizarra_plantilla`, `pizarra_estilo`). Sin la Pizarra arrancada, los de fábrica.
 */
async function listaDeEstilos() {
  try {
    const r = await pedir("/api/mcp/estilos");
    if (r.estado === 200) return { ...r.datos, consejo: "«nico» es el de los tableros de Nico (por defecto en las plantillas); los temas solo cambian colores" };
  } catch {
    // sin conexión: los de fábrica
  }
  return { fabrica: ["pizarra", "nico", "pastel", "oceano", "bosque", "atardecer", "corporativo", "lavanda", "tierra"] };
}

const SIN_CONTEXTO =
  "sin contexto: cuando termines de montar o de cambiar esta pizarra, escríbelo con `contexto_escribir` (de dónde salió, qué se pidió, decisiones, lo que se dejó fuera y lo que añadiste)";

/**
 * Plan 23: el resumen del Contexto de la pizarra, para `pizarra_leer` (va al
 * servidor, no a la pestaña). Si no se puede (sin la columna, la Pizarra caída),
 * `undefined`: `pizarra_leer` contesta como siempre, sin él.
 */
async function resumenDeContexto(id) {
  try {
    const r = await pedir(`/api/mcp/contexto/${id}?resumen=1`);
    if (r.estado === 200 && r.datos) return r.datos.resumen ?? SIN_CONTEXTO;
  } catch {
    // sin conexión o sin llave: lo demás de `pizarra_leer` ya avisará
  }
  return undefined;
}

/** Una respuesta del servidor que no es 200, como un error que la IA entienda. */
function falloDeContexto(r, que) {
  if (r.estado === 200) return;
  if (r.estado === 404) throw new Error("Esa pizarra no existe o está en la papelera.");
  const detalle = r.datos?.detalle ?? r.datos?.error ?? `error ${r.estado}`;
  throw new Error(`No se pudo ${que} el contexto: ${detalle}`);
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
      "Lo que hay en una página: sus páginas, el tema de colores y cada pieza con id, tipo (forma:rectangulo, texto, flecha, grupo, icono:house, grafico:barras, tabla, imagen…), caja (x, y, ancho, alto), texto, colores, grupo al que pertenece, la foto de una forma, los datos de un gráfico, las filas de una tabla y, en las flechas, qué piezas une. Al principio trae un resumen del CONTEXTO de la pizarra (cómo y por qué se montó, de dónde salió; con aviso si la pizarra cambió después de escribirlo) o «sin contexto»: para leerlo entero, `contexto_leer`.",
    esquema: z.object({ pizarra: PizarraRef, pagina: Pagina.optional() }),
    async hacer({ pizarra, pagina }) {
      const id = await idDe(pizarra);
      const [leido, contexto] = await Promise.all([
        ordenar(id, { tipo: "leer", ...(pagina ? { pagina } : {}) }),
        resumenDeContexto(id),
      ]);
      return texto(contexto === undefined ? leido : { contexto, ...leido });
    },
  },
  {
    nombre: "contexto_leer",
    descripcion:
      "El CONTEXTO de una pizarra: cómo y por qué se montó (de dónde salió el contenido, qué se pidió, decisiones tomadas, lo que se dejó fuera a propósito y lo que se añadió que NO viene de la fuente), con quién y cuándo lo escribió. Léelo ANTES de cambiar una pizarra que no montaste tú o de contestar preguntas sobre ella. Sin `completo`, de cada fuente solo trae su tamaño y su principio (con su `id`); con `completo: true`, el texto ENTERO de las fuentes (puede ser larguísimo: pídelo solo si lo necesitas). Si la pizarra se dibujó después de escribirlo, trae un `aviso`. No hace falta la pestaña abierta.",
    esquema: z.object({
      pizarra: PizarraRef,
      completo: z.boolean().optional().describe("true: también el texto entero de cada fuente (transcripciones, artículos…). Por defecto, solo su tamaño y su principio"),
    }),
    async hacer({ pizarra, completo }) {
      const id = await idDe(pizarra);
      const r = await pedir(`/api/mcp/contexto/${id}${completo ? "?completo=1" : ""}`);
      falloDeContexto(r, "leer");
      if (!r.datos?.contexto) return texto("Esta pizarra no tiene contexto todavía. Cuando termines de montarla (o de cambiarla), escríbelo con `contexto_escribir`.");
      return texto(r.datos);
    },
  },
  {
    nombre: "contexto_escribir",
    descripcion:
      "Escribe el CONTEXTO de una pizarra (va al servidor: no hace falta la pestaña abierta): `fuentes` (de dónde salió el contenido, con su enlace y su texto ENTERO si lo tienes), `peticion` (lo que pidió la persona, con sus palabras), `decisiones` (una por línea, con su motivo), `fuera` (lo que se dejó fuera, y por qué) y `anadido` (lo que añadiste y no viene de la fuente). Los apartados que des SUSTITUYEN a los guardados; los que no des, se quedan. `fuentes` es la lista ENTERA: una fuente con su `id` y sin `texto` conserva el que tenía. Escríbelo al terminar de montar una pizarra, sin que te lo pidan, y actualízalo cuando la cambies. Devuelve un resumen de cómo ha quedado.",
    esquema: z.object({ pizarra: PizarraRef, ...CambiosContextoMcp.shape }),
    async hacer({ pizarra, ...cambios }, extra) {
      if (!Object.values(cambios).some((v) => v !== undefined)) {
        throw new Error("No has dado nada que escribir: da al menos `fuentes`, `peticion`, `decisiones`, `fuera` o `anadido`.");
      }
      const id = await idDe(pizarra);
      const r = await pedir(`/api/mcp/contexto/${id}`, { method: "PATCH", cuerpo: { cambios, cliente: extra?.cliente } });
      falloDeContexto(r, "escribir");
      return texto(r.datos);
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
    nombre: "pizarra_plantilla",
    descripcion:
      "Monta un tablero ENTERO con una de las 5 plantillas (la Pizarra coloca cada pieza sola: alineadas, del mismo tamaño, sin pisarse, en UN paso de deshacer). Tú solo das el CONTENIDO, en la clave de la plantilla elegida: `cerebro` (una idea central con 3-6 ramas), `fases` (2-8 fases en Z), `serpiente` (3-7 pasos que suben y bajan), `duelo` (antes / después) o `cadena` (carriles por actor × momentos). Es INSPIRACIÓN, no molde: pon tantas fases, pasos o ramas como pida el contenido, y las secciones opcionales (cifras, conclusión, pruebas, tarjeta de cierre, testimonio) solo si las tienes. `estilo`: «nico» (por defecto), «pizarra» o cualquier otro estilo de la Pizarra o del usuario, por su nombre (`plantillas_ver` los lista). Antes de la primera, `plantillas_ver` con la elegida: su contenido de ejemplo. Devuelve la caja del tablero, la `ref` → id de cada pieza (para retocarlas con `piezas_cambiar`) y avisos.",
    esquema: z.object({
      pizarra: PizarraRef,
      pagina: Pagina.optional(),
      estilo: EstiloMcp.optional(),
      x: z.number().finite().optional().describe("Esquina de arriba a la izquierda; si no, en una página vacía (0, 0) y, si tiene cosas, a su derecha"),
      y: z.number().finite().optional(),
      cerebro: CONTENIDOS.cerebro.optional(),
      fases: CONTENIDOS.fases.optional(),
      serpiente: CONTENIDOS.serpiente.optional(),
      duelo: CONTENIDOS.duelo.optional(),
      cadena: CONTENIDOS.cadena.optional(),
    }),
    // el contenido lo comprueba la pestaña con su esquema (con un error que dice qué campo falla)
    entrada: z.object({
      pizarra: PizarraRef,
      pagina: Pagina.optional(),
      estilo: EstiloMcp.optional(),
      x: z.number().finite().optional(),
      y: z.number().finite().optional(),
      ...Object.fromEntries(PLANTILLAS_MCP.map((id) => [id, z.unknown().optional()])),
    }),
    async hacer(args) {
      const elegidas = PLANTILLAS_MCP.filter((id) => args[id] !== undefined);
      if (elegidas.length !== 1) {
        throw new Error(`Da UNA plantilla con su contenido: ${PLANTILLAS_MCP.join(", ")} (has dado ${elegidas.length ? elegidas.join(" y ") : "ninguna"}).`);
      }
      const plantilla = elegidas[0];
      const id = await idDe(args.pizarra);
      const orden = {
        tipo: "plantilla",
        plantilla,
        contenido: args[plantilla],
        ...(args.pagina ? { pagina: args.pagina } : {}),
        ...(args.estilo ? { estilo: args.estilo } : {}),
        ...(args.x !== undefined ? { x: args.x } : {}),
        ...(args.y !== undefined ? { y: args.y } : {}),
      };
      return texto(await ordenar(id, await conImagenes(orden, args[plantilla])));
    },
  },
  {
    nombre: "plantillas_ver",
    descripcion:
      "Las 5 plantillas de tablero (para `pizarra_plantilla`): sin nada, cuándo usar cada una; con `plantilla`, qué contenido pide (su esquema) y un EJEMPLO entero para copiar su forma. No hace falta la pizarra abierta.",
    esquema: z.object({ plantilla: z.enum(PLANTILLAS_MCP).optional() }),
    async hacer({ plantilla }) {
      if (!plantilla) {
        return texto({
          plantillas: PLANTILLAS_MCP.map((id) => ({ id, ...PLANTILLAS_INFO[id] })),
          estilos: await listaDeEstilos(),
          consejo: "Elige por la FORMA del contenido y no repitas la misma dos veces seguidas. Cifras, solo las que te den.",
        });
      }
      return texto({
        id: plantilla,
        ...PLANTILLAS_INFO[plantilla],
        esquema: z.toJSONSchema(CONTENIDOS[plantilla], { io: "input" }),
        ejemplo: EJEMPLOS[plantilla],
        refs: "Cada pieza sale con su ref (titulo, subtitulo, cifra1…, fase3, fase3-num, fase3-p-1, paso2, rama1, antes2, eje2, despues2, c2-3 (carril 2, momento 3), conclusion, cta…): la respuesta de `pizarra_plantilla` da su id.",
      });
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
    nombre: "pizarra_estilo",
    descripcion:
      "Cambia el ESTILO de toda la pizarra (todas las páginas, menos las bloqueadas), como «Estilo» del menú ☰: los COLORES (cada uno al de su papel en el estilo nuevo, y el fondo) y, si el estilo trae letras (como «nico»), las LETRAS de los textos (los grandes, a la de títulos). Un estilo de fábrica o uno del usuario, por nombre o id (`plantillas_ver` los lista). El usuario lo deshace con el aviso «Deshacer». Lo que se ponga después sale con él.",
    esquema: z.object({ pizarra: PizarraRef, estilo: EstiloMcp }),
    async hacer({ pizarra, estilo }) {
      return texto(await ordenar(await idDe(pizarra), { tipo: "estilo", estilo }));
    },
  },
  {
    nombre: "pizarra_tema",
    descripcion:
      "Como `pizarra_estilo` pero solo con COLORES (uno de los temas, o uno propio `{ fondo, tinta, colores }`): cada color pasa al de su mismo papel y el fondo cambia; las letras se quedan como estén. Para cambiar también las letras, `pizarra_estilo`.",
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
