/**
 * UNA cola de órdenes por pestaña (Plan 20): lo que cambia la pizarra desde
 * fuera (las órdenes del MCP, CanalMcp.tsx, y la plantilla que se monta sola al
 * abrir una pizarra nueva, usePlantillaInicial.ts) va de una en una. Si no, dos a
 * la vez tomarían la misma escena y la segunda pisaría a la primera.
 */
let cola: Promise<unknown> = Promise.resolve();

export function enCola<T>(tarea: () => Promise<T>): Promise<T> {
  const hecha = cola.then(tarea, tarea);
  // un fallo no para la cola: la siguiente espera igual
  cola = hecha.catch(() => undefined);
  return hecha;
}
