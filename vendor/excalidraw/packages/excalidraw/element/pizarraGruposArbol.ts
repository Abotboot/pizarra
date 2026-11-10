// PIZARRA (grupos dentro de grupos, 2026-11-10): el ÁRBOL de los grupos. Un
// «Grupo» de la Pizarra es un marco (frame) de Excalidraw, y desde ahora un
// marco puede ir DENTRO de otro: su `frameId` apunta al grupo de fuera (lo mismo
// que cualquier otra cosa de dentro). Aquí, lo que necesita saber todo lo demás
// (pintar, mover, borrar, plegar, la lista de grupos, el MCP): de quién cuelga
// cada cosa, sus antepasados y descendientes, en qué nivel está, cuántos niveles
// ocupa, si cabe un grupo dentro de otro (nunca dentro de sí mismo ni de uno de
// los suyos, y con TOPE de niveles), el grupo más interior bajo el ratón, el
// orden de las capas y el contador del nombre.
//
// PURO y SIN imports a propósito: se prueba con node sin compilar
// (`npm run probar:grupos`), y lo puede mirar cualquiera sin crear ciclos. Las
// reglas están calcadas de las del árbol de carpetas (lib/carpetas.ts).
//
// Si alguna vez hubiera un bucle (A dentro de B y B dentro de A: no debería
// existir), nada desaparece: los que están en él cuentan como sueltos.

/** Cuántos niveles de grupos caben (un grupo suelto es el nivel 1). */
export const PIZARRA_GRUPOS_MAX_NIVELES = 5;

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
export const pizarraEsGrupoNodo = (
  nodo: PizarraNodoGrupo | null | undefined,
): boolean => !!nodo && (nodo.type === "frame" || nodo.type === "magicframe");

/**
 * El grupo del que cuelga de verdad: el de su `frameId`, si existe, es un grupo
 * y no es él mismo. Si no, `null` (suelto).
 */
export const pizarraPadreGrupo = (
  nodo: PizarraNodoGrupo,
  mapa: PizarraMapaGrupos,
): string | null => {
  const padre = nodo.frameId;
  if (!padre || padre === nodo.id) {
    return null;
  }
  return pizarraEsGrupoNodo(mapa.get(padre)) ? padre : null;
};

/** ¿Está metido en un bucle (subiendo de grupo en grupo vuelve a él)? */
const enBucle = (nodo: PizarraNodoGrupo, mapa: PizarraMapaGrupos) => {
  const vistos = new Set<string>([nodo.id]);
  let padre = pizarraPadreGrupo(nodo, mapa);
  while (padre) {
    if (padre === nodo.id) {
      return true;
    }
    if (vistos.has(padre)) {
      return false; // un bucle más arriba, que no le incluye
    }
    vistos.add(padre);
    const siguiente = mapa.get(padre);
    padre = siguiente ? pizarraPadreGrupo(siguiente, mapa) : null;
  }
  return false;
};

/** El padre, pero `null` si está en un bucle (así nadie se pierde). */
const padreSeguro = (nodo: PizarraNodoGrupo, mapa: PizarraMapaGrupos) =>
  enBucle(nodo, mapa) ? null : pizarraPadreGrupo(nodo, mapa);

/**
 * Los grupos de fuera de un elemento, del más CERCANO (su grupo) al de más
 * fuera. Vacío si está suelto. Sirve para cualquier elemento, no solo grupos.
 */
export const pizarraAntepasadosGrupo = (
  id: string,
  mapa: PizarraMapaGrupos,
): string[] => {
  const camino: string[] = [];
  const vistos = new Set<string>([id]);
  let actual = mapa.get(id);
  while (actual) {
    const padre = pizarraPadreGrupo(actual, mapa);
    if (!padre || vistos.has(padre)) {
      break;
    }
    camino.push(padre);
    vistos.add(padre);
    actual = mapa.get(padre);
  }
  return camino;
};

/** Lo que cuelga DIRECTAMENTE de cada grupo, en el orden de la lista. */
export const pizarraHijosPorGrupo = <T extends PizarraNodoGrupo>(
  elementos: Iterable<T>,
): Map<string, T[]> => {
  const lista = [...elementos];
  const mapa = new Map(lista.map((e) => [e.id, e]));
  const hijos = new Map<string, T[]>();
  for (const e of lista) {
    const padre = padreSeguro(e, mapa);
    if (!padre) {
      continue;
    }
    const grupo = hijos.get(padre);
    if (grupo) {
      grupo.push(e);
    } else {
      hijos.set(padre, [e]);
    }
  }
  return hijos;
};

