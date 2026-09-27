/**
 * «Formas perfectas» (Plan 5, 2026-09-27): de los puntos de un garabato a una
 * forma limpia, o `null` si no está claro. Mejor dejar el garabato que acertar
 * mal: ante la duda, `null`.
 *
 * Puro y sin imports (ni `enum`, ni `namespace`) a propósito: se prueba con
 * `npm run probar:formas` (node --test, sin compilar).
 *
 * Todo va en coordenadas de la ESCENA; los umbrales que dependen de lo que ve
 * Alejandro (tamaño mínimo, «quieto») van en píxeles de PANTALLA y se pasan a
 * escena con el zoom.
 *
 * Cómo decide:
 * - Abiertos: recta (casi tan larga de punta a punta como el trazo), flecha de
 *   un trazo (un tramo recto y una punta de dos alas junto a su final), tic
 *   (baja y sube más largo) y «punta» sola (para la flecha de dos trazos).
 * - Cerrados (una vuelta, ni media ni dos): elipse si se ajusta bien a la
 *   elipse de su caja; si no, esquinas → triángulo, rectángulo (esquinas junto
 *   a las de su caja), rombo (esquinas junto al centro de cada lado), estrella
 *   (10 vértices que alternan) o corazón (comparado con uno de plantilla). Gana
 *   el que mejor se ajusta, y solo si se ajusta de verdad.
 */

export type Punto = readonly [number, number];

export type Forma =
  | { tipo: "recta"; a: Punto; b: Punto }
  | { tipo: "flecha"; a: Punto; b: Punto }
  | { tipo: "tic"; puntos: readonly [Punto, Punto, Punto] }
  | { tipo: "punta"; vertice: Punto; alas: readonly [Punto, Punto] }
  | { tipo: "rectangulo"; x: number; y: number; ancho: number; alto: number }
  | { tipo: "elipse"; x: number; y: number; ancho: number; alto: number }
  | { tipo: "rombo"; x: number; y: number; ancho: number; alto: number }
  | { tipo: "triangulo"; vertices: readonly [Punto, Punto, Punto] }
  | { tipo: "estrella"; vertices: readonly Punto[] }
  | { tipo: "corazon"; x: number; y: number; ancho: number; alto: number };

export type OpcionesReconocer = {
  /** Zoom del tablero (1 = 100 %). */
  zoom: number;
  /** Grosor del trazo en la escena (px con el zoom al 100 %). */
  grosor: number;
  /**
   * Si hace un momento se soltó otro trazo cerca: seguramente se está
   * escribiendo, y una forma pequeña sería una letra.
   */
  escribiendo?: boolean;
  /** Solo para las pruebas: qué candidatas se barajaron y con qué error. */
  depurar?: (datos: Record<string, unknown>) => void;
};

/** Lado mínimo en pantalla para que un garabato cuente como forma. */
const LADO_MINIMO_PX = 24;
/** Lado mínimo en pantalla si se está escribiendo. */
const LADO_MINIMO_ESCRIBIENDO_PX = 64;
/** Veces el grosor del trazo que tiene que medir, como poco, el lado mayor. */
const LADO_MINIMO_EN_GROSORES = 3.5;
/** Hasta cuántos grados se endereza una recta a horizontal o vertical. */
const ENDEREZAR_GRADOS = 8;

// -----------------------------------------------------------------------------
// Geometría
// -----------------------------------------------------------------------------

const distancia = (a: Punto, b: Punto) => Math.hypot(b[0] - a[0], b[1] - a[1]);

const longitud = (puntos: readonly Punto[]) => {
  let total = 0;
  for (let i = 1; i < puntos.length; i++) {
    total += distancia(puntos[i - 1], puntos[i]);
  }
  return total;
};

const caja = (puntos: readonly Punto[]) => {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of puntos) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  return { x: minX, y: minY, ancho: maxX - minX, alto: maxY - minY };
};

