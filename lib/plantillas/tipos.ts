import type { PiezaSimple, TextoRico } from "../mcp/esquemas";

/**
 * Plan 19 (plantillas): lo que comparten las piezas del motor. Todo PURO: se
 * prueba con node (`npm run probar:plantillas`) con una medida falsa, y en la
 * pestaña se mide de verdad (components/mcp/medir.ts).
 */

export type Caja = { x: number; y: number; ancho: number; alto: number };

/** Lo que se pide medir: un texto con su letra y su tamaño, partido a `ancho` si se da. */
export type PeticionMedida = {
  texto: TextoRico;
  letra: string;
  tamano: number;
  negrita?: boolean;
  /** si se da, el texto se parte en líneas a este ancho */
  ancho?: number;
};

/** Lo que mide: su caja y la palabra más ancha (una palabra nunca se parte). */
export type Medida = { ancho: number; alto: number; palabra: number };

export type Medir = (p: PeticionMedida) => Medida;

/**
 * Una pieza ya colocada. `fondo`: está DETRÁS de otras a propósito (el marco de
 * una tarjeta, un carril): no cuenta como «se pisan». `letras`: los tamaños de
 * letra que se verán (para el repaso). `extremos`: los de una flecha o línea.
 */
export type Nodo = {
  pieza: PiezaSimple;
  caja: Caja;
  fondo?: boolean;
  letras?: number[];
  extremos?: { a: [number, number]; b: [number, number]; control?: [number, number]; desde?: string; hasta?: string };
};

/** Un trozo del tablero ya hecho: sus piezas (en orden: lo de detrás, primero) y su caja. */
export type Hecho = { nodos: Nodo[]; caja: Caja };

/** Lo que devuelve una plantilla: sus piezas, su caja y lo que haya que avisar. */
export type Lienzo = Hecho & { avisos: string[] };
