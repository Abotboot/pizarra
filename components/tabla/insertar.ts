import { PIZARRA_ESTILO_TABLA, type PizarraTabla } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { meterPieza } from "../piezas/insertar";
import { letraDeLoNuevo } from "../temas/aplicarTema";
import { coloresDelTema, estiloElegido } from "../temas/eleccion";
import { rayasTablaDe } from "../temas/paletas";

/**
 * «Más elementos» → Tabla (Plan 13): una de 3 × 3 con la cabecera escrita, en
 * el centro de lo que se ve (360 × 120 y letra 16 en la pizarra, con cualquier zoom).
 * Doble clic o Enter para escribir en sus casillas (components/tabla/
 * EditorTabla.tsx); la dibuja vendor element/pizarraTabla.ts.
 */

export const tablaVacia = (
  filas: number,
  columnas: number,
  tam: number,
  colorCabecera?: string,
  // las rayas, del tema (2026-09-29): antes, el gris de fábrica en cualquier tema
  borde?: string,
): PizarraTabla => ({
  columnas: Array.from({ length: columnas }, () => 1),
  filas: Array.from({ length: filas }, () => 1),
  celdas: Array.from({ length: filas }, (_, f) =>
    Array.from({ length: columnas }, (_, c) => ({ texto: f === 0 ? `Columna ${c + 1}` : "" })),
  ),
  estilo: { ...PIZARRA_ESTILO_TABLA, ...(colorCabecera ? { colorCabecera } : {}), ...(borde ? { borde } : {}) },
  tam,
});

export const insertarTabla = (api: ExcalidrawImperativeAPI) => {
  const tema = coloresDelTema();
  meterPieza(api, {
    ancho: 360,
    alto: 120,
    strokeColor: tema?.tinta ?? "#1b1b1f",
    backgroundColor: "#ffffff",
    // la letra de lo nuevo (Noto Sans de fábrica, o la del estilo: 2026-11-10)
    customData: {
      pizarraTabla: {
        ...tablaVacia(3, 3, 16, tema?.tinta, tema ? rayasTablaDe(tema) : undefined),
        letra: letraDeLoNuevo(estiloElegido()),
      },
    },
  });
};