/** El mismo recorrido con `n` puntos a igual distancia. */
const remuestrear = (puntos: readonly Punto[], n: number): Punto[] => {
  const total = longitud(puntos);
  if (total === 0 || puntos.length < 2) {
    return puntos.slice(0, 1);
  }
  const paso = total / (n - 1);
  const salida: Punto[] = [puntos[0]];
  let recorrido = 0;
  let objetivo = paso;
  for (let i = 1; i < puntos.length && salida.length < n; i++) {
    const a = puntos[i - 1];
    const b = puntos[i];
    const tramo = distancia(a, b);
    while (tramo > 0 && recorrido + tramo >= objetivo && salida.length < n) {
      const t = (objetivo - recorrido) / tramo;
      salida.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      objetivo += paso;
    }
    recorrido += tramo;
  }
  while (salida.length < n) {
    salida.push(puntos[puntos.length - 1]);
  }
  return salida;
};

/** Distancia de `p` al segmento `a`-`b`. */
const distanciaASegmento = (p: Punto, a: Punto, b: Punto) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const largo2 = dx * dx + dy * dy;
  if (largo2 === 0) {
    return distancia(p, a);
  }
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / largo2));
  return distancia(p, [a[0] + dx * t, a[1] + dy * t]);
};

/** Simplifica un recorrido (Ramer-Douglas-Peucker): los índices que quedan. */
const simplificar = (puntos: readonly Punto[], tolerancia: number): number[] => {
  const guardar = new Array<boolean>(puntos.length).fill(false);
  guardar[0] = true;
  guardar[puntos.length - 1] = true;
  const pila: [number, number][] = [[0, puntos.length - 1]];
  while (pila.length) {
    const [desde, hasta] = pila.pop()!;
    let peor = -1;
    let indice = -1;
    for (let i = desde + 1; i < hasta; i++) {
      const d = distanciaASegmento(puntos[i], puntos[desde], puntos[hasta]);
      if (d > peor) {
        peor = d;
        indice = i;
      }
    }
    if (indice !== -1 && peor > tolerancia) {
      guardar[indice] = true;
      pila.push([desde, indice], [indice, hasta]);
    }
  }
  return guardar.flatMap((si, i) => (si ? [i] : []));
};

const angulo = (a: Punto, b: Punto) => Math.atan2(b[1] - a[1], b[0] - a[0]);

/** Diferencia de ángulos en (-π, π]. */
const giro = (a: number, b: number) => {
  let d = b - a;
  while (d <= -Math.PI) d += 2 * Math.PI;
  while (d > Math.PI) d -= 2 * Math.PI;
  return d;
};

/** Distancia media de los puntos a un polígono cerrado. */
const errorPoligono = (puntos: readonly Punto[], vertices: readonly Punto[]) => {
  let suma = 0;
  for (const p of puntos) {
    let mejor = Infinity;
    for (let i = 0; i < vertices.length; i++) {
      mejor = Math.min(mejor, distanciaASegmento(p, vertices[i], vertices[(i + 1) % vertices.length]));
    }
    suma += mejor;
  }
  return suma / puntos.length;
};

/** Endereza a horizontal o vertical si está a menos de ENDEREZAR_GRADOS. */
const enderezar = (a: Punto, b: Punto): [Punto, Punto] => {
  const grados = Math.abs((angulo(a, b) * 180) / Math.PI);
  const casiHorizontal = grados < ENDEREZAR_GRADOS || grados > 180 - ENDEREZAR_GRADOS;
  const casiVertical = Math.abs(grados - 90) < ENDEREZAR_GRADOS;
  if (casiHorizontal) {
    const y = (a[1] + b[1]) / 2;
    return [[a[0], y], [b[0], y]];
  }
  if (casiVertical) {
    const x = (a[0] + b[0]) / 2;
    return [[x, a[1]], [x, b[1]]];
  }
  return [a, b];
};

// -----------------------------------------------------------------------------
// Abiertos
// -----------------------------------------------------------------------------

