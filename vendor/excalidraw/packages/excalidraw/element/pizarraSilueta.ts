/**
 * PIZARRA (Plan 13): las 6 formas «de silueta» de la cuadrícula de Formas
 * (píldora, paralelogramo, cilindro, documento, trapecio y flecha de proceso).
 *
 * Para Excalidraw son RECTÁNGULOS con `customData.pizarraSilueta`: así admiten
 * texto dentro, «+», Ctrl + flecha y todo lo de un rectángulo. Lo propio es el
 * DIBUJO (su silueta, en `scene/Shape.ts`), su CONTORNO (clic, flechas y el
 * resaltado, en `pizarraFormaCerradaGeometria.ts` y `shapes.tsx`) y la CAJA
 * interior donde va el texto (`textElement.ts`). Voltear (Mayús + H / V) no
 * mueve el texto: da la vuelta a la silueta (`customData.pizarraSiluetaVolteo`).
 *
 * PURO y sin imports: se prueba con node (`npm run probar:siluetas`) y lo usan
 * textElement, Shape, shapes, la geometría y la Pizarra sin crear ciclos.
 */

export const PIZARRA_SILUETAS = [
  "pildora",
  "paralelogramo",
  "cilindro",
  "documento",
  "trapecio",
  "flechaProceso",
] as const;

export type PizarraSiluetaId = (typeof PIZARRA_SILUETAS)[number];

const SILUETAS: ReadonlySet<string> = new Set(PIZARRA_SILUETAS);

type ConDatos =
  | { type: string; customData?: Record<string, any> | null }
  | null
  | undefined;

/** ¿Es un id de silueta? */
export const esPizarraSiluetaId = (valor: unknown): valor is PizarraSiluetaId =>
  typeof valor === "string" && SILUETAS.has(valor);

/** La silueta de un elemento (un rectángulo con `customData.pizarraSilueta`), o `null`. */
export const pizarraSiluetaDe = (elemento: ConDatos): PizarraSiluetaId | null => {
  if (!elemento || elemento.type !== "rectangle") {
    return null;
  }
  const id = elemento.customData?.pizarraSilueta;
  return esPizarraSiluetaId(id) ? id : null;
};

export type PizarraVolteo = { h: boolean; v: boolean };

/** Cómo está volteada (Mayús + H / V). */
export const pizarraVolteoDe = (elemento: ConDatos): PizarraVolteo => {
  const v = elemento?.customData?.pizarraSiluetaVolteo;
  return { h: !!v?.h, v: !!v?.v };
};

export type PizarraTramo =
  | readonly ["M", number, number]
  | readonly ["L", number, number]
  | readonly ["C", number, number, number, number, number, number]
  | readonly ["Z"];

export type PizarraCajaInterior = {
  x: number;
  y: number;
  ancho: number;
  alto: number;
};

/** Un cuarto de círculo con una curva de Bézier. */
const K = 0.5522847498;

/** La onda de abajo del documento: la curva baja/sube 0,2887 × su control. */
const ONDA = 1 / 0.2886751346;

/** Las medidas propias de cada silueta en una caja de `w × h`. */
const medidas = (id: PizarraSiluetaId, w: number, h: number) => {
  switch (id) {
    case "pildora":
      return Math.min(w, h) / 2; // el radio: redonda al estirarla
    case "paralelogramo":
      return Math.min(w * 0.25, h * 0.6); // lo que se tuerce
    case "trapecio":
      return Math.min(w * 0.22, h * 0.6); // lo que entra arriba
    case "flechaProceso":
      return Math.min(w * 0.28, h * 0.42); // la punta y la muesca
    case "cilindro":
      return Math.min(h * 0.15, w * 0.25); // el alto de media tapa
    case "documento":
      return Math.min(h * 0.1, w * 0.15); // lo que sube y baja la onda
  }
};

