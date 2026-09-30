"use client";

import {
  IconDots,
  IconFolder,
  IconFolders,
  IconHome,
  IconPencil,
  IconPlus,
  IconSearch,
  IconStar,
  IconTemplate,
  IconTrash,
} from "@tabler/icons-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { accionCrearCarpeta, accionEliminarCarpeta, accionRenombrarCarpeta } from "@/app/acciones";
import type { Carpeta } from "@/lib/tipos-pizarra";
import { CampoNombre } from "./CampoNombre";
import { Desplegable } from "./Desplegable";
import { usePanel } from "./Proveedor";

/**
 * La barra lateral del panel, calcada a la maqueta aprobada (2026-09-26):
 * marca, buscador, Inicio, Favoritos, Carpetas (con «+») y sus carpetas, y
 * Papelera abajo. En blanco y negro.
 */
export function BarraLateral({ carpetas }: { carpetas: Carpeta[] }) {
  const ruta = usePathname();
  const router = useRouter();
  const parametros = useSearchParams();
  const { ejecutar, confirmar, lateral } = usePanel();
  const [creando, setCreando] = useState(false);
  const [renombrando, setRenombrando] = useState<string | null>(null);

  // El buscador vive en la dirección (?q=): así lo leen todas las vistas y se
  // conserva al recargar.
  const busqueda = parametros.get("q") ?? "";
  const buscar = (texto: string) => {
    const p = new URLSearchParams(parametros.toString());
    if (texto) p.set("q", texto);
    else p.delete("q");
    router.replace(`${ruta}${p.size ? `?${p}` : ""}`, { scroll: false });
  };
  const conBusqueda = (destino: string) => (busqueda ? `${destino}?q=${encodeURIComponent(busqueda)}` : destino);

  const guardarCarpetaNueva = (nombre: string | null) => {
    setCreando(false);
    if (!nombre) return;
    ejecutar(async () => {
      const id = await accionCrearCarpeta(nombre);
      lateral.cerrar();
      router.push(`/carpetas/${id}`);
    });
  };

  const borrarCarpeta = async (c: Carpeta) => {
    const si = await confirmar({
      titulo: `¿Eliminar la carpeta «${c.nombre}»?`,
      texto: "Las pizarras que tiene NO se borran: se quedan en Inicio, sin carpeta.",
      boton: "Eliminar carpeta",
      peligro: true,
    });
    if (!si) return;
    ejecutar(async () => {
      await accionEliminarCarpeta(c.id);
      if (ruta === `/carpetas/${c.id}`) router.push("/");
    });
  };

  return (
    <>
      {/* En el móvil: fondo oscuro detrás de la barra abierta; tocarlo la cierra. */}
      {lateral.abierta && <div className="lateral__fondo" onClick={lateral.cerrar} aria-hidden="true" />}
      <nav
        className={`lateral ${lateral.abierta ? "lateral--abierta" : ""}`}
        aria-label="Mis pizarras"
        // Ir a otra vista (cualquier enlace) cierra la barra en el móvil.
        onClick={(e) => {
          if ((e.target as Element).closest("a")) lateral.cerrar();
        }}
      >
        <div className="lateral__marca">
          <span className="lateral__logo" aria-hidden="true">
            P
          </span>
          Pizarra
        </div>

        <label className="buscador">
          <IconSearch size={15} stroke={1.75} />
          <input
            type="search"
            placeholder="Buscar pizarras"
            aria-label="Buscar pizarras por nombre"
            defaultValue={busqueda}
            onChange={(e) => buscar(e.target.value)}
            // Chrome del iPhone le pone su marca de autorrelleno (`__gcruniqueid`)
            // antes de que React arranque: no es nuestra, que no avise (2026-09-30)
            suppressHydrationWarning
          />
        </label>

        <Link href={conBusqueda("/")} className={`nav ${ruta === "/" ? "nav--activo" : ""}`}>
          <IconHome size={17} stroke={1.75} />
          Inicio
        </Link>
        <Link href={conBusqueda("/favoritas")} className={`nav ${ruta === "/favoritas" ? "nav--activo" : ""}`}>
          <IconStar size={17} stroke={1.75} />
          Favoritos
        </Link>
        {/* Plan 20: las plantillas de ejemplo */}
        <Link href={conBusqueda("/plantillas")} className={`nav ${ruta === "/plantillas" ? "nav--activo" : ""}`}>
          <IconTemplate size={17} stroke={1.75} />
          Plantillas
        </Link>

        <div className="nav" style={{ cursor: "default" }}>
          <IconFolders size={17} stroke={1.75} />
          Carpetas
          <span className="nav__extra">
            <button
              type="button"
              className="nav__boton"
              aria-label="Nueva carpeta"
              title="Nueva carpeta"
              onClick={() => setCreando(true)}
            >
              <IconPlus size={15} stroke={2} />
            </button>
          </span>
        </div>

        {creando && (
          <div className="lateral__nueva">
            <CampoNombre
              placeholder="Nombre de la carpeta"
              etiqueta="Nombre de la carpeta nueva"
              alTerminar={guardarCarpetaNueva}
            />
          </div>
        )}

        {carpetas.map((c) =>
          renombrando === c.id ? (
            <div key={c.id} className="lateral__nueva">
              <CampoNombre
                inicial={c.nombre}
                etiqueta={`Nuevo nombre para «${c.nombre}»`}
                alTerminar={(nombre) => {
                  setRenombrando(null);
                  if (nombre && nombre !== c.nombre) ejecutar(() => accionRenombrarCarpeta(c.id, nombre));
                }}
              />
            </div>
          ) : (
            <div key={c.id} className="carpeta">
              <Link
                href={conBusqueda(`/carpetas/${c.id}`)}
                className={`nav ${ruta === `/carpetas/${c.id}` ? "nav--activo" : ""}`}
              >
                <IconFolder size={15} stroke={1.75} />
                <span className="carpeta__texto">{c.nombre}</span>
              </Link>
              <span className="carpeta__menu">
                <Desplegable etiqueta={`Opciones de «${c.nombre}»`} icono={<IconDots size={15} />} clase="nav__boton">
                  {(cerrar) => (
                    <>
                      <button
                        className="menu-flotante__item"
                        role="menuitem"
                        onClick={() => {
                          cerrar();
                          setRenombrando(c.id);
                        }}
                      >
                        <IconPencil size={16} stroke={1.75} />
                        Cambiar nombre
                      </button>
                      <button
                        className="menu-flotante__item menu-flotante__item--peligro"
                        role="menuitem"
                        onClick={() => {
                          cerrar();
                          void borrarCarpeta(c);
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
          ),
        )}

        <div className="lateral__abajo">
          <Link href={conBusqueda("/papelera")} className={`nav ${ruta === "/papelera" ? "nav--activo" : ""}`}>
            <IconTrash size={17} stroke={1.75} />
            Papelera
          </Link>
        </div>
      </nav>
    </>
  );
}