/** ¿Es una recta? Casi tan larga de punta a punta como el trazo y sin combarse. */
const esRecta = (puntos: readonly Punto[], holgura = 0) => {
  const a = puntos[0];
  const b = puntos[puntos.length - 1];
  const cuerda = distancia(a, b);
  const total = longitud(puntos);
  if (cuerda === 0 || cuerda / total < 0.93 - holgura) {
    return false;
  }
  const maxDesvio = Math.max(...puntos.map((p) => distanciaASegmento(p, a, b)));
  return maxDesvio <= (0.07 + holgura) * cuerda;
};

/** Para los tramos cortos de un tic o de una punta: la mano tiembla más. */
const HOLGURA_TRAMO = 0.06;

/**
 * Flecha de un trazo: un tramo casi recto hasta la punta y, después, las dos
 * alas (junto a la punta, una a cada lado y hacia atrás). La punta es el punto
 * más lejano del inicio: así da igual lo pequeña que sea la cabeza (el contorno
 * simplificado se la comería en una flecha larga).
 */
const buscarFlecha = (
  puntos: readonly Punto[],
  zoom: number,
  depurar?: OpcionesReconocer["depurar"],
): Forma | null => {
  const inicio = puntos[0];
  // la PRIMERA vez que llega a la punta: al volver del ala, el trazo pasa otra
  // vez por ella y, con el temblor, a veces un pelín más lejos
  const lejos = Math.max(...puntos.map((p) => distancia(inicio, p)));
  const indicePunta = puntos.findIndex((p) => distancia(inicio, p) >= 0.95 * lejos);
  const punta = puntos[indicePunta];
  const largo = distancia(inicio, punta);
  const resto = puntos.slice(indicePunta);
  if (largo === 0 || resto.length < 3 || !esRecta(puntos.slice(0, indicePunta + 1))) {
    depurar?.({ flecha: "el cuerpo no es recto", indicePunta, resto: resto.length });
    return null;
  }
  if (longitud(resto) > 0.9 * largo || resto.some((p) => distancia(p, punta) > 0.45 * largo)) {
    depurar?.({ flecha: "alas demasiado largas" });
    return null; // lo de después de la punta es demasiado para ser alas
  }
  // las alas: los puntos más lejos de la línea del cuerpo a cada lado
  const dx = (punta[0] - inicio[0]) / largo;
  const dy = (punta[1] - inicio[1]) / largo;
  let maxIzq = 0;
  let maxDer = 0;
  for (const p of resto) {
    const lado = (p[0] - punta[0]) * -dy + (p[1] - punta[1]) * dx;
    const atras = (p[0] - punta[0]) * dx + (p[1] - punta[1]) * dy;
    if (atras > 0.05 * largo) {
      continue; // un ala va hacia atrás, no hacia delante
    }
    maxIzq = Math.max(maxIzq, lado);
    maxDer = Math.max(maxDer, -lado);
  }
  // cuánto se abre cada ala: una punta de verdad no crece con el largo de la
  // flecha, así que va en proporción, pero con un mínimo en pantalla
  const minimo = Math.max(5 / zoom, 0.03 * largo);
  if (maxIzq < minimo || maxDer < minimo) {
    depurar?.({ flecha: "alas poco abiertas", maxIzq, maxDer, minimo });
    return null;
  }
  const [a, b] = enderezar(inicio, punta);
  return { tipo: "flecha", a, b };
};

/** Tic: baja un poco y sube más largo, hacia la derecha. */
const buscarTic = (puntos: readonly Punto[], vertices: number[]): Forma | null => {
  if (vertices.length !== 3) {
    return null;
  }
  const [a, b, c] = vertices.map((i) => puntos[i]);
  const primero = distancia(a, b);
  const segundo = distancia(b, c);
  const bajaYSube = b[1] > a[1] && c[1] < b[1] && b[1] >= Math.max(a[1], c[1]) - 1e-6;
  const haciaLaDerecha = c[0] > a[0];
  const abertura = Math.abs((giro(angulo(a, b), angulo(b, c)) * 180) / Math.PI);
  if (
    bajaYSube &&
    haciaLaDerecha &&
    segundo >= 1.3 * primero &&
    abertura >= 40 &&
    abertura <= 130 &&
    esRecta(puntos.slice(0, vertices[1] + 1), HOLGURA_TRAMO) &&
    esRecta(puntos.slice(vertices[1]), HOLGURA_TRAMO)
  ) {
    return { tipo: "tic", puntos: [a, b, c] };
  }
  return null;
};