/** La silueta y su detalle SIN voltear, en su caja (0, 0) → (w, h). */
const trazar = (
  id: PizarraSiluetaId,
  w: number,
  h: number,
): { contorno: PizarraTramo[]; detalle: PizarraTramo[] | null } => {
  const m = medidas(id, w, h);
  switch (id) {
    case "pildora": {
      const r = m;
      const k = K * r;
      return {
        contorno: [
          ["M", r, 0],
          ["L", w - r, 0],
          ["C", w - r + k, 0, w, r - k, w, r],
          ["L", w, h - r],
          ["C", w, h - r + k, w - r + k, h, w - r, h],
          ["L", r, h],
          ["C", r - k, h, 0, h - r + k, 0, h - r],
          ["L", 0, r],
          ["C", 0, r - k, r - k, 0, r, 0],
          ["Z"],
        ],
        detalle: null,
      };
    }
    case "paralelogramo":
      return {
        contorno: [["M", m, 0], ["L", w, 0], ["L", w - m, h], ["L", 0, h], ["Z"]],
        detalle: null,
      };
    case "trapecio":
      return {
        contorno: [["M", m, 0], ["L", w - m, 0], ["L", w, h], ["L", 0, h], ["Z"]],
        detalle: null,
      };
    case "flechaProceso":
      return {
        contorno: [
          ["M", 0, 0],
          ["L", w - m, 0],
          ["L", w, h / 2],
          ["L", w - m, h],
          ["L", 0, h],
          ["L", m, h / 2],
          ["Z"],
        ],
        detalle: null,
      };
    case "cilindro": {
      const ry = m;
      const rx = w / 2;
      const kx = K * rx;
      const ky = K * ry;
      return {
        contorno: [
          ["M", 0, ry],
          ["C", 0, ry - ky, rx - kx, 0, rx, 0],
          ["C", rx + kx, 0, w, ry - ky, w, ry],
          ["L", w, h - ry],
          ["C", w, h - ry + ky, rx + kx, h, rx, h],
          ["C", rx - kx, h, 0, h - ry + ky, 0, h - ry],
          ["Z"],
        ],
        // la mitad de abajo de la tapa: lo que hace que se vea como un cilindro
        detalle: [
          ["M", 0, ry],
          ["C", 0, ry + ky, rx - kx, 2 * ry, rx, 2 * ry],
          ["C", rx + kx, 2 * ry, w, ry + ky, w, ry],
        ],
      };
    }
    case "documento": {
      const y0 = h - m;
      const c = ONDA * m;
      return {
        contorno: [
          ["M", 0, 0],
          ["L", w, 0],
          ["L", w, y0],
          // a la izquierda baja hasta el borde de la caja; a la derecha sube
          ["C", w / 2, y0 - c, w / 2, y0 + c, 0, y0],
          ["Z"],
        ],
        detalle: null,
      };
    }
  }
};

const voltearTramos = (
  tramos: PizarraTramo[],
  w: number,
  h: number,
  { h: vh, v: vv }: PizarraVolteo,
): PizarraTramo[] => {
  if (!vh && !vv) {
    return tramos;
  }
  const fx = (x: number) => (vh ? w - x : x);
  const fy = (y: number) => (vv ? h - y : y);
  return tramos.map((t): PizarraTramo => {
    switch (t[0]) {
      case "M":
        return ["M", fx(t[1]), fy(t[2])];
      case "L":
        return ["L", fx(t[1]), fy(t[2])];
      case "C":
        return ["C", fx(t[1]), fy(t[2]), fx(t[3]), fy(t[4]), fx(t[5]), fy(t[6])];
      default:
        return t;
    }
  });
};

/** La silueta (cerrada) y su detalle (abierto, o `null`), ya volteados. */
export const pizarraSiluetaTramos = (
  id: PizarraSiluetaId,
  w: number,
  h: number,
  volteo: PizarraVolteo = { h: false, v: false },
) => {
  const { contorno, detalle } = trazar(id, Math.max(0, w), Math.max(0, h));
  return {
    contorno: voltearTramos(contorno, w, h, volteo),
    detalle: detalle && voltearTramos(detalle, w, h, volteo),
  };
};

const n = (v: number) => Math.round(v * 1000) / 1000;

/** Los tramos como el `d` de un camino SVG. */
export const pizarraSiluetaRuta = (tramos: readonly PizarraTramo[]) =>
  tramos.map((t) => [t[0], ...t.slice(1).map((v) => n(v as number))].join(" ")).join(" ");

/**
 * El contorno como POLÍGONO (las curvas, en `pasos` trozos), sin repetir el
 * primer punto al final. En la caja (0, 0) → (w, h).
 */
