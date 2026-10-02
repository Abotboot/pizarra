/**
 * PIZARRA (Plan 13): lo que DIBUJAN las piezas de la Pizarra (gráficos y
 * tablas), como una lista de trazos sencillos. Sus cuentas (pizarraGrafico.ts,
 * pizarraTabla.ts) devuelven esta lista y el pintado la pasa al lienzo o al SVG
 * (renderer/pizarraPiezas.ts): así la pantalla, la miniatura, el PNG y el SVG
 * salen iguales.
 *
 * Todo en las coordenadas de la caja de la pieza (0, 0 arriba a la izquierda).
 * Sin imports: las cuentas de las piezas solo importan de aquí sus TIPOS (así
 * se prueban con node) y reciben las herramientas de letra (`PizarraLetra`).
 */

export type PizarraTrazo =
  | {
      t: "rect";
      x: number;
      y: number;
      ancho: number;
      alto: number;
      relleno?: string;
      borde?: string;
      grosor?: number;
      radio?: number;
      opacidad?: number;
    }
  | {
      t: "linea";
      puntos: readonly (readonly [number, number])[];
      color: string;
      grosor: number;
      discontinua?: boolean;
      opacidad?: number;
    }
  | {
      t: "circulo";
      x: number;
      y: number;
      r: number;
      relleno: string;
      borde?: string;
      grosor?: number;
    }
  | {
      /** un trozo de tarta o de anillo: de `desde` a `hasta` (radianes, 0 = arriba, en el sentido del reloj) */
      t: "sector";
      x: number;
      y: number;
      r: number;
      /** el hueco del anillo (0 en la tarta) */
      r0: number;
      desde: number;
      hasta: number;
      relleno: string;
      borde?: string;
    }
  | {
      t: "texto";
      x: number;
      y: number;
      texto: string;
      tam: number;
      color: string;
      alinear: "left" | "center" | "right";
      /** `y` es el medio de la letra (middle) o su renglón (alphabetic) */
      base: "middle" | "alphabetic";
      negrita?: boolean;
      cursiva?: boolean;
      /** recortar a este rectángulo (lo que no cabe en una casilla) */
      recorte?: { x: number; y: number; ancho: number; alto: number };
      opacidad?: number;
      /**
       * PIZARRA (Plan 23): qué texto es dentro de su pieza (`etiqueta:3`) y el
       * texto ENTERO antes de cortarlo con «…». Con esto el subrayador sabe a qué
       * texto de un gráfico se aplica una raya (pizarraGrafico.ts).
       */
      clave?: string;
      completo?: string;
    };

/** Lo que mide un texto: su ancho en px con esa letra. */
export type PizarraMedir = (
  texto: string,
  tam: number,
  negrita?: boolean,
  cursiva?: boolean,
) => number;

/**
 * Las herramientas de letra que reciben las cuentas de las piezas (se las da
 * el pintado, que sabe medir con la letra de verdad): medir un texto y
 * cortarlo con «…» para que quepa.
 */
export type PizarraLetra = {
  medir: PizarraMedir;
  cortar: (
    texto: string,
    ancho: number,
    tam: number,
    negrita?: boolean,
  ) => string;
};

/** Las herramientas de letra a partir de una forma de medir. */
export const pizarraLetra = (medir: PizarraMedir): PizarraLetra => ({
  medir,
  cortar: (texto, ancho, tam, negrita) =>
    pizarraCortar(texto, ancho, (t) => medir(t, tam, negrita)),
});

/**
 * Corta un texto con «…» para que quepa en `ancho` (con esa letra). Si ni la
 * primera letra cabe, vacío.
 */
export const pizarraCortar = (
  texto: string,
  ancho: number,
  medir: (t: string) => number,
) => {
  if (medir(texto) <= ancho) {
    return texto;
  }
  const letras = Array.from(texto);
  let bajo = 0;
  let alto = letras.length;
  while (bajo < alto) {
    const medio = Math.ceil((bajo + alto) / 2);
    if (medir(`${letras.slice(0, medio).join("").trimEnd()}…`) <= ancho) {
      bajo = medio;
    } else {
      alto = medio - 1;
    }
  }
  return bajo ? `${letras.slice(0, bajo).join("").trimEnd()}…` : "";
};