/**
 * Los ids de todo lo que hay dentro de un grupo, a cualquier profundidad (sus
 * cosas, sus grupos y lo de dentro de ellos), sin él. En el orden de la lista
 * dentro de cada nivel.
 */
export const pizarraDescendientesGrupo = (
  id: string,
  elementos: Iterable<PizarraNodoGrupo>,
): string[] => pizarraDescendientesDeGrupos([id], elementos);

/**
 * Lo mismo para VARIOS grupos a la vez (recorre la lista una sola vez), sin
 * repetir y sin ellos (salvo si uno está dentro de otro de los pedidos).
 */
export const pizarraDescendientesDeGrupos = (
  ids: readonly string[],
  elementos: Iterable<PizarraNodoGrupo>,
): string[] => {
  if (!ids.length) {
    return [];
  }
  const hijos = pizarraHijosPorGrupo(elementos);
  const salida: string[] = [];
  const vistos = new Set<string>();
  const recorrer = (padre: string) => {
    for (const h of hijos.get(padre) ?? []) {
      if (vistos.has(h.id)) {
        continue;
      }
      vistos.add(h.id);
      salida.push(h.id);
      recorrer(h.id);
    }
  };
  const empezados = new Set<string>();
  for (const id of ids) {
    if (!empezados.has(id)) {
      empezados.add(id);
      recorrer(id);
    }
  }
  return salida;
};

/** En qué nivel está un grupo: 1 = suelto (no está dentro de ninguno). */
export const pizarraProfundidadGrupo = (
  id: string,
  mapa: PizarraMapaGrupos,
): number => pizarraAntepasadosGrupo(id, mapa).length + 1;

/** Cuántos niveles ocupa un grupo con los grupos que tiene dentro: 1 = sin grupos dentro. */
export const pizarraAlturaGrupo = (
  id: string,
  elementos: Iterable<PizarraNodoGrupo>,
): number => {
  const hijos = pizarraHijosPorGrupo(elementos);
  const vistos = new Set<string>();
  const medir = (grupo: string): number => {
    if (vistos.has(grupo)) {
      return 0;
    }
    vistos.add(grupo);
    let mas = 0;
    for (const h of hijos.get(grupo) ?? []) {
      if (pizarraEsGrupoNodo(h)) {
        mas = Math.max(mas, medir(h.id));
      }
    }
    return mas + 1;
  };
  return medir(id);
};

/**
 * ¿Por qué NO pueden ir estas cosas (`ids`) dentro del grupo `destino`? `null`
 * si pueden. `destino` `null` = sueltas, que siempre vale. Con `envolver`, se
 * meten en un grupo NUEVO que va dentro de `destino` («Agrupar»): ese grupo
 * nuevo también cuenta un nivel. El texto sale tal cual en la barra (botón
 * apagado), en el atajo y en el MCP.
 */
export const pizarraMotivoNoPuedeIrDentro = (
  elementos: Iterable<PizarraNodoGrupo>,
  ids: readonly string[],
  destino: string | null,
  envolver = false,
): string | null => {
  const lista = [...elementos];
  const mapa = new Map(lista.map((e) => [e.id, e]));
  if (destino !== null && !pizarraEsGrupoNodo(mapa.get(destino))) {
    return "Ese grupo no existe";
  }
  let alturaGrupos = 0;
  for (const id of ids) {
    const nodo = mapa.get(id);
    if (!pizarraEsGrupoNodo(nodo)) {
      continue;
    }
    if (destino !== null) {
      if (id === destino) {
        return "Un grupo no puede ir dentro de sí mismo";
      }
      if (pizarraAntepasadosGrupo(destino, mapa).includes(id)) {
        return "Un grupo no puede ir dentro de uno de sus grupos";
      }
    }
    alturaGrupos = Math.max(alturaGrupos, pizarraAlturaGrupo(id, lista));
  }
  if (!envolver && alturaGrupos === 0) {
    return null; // solo cosas sueltas: no añaden niveles
  }
  const niveles =
    (destino === null ? 0 : pizarraProfundidadGrupo(destino, mapa)) +
    (envolver ? 1 : 0) +
    alturaGrupos;
  return niveles > PIZARRA_GRUPOS_MAX_NIVELES
    ? `Pasaría de ${PIZARRA_GRUPOS_MAX_NIVELES} niveles de grupos`
    : null;
};

