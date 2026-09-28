/**
 * Los interruptores «Relleno» y «Borde» del panel de «Formas» (2026-09-28,
 * maqueta aprobada por Alejandro: «1 A, 2 A, 3 B»). Encendidos, las formas
 * NUEVAS que se ponen con la herramienta (un clic o arrastrando, las 12) salen
 * con ese relleno (color y opacidad) y ese borde (color y grosor); apagados,
 * como siempre: vacías y con el borde de siempre. No tocan lo que ya está en
 * la pizarra, ni el «+» (copia su forma), ni las notas, ni las formas
 * perfectas del estuche.
 *
 * Como `eleccion.ts`: un valor del módulo, sin contexto de React, recordado en
 * ESTE navegador (localStorage). Clave propia, para no pisar la forma elegida.
 */

export type EstiloNuevas = {
  relleno: { activo: boolean; color: string; opacidad: number };
  borde: { activo: boolean; color: string; grosor: number };
};

type Cambio = {
  relleno?: Partial<EstiloNuevas["relleno"]>;
  borde?: Partial<EstiloNuevas["borde"]>;
};

const CLAVE = "pizarra-formas-estilo";

/** Los de la maqueta: azul claro al 100 % y borde azul de 4. */
const DE_FABRICA: EstiloNuevas = {
  relleno: { activo: false, color: "#c6dcff", opacidad: 100 },
  borde: { activo: false, color: "#1971c2", grosor: 4 },
};

/** Los mismos límites que la barra de encima de la forma. */
const OPACIDAD_MINIMA = 10;
const GROSOR_MAXIMO = 20;

const esColor = (c: unknown): c is string => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c);
const numero = (n: unknown, min: number, max: number, siNo: number) =>
  typeof n === "number" && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : siNo;

/** Lo guardado, comprobado campo a campo: lo que falte o esté roto, de fábrica. */
const limpiar = (g: Partial<{ relleno: Partial<EstiloNuevas["relleno"]>; borde: Partial<EstiloNuevas["borde"]> }>) => {
  const r = g.relleno ?? {};
  const b = g.borde ?? {};
  return {
    relleno: {
      activo: r.activo === true,
      color: esColor(r.color) ? r.color.toLowerCase() : DE_FABRICA.relleno.color,
      opacidad: numero(r.opacidad, OPACIDAD_MINIMA, 100, DE_FABRICA.relleno.opacidad),
    },
    borde: {
      activo: b.activo === true,
      color: esColor(b.color) ? b.color.toLowerCase() : DE_FABRICA.borde.color,
      grosor: numero(b.grosor, 1, GROSOR_MAXIMO, DE_FABRICA.borde.grosor),
    },
  };
};

let estilo: EstiloNuevas | null = null;
const oyentes = new Set<() => void>();

const leerGuardado = (): EstiloNuevas => {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? "null");
    if (guardado && typeof guardado === "object") return limpiar(guardado);
  } catch {
    // sin almacenamiento o con algo roto: el de fábrica
  }
  return DE_FABRICA;
};

export const getEstiloNuevas = (): EstiloNuevas => (estilo ??= leerGuardado());

export const setEstiloNuevas = (cambio: Cambio) => {
  const antes = getEstiloNuevas();
  estilo = limpiar({
    relleno: { ...antes.relleno, ...cambio.relleno },
    borde: { ...antes.borde, ...cambio.borde },
  });
  try {
    localStorage.setItem(CLAVE, JSON.stringify(estilo));
  } catch {
    // sin almacenamiento: dura lo que la pestaña
  }
  oyentes.forEach((oyente) => oyente());
};

/** Para `useSyncExternalStore`. */
export const suscribirEstiloNuevas = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};

/** Un color con su opacidad, como el relleno de la barra (`#rrggbbaa`; sin sufijo al 100 %). */
const conOpacidad = (color: string, opacidad: number) =>
  opacidad >= 100
    ? color
    : `${color}${Math.round((opacidad / 100) * 255)
        .toString(16)
        .padStart(2, "0")}`;

/**
 * Lo que lleva una forma nueva por los interruptores: solo lo de los
 * encendidos (con los dos apagados, nada: se queda como la pone Excalidraw).
 */
export const estiloDeLaNueva = (): {
  backgroundColor?: string;
  fillStyle?: "solid";
  strokeColor?: string;
  strokeWidth?: number;
} => {
  const { relleno, borde } = getEstiloNuevas();
  return {
    ...(relleno.activo
      ? { backgroundColor: conOpacidad(relleno.color, relleno.opacidad), fillStyle: "solid" as const }
      : {}),
    ...(borde.activo ? { strokeColor: borde.color, strokeWidth: borde.grosor } : {}),
  };
};
