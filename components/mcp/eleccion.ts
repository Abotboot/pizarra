/**
 * El TURNO del canal del MCP cuando el navegador no tiene «candado»
 * (`navigator.locks`): elige UNA pestaña por navegador para abrir el canal
 * (components/mcp/CanalMcp.tsx; AU-56: con una por pestaña se acaban las 6
 * conexiones que el navegador deja con el mismo servidor y la Pizarra deja de
 * guardar).
 *
 * Por qué (2026-11-02): `navigator.locks` solo existe en direcciones SEGURAS
 * (https, `localhost`, `*.localhost`). Por el enlace de Tailscale
 * (`http://100.79.70.74:3000`), y por http en el iPhone y la tablet, no está.
 * `BroadcastChannel` sí: las pestañas se ponen de acuerdo hablando por él.
 *
 * Las reglas:
 *  - Manda la pestaña MÁS ANTIGUA (la que nació antes; a igualdad, la de id
 *    menor): una pestaña nueva no le quita el canal a la que ya lo lleva.
 *  - Al empezar se pregunta quién lo lleva. Si en `ESPERA_MS` nadie contesta,
 *    se postula (las más jóvenes, un poco más tarde: `PASO_MS` por cada una más
 *    antigua que conoce). Entre postularse y abrir el canal pasan `ASENTAR_MS`:
 *    si en ese rato se postula otra más antigua, esta se retira ANTES de abrir
 *    ninguna conexión. Si ya lo llevaba, lo cierra (`alSoltar`).
 *  - La que lo lleva lo repite cada `LATIDO_MS`. Al cerrarse (o al congelarla
 *    Chrome) dice que lo suelta y la siguiente más antigua lo coge en seguida;
 *    si desaparece sin decir nada, las demás lo cogen a los `PERDIDO_MS`.
 *
 * PURO (sin imports, relojes y canal inyectados): se prueba con node
 * (`npm run probar:mcp`).
 */

export const TURNO = {
  /** Lo que se espera a que conteste la que lleva el canal antes de postularse. */
  ESPERA_MS: 1500,
  /** Tras el «suelto» de la que lo llevaba: la siguiente lo coge casi al momento. */
  RELEVO_MS: 300,
  /** Lo que espera de más una pestaña por cada otra más antigua que conoce. */
  PASO_MS: 250,
  /** De postularse a abrir el canal: el rato para que se resuelva un empate. */
  ASENTAR_MS: 500,
  /** Cada cuánto la que lleva el canal lo repite (y las demás miran si sigue). */
  LATIDO_MS: 30_000,
  /** Sin noticias de la que lo lleva en este rato, se da por perdida (holgado:
   *  Chrome frena los relojes de una pestaña oculta hasta uno por minuto). */
  PERDIDO_MS: 150_000,
} as const;

export type MensajeTurno =
  /** Pregunto quién lleva el canal (y me presento). */
  | { tipo: "turno?"; pestana: string; nacio: number }
  /** Estoy aquí (la respuesta de cualquiera a «turno?»). */
  | { tipo: "turno-estoy"; pestana: string; nacio: number }
  /** Llevo el canal (o me postulo). */
  | { tipo: "turno-llevo"; pestana: string; nacio: number }
  /** Me voy o lo dejo (cerrada, recargada o congelada). */
  | { tipo: "turno-suelto"; pestana: string };

export function esMensajeTurno(m: unknown): m is MensajeTurno {
  if (!m || typeof m !== "object") return false;
  const { tipo, pestana } = m as { tipo?: unknown; pestana?: unknown };
  if (typeof pestana !== "string") return false;
  if (tipo === "turno-suelto") return true;
  return (tipo === "turno?" || tipo === "turno-estoy" || tipo === "turno-llevo") && typeof (m as { nacio?: unknown }).nacio === "number";
}

export type RelojTurno = {
  poner: (fn: () => void, ms: number) => unknown;
  quitar: (id: unknown) => void;
  ahora: () => number;
};

type Quien = { pestana: string; nacio: number };

/** ¿`a` nació antes que `b`? (a igualdad, el id menor: así todas deciden lo mismo) */
const masAntigua = (a: Quien, b: Quien) => a.nacio < b.nacio || (a.nacio === b.nacio && a.pestana < b.pestana);

export type Turno = {
  /** Lo que llega por el `BroadcastChannel` (lo que no es del turno, se ignora). */
  recibir: (m: unknown) => void;
  /** ¿Esta pestaña lleva el canal? */
  lleva: () => boolean;
  /** Lo deja (se congela o se va a la caché del navegador). `volver` lo retoma. */
  soltar: () => void;
  volver: () => void;
  /** Para siempre (la pestaña se cierra). */
  cerrar: () => void;
};