/**
 * El grupo más cercano que contiene a TODOS esos elementos (cada uno, en el
 * suyo o más fuera), o `null` si no hay ninguno común. Es donde va el grupo
 * nuevo al agruparlos: si estaban dentro del grupo X, el nuevo queda dentro de X.
 */
export const pizarraGrupoComun = (
  ids: readonly string[],
  mapa: PizarraMapaGrupos,
): string | null => {
  if (!ids.length) {
    return null;
  }
  const [primero, ...resto] = ids.map((id) => pizarraAntepasadosGrupo(id, mapa));
  return primero.find((g) => resto.every((cadena) => cadena.includes(g))) ?? null;
};

/**
 * «Agrupar» lo elegido (`ids`): dónde iría el grupo nuevo (`destino`, el grupo
 * común de lo elegido) y, si no se puede, por qué (`motivo`; `null` si se puede).
 */
export const pizarraAgruparEn = (
  elementos: Iterable<PizarraNodoGrupo>,
  ids: readonly string[],
): { destino: string | null; motivo: string | null } => {
  const lista = [...elementos];
  const mapa = new Map(lista.map((e) => [e.id, e]));
  const destino = pizarraGrupoComun(ids, mapa);
  const grupos = ids.filter((id) => pizarraEsGrupoNodo(mapa.get(id)));
  return {
    destino,
    motivo: pizarraMotivoNoPuedeIrDentro(lista, grupos, destino, true),
  };
};

/**
 * De varios grupos (los que hay bajo un punto), el más INTERIOR: el que está a
 * más niveles de profundidad. Si empatan, el de más arriba en las capas (el
 * último de la lista, que es el que se ve encima).
 */
export const pizarraGrupoMasInterior = <T extends PizarraNodoGrupo>(
  candidatos: readonly T[],
  mapa: PizarraMapaGrupos,
): T | null => {
  let mejor: T | null = null;
  let mejorNivel = -1;
  for (const c of candidatos) {
    const nivel = pizarraProfundidadGrupo(c.id, mapa);
    if (nivel >= mejorNivel) {
      mejor = c;
      mejorNivel = nivel;
    }
  }
  return mejor;
};

