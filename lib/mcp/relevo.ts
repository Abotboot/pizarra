/**
 * El RELEVO del MCP (Plan 14): cruza las órdenes que llegan del programa MCP
 * con la pestaña de la Pizarra que tiene esa pizarra abierta, y le devuelve al
 * MCP la respuesta de la pestaña.
 *
 * Por qué así: quien DIBUJA es la pestaña (Excalidraw no arranca en el
 * servidor, medir un texto necesita su lienzo, y si el servidor guardara con la
 * pizarra abierta la pestaña chocaría con un 409). El servidor solo hace de
 * cartero: `app/api/mcp/canal/[id]` (la pestaña escucha), `app/api/mcp/orden`
 * (el MCP manda) y `app/api/mcp/respuesta` (la pestaña contesta).
 *
 * En memoria (`globalThis`, como `__pizarraSubidas`): vale para UN servidor en
 * tu ordenador (`next dev` / `next start`). ⚠️ Publicado en varios servidores
 * (Vercel) no serviría: haría falta un canal de verdad (Supabase Realtime).
 *
 * PURO (sin imports): se prueba con node (`npm run probar:mcp`).
 */

export type Enviar = (evento: string, datos: string) => void;

type Pestana = { id: string; enviar: Enviar; desde: number };
type Pendiente = { pizarra: string; pestana: string; resolver: (r: Respuesta) => void; reloj: ReturnType<typeof setTimeout> };

export type Respuesta =
  | { ok: true; resultado: unknown }
  | { ok: false; motivo: "sin-pestana" | "tiempo" | "pestana-cerrada" | "error"; detalle?: string };

type Estado = {
  pestanas: Map<string, Pestana[]>;
  pendientes: Map<string, Pendiente>;
  contador: number;
};

const g = globalThis as typeof globalThis & { __pizarraMcp?: Estado };
const estado = (): Estado =>
  (g.__pizarraMcp ??= { pestanas: new Map(), pendientes: new Map(), contador: 0 });

const nuevoId = (prefijo: string) => {
  const e = estado();
  e.contador += 1;
  return `${prefijo}-${Date.now().toString(36)}-${e.contador.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
};

/** Una pestaña empieza a escuchar una pizarra. Devuelve su id (para darse de baja). */
export function conectar(pizarra: string, enviar: Enviar): string {
  const e = estado();
  const id = nuevoId("pestana");
  const lista = e.pestanas.get(pizarra) ?? [];
  lista.push({ id, enviar, desde: Date.now() });
  e.pestanas.set(pizarra, lista);
  return id;
}

/** La pestaña se fue (cerrada o recargada): sus órdenes a medias fallan en el acto. */
export function desconectar(pizarra: string, pestana: string) {
  const e = estado();
  const lista = (e.pestanas.get(pizarra) ?? []).filter((p) => p.id !== pestana);
  if (lista.length) e.pestanas.set(pizarra, lista);
  else e.pestanas.delete(pizarra);
  for (const [orden, p] of e.pendientes) {
    if (p.pestana === pestana) {
      clearTimeout(p.reloj);
      e.pendientes.delete(orden);
      p.resolver({ ok: false, motivo: "pestana-cerrada" });
    }
  }
}

/** ¿Cuántas pestañas escuchan esta pizarra? */
export const pestanasDe = (pizarra: string) => estado().pestanas.get(pizarra)?.length ?? 0;

/**
 * Le pasa `orden` a la pestaña que escucha `pizarra` (con varias, a la ÚLTIMA
 * que se conectó: la que se acaba de abrir) y espera su respuesta, como mucho
 * `msMax`.
 */
export function mandar(pizarra: string, orden: unknown, msMax = 60_000): Promise<Respuesta> {
  const e = estado();
  const lista = e.pestanas.get(pizarra);
  const pestana = lista?.[lista.length - 1];
  if (!pestana) return Promise.resolve({ ok: false, motivo: "sin-pestana" });
  const id = nuevoId("orden");
  return new Promise<Respuesta>((resolver) => {
    const reloj = setTimeout(() => {
      e.pendientes.delete(id);
      resolver({ ok: false, motivo: "tiempo" });
    }, msMax);
    e.pendientes.set(id, { pizarra, pestana: pestana.id, resolver, reloj });
    try {
      // con la pizarra: una pestaña del navegador escucha por todas (AU-56) y se la pasa a la suya
      pestana.enviar("orden", JSON.stringify({ id, orden, pizarra }));
    } catch (error) {
      clearTimeout(reloj);
      e.pendientes.delete(id);
      desconectar(pizarra, pestana.id);
      resolver({ ok: false, motivo: "pestana-cerrada", detalle: String(error) });
    }
  });
}

/**
 * La respuesta de la pestaña a la orden `id`. `false` si esa orden ya no
 * espera (se pasó de tiempo) o no es de esa pizarra.
 */
export function responder(pizarra: string, id: string, respuesta: Respuesta): boolean {
  const e = estado();
  const p = e.pendientes.get(id);
  if (!p || p.pizarra !== pizarra) return false;
  clearTimeout(p.reloj);
  e.pendientes.delete(id);
  p.resolver(respuesta);
  return true;
}

/** Solo para las pruebas: vuelve a empezar. */
export function _reiniciar() {
  const e = estado();
  for (const p of e.pendientes.values()) clearTimeout(p.reloj);
  g.__pizarraMcp = { pestanas: new Map(), pendientes: new Map(), contador: 0 };
}
