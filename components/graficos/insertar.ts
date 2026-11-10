import { PIZARRA_GRAFICO_COLORES, type PizarraGrafico } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { meterPieza } from "../piezas/insertar";
import { paletasGrafico } from "./paletas";
import { letraDeLoNuevo } from "../temas/aplicarTema";
import { coloresDelTema, estiloElegido } from "../temas/eleccion";

/**
 * «Más elementos» → Gráfico (Plan 13): uno de barras con datos de ejemplo, en
 * el centro de lo que se ve (360 × 240 en la pizarra, con cualquier zoom). Los datos, el tipo y los
 * colores se cambian en su barra de encima (components/piezas/BarraPieza.tsx);
 * lo dibuja vendor element/pizarraGrafico.ts. Los colores, los del tema de la
 * pizarra si tiene uno (components/temas/).
 */

export const GRAFICO_DE_EJEMPLO: PizarraGrafico = {
  tipo: "barras",
  datos: [
    { etiqueta: "Ene", valor: 12 },
    { etiqueta: "Feb", valor: 19 },
    { etiqueta: "Mar", valor: 15 },
    { etiqueta: "Abr", valor: 24 },
  ],
  colores: PIZARRA_GRAFICO_COLORES,
  valores: true,
};

export const insertarGrafico = (api: ExcalidrawImperativeAPI) => {
  const tema = coloresDelTema();
  meterPieza(api, {
    ancho: 360,
    alto: 240,
    strokeColor: tema?.tinta ?? "#1b1b1f",
    // los colores de la paleta «Del tema», en su mismo orden (así sale marcada)
    // la letra de lo nuevo (Noto Sans de fábrica, o la del estilo: 2026-11-10)
    customData: {
      pizarraGrafico: {
        ...GRAFICO_DE_EJEMPLO,
        colores: tema ? paletasGrafico()[0].colores : GRAFICO_DE_EJEMPLO.colores,
        letra: letraDeLoNuevo(estiloElegido()),
      },
    },
  });
};