/** ¿Hay algún grupo dentro de otro? (sin contar lo borrado) */
export const pizarraHayGruposAnidados = (
  elementos: readonly PizarraNodoGrupo[],
): boolean => {
  let mapa: Map<string, PizarraNodoGrupo> | null = null;
  for (const e of elementos) {
    if (
      pizarraEsGrupoNodo(e) &&
      !e.isDeleted &&
      e.frameId &&
      e.frameId !== e.id
    ) {
      if (!mapa) {
        mapa = new Map(elementos.map((x) => [x.id, x]));
      }
      const padre = mapa.get(e.frameId);
      if (pizarraEsGrupoNodo(padre) && !padre!.isDeleted) {
        return true;
      }
    }
  }
  return false;
};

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
export const pizarraOrdenarConGrupos = <T extends PizarraNodoGrupo>(
  elementos: readonly T[],
): readonly T[] => {
  if (!pizarraHayGruposAnidados(elementos)) {
    return elementos;
  }
  // lo BORRADO se queda donde está (y no se lleva a nadie): así deshacer y
  // rehacer no mueven de sitio lo que ya no se ve
  const mapa = new Map(
    elementos.filter((e) => !e.isDeleted).map((e) => [e.id, e]),
  );
  const hijos = new Map<string, T[]>();
  const sueltos: T[] = [];
  for (const e of elementos) {
    const padre = e.isDeleted ? null : padreSeguro(e, mapa);
    if (!padre) {
      sueltos.push(e);
      continue;
    }
    const grupo = hijos.get(padre);
    if (grupo) {
      grupo.push(e);
    } else {
      hijos.set(padre, [e]);
    }
  }
  const salida: T[] = [];
  const puestos = new Set<string>();
  const poner = (e: T) => {
    if (puestos.has(e.id)) {
      return;
    }
    puestos.add(e.id);
    if (pizarraEsGrupoNodo(e)) {
      for (const h of hijos.get(e.id) ?? []) {
        poner(h);
      }
    }
    salida.push(e);
  };
  // Solo se reordenan las RAMAS con grupos dentro de grupos (revisor aparte,
  // 2026-11-10): un grupo sencillo, aunque haya otros anidados en la página, se
  // queda con el orden que tenía (una forma sacada de él no baja de capa)
  const raizDe = (e: T): string | null => {
    let actual: string | null = e.isDeleted ? null : padreSeguro(e, mapa);
    if (!actual) {
      return pizarraEsGrupoNodo(e) && !e.isDeleted ? e.id : null;
    }
    const vistos = new Set<string>();
    for (;;) {
      if (vistos.has(actual)) {
        return actual;
      }
      vistos.add(actual);
      const nodo = mapa.get(actual);
      const arriba: string | null = nodo ? padreSeguro(nodo, mapa) : null;
      if (!arriba) {
        return actual;
      }
      actual = arriba;
    }
  };
  const anidadas = new Set<string>();
  for (const e of elementos) {
    // (un grupo en un bucle, que no debería existir, también: el suyo se ordena)
    if (!e.isDeleted && pizarraEsGrupoNodo(e) && pizarraPadreGrupo(e, mapa)) {
      const r = raizDe(e);
      if (r) {
        anidadas.add(r);
      }
    }
  }
  void sueltos;
  for (const e of elementos) {
    const r = raizDe(e);
    if (r && anidadas.has(r)) {
      if (e.id === r) {
        poner(e);
      }
      continue;
    }
    if (!puestos.has(e.id)) {
      puestos.add(e.id);
      salida.push(e);
    }
  }
  // por si acaso (no debería quedar nada fuera)
  for (const e of elementos) {
    if (!puestos.has(e.id)) {
      salida.push(e);
    }
  }
  return salida.every((e, i) => e === elementos[i]) ? elementos : salida;
};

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
export const pizarraCuentasDeGrupos = (
  elementos: Iterable<PizarraNodoGrupo>,
): Map<string, PizarraCuentaGrupo> => {
  const vivos = [...elementos].filter((e) => !e.isDeleted);
  const hijos = pizarraHijosPorGrupo(vivos);
  const cuentas = new Map<string, PizarraCuentaGrupo>();
  const enCurso = new Set<string>();
  const contar = (id: string): PizarraCuentaGrupo => {
    const hecha = cuentas.get(id);
    if (hecha) {
      return hecha;
    }
    const cuenta: PizarraCuentaGrupo = { grupos: 0, cosas: 0, cosasEnTotal: 0 };
    if (enCurso.has(id)) {
      return cuenta;
    }
    enCurso.add(id);
    for (const h of hijos.get(id) ?? []) {
      if (pizarraEsGrupoNodo(h)) {
        cuenta.grupos++;
        cuenta.cosasEnTotal += contar(h.id).cosasEnTotal;
      } else if (!(h.type === "text" && h.containerId)) {
        cuenta.cosas++;
        cuenta.cosasEnTotal++;
      }
    }
    enCurso.delete(id);
    cuentas.set(id, cuenta);
    return cuenta;
  };
  for (const e of vivos) {
    if (pizarraEsGrupoNodo(e)) {
      contar(e.id);
    }
  }
  return cuentas;
};

const plural = (n: number, una: string, varias: string) =>
  `${n} ${n === 1 ? una : varias}`;

/**
 * El texto de la cuenta. Desplegado: lo de dentro directamente («3 grupos»,
 * «2 grupos · 1 cosa», «3 cosas»). Plegado (`plegado`), todo lo que esconde:
 * «3 grupos · 5 cosas». Vacío: «0 cosas».
 */
export const pizarraTextoCuentaGrupo = (
  cuenta: PizarraCuentaGrupo | undefined,
  plegado = false,
): string => {
  const c = cuenta ?? { grupos: 0, cosas: 0, cosasEnTotal: 0 };
  const cosas = plegado ? c.cosasEnTotal : c.cosas;
  const partes: string[] = [];
  if (c.grupos > 0) {
    partes.push(plural(c.grupos, "grupo", "grupos"));
  }
  if (cosas > 0 || c.grupos === 0) {
    partes.push(plural(cosas, "cosa", "cosas"));
  }
  return partes.join(" · ");
};
