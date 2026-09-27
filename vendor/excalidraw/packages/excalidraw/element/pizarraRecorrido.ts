// PIZARRA (Plan 7): el texto de una flecha se coge y se desliza a lo largo de
// ella. Aquí, las cuentas del RECORRIDO de la flecha (una lista de puntos),
// PURAS (sin imports ni `enum`) para probarlas con node
// (`npm run probar:recorrido`). Dónde se guarda: `customData.pizarraPosicionTexto`
// del texto, la fracción del largo (0 = el principio, 1 = la punta).

export type PizarraPuntoRecorrido = readonly [number, number];

/** Lo más cerca de las puntas que puede ir el texto (fracción del largo). */
export const PIZARRA_TEXTO_MINIMO = 0.05;
export const PIZARRA_TEXTO_MAXIMO = 0.95;

export const pizarraLimitarFraccion = (f: number) =>
  Math.min(PIZARRA_TEXTO_MAXIMO, Math.max(PIZARRA_TEXTO_MINIMO, f));

/**
 * La fracción guardada en un texto, o `null` si no la tiene (entonces va donde
 * lo pone Excalidraw: en el medio). Si alguien guardó algo fuera de rango, se
 * limita.
 */
export const pizarraFraccionGuardada = (
  customData: Record<string, unknown> | undefined | null,
): number | null => {
  const valor = customData?.pizarraPosicionTexto;
  return typeof valor === "number" && Number.isFinite(valor)
    ? pizarraLimitarFraccion(valor)
    : null;
};

/** El largo acumulado hasta cada punto (el primero, 0). */
export const pizarraLargosAcumulados = (
  puntos: readonly PizarraPuntoRecorrido[],
): number[] => {
  const largos = [0];
  for (let i = 1; i < puntos.length; i++) {
    largos.push(
      largos[i - 1] +
        Math.hypot(
          puntos[i][0] - puntos[i - 1][0],
          puntos[i][1] - puntos[i - 1][1],
        ),
    );
  }
  return largos;
};

/** El punto que está a esa fracción del largo del recorrido. */
export const pizarraPuntoEnFraccion = (
  puntos: readonly PizarraPuntoRecorrido[],
  fraccion: number,
): PizarraPuntoRecorrido => {
  if (puntos.length === 0) {
    return [0, 0];
  }
  if (puntos.length === 1) {
    return puntos[0];
  }
  const largos = pizarraLargosAcumulados(puntos);
  const total = largos[largos.length - 1];
  if (total === 0) {
    return puntos[0];
  }
  const objetivo = Math.min(1, Math.max(0, fraccion)) * total;
  for (let i = 1; i < puntos.length; i++) {
    if (largos[i] >= objetivo) {
      const tramo = largos[i] - largos[i - 1];
      const t = tramo === 0 ? 0 : (objetivo - largos[i - 1]) / tramo;
      return [
        puntos[i - 1][0] + (puntos[i][0] - puntos[i - 1][0]) * t,
        puntos[i - 1][1] + (puntos[i][1] - puntos[i - 1][1]) * t,
      ];
    }
  }
  return puntos[puntos.length - 1];
};

/** La fracción del recorrido más cercana a un punto (su proyección). */
export const pizarraFraccionMasCercana = (
  puntos: readonly PizarraPuntoRecorrido[],
  p: PizarraPuntoRecorrido,
): number => {
  if (puntos.length < 2) {
    return 0.5;
  }
  const largos = pizarraLargosAcumulados(puntos);
  const total = largos[largos.length - 1];
  if (total === 0) {
    return 0.5;
  }
  let mejor = { distancia: Infinity, largo: 0 };
  for (let i = 1; i < puntos.length; i++) {
    const [ax, ay] = puntos[i - 1];
    const [bx, by] = puntos[i];
    const dx = bx - ax;
    const dy = by - ay;
    const tramo2 = dx * dx + dy * dy;
    const t =
      tramo2 === 0
        ? 0
        : Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / tramo2));
    const distancia = Math.hypot(p[0] - (ax + dx * t), p[1] - (ay + dy * t));
    if (distancia < mejor.distancia) {
      mejor = { distancia, largo: largos[i - 1] + Math.sqrt(tramo2) * t };
    }
  }
  return mejor.largo / total;
};

/**
 * Puntos de una curva de Bézier de p0 a p3, con la MISMA cuenta que
 * `getBezierXY` de Excalidraw (que va al revés: t = 1 es p0 y t = 0 es p3).
 */
export const pizarraMuestrearBezier = (
  p0: PizarraPuntoRecorrido,
  p1: PizarraPuntoRecorrido,
  p2: PizarraPuntoRecorrido,
  p3: PizarraPuntoRecorrido,
  pasos = 16,
): PizarraPuntoRecorrido[] => {
  const punto = (t: number): PizarraPuntoRecorrido => {
    const eje = (i: 0 | 1) =>
      Math.pow(1 - t, 3) * p3[i] +
      3 * t * Math.pow(1 - t, 2) * p2[i] +
      3 * Math.pow(t, 2) * (1 - t) * p1[i] +
      p0[i] * Math.pow(t, 3);
    return [eje(0), eje(1)];
  };
  const salida: PizarraPuntoRecorrido[] = [];
  for (let i = 0; i <= pasos; i++) {
    salida.push(punto(1 - i / pasos));
  }
  return salida;
};
