/**
 * El MINIMAPA (2026-09-28, traído de AI Studio; opción A de Alejandro): las
 * cuentas. PURO (sin imports: se prueba con node, `npm run probar:minimapa`).
 *
 * Tres sitios, cada uno con sus medidas:
 * - la PIZARRA: las coordenadas de Excalidraw;
 * - la VISTA: el trozo de pizarra que se ve en pantalla (`scrollX`, `scrollY`,
 *   el zoom y lo que mide el lienzo);
 * - el MAPA: el recuadro pequeño, en px de pantalla.
 *
 * El mapa enseña lo dibujado y la vista JUNTOS, como el de React Flow (el de AI
 * Studio): si te vas lejos de lo dibujado, el mapa se aleja para que se vean
 * los dos.
 */

export type Caja = { x: number; y: number; ancho: number; alto: number };

export type Vista = { scrollX: number; scrollY: number; zoom: number; ancho: number; alto: number };

/** Cómo cabe la pizarra en el mapa: un punto del mapa = punto × escala + (dx, dy). */
export type Encuadre = { escala: number; dx: number; dy: number };

/** Los topes del zoom de la pizarra (vendor `constants.ts`: MIN_ZOOM y MAX_ZOOM). */
export const ZOOM_MIN = 0.01;
export const ZOOM_MAX = 5;

const acotar = (valor: number, min: number, max: number) => Math.min(max, Math.max(min, valor));

/** El trozo de pizarra que se ve. En Excalidraw, un punto en pantalla = (x + scrollX) × zoom. */
export const cajaDeVista = (v: Vista): Caja => ({
  x: -v.scrollX,
  y: -v.scrollY,
  ancho: v.ancho / v.zoom,
  alto: v.alto / v.zoom,
});

/** La caja que tiene dentro a las dos (sin `b`, la primera). */
export const unir = (a: Caja, b: Caja | null): Caja => {
  if (!b) return a;
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    ancho: Math.max(a.x + a.ancho, b.x + b.ancho) - x,
    alto: Math.max(a.y + a.alto, b.y + b.alto) - y,
  };
};

/**
 * Cómo cabe `mundo` en un mapa de `ancho` × `alto` px, con `margen` px libres
 * por cada lado: lo más grande que quepa entero, y centrado.
 */
export const encuadrar = (mundo: Caja, ancho: number, alto: number, margen: number): Encuadre => {
  const w = Math.max(mundo.ancho, 1e-6);
  const h = Math.max(mundo.alto, 1e-6);
  const escala = Math.max(1e-9, Math.min((ancho - 2 * margen) / w, (alto - 2 * margen) / h));
  return {
    escala,
    dx: (ancho - w * escala) / 2 - mundo.x * escala,
    dy: (alto - h * escala) / 2 - mundo.y * escala,
  };
};

/** Un punto de la pizarra, en el mapa. */
export const aMapa = (e: Encuadre, x: number, y: number) => ({ x: x * e.escala + e.dx, y: y * e.escala + e.dy });

/** Un punto del mapa, en la pizarra. */
export const aPizarra = (e: Encuadre, x: number, y: number) => ({
  x: (x - e.dx) / e.escala,
  y: (y - e.dy) / e.escala,
});

/** Una caja de la pizarra, en el mapa. */
export const cajaEnMapa = (e: Encuadre, c: Caja): Caja => ({
  x: c.x * e.escala + e.dx,
  y: c.y * e.escala + e.dy,
  ancho: c.ancho * e.escala,
  alto: c.alto * e.escala,
});

export const dentro = (c: Caja, x: number, y: number) =>
  x >= c.x && x <= c.x + c.ancho && y >= c.y && y <= c.y + c.alto;

/** El centro de lo que se ve, en la pizarra. */
export const centroDeVista = (v: Vista) => ({
  x: -v.scrollX + v.ancho / (2 * v.zoom),
  y: -v.scrollY + v.alto / (2 * v.zoom),
});

/** El `scrollX`/`scrollY` que deja el punto (x, y) de la pizarra en el centro de la vista. */
export const centrarEn = (x: number, y: number, zoom: number, ancho: number, alto: number) => ({
  scrollX: ancho / (2 * zoom) - x,
  scrollY: alto / (2 * zoom) - y,
});

/**
 * La rueda ENCIMA del mapa (como el de AI Studio, que es `zoomable`): cambia el
 * zoom de la pizarra con la misma cuenta que su rueda (`2^(−deltaY × 0,002)`
 * en píxeles, 0,05 por línea y 1 por página: vendor `scene/pizarraZoom.ts`),
 * dentro de sus topes, y deja quieto el centro de lo que se ve.
 */
export const zoomConRueda = (v: Vista, deltaY: number, deltaMode: number) => {
  const porUnidad = deltaMode === 1 ? 0.05 : deltaMode ? 1 : 0.002;
  const zoom = acotar(v.zoom * 2 ** (-deltaY * porUnidad), ZOOM_MIN, ZOOM_MAX);
  const centro = centroDeVista(v);
  return { zoom, ...centrarEn(centro.x, centro.y, zoom, v.ancho, v.alto) };
};