/** Punta sola («>»): dos alas parecidas que se juntan en un vértice. */
const buscarPunta = (puntos: readonly Punto[], vertices: number[]): Forma | null => {
  if (vertices.length !== 3) {
    return null;
  }
  const [a, b, c] = vertices.map((i) => puntos[i]);
  const primero = distancia(a, b);
  const segundo = distancia(b, c);
  const proporcion = primero / segundo;
  const abertura = 180 - Math.abs((giro(angulo(a, b), angulo(b, c)) * 180) / Math.PI);
  if (
    proporcion >= 0.5 &&
    proporcion <= 2 &&
    abertura >= 25 &&
    abertura <= 120 &&
    esRecta(puntos.slice(0, vertices[1] + 1), HOLGURA_TRAMO) &&
    esRecta(puntos.slice(vertices[1]), HOLGURA_TRAMO)
  ) {
    return { tipo: "punta", vertice: b, alas: [a, c] };
  }
  return null;
};

// -----------------------------------------------------------------------------
// Cerrados
// -----------------------------------------------------------------------------

/** El corazón de plantilla, en una caja de 1 × 1 (punta abajo). */
const CORAZON: Punto[] = (() => {
  const crudos: Punto[] = [];
  for (let i = 0; i < 64; i++) {
    const t = (i / 64) * 2 * Math.PI;
    crudos.push([
      16 * Math.sin(t) ** 3,
      -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)),
    ]);
  }
  const c = caja(crudos);
  const enCaja = crudos.map(([x, y]) => [(x - c.x) / c.ancho, (y - c.y) / c.alto] as Punto);
  // repartido por distancia, como el garabato con el que se compara
  return remuestrear([...enCaja, enCaja[0]], 65).slice(0, 64);
})();

/** Los puntos del corazón de plantilla dentro de una caja. */
export const puntosCorazon = (x: number, y: number, ancho: number, alto: number): Punto[] =>
  CORAZON.map(([u, v]) => [x + u * ancho, y + v * alto] as Punto);

/** Cuánto se parece un recorrido cerrado (en caja 1 × 1) al corazón. */
const errorCorazon = (normalizados: readonly Punto[]) => {
  const muestra = normalizados;
  let mejor = Infinity;
  for (const sentido of [1, -1]) {
    for (let desfase = 0; desfase < 64; desfase += 2) {
      let suma = 0;
      for (let i = 0; i < 64; i++) {
        const j = (((sentido * i + desfase) % 64) + 64) % 64;
        suma += distancia(muestra[i], CORAZON[j]);
      }
      mejor = Math.min(mejor, suma / 64);
    }
  }
  return mejor;
};

/** Quita el trozo que se pasa al cerrar: corta donde vuelve más cerca del inicio. */
const cerrar = (puntos: readonly Punto[]) => {
  const total = longitud(puntos);
  let recorrido = 0;
  let mejor = puntos.length - 1;
  let mejorDistancia = distancia(puntos[0], puntos[puntos.length - 1]);
  for (let i = 1; i < puntos.length; i++) {
    recorrido += distancia(puntos[i - 1], puntos[i]);
    if (recorrido < 0.7 * total) {
      continue;
    }
    const d = distancia(puntos[0], puntos[i]);
    if (d < mejorDistancia) {
      mejorDistancia = d;
      mejor = i;
    }
  }
  return puntos.slice(0, mejor + 1);
};

type Candidata = { forma: Forma; error: number };

