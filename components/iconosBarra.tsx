/**
 * Los iconos de la barra NUEVA (components/BarraHerramientas.tsx), opción B
 * «todo en negro» que eligió Alejandro el 2026-09-27.
 *
 * Dos orígenes, y los dos se pueden usar sin problemas de licencia:
 * - Los de EXCALIDRAW (Bloquear, Dibujo, Flecha, Línea, Borrador): los mismos
 *   trazos que su barra, copiados de `vendor/excalidraw/.../components/icons.tsx`
 *   (licencia MIT; su aviso sigue en `vendor/excalidraw/LICENSE`).
 * - Los REDIBUJADOS aquí desde cero (Selección, Formas, Notas, Texto, Adjuntar,
 *   Grupo). Y los cuatro logos de «Redes sociales», de Tabler (MIT):
 *   la idea viene de Canva y del Canvas de AI Studio, pero a propósito NO son
 *   copias (lo pidió Alejandro, para no tener problemas legales). Los de Canva
 *   son suyos; el de Adjuntar de AI Studio lo había sacado de svgrepo.com. El
 *   de Grupo (opción B, 2026-09-28): una carpeta con «+», como la del Grupo de
 *   AI Studio, dibujada aquí.
 *
 * Todos van con `currentColor`: toman el color de icono de Excalidraw y cambian
 * solos con el tema. Lo que tiene que parecer «un hueco» (el borde entre el
 * cuadrado y el círculo de Formas, las rayas de Notas) va con
 * `var(--pizarra-fondo)`, el fondo del botón, que cambia al pasar el ratón.
 */

const TABLER = {
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const GRIS = "#8a8f94";

export function IconoCandadoAbierto() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" {...TABLER}>
      <path
        d="M13.542 8.542H6.458a2.5 2.5 0 0 0-2.5 2.5v3.75a2.5 2.5 0 0 0 2.5 2.5h7.084a2.5 2.5 0 0 0 2.5-2.5v-3.75a2.5 2.5 0 0 0-2.5-2.5Z"
        strokeWidth="1.25"
      />
      <path d="M10 13.958a1.042 1.042 0 1 0 0-2.083 1.042 1.042 0 0 0 0 2.083Z" strokeWidth="1.25" />
      <mask
        id="pizarra-candado-abierto"
        style={{ maskType: "alpha" }}
        maskUnits="userSpaceOnUse"
        x={6}
        y={1}
        width={9}
        height={9}
      >
        <path
          stroke="none"
          d="M6.399 9.561V5.175c0-.93.401-1.823 1.116-2.48a3.981 3.981 0 0 1 2.693-1.028c1.01 0 1.98.37 2.694 1.027.715.658 1.116 1.55 1.116 2.481"
          fill="#fff"
        />
      </mask>
      <g mask="url(#pizarra-candado-abierto)">
        <path
          stroke="none"
          d="M5.149 9.561v1.25h2.5v-1.25h-2.5Zm5.06-7.894V.417v1.25Zm2.559 3.508v1.25h2.5v-1.25h-2.5ZM7.648 8.51V5.175h-2.5V8.51h2.5Zm0-3.334c0-.564.243-1.128.713-1.561L6.668 1.775c-.959.883-1.52 2.104-1.52 3.4h2.5Zm.713-1.561a2.732 2.732 0 0 1 1.847-.697v-2.5c-1.31 0-2.585.478-3.54 1.358L8.36 3.614Zm1.847-.697c.71 0 1.374.26 1.847.697l1.694-1.839a5.231 5.231 0 0 0-3.54-1.358v2.5Zm1.847.697c.47.433.713.997.713 1.561h2.5c0-1.296-.56-2.517-1.52-3.4l-1.693 1.839Z"
          fill="currentColor"
        />
      </g>
    </svg>
  );
}

export function IconoCandadoCerrado() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" {...TABLER}>
      <g strokeWidth="1.25">
        <path d="M13.542 8.542H6.458a2.5 2.5 0 0 0-2.5 2.5v3.75a2.5 2.5 0 0 0 2.5 2.5h7.084a2.5 2.5 0 0 0 2.5-2.5v-3.75a2.5 2.5 0 0 0-2.5-2.5Z" />
        <path d="M10 13.958a1.042 1.042 0 1 0 0-2.083 1.042 1.042 0 0 0 0 2.083Z" />
        <path d="M6.667 8.333V5.417C6.667 3.806 8.159 2.5 10 2.5c1.841 0 3.333 1.306 3.333 2.917v2.916" />
      </g>
    </svg>
  );
}

/** Redibujado: la flecha del ratón con los lados rectos (la de Canva, curvos). */
export function IconoSeleccion() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
      <path d="M4.5 4.5l15 5.9-6.7 2.4-2.4 6.7Z" />
    </svg>
  );
}

/**
 * «Láser» (2026-09-28, opción B de la maqueta, dada la vuelta a petición de
 * Alejandro para que apunte como la flecha de Selección): un puntero de mano
 * con su rayo y el punto de luz, dibujado aquí. Es también su cursor (vendor:
 * cursor.ts).
 */
export function IconoLaser() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...TABLER} strokeWidth="1.5">
      <g transform="translate(24 0) scale(-1 1)">
        <g transform="rotate(-45 9 15)">
          <rect x="2.5" y="13" width="11" height="4" rx="2" />
          <path d="M6 15h1.5" />
        </g>
        <path d="M13.6 10.4l2.6-2.6" strokeDasharray="1.2 2.2" />
        <circle cx="18.6" cy="5.4" r="1.9" fill="currentColor" stroke="none" />
      </g>
    </svg>
  );
}

/**
 * «Apuntes» (Plan 10, 2026-09-28, opción A de la maqueta): tres rayas de
 * texto y un lápiz, como el de las «Notas» de Canva, dibujado aquí.
 */
