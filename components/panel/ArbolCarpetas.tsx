"use client";

import {
  IconChevronRight,
  IconDots,
  IconFolder,
  IconFolderPlus,
  IconFolders,
  IconFolderShare,
  IconPencil,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { accionCrearCarpeta, accionEliminarCarpeta, accionMoverCarpeta, accionRenombrarCarpeta } from "@/app/acciones";
import {
  ancestros,
  carpetasEnOrden,
  construirArbol,
  descendientes,
  motivoNoPuedeColgar,
  type CarpetaEnOrden,
  type NodoArbol,
} from "@/lib/carpetas";
import type { Carpeta } from "@/lib/tipos-pizarra";
import { CampoNombre } from "./CampoNombre";
import { Desplegable } from "./Desplegable";
import { usePanel } from "./Proveedor";
import { usePreferencia, usePreferenciaConjunto } from "./usePreferencia";

/**
 * La sección «Carpetas» de la barra lateral (Plan 28, 2026-10-06; maqueta B de
 * Alejandro): se PLIEGA entera con su cabecera, y las carpetas se anidan —carpetas
 * dentro de carpetas, hasta `MAX_NIVELES`— con una flecha a la derecha de cada una y
 * una línea guía que une las hijas con su madre. Qué está plegado se recuerda en este
 * navegador; las carpetas del camino hasta la que estás viendo se abren solas.
 * El árbol y sus reglas (ciclos, tope) viven en lib/carpetas.ts, PURO.
 */

type Contexto = {
  carpetas: Carpeta[];
  /** El árbol en lista plana, para «Mover a…». */
  orden: CarpetaEnOrden<Carpeta>[];
  /** La carpeta que se está viendo (`/carpetas/<id>`), si es una. */
  activa: string | null;
  conBusqueda: (destino: string) => string;
  abiertas: ReadonlySet<string>;
  alternar: (id: string) => void;
  renombrando: string | null;
  setRenombrando: (id: string | null) => void;
  /** Dónde está el campo de «carpeta nueva»: `padreId` null = en la raíz. */
  creando: { padreId: string | null } | null;
  nuevaSubcarpeta: (padre: Carpeta) => void;
  terminarNueva: (padreId: string | null, nombre: string | null) => void;
  renombrar: (c: Carpeta, nombre: string | null) => void;
  mover: (c: Carpeta, padreId: string | null) => void;
  borrar: (c: Carpeta) => void;
};

export function SeccionCarpetas({
  carpetas,
  ruta,
  conBusqueda,
}: {
  carpetas: Carpeta[];
  ruta: string;
  conBusqueda: (destino: string) => string;
}) {
  const router = useRouter();
  const { ejecutar, confirmar, lateral } = usePanel();
  const [estado, setEstado] = usePreferencia<"abierta" | "plegada">("pizarra:panel:carpetas", "abierta", [
    "abierta",
    "plegada",
  ]);
  const [abiertas, alternar, anadir] = usePreferenciaConjunto("pizarra:panel:carpetas-abiertas");
  const [creando, setCreando] = useState<{ padreId: string | null } | null>(null);
  const [renombrando, setRenombrando] = useState<string | null>(null);

  const arbol = useMemo(() => construirArbol(carpetas), [carpetas]);
  const orden = useMemo(() => carpetasEnOrden(carpetas), [carpetas]);
  const plegada = estado === "plegada";

  // La carpeta que se está viendo y el camino hasta ella: abrirlo, para que se vea dónde estás.
  const activa = /^\/carpetas\/([^/]+)$/.exec(ruta)?.[1] ?? null;
  const camino = activa ? ancestros(carpetas, activa).join(",") : "";
  useEffect(() => {
    if (camino) anadir(camino.split(","));
  }, [camino, anadir]);

  const terminarNueva = (padreId: string | null, nombre: string | null) => {
    setCreando(null);
    if (!nombre) return;
    ejecutar(async () => {
      const id = await accionCrearCarpeta(nombre, padreId);
      if (padreId) anadir([padreId]);
      lateral.cerrar();
      router.push(`/carpetas/${id}`);
    });
  };

  const borrar = async (c: Carpeta) => {
    const hijas = descendientes(carpetas, c.id);
    const n = hijas.length;
    const si = await confirmar({
      titulo: `¿Eliminar la carpeta «${c.nombre}»?`,
      texto:
        n > 0
          ? `Se borrarán también sus ${n} subcarpeta${n === 1 ? "" : "s"}. Las pizarras NO se borran: se quedan en Inicio, sin carpeta.`
          : "Las pizarras que tiene NO se borran: se quedan en Inicio, sin carpeta.",
      boton: n > 0 ? "Eliminar carpeta y subcarpetas" : "Eliminar carpeta",
      peligro: true,
    });
    if (!si) return;
    ejecutar(async () => {
      await accionEliminarCarpeta(c.id);
      // Si estabas dentro de lo que se borra, a Inicio (no a una carpeta que ya no está).
      if (activa !== null && (activa === c.id || hijas.includes(activa))) router.push("/");
    });
  };

  const ctx: Contexto = {
    carpetas,
    orden,
    activa,
    conBusqueda,
    abiertas,
    alternar,
    renombrando,
    setRenombrando,
    creando,
    nuevaSubcarpeta: (padre) => {
      anadir([padre.id]);
      setCreando({ padreId: padre.id });
    },
    terminarNueva,
    renombrar: (c, nombre) => {
      setRenombrando(null);
      if (nombre && nombre !== c.nombre) ejecutar(() => accionRenombrarCarpeta(c.id, nombre));
    },
    mover: (c, padreId) => {
      if (padreId === c.padreId) return;
      ejecutar(async () => {
        await accionMoverCarpeta(c.id, padreId);
        if (padreId) anadir([padreId]);
      });
    },
    borrar,
  };

  const alternarSeccion = () => setEstado(plegada ? "abierta" : "plegada");

  return (
    <>
      <div className="nav nav--seccion">
        <button type="button" className="nav__seccion" aria-expanded={!plegada} onClick={alternarSeccion}>
          <IconFolders size={17} stroke={1.75} />
          Carpetas
        </button>
        <span className="nav__extra">
          <button
            type="button"
            className="nav__boton"
            aria-label="Nueva carpeta"
            title="Nueva carpeta"
            onClick={() => {
              setEstado("abierta");
              setCreando({ padreId: null });
            }}
          >
            <IconPlus size={15} stroke={2} />
          </button>
          {/* La flecha de la maqueta B: el mismo gesto que pulsar el nombre (el teclado usa el botón de arriba). */}
          <button type="button" className="nav__boton" tabIndex={-1} aria-hidden="true" onClick={alternarSeccion}>
            <IconChevronRight
              size={15}
              stroke={2}
              className="carpeta__giro"
              style={{ transform: plegada ? undefined : "rotate(90deg)" }}
            />
          </button>
        </span>
      </div>

      {!plegada && (
        <div className="lateral__carpetas">
          {creando?.padreId === null && (
            <div className="lateral__nueva">
              <CampoNombre
                placeholder="Nombre de la carpeta"
                etiqueta="Nombre de la carpeta nueva"
                alTerminar={(nombre) => terminarNueva(null, nombre)}
              />
            </div>
          )}
          {arbol.map((nodo) => (
            <NodoCarpeta key={nodo.carpeta.id} nodo={nodo} ctx={ctx} />
          ))}
        </div>
      )}
    </>
  );
}

function NodoCarpeta({ nodo, ctx }: { nodo: NodoArbol<Carpeta>; ctx: Contexto }) {
  const c = nodo.carpeta;
  const [moviendo, setMoviendo] = useState(false);
  const abierto = ctx.abiertas.has(c.id);
  const conHijas = nodo.hijas.length > 0;
  const creandoAqui = ctx.creando?.padreId === c.id;
  // «Nueva subcarpeta» apagada (con su motivo) si ya no cabe otro nivel.
  const sinSitio = motivoNoPuedeColgar(ctx.carpetas, null, c.id);
  // «Mover a…» no la ofrece a ella ni a lo que cuelga de ella.
  const excluidas = moviendo ? new Set([c.id, ...descendientes(ctx.carpetas, c.id)]) : null;

  return (
    <div className="carpeta__nodo">
      {ctx.renombrando === c.id ? (
        <div className="lateral__nueva">
          <CampoNombre
            inicial={c.nombre}
            etiqueta={`Nuevo nombre para «${c.nombre}»`}
            alTerminar={(nombre) => ctx.renombrar(c, nombre)}
          />
        </div>
      ) : (
        <div className={`carpeta ${conHijas ? "carpeta--con-hijas" : ""}`}>
          <Link
            href={ctx.conBusqueda(`/carpetas/${c.id}`)}
            className={`nav ${ctx.activa === c.id ? "nav--activo" : ""}`}
          >
            <IconFolder size={15} stroke={1.75} />
            <span className="carpeta__texto">{c.nombre}</span>
          </Link>
          {conHijas && (
            <button
              type="button"
              className="nav__boton carpeta__flecha"
              aria-label={abierto ? `Plegar «${c.nombre}»` : `Desplegar «${c.nombre}»`}
              aria-expanded={abierto}
              onClick={() => ctx.alternar(c.id)}
            >
              <IconChevronRight
                size={14}
                stroke={2}
                className="carpeta__giro"
                style={{ transform: abierto ? "rotate(90deg)" : undefined }}
              />
            </button>
          )}
          <span className="carpeta__menu">
            <Desplegable etiqueta={`Opciones de «${c.nombre}»`} icono={<IconDots size={15} />} clase="nav__boton">
              {(cerrar) => (
                <>
                  <button
                    className={`menu-flotante__item ${sinSitio ? "menu-flotante__item--apagado" : ""}`}
                    role="menuitem"
                    aria-disabled={sinSitio !== null}
                    onClick={() => {
                      if (sinSitio) return;
                      cerrar();
                      setMoviendo(false);
                      ctx.nuevaSubcarpeta(c);
                    }}
                  >
                    <IconFolderPlus size={16} stroke={1.75} />
                    Nueva subcarpeta
                    {sinSitio && <span className="menu-flotante__motivo">{sinSitio}</span>}
                  </button>
                  <button
                    className="menu-flotante__item"
                    role="menuitem"
                    aria-expanded={moviendo}
                    onClick={() => setMoviendo((m) => !m)}
                  >
                    <IconFolderShare size={16} stroke={1.75} />
                    Mover a…
                    <IconChevronRight
                      size={14}
                      style={{ marginLeft: "auto", transform: moviendo ? "rotate(90deg)" : undefined }}
                    />
                  </button>
                  {excluidas && (
                    <div className="menu-flotante__lista">
                      <button
                        className={`menu-flotante__item menu-flotante__item--sub ${
                          c.padreId === null ? "menu-flotante__item--marcado" : ""
                        }`}
                        role="menuitemradio"
                        aria-checked={c.padreId === null}
                        onClick={() => {
                          cerrar();
                          setMoviendo(false);
                          ctx.mover(c, null);
                        }}
                      >
                        <span className="carpeta__texto">Sin carpeta madre</span>
                      </button>
                      {ctx.orden
                        .filter((f) => !excluidas.has(f.carpeta.id))
                        .map((f) => {
                          const motivo = motivoNoPuedeColgar(ctx.carpetas, c.id, f.carpeta.id);
                          return (
                            <button
                              key={f.carpeta.id}
                              className={`menu-flotante__item menu-flotante__item--sub ${
                                f.carpeta.id === c.padreId ? "menu-flotante__item--marcado" : ""
                              }`}
                              style={{ paddingLeft: 36 + f.nivel * 12 }}
                              role="menuitemradio"
                              aria-checked={f.carpeta.id === c.padreId}
                              disabled={motivo !== null}
                              title={motivo ?? undefined}
                              onClick={() => {
                                cerrar();
                                setMoviendo(false);
                                ctx.mover(c, f.carpeta.id);
                              }}
                            >
                              <span className="carpeta__texto">{f.carpeta.nombre}</span>
                            </button>
                          );
                        })}
                    </div>
                  )}
                  <button
                    className="menu-flotante__item"
                    role="menuitem"
                    onClick={() => {
                      cerrar();
                      setMoviendo(false);
                      ctx.setRenombrando(c.id);
                    }}
                  >
                    <IconPencil size={16} stroke={1.75} />
                    Cambiar nombre
                  </button>
                  <div className="menu-flotante__raya" />
                  <button
                    className="menu-flotante__item menu-flotante__item--peligro"
                    role="menuitem"
                    onClick={() => {
                      cerrar();
                      setMoviendo(false);
                      void ctx.borrar(c);
                    }}
                  >
                    <IconTrash size={16} stroke={1.75} />
                    Eliminar carpeta
                  </button>
                </>
              )}
            </Desplegable>
          </span>
        </div>
      )}

      {abierto && (conHijas || creandoAqui) && (
        <div className="carpeta__hijas">
          {creandoAqui && (
            <div className="lateral__nueva">
              <CampoNombre
                placeholder="Nombre de la subcarpeta"
                etiqueta={`Nombre de la subcarpeta nueva dentro de «${c.nombre}»`}
                alTerminar={(nombre) => ctx.terminarNueva(c.id, nombre)}
              />
            </div>
          )}
          {nodo.hijas.map((hija) => (
            <NodoCarpeta key={hija.carpeta.id} nodo={hija} ctx={ctx} />
          ))}
        </div>
      )}
    </div>
  );
}