const reconocerCerrado = (
  puntosCrudos: readonly Punto[],
  depurar?: OpcionesReconocer["depurar"],
): Forma | null => {
  const cerrado = cerrar(puntosCrudos);
  // la vuelta entera repartida en 64 puntos, sin repetir el primero al final
  // (un punto repetido da un ángulo al azar y estropea la cuenta de la vuelta)
  const puntos = remuestrear([...cerrado, cerrado[0]], 65).slice(0, 64);
  const c = caja(puntos);
  const diagonal = Math.hypot(c.ancho, c.alto);
  if (c.ancho === 0 || c.alto === 0) {
    return null;
  }

  // una vuelta y solo una (ni una espiral ni un ocho). Se cuenta sobre el
  // contorno algo simplificado: el temblor en un pico (el de arriba del corazón)
  // puede hacer un bucle diminuto que, contado punto a punto, resta una vuelta.
  const conCierre = [...puntos, puntos[0]];
  const contorno = simplificar(conCierre, 0.03 * diagonal)
    .filter((i) => i < puntos.length)
    .map((i) => puntos[i]);
  let vuelta = 0;
  for (let i = 0; i < contorno.length; i++) {
    const a = contorno[i];
    const b = contorno[(i + 1) % contorno.length];
    const d = contorno[(i + 2) % contorno.length];
    if (distancia(a, b) > 0 && distancia(b, d) > 0) {
      vuelta += giro(angulo(a, b), angulo(b, d));
    }
  }
  const vueltas = Math.abs(vuelta) / (2 * Math.PI);
  if (vueltas < 0.75 || vueltas > 1.35) {
    depurar?.({ vueltas, motivo: "no es una vuelta" });
    return null;
  }

  const candidatas: Candidata[] = [];
  const cx = c.x + c.ancho / 2;
  const cy = c.y + c.alto / 2;

  // esquinas: vértices del contorno simplificado donde gira de verdad
  const indices = simplificar(conCierre, 0.06 * diagonal).filter(
    (i) => i < puntos.length,
  );
  const vertices = indices.map((i) => puntos[i]);
  const giros = vertices.map((v, i) => {
    const antes = vertices[(i - 1 + vertices.length) % vertices.length];
    const despues = vertices[(i + 1) % vertices.length];
    return giro(angulo(antes, v), angulo(v, despues));
  });
  const esquinas = vertices.filter((_, i) => Math.abs(giros[i]) >= (35 * Math.PI) / 180);
  // entrantes: vértices que giran al revés que la vuelta (una nube tiene
  // muchos, un corazón uno, una estrella cinco; un círculo o una caja, ninguno)
  const signoVuelta = Math.sign(vuelta);
  const entrantes = giros.filter(
    (g) => Math.sign(g) === -signoVuelta && Math.abs(g) >= (15 * Math.PI) / 180,
  ).length;

  // elipse de su caja (sin entrantes: una nube no es un círculo)
  if (entrantes === 0) {
    let errorElipse = 0;
    for (const [x, y] of puntos) {
      const r = Math.hypot((x - cx) / (c.ancho / 2), (y - cy) / (c.alto / 2));
      errorElipse += Math.abs(r - 1);
    }
    errorElipse /= puntos.length;
    // en la misma escala que los polígonos (fracción de la diagonal)
    candidatas.push({
      forma: { tipo: "elipse", ...c },
      error: (errorElipse * Math.min(c.ancho, c.alto)) / 2 / diagonal,
    });
  }

  if (esquinas.length === 3 && entrantes === 0) {
    candidatas.push({
      forma: { tipo: "triangulo", vertices: pulirTriangulo(esquinas, c) },
      error: errorPoligono(puntos, esquinas) / diagonal,
    });
  }
  if (esquinas.length === 4 && entrantes === 0) {
    const margen = 0.25 * Math.min(c.ancho, c.alto) + 0.05 * diagonal;
    const cerca = (objetivos: Punto[]) =>
      objetivos.every((o) => esquinas.some((e) => distancia(e, o) <= margen));
    const esquinasCaja: Punto[] = [
      [c.x, c.y],
      [c.x + c.ancho, c.y],
      [c.x + c.ancho, c.y + c.alto],
      [c.x, c.y + c.alto],
    ];
    const centrosLados: Punto[] = [
      [cx, c.y],
      [c.x + c.ancho, cy],
      [cx, c.y + c.alto],
      [c.x, cy],
    ];
    if (cerca(esquinasCaja)) {
      candidatas.push({
        forma: { tipo: "rectangulo", ...c },
        error: errorPoligono(puntos, esquinasCaja) / diagonal,
      });
    } else if (cerca(centrosLados)) {
      candidatas.push({
        forma: { tipo: "rombo", ...c },
        error: errorPoligono(puntos, centrosLados) / diagonal,
      });
    }
  }
  // estrella: 10 vértices que giran de verdad, 5 hacia fuera y 5 hacia dentro,
  // alternos (el primer punto del trazo puede dejar un vértice que no gira)
  const picos = vertices.filter((_, i) => Math.abs(giros[i]) >= (20 * Math.PI) / 180);
  const girosPicos = giros.filter((g) => Math.abs(g) >= (20 * Math.PI) / 180);
  if (picos.length === 10) {
    const signo = Math.sign(vuelta);
    const alterna = girosPicos.every(
      (g, i) => Math.sign(g) !== Math.sign(girosPicos[(i + 1) % girosPicos.length]),
    );
    if (alterna) {
      candidatas.push({
        forma: { tipo: "estrella", vertices: pulirEstrella(picos, girosPicos, signo) },
        error: errorPoligono(puntos, picos) / diagonal,
      });
    }
  }
  const normalizados = puntos.map(
    ([x, y]) => [(x - c.x) / c.ancho, (y - c.y) / c.alto] as Punto,
  );
  if (entrantes >= 1 && entrantes <= 2) {
    const corazon = errorCorazon(normalizados);
    candidatas.push({
      forma: { tipo: "corazon", ...c },
      error: (corazon * Math.min(c.ancho, c.alto)) / diagonal,
    });
  }

  if (!candidatas.length) {
    depurar?.({ vueltas, entrantes, vertices: vertices.length, esquinas: esquinas.length });
    return null;
  }
  candidatas.sort((a, b) => a.error - b.error);
  depurar?.({
    vueltas,
    entrantes,
    vertices: vertices.length,
    esquinas: esquinas.length,
    picos: picos.length,
    candidatas: candidatas.map((x) => `${x.forma.tipo} ${x.error.toFixed(4)}`),
  });
  const [mejor, segunda] = candidatas;
  const maximo: Record<string, number> = {
    elipse: 0.035,
    rectangulo: 0.035,
    rombo: 0.035,
    triangulo: 0.035,
    estrella: 0.03,
    corazon: 0.035,
  };
  if (mejor.error > maximo[mejor.forma.tipo]) {
    return null;
  }
  if (segunda && mejor.error > 0.7 * segunda.error) {
    return null; // sin ventaja clara: no se sabe
  }
  if (mejor.forma.tipo === "elipse") {
    const lado = (c.ancho + c.alto) / 2;
    if (Math.abs(c.ancho - c.alto) / Math.max(c.ancho, c.alto) < 0.12) {
      return { tipo: "elipse", x: cx - lado / 2, y: cy - lado / 2, ancho: lado, alto: lado };
    }
  }
  return mejor.forma;
};