export function IconoApuntes() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...TABLER} strokeWidth="1.5">
      <path d="M4 6h12M4 10h9M4 14h6" />
      <path d="M13.5 19.5l1-3.5 5.5-5.5a1.6 1.6 0 0 1 2.3 2.3l-5.5 5.5z" />
    </svg>
  );
}

export function IconoDibujo() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" {...TABLER}>
      <g strokeWidth="1.25">
        <path
          clipRule="evenodd"
          d="m7.643 15.69 7.774-7.773a2.357 2.357 0 1 0-3.334-3.334L4.31 12.357a3.333 3.333 0 0 0-.977 2.357v1.953h1.953c.884 0 1.732-.352 2.357-.977Z"
        />
        <path d="m11.25 5.417 3.333 3.333" />
      </g>
    </svg>
  );
}

/** Redibujado: el círculo detrás, a la DERECHA, y un hueco entre los dos. */
export function IconoFormas() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="15" cy="9" r="6" fill={GRIS} />
      <rect
        x="3"
        y="9"
        width="12"
        height="12"
        rx="2.5"
        fill="currentColor"
        stroke="var(--pizarra-fondo)"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function IconoFlecha() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...TABLER}>
      <g strokeWidth="1.5">
        <line x1="5" y1="12" x2="19" y2="12" />
        <line x1="15" y1="16" x2="19" y2="12" />
        <line x1="15" y1="8" x2="19" y2="12" />
      </g>
    </svg>
  );
}

export function IconoLinea() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" {...TABLER}>
      <path d="M4.167 10h11.666" strokeWidth="1.5" />
    </svg>
  );
}

/** Redibujado: una nota con la esquina doblada y dos rayas «escritas». */
export function IconoNotas() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none">
      <path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8.5L14.5 20H6a2 2 0 0 1-2-2Z" fill="currentColor" />
      <path d="M14.5 20v-3.5a2 2 0 0 1 2-2H20Z" fill={GRIS} />
      <path d="M7.5 8.5h9M7.5 12h6" stroke="var(--pizarra-fondo)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** Redibujado: una «T» con remates arriba y sin pie. */
export function IconoTexto() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...TABLER} strokeWidth="2.2">
      <path d="M5.5 7.5V5h13v2.5M12 5v14.5" />
    </svg>
  );
}

export function IconoBorrador() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...TABLER}>
      <g strokeWidth="1.5">
        <path d="M19 20h-10.5l-4.21 -4.3a1 1 0 0 1 0 -1.41l10 -10a1 1 0 0 1 1.41 0l5 5a1 1 0 0 1 0 1.41l-9.2 9.3" />
        <path d="M18 13.3l-6.3 -6.3" />
      </g>
    </svg>
  );
}

/** Redibujado: una flecha que sale de una bandeja. */
export function IconoAdjuntar() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...TABLER} strokeWidth="1.5">
      <path d="M12 14.5V4.5M7.5 9l4.5-4.5L16.5 9M4 14v3.5a2.5 2.5 0 0 0 2.5 2.5h11a2.5 2.5 0 0 0 2.5-2.5V14" />
    </svg>
  );
}

/**
 * Redes sociales (Plan 11, icono A de la maqueta, «como Poppy»): los cuatro
 * logos en 2 × 2 (Instagram, TikTok / YouTube, X). Son los de Tabler (MIT, el
 * mismo juego de iconos que los paneles) a la mitad, llenando la caja como el
 * resto de iconos, con el trazo compensado para que se vea como ellos.
 */
export function IconoRedes() {
  const logo = (x: number, y: number, rutas: string[], relleno?: string) => (
    <g transform={`translate(${x} ${y}) scale(0.5)`} strokeWidth="3">
      {rutas.map((d) => (
        <path key={d} d={d} fill={relleno === d ? "currentColor" : "none"} />
      ))}
    </g>
  );
  const triangulo = "M10 9l5 3l-5 3l0 -6";
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...TABLER}>
      {logo(-0.5, -0.5, [
        "M4 8a4 4 0 0 1 4 -4h8a4 4 0 0 1 4 4v8a4 4 0 0 1 -4 4h-8a4 4 0 0 1 -4 -4l0 -8",
        "M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0",
      ])}
      {logo(11.5, -0.5, [
        "M21 7.917v4.034a9.948 9.948 0 0 1 -5 -1.951v4.5a6.5 6.5 0 1 1 -8 -6.326v4.326a2.5 2.5 0 1 0 4 2v-11.5h4.083a6.005 6.005 0 0 0 4.917 4.917",
      ])}
      {logo(-0.5, 11.5, ["M2 8a4 4 0 0 1 4 -4h12a4 4 0 0 1 4 4v8a4 4 0 0 1 -4 4h-12a4 4 0 0 1 -4 -4v-8", triangulo], triangulo)}
      {logo(11.5, 11.5, ["M4 4l11.733 16h4.267l-11.733 -16l-4.267 0", "M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772"])}
    </svg>
  );
}

/** Grupo (Plan 8): una carpeta con «+». */
export function IconoGrupo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...TABLER} strokeWidth="1.5">
      <path d="M3.5 7.5a2 2 0 0 1 2-2h3.6c.5 0 .9.2 1.3.5l1.2 1.2c.3.3.8.5 1.3.5h5.6a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
      <path d="M12 10.5v5M9.5 13h5" />
    </svg>
  );
}

/**
 * «Más elementos» (Plan 13, maqueta aprobada 1 B): un «+» al final de la
 * barra, detrás de una raya, como el de Miro. Dibujado aquí.
 */
export function IconoMas() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...TABLER} strokeWidth="1.5">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
