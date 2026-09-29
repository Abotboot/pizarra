// El MCP de la Pizarra (Plan 14): el programa que arrancan Claude Code o Codex
// (por stdio) para montar tableros en la Pizarra pieza a pieza.
//
//   node --experimental-strip-types --no-warnings mcp/servidor.mjs
//
// No dibuja nada él: le pasa cada orden al servidor de la Pizarra, que se la
// pasa a la pestaña que tiene la pizarra abierta (la abre si hace falta); ella
// la monta con las funciones de siempre, la guarda y contesta.
//
// ⚠️ Por stdout solo va el protocolo MCP: cualquier aviso, por stderr.
import { readFileSync } from "node:fs";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { esquemaJson, HERRAMIENTAS } from "./herramientas.mjs";

const guia = readFileSync(new URL("./guia.md", import.meta.url), "utf8");

const servidor = new Server(
  { name: "pizarra", title: "Pizarra", version: "0.1.0" },
  { capabilities: { tools: {} }, instructions: guia },
);

const porNombre = new Map(HERRAMIENTAS.map((h) => [h.nombre, h]));

servidor.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: HERRAMIENTAS.map((h) => ({ name: h.nombre, description: h.descripcion, inputSchema: esquemaJson(h.esquema) })),
}));

servidor.setRequestHandler(CallToolRequestSchema, async (peticion) => {
  const h = porNombre.get(peticion.params.name);
  if (!h) return { isError: true, content: [{ type: "text", text: `No existe la herramienta «${peticion.params.name}».` }] };
  const args = h.esquema.safeParse(peticion.params.arguments ?? {});
  if (!args.success) {
    const fallos = args.error.issues.slice(0, 5).map((i) => `${i.path.join(".") || "(raíz)"}: ${i.message}`);
    return { isError: true, content: [{ type: "text", text: `Datos que no valen:\n${fallos.join("\n")}` }] };
  }
  try {
    return await h.hacer(args.data);
  } catch (error) {
    return { isError: true, content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }] };
  }
});

await servidor.connect(new StdioServerTransport());
console.error(`[pizarra-mcp] listo (${HERRAMIENTAS.length} herramientas) → ${process.env.PIZARRA_URL ?? "http://localhost:3000"}`);