/** Triángulo «perfecto»: base horizontal y punta centrada si casi lo eran. */
const pulirTriangulo = (
  esquinas: readonly Punto[],
  c: { x: number; y: number; ancho: number; alto: number },
): [Punto, Punto, Punto] => {
  const orden = [...esquinas].sort((a, b) => a[1] - b[1]);
  const [arriba, b1, b2] = orden;
  const [izq, der] = b1[0] < b2[0] ? [b1, b2] : [b2, b1];
  if (Math.abs(izq[1] - der[1]) < 0.15 * c.alto) {
    const baseY = (izq[1] + der[1]) / 2;
    const centro = (izq[0] + der[0]) / 2;
    const puntaX = Math.abs(arriba[0] - centro) < 0.15 * c.ancho ? centro : arriba[0];
    return [[puntaX, arriba[1]], [der[0], baseY], [izq[0], baseY]];
  }
  return [esquinas[0], esquinas[1], esquinas[2]];
};

/** Estrella de 5 puntas regular, centrada donde estaba la dibujada. */
const pulirEstrella = (vertices: readonly Punto[], giros: number[], signo: number): Punto[] => {
  const fuera = vertices.filter((_, i) => Math.sign(giros[i]) === signo);
  const dentro = vertices.filter((_, i) => Math.sign(giros[i]) !== signo);
  const cx = vertices.reduce((s, p) => s + p[0], 0) / vertices.length;
  const cy = vertices.reduce((s, p) => s + p[1], 0) / vertices.length;
  const radioFuera = fuera.reduce((s, p) => s + distancia(p, [cx, cy]), 0) / fuera.length;
  const radioDentro = dentro.reduce((s, p) => s + distancia(p, [cx, cy]), 0) / dentro.length;
  // la punta más alta, arriba del todo (como se dibujan casi siempre)
  const arriba = fuera.reduce((m, p) => (p[1] < m[1] ? p : m), fuera[0]);
  const inicio = angulo([cx, cy], arriba);
  const salida: Punto[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? radioFuera : radioDentro;
    const a = inicio + (i * Math.PI) / 5;
    salida.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return salida;
};

// -----------------------------------------------------------------------------
// Entrada
// -----------------------------------------------------------------------------

/** Quita los ganchitos del principio y del final (un tramo corto que tuerce). */
const quitarGanchos = (puntos: readonly Punto[]): Punto[] => {
  const total = longitud(puntos);
  const diagonal = Math.hypot(caja(puntos).ancho, caja(puntos).alto);
  const indices = simplificar(puntos, 0.04 * diagonal);
  let desde = 0;
  let hasta = puntos.length - 1;
  if (indices.length >= 3) {
    const [i0, i1, i2] = indices;
    const tramo = longitud(puntos.slice(i0, i1 + 1));
    const tuerce = Math.abs(giro(angulo(puntos[i0], puntos[i1]), angulo(puntos[i1], puntos[i2])));
    if (tramo < 0.08 * total && tuerce > (50 * Math.PI) / 180) {
      desde = i1;
    }
    const [j2, j1, j0] = indices.slice(-3);
    const tramoFinal = longitud(puntos.slice(j1, j0 + 1));
    const tuerceFinal = Math.abs(giro(angulo(puntos[j2], puntos[j1]), angulo(puntos[j1], puntos[j0])));
    if (tramoFinal < 0.08 * total && tuerceFinal > (50 * Math.PI) / 180) {
      hasta = j1;
    }
  }
  return puntos.slice(desde, hasta + 1);
};

/**
 * Qué forma es un garabato (sus puntos en la escena), o `null` si no está
 * claro o es demasiado pequeño.
 */
export const reconocer = (
  crudos: readonly Punto[],
  { zoom, grosor, escribiendo = false, depurar }: OpcionesReconocer,
): Forma | null => {
  const puntos = crudos.filter(
    (p, i) => i === 0 || distancia(p, crudos[i - 1]) > 0,
  );
  if (puntos.length < 3) {
    return null;
  }
  const c = caja(puntos);
  const lado = Math.max(c.ancho, c.alto);
  const minimo = Math.max(
    (escribiendo ? LADO_MINIMO_ESCRIBIENDO_PX : LADO_MINIMO_PX) / zoom,
    LADO_MINIMO_EN_GROSORES * grosor,
  );
  if (lado < minimo) {
    // una punta de flecha pequeña sí vale: solo cuenta junto a una raya
    // (flecha de dos trazos), así que no hace falta protegerla de las letras
    if (lado >= Math.max(12 / zoom, 1.2 * grosor)) {
      const limpios = remuestrear(puntos, 64);
      const diagonal = Math.hypot(c.ancho, c.alto);
      const punta = buscarPunta(limpios, simplificar(limpios, 0.06 * diagonal));
      if (punta) {
        return punta;
      }
    }
    return null;
  }

  const total = longitud(puntos);
  const hueco = distancia(puntos[0], puntos[puntos.length - 1]);
  const esCerrado = hueco < 0.2 * total && hueco < 0.5 * lado;

  if (esCerrado) {
    return reconocerCerrado(puntos, depurar);
  }

  const limpios = remuestrear(quitarGanchos(puntos), 64);
  if (esRecta(limpios)) {
    const [a, b] = enderezar(limpios[0], limpios[limpios.length - 1]);
    return { tipo: "recta", a, b };
  }
  const diagonal = Math.hypot(caja(limpios).ancho, caja(limpios).alto);
  const vertices = simplificar(limpios, 0.06 * diagonal);
  return (
    // la flecha, SIN quitar ganchos: la última ala parecería uno
    buscarFlecha(remuestrear(puntos, 96), zoom, depurar) ??
    buscarTic(limpios, vertices) ??
    buscarPunta(limpios, vertices)
  );
};

// -----------------------------------------------------------------------------
// Dos trazos
// -----------------------------------------------------------------------------

/** Dónde se cortan dos segmentos (en fracción de cada uno), o `null`. */
const cruce = (a: Punto, b: Punto, c: Punto, d: Punto) => {
  const r: Punto = [b[0] - a[0], b[1] - a[1]];
  const s: Punto = [d[0] - c[0], d[1] - c[1]];
  const denominador = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(denominador) < 1e-9) {
    return null;
  }
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / denominador;
  const u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / denominador;
  return { t, u };
};