export const pizarraSiluetaPoligono = (
  id: PizarraSiluetaId,
  w: number,
  h: number,
  volteo?: PizarraVolteo,
  pasos = 10,
): [number, number][] => {
  const { contorno } = pizarraSiluetaTramos(id, w, h, volteo);
  const puntos: [number, number][] = [];
  let actual: [number, number] = [0, 0];
  const poner = (p: [number, number]) => {
    const ultimo = puntos[puntos.length - 1];
    if (!ultimo || Math.abs(ultimo[0] - p[0]) > 1e-9 || Math.abs(ultimo[1] - p[1]) > 1e-9) {
      puntos.push(p);
    }
    actual = p;
  };
  for (const t of contorno) {
    if (t[0] === "M" || t[0] === "L") {
      poner([t[1], t[2]]);
    } else if (t[0] === "C") {
      const [x0, y0] = actual;
      for (let i = 1; i <= pasos; i++) {
        const s = i / pasos;
        const a = (1 - s) ** 3;
        const b = 3 * (1 - s) ** 2 * s;
        const c = 3 * (1 - s) * s ** 2;
        const d = s ** 3;
        poner([
          a * x0 + b * t[1] + c * t[3] + d * t[5],
          a * y0 + b * t[2] + c * t[4] + d * t[6],
        ]);
      }
    }
  }
  const [p0] = puntos;
  const fin = puntos[puntos.length - 1];
  if (puntos.length > 1 && Math.abs(p0[0] - fin[0]) < 1e-9 && Math.abs(p0[1] - fin[1]) < 1e-9) {
    puntos.pop();
  }
  return puntos;
};

/**
 * La caja donde va el TEXTO (sin el margen de siempre, que se quita después),
 * en la caja (0, 0) → (w, h): lo que queda dentro de la silueta a media altura.
 */
export const pizarraSiluetaInterior = (
  id: PizarraSiluetaId,
  w: number,
  h: number,
  volteo: PizarraVolteo = { h: false, v: false },
): PizarraCajaInterior => {
  const m = medidas(id, w, h);
  let caja: PizarraCajaInterior;
  switch (id) {
    case "pildora":
      caja =
        w >= h
          ? { x: m * 0.5, y: 0, ancho: w - m, alto: h }
          : { x: 0, y: m * 0.5, ancho: w, alto: h - m };
      break;
    case "paralelogramo":
    case "trapecio":
      caja = { x: m * 0.7, y: 0, ancho: w - m * 1.4, alto: h };
      break;
    case "flechaProceso":
      // la muesca entra `m` a media altura; la punta deja medio `m` libre
      caja = { x: m, y: 0, ancho: w - m * 1.5, alto: h };
      break;
    case "cilindro":
      caja = { x: 0, y: m * 2, ancho: w, alto: h - m * 3 };
      break;
    case "documento":
      caja = { x: 0, y: 0, ancho: w, alto: h - m * 2 };
      break;
  }
  caja = { ...caja, ancho: Math.max(0, caja.ancho), alto: Math.max(0, caja.alto) };
  if (volteo.h) {
    caja = { ...caja, x: w - caja.x - caja.ancho };
  }
  if (volteo.v) {
    caja = { ...caja, y: h - caja.y - caja.alto };
  }
  return caja;
};

/**
 * Cuánto tiene que medir la forma (de ancho o de alto, con el otro lado fijo)
 * para que dentro quepan `necesario` px (el texto con su margen). Nunca menos
 * de lo que ya mide `actual`.
 */
export const pizarraSiluetaCrecer = (
  id: PizarraSiluetaId,
  eje: "ancho" | "alto",
  necesario: number,
  w: number,
  h: number,
) => {
  const cabe = (d: number) => {
    const c = eje === "ancho" ? pizarraSiluetaInterior(id, d, h) : pizarraSiluetaInterior(id, w, d);
    return (eje === "ancho" ? c.ancho : c.alto) >= necesario;
  };
  let bajo = Math.max(1, necesario);
  if (cabe(bajo)) {
    return Math.ceil(bajo);
  }
  let alto = bajo * 2;
  while (!cabe(alto) && alto < 1e7) {
    bajo = alto;
    alto *= 2;
  }
  for (let i = 0; i < 40 && alto - bajo > 0.5; i++) {
    const medio = (bajo + alto) / 2;
    if (cabe(medio)) {
      alto = medio;
    } else {
      bajo = medio;
    }
  }
  return Math.ceil(alto);
};