export function crearTurno(o: {
  pestana: string;
  nacio: number;
  decir: (m: MensajeTurno) => void;
  reloj: RelojTurno;
  /** Abrir el canal: esta pestaña lo lleva. */
  alTomar: () => void;
  /** Cerrarlo: lo lleva otra (o esta se va). */
  alSoltar: () => void;
}): Turno {
  const yo: Quien = { pestana: o.pestana, nacio: o.nacio };
  let estado: "esperando" | "aspirante" | "lleva" | "sigue" | "fuera" | "cerrado" = "esperando";
  let lider: (Quien & { visto: number }) | null = null;
  const conocidas = new Map<string, { nacio: number; visto: number }>();
  let espera: unknown = null;
  let latido: unknown = null;

  const decir = (m: MensajeTurno) => {
    try {
      o.decir(m);
    } catch {
      // canal cerrado
    }
  };
  const quitarEspera = () => {
    if (espera !== null) o.reloj.quitar(espera);
    espera = null;
  };

  /** Cuántas pestañas vivas más antiguas que esta conoce. */
  const rango = () => {
    const ahora = o.reloj.ahora();
    let n = 0;
    for (const [pestana, c] of conocidas) {
      if (ahora - c.visto > TURNO.PERDIDO_MS) conocidas.delete(pestana);
      else if (masAntigua({ pestana, nacio: c.nacio }, yo)) n += 1;
    }
    return n;
  };

  const postularme = () => {
    estado = "aspirante";
    decir({ tipo: "turno-llevo", ...yo });
    quitarEspera();
    espera = o.reloj.poner(() => {
      espera = null;
      if (estado !== "aspirante") return;
      estado = "lleva";
      o.alTomar();
    }, TURNO.ASENTAR_MS);
  };

  const esperarYPostularme = (base: number) => {
    estado = "esperando";
    quitarEspera();
    espera = o.reloj.poner(() => {
      espera = null;
      if (estado === "esperando" && !lider) postularme();
    }, base + rango() * TURNO.PASO_MS);
  };

  /** Lo lleva otra: esta se aparta (y cierra el canal si ya lo tenía abierto). */
  const retirarme = () => {
    const llevaba = estado === "lleva";
    estado = "sigue";
    quitarEspera();
    if (llevaba) o.alSoltar();
  };

  const empezar = () => {
    lider = null;
    decir({ tipo: "turno?", ...yo });
    esperarYPostularme(TURNO.ESPERA_MS);
  };

  const comprobar = () => {
    latido = o.reloj.poner(comprobar, TURNO.LATIDO_MS);
    if (estado === "lleva") decir({ tipo: "turno-llevo", ...yo });
    else if (estado === "sigue" && lider && o.reloj.ahora() - lider.visto > TURNO.PERDIDO_MS) empezar();
  };

  const recibir = (m: unknown) => {
    if (estado === "fuera" || estado === "cerrado" || !esMensajeTurno(m) || m.pestana === yo.pestana) return;
    const ahora = o.reloj.ahora();
    if (m.tipo === "turno-suelto") {
      conocidas.delete(m.pestana);
      if (lider?.pestana === m.pestana) {
        lider = null;
        if (estado === "sigue" || estado === "esperando") esperarYPostularme(TURNO.RELEVO_MS);
      }
      return;
    }
    const otra: Quien = { pestana: m.pestana, nacio: m.nacio };
    conocidas.set(m.pestana, { nacio: m.nacio, visto: ahora });
    if (m.tipo === "turno?") {
      decir({ tipo: "turno-estoy", ...yo });
      if (estado === "lleva" || estado === "aspirante") decir({ tipo: "turno-llevo", ...yo });
      return;
    }
    if (m.tipo !== "turno-llevo") return;
    if ((estado === "lleva" || estado === "aspirante") && !masAntigua(otra, yo)) {
      // se postula una más joven: que sepa que esta ya está
      decir({ tipo: "turno-llevo", ...yo });
      return;
    }
    lider = { ...otra, visto: ahora };
    retirarme();
  };

  const parar = () => {
    if (estado === "lleva" || estado === "aspirante" || estado === "sigue" || estado === "esperando") {
      decir({ tipo: "turno-suelto", pestana: yo.pestana });
    }
    const llevaba = estado === "lleva";
    quitarEspera();
    if (latido !== null) o.reloj.quitar(latido);
    latido = null;
    lider = null;
    if (llevaba) o.alSoltar();
  };

  latido = o.reloj.poner(comprobar, TURNO.LATIDO_MS);
  empezar();

  return {
    recibir,
    lleva: () => estado === "lleva",
    soltar: () => {
      if (estado === "fuera" || estado === "cerrado") return;
      parar();
      estado = "fuera";
    },
    volver: () => {
      if (estado !== "fuera") return;
      latido = o.reloj.poner(comprobar, TURNO.LATIDO_MS);
      empezar();
    },
    cerrar: () => {
      if (estado === "cerrado") return;
      if (estado !== "fuera") parar();
      estado = "cerrado";
    },
  };
}
