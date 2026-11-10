/** Cuántos niveles de grupos caben (un grupo suelto es el nivel 1). */
export declare const PIZARRA_GRUPOS_MAX_NIVELES = 5;
/** Lo mínimo que hace falta saber de un elemento (los de Excalidraw lo cumplen). */
export type PizarraNodoGrupo = {
    id: string;
    type: string;
    frameId?: string | null;
    isDeleted?: boolean;
    containerId?: string | null;
};
/** Un mapa por id (un `Map`, o el `ElementsMap` de Excalidraw). */
export type PizarraMapaGrupos<T extends PizarraNodoGrupo = PizarraNodoGrupo> = {
    get(id: string): T | undefined;
};
/** ¿Es un grupo (un marco)? */
export declare const pizarraEsGrupoNodo: (nodo: PizarraNodoGrupo | null | undefined) => boolean;
/**
 * El grupo del que cuelga de verdad: el de su `frameId`, si existe, es un grupo
 * y no es él mismo. Si no, `null` (suelto).
 */
export declare const pizarraPadreGrupo: (nodo: PizarraNodoGrupo, mapa: PizarraMapaGrupos) => string | null;
/**
 * Los grupos de fuera de un elemento, del más CERCANO (su grupo) al de más
 * fuera. Vacío si está suelto. Sirve para cualquier elemento, no solo grupos.
 */
export declare const pizarraAntepasadosGrupo: (id: string, mapa: PizarraMapaGrupos) => string[];
/** Lo que cuelga DIRECTAMENTE de cada grupo, en el orden de la lista. */
export declare const pizarraHijosPorGrupo: <T extends PizarraNodoGrupo>(elementos: Iterable<T>) => Map<string, T[]>;
/**
 * Los ids de todo lo que hay dentro de un grupo, a cualquier profundidad (sus
 * cosas, sus grupos y lo de dentro de ellos), sin él. En el orden de la lista
 * dentro de cada nivel.
 */
export declare const pizarraDescendientesGrupo: (id: string, elementos: Iterable<PizarraNodoGrupo>) => string[];
/**
 * Lo mismo para VARIOS grupos a la vez (recorre la lista una sola vez), sin
 * repetir y sin ellos (salvo si uno está dentro de otro de los pedidos).
 */
export declare const pizarraDescendientesDeGrupos: (ids: readonly string[], elementos: Iterable<PizarraNodoGrupo>) => string[];
/** En qué nivel está un grupo: 1 = suelto (no está dentro de ninguno). */
export declare const pizarraProfundidadGrupo: (id: string, mapa: PizarraMapaGrupos) => number;
/** Cuántos niveles ocupa un grupo con los grupos que tiene dentro: 1 = sin grupos dentro. */
export declare const pizarraAlturaGrupo: (id: string, elementos: Iterable<PizarraNodoGrupo>) => number;
/**
 * ¿Por qué NO pueden ir estas cosas (`ids`) dentro del grupo `destino`? `null`
 * si pueden. `destino` `null` = sueltas, que siempre vale. Con `envolver`, se
 * meten en un grupo NUEVO que va dentro de `destino` («Agrupar»): ese grupo
 * nuevo también cuenta un nivel. El texto sale tal cual en la barra (botón
 * apagado), en el atajo y en el MCP.
 */
export declare const pizarraMotivoNoPuedeIrDentro: (elementos: Iterable<PizarraNodoGrupo>, ids: readonly string[], destino: string | null, envolver?: boolean) => string | null;
/**
 * El grupo más cercano que contiene a TODOS esos elementos (cada uno, en el
 * suyo o más fuera), o `null` si no hay ninguno común. Es donde va el grupo
 * nuevo al agruparlos: si estaban dentro del grupo X, el nuevo queda dentro de X.
 */
export declare const pizarraGrupoComun: (ids: readonly string[], mapa: PizarraMapaGrupos) => string | null;
/**
 * «Agrupar» lo elegido (`ids`): dónde iría el grupo nuevo (`destino`, el grupo
 * común de lo elegido) y, si no se puede, por qué (`motivo`; `null` si se puede).
 */
export declare const pizarraAgruparEn: (elementos: Iterable<PizarraNodoGrupo>, ids: readonly string[]) => {
    destino: string | null;
    motivo: string | null;
};
/**
 * De varios grupos (los que hay bajo un punto), el más INTERIOR: el que está a
 * más niveles de profundidad. Si empatan, el de más arriba en las capas (el
 * último de la lista, que es el que se ve encima).
 */
export declare const pizarraGrupoMasInterior: <T extends PizarraNodoGrupo>(candidatos: readonly T[], mapa: PizarraMapaGrupos) => T | null;
/** ¿Hay algún grupo dentro de otro? (sin contar lo borrado) */
export declare const pizarraHayGruposAnidados: (elementos: readonly PizarraNodoGrupo[]) => boolean;
/**
 * El ORDEN de las capas con grupos dentro de grupos. Excalidraw pone lo de
 * dentro de un marco JUSTO ANTES del marco ([cosa, hijo, hijo, marco, cosa]).
 * Con grupos dentro, lo mismo a cada nivel: lo de dentro de un grupo interior
 * va justo antes de él, y él (con lo suyo) justo antes del de fuera:
 * [nieto, nieto, interior, hijo, exterior]. Cada grupo de más fuera se queda
 * donde estaba en las capas; lo de dentro mantiene su orden.
 *
 * Devuelve la MISMA lista si no hay grupos dentro de grupos (lo normal: así no
 * cambia nada de lo de siempre) o si ya está en orden.
 */
export declare const pizarraOrdenarConGrupos: <T extends PizarraNodoGrupo>(elementos: readonly T[]) => readonly T[];
/** Lo que dice el nombre de un grupo: cuántos grupos y cuántas cosas tiene dentro. */
export type PizarraCuentaGrupo = {
    /** grupos directamente dentro */
    grupos: number;
    /** cosas (no grupos) directamente dentro */
    cosas: number;
    /** cosas (no grupos) a cualquier profundidad: lo que se esconde al plegarlo */
    cosasEnTotal: number;
};
/**
 * La cuenta de cada grupo (sin los textos de dentro de una forma, que van con
 * ella, ni lo borrado).
 */
export declare const pizarraCuentasDeGrupos: (elementos: Iterable<PizarraNodoGrupo>) => Map<string, PizarraCuentaGrupo>;
/**
 * El texto de la cuenta. Desplegado: lo de dentro directamente («3 grupos»,
 * «2 grupos · 1 cosa», «3 cosas»). Plegado (`plegado`), todo lo que esconde:
 * «3 grupos · 5 cosas». Vacío: «0 cosas».
 */
export declare const pizarraTextoCuentaGrupo: (cuenta: PizarraCuentaGrupo | undefined, plegado?: boolean) => string;
