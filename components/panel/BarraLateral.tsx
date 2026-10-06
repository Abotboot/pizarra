"use client";

import { IconHome, IconSearch, IconStar, IconTemplate, IconTrash } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Carpeta } from "@/lib/tipos-pizarra";
import { SeccionCarpetas } from "./ArbolCarpetas";
import { usePanel } from "./Proveedor";

/**
 * La barra lateral del panel, calcada a la maqueta aprobada (2026-09-26):
 * marca, buscador, Inicio, Favoritos, Carpetas (plegable, con «+» y subcarpetas:
 * ArbolCarpetas.tsx) y Papelera abajo. En blanco y negro.
 */
export function BarraLateral({ carpetas }: { carpetas: Carpeta[] }) {
  const ruta = usePathname();
  const router = useRouter();
  const parametros = useSearchParams();
  const { lateral } = usePanel();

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

        {/* Plan 28: la sección «Carpetas», plegable y con subcarpetas */}
        <SeccionCarpetas carpetas={carpetas} ruta={ruta} conBusqueda={conBusqueda} />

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
