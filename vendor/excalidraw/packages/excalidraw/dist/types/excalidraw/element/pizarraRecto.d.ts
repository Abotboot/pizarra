/** ¿Es una flecha o una línea (no un trazo a mano de los lápices)? */
export declare const pizarraEsLineaRecta: (type: string | undefined) => boolean;
/** Las flechas y líneas con temblor, rectas. La MISMA lista si no había ninguna. */
export declare const pizarraSinTemblor: <T extends {
    type: string;
    roughness?: number | undefined;
}>(elementos: readonly T[]) => T[];
