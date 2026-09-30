// PIZARRA (2026-09-30, Alejandro: «lo que esté como hecho a mano y no sea recto
// no me gusta»): las flechas y las líneas, SIEMPRE rectas. Excalidraw las
// dibujaba con temblor («artista», roughness 1) y en su punta se notaba: la «>»
// torcida, el punto deforme y la raya doblada. Lo nuevo ya nace recto
// (DEFAULT_ELEMENT_PROPS en constants.ts); esto endereza las de antes al abrir o
// pegar (restore.ts), sin cambiar su versión: abrir no guarda nada.
// PURO: sin imports.

/** ¿Es una flecha o una línea (no un trazo a mano de los lápices)? */
export const pizarraEsLineaRecta = (type: string | undefined) =>
  type === "arrow" || type === "line";

/** Las flechas y líneas con temblor, rectas. La MISMA lista si no había ninguna. */
export const pizarraSinTemblor = <T extends { type: string; roughness?: number }>(
  elementos: readonly T[],
): T[] => {
  if (
    !elementos.some((e) => pizarraEsLineaRecta(e.type) && (e.roughness ?? 0) > 0)
  ) {
    return elementos as T[];
  }
  return elementos.map((e) =>
    pizarraEsLineaRecta(e.type) && (e.roughness ?? 0) > 0
      ? { ...e, roughness: 0 }
      : e,
  );
};
