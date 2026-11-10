// Tablas de ANTES (sin tamaño ni formato por casilla: 2026-11-10, punto 5 B),
// para comprobar que se siguen dibujando EXACTAMENTE igual (probar-tabla.mjs).
// Las huellas se sacaron con el código de antes del cambio.

const rojo = { color: "#e03131", grosor: 3 };

export const TABLAS_DE_ANTES = [
  ["sencilla", { celdas: [[{ texto: "Tarea" }, { texto: "Estado" }], [{ texto: "Web" }, { texto: "Hecho" }]] }, 300, 80],
  [
    "partida y cortada",
    {
      celdas: [
        [{ texto: "Nombre" }, { texto: "Notas" }],
        [{ texto: "Una tarea con un nombre larguísimo que no cabe de ninguna manera" }, { texto: "uno\ndos\n\ntres  cuatro" }],
        [{ texto: "supercalifragilisticoespialidoso" }, { texto: "  con espacios delante" }],
      ],
    },
    320,
    130,
  ],
  [
    "modo datos",
    {
      celdas: [
        [{ texto: "Tarea" }, { texto: "Horas" }, { texto: "Estado" }, { texto: "Día" }],
        [{ texto: "Web" }, { texto: "12" }, { texto: "En curso" }, { texto: "2026-09-29" }],
        [{ texto: "Logo" }, { texto: "3,5" }, { texto: "Hecho" }, { texto: "" }],
      ],
      datos: { tipos: ["texto", "numero", "estado", "fecha"], orden: { columna: 1, ascendente: false }, apagadas: [2] },
    },
    560,
    120,
  ],
  [
    "estilos de casilla",
    {
      celdas: [
        [{ texto: "Cabecera blanca", relleno: "#ffffff" }, { texto: "Centro", alinear: "center" }],
        [
          { texto: "negrita cursiva", negrita: true, cursiva: true, color: "#1971c2" },
          { texto: "subrayado y tachado", subrayado: true, tachado: true, alinear: "right", relleno: "#1b1b1f" },
        ],
      ],
      estilo: { cabecera: true, colorCabecera: "#1b1b1f", rayas: true, borde: "#ced4da", grosor: 2 },
      tam: 24,
    },
    420,
    120,
  ],
  [
    "bordes y resaltado",
    {
      celdas: [
        [{ texto: "A", bordes: { arriba: rojo, abajo: rojo, izquierda: rojo, derecha: rojo } }, { texto: "B" }],
        [
          { texto: "Resaltado a medias", resaltados: [{ desde: 0, hasta: 9, color: "#fff0a6" }] },
          { texto: "D", bordes: { izquierda: { color: "#000000", grosor: 0 } } },
        ],
      ],
      estilo: { cabecera: false, colorCabecera: "#1b1b1f", rayas: true, borde: "#ced4da" },
    },
    260,
    90,
  ],
];

export const tablaDeAntes = (datos) => ({
  type: "rectangle",
  customData: {
    pizarraTabla: {
      columnas: datos.celdas[0].map(() => 1),
      filas: datos.celdas.map(() => 1),
      estilo: { cabecera: true, colorCabecera: "#1b1b1f", rayas: false, borde: "#ced4da" },
      tam: 16,
      ...datos,
    },
  },
});