/**
 * Cruz: dos rectas parecidas que se cortan cerca de sus mitades, más o menos
 * en perpendicular. Devuelve las dos rectas limpias, o `null`.
 */
export const combinarCruz = (
  primera: { a: Punto; b: Punto },
  segunda: { a: Punto; b: Punto },
): [{ a: Punto; b: Punto }, { a: Punto; b: Punto }] | null => {
  const corte = cruce(primera.a, primera.b, segunda.a, segunda.b);
  if (!corte || corte.t < 0.2 || corte.t > 0.8 || corte.u < 0.2 || corte.u > 0.8) {
    return null;
  }
  const proporcion = distancia(primera.a, primera.b) / distancia(segunda.a, segunda.b);
  const entre = Math.abs((giro(angulo(primera.a, primera.b), angulo(segunda.a, segunda.b)) * 180) / Math.PI);
  const abertura = Math.min(entre, 180 - entre);
  if (proporcion < 0.5 || proporcion > 2 || abertura < 45) {
    return null;
  }
  return [primera, segunda];
};

/**
 * Flecha de dos trazos: una recta y una punta cuyo vértice cae en uno de sus
 * extremos, abierta hacia la recta. La flecha va del otro extremo al vértice.
 */
export const combinarFlecha = (
  recta: { a: Punto; b: Punto },
  punta: { vertice: Punto; alas: readonly [Punto, Punto] },
): { a: Punto; b: Punto } | null => {
  const tamano = Math.max(distancia(punta.vertice, punta.alas[0]), distancia(punta.vertice, punta.alas[1]));
  const largo = distancia(recta.a, recta.b);
  if (largo === 0 || tamano > 0.8 * largo) {
    return null;
  }
  for (const [desde, hasta] of [
    [recta.a, recta.b],
    [recta.b, recta.a],
  ] as const) {
    if (distancia(hasta, punta.vertice) > 0.6 * tamano + 0.05 * largo) {
      continue;
    }
    // las alas, hacia atrás (hacia `desde`) y una a cada lado de la recta
    const dx = (hasta[0] - desde[0]) / largo;
    const dy = (hasta[1] - desde[1]) / largo;
    const lados = punta.alas.map(
      (ala) => (ala[0] - punta.vertice[0]) * -dy + (ala[1] - punta.vertice[1]) * dx,
    );
    const atras = punta.alas.every(
      (ala) => (ala[0] - punta.vertice[0]) * dx + (ala[1] - punta.vertice[1]) * dy < 0,
    );
    if (atras && lados[0] * lados[1] < 0) {
      const [a, b] = enderezar(desde, punta.vertice);
      return { a, b };
    }
  }
  return null;
};
