"use client";

import { IconChevronRight, IconDots, IconExternalLink, IconFolderShare, IconMenu2, IconPlus } from "@tabler/icons-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { carpetasEnOrden } from "@/lib/carpetas";
import { PLANTILLAS_MCP, type IdPlantilla } from "@/lib/mcp/esquemas";
import { PLANTILLAS_INFO } from "@/lib/plantillas/ejemplos";
import type { Carpeta } from "@/lib/tipos-pizarra";
import { Desplegable } from "./Desplegable";
import { ElegirPlantilla } from "./ElegirPlantilla";
import { usePanel } from "./Proveedor";

/**
 * Plan 20 (opción 1 A de Alejandro): el apartado «Plantillas» del panel: las 5
 * de ejemplo (intocables). Cada una es una TARJETA como las de «Tus pizarras»
 * (ElementoPizarra.tsx: miniatura, nombre, una línea debajo y su «⋯»), a
 * propósito: lo que se ve igual se usa igual. Un clic en la tarjeta (o «Ver
 * la plantilla») la ABRE en solo lectura, como una pizarra (/plantilla/<id>);
 * «Usar esta plantilla» abre la ventana de «Nueva pizarra» con ella elegida
 * (para escoger el estilo); «Usar en una carpeta», lo mismo pero la pizarra nace en
 * esa carpeta. Sin «Mis estilos»: los estilos se eligen dentro de la pizarra
 * (☰ → Estilo).
 */
export function GaleriaPlantillas({ carpetas }: { carpetas: Carpeta[] }) {
  const { lateral } = usePanel();
  // «Usar esta plantilla» desde la plantilla abierta llega con `?usar=<id>`
  const pedida = useSearchParams().get("usar");
  const [usando, setUsando] = useState<{ id: IdPlantilla; carpeta: string | null } | null>(() =>
    pedida && (PLANTILLAS_MCP as readonly string[]).includes(pedida) ? { id: pedida as IdPlantilla, carpeta: null } : null,
  );
  const cerrar = useCallback(() => {
    setUsando(null);
    // sin el `?usar=`: al recargar no se vuelve a abrir la ventana
    const url = new URL(window.location.href);
    if (url.searchParams.has("usar")) {
      url.searchParams.delete("usar");
      window.history.replaceState(window.history.state, "", url);
    }
  }, []);
  return (
    <>
      <header className="cabecera">
        <button type="button" className="icono-boton cabecera__menu" aria-label="Abrir el menú" title="Abrir el menú" onClick={lateral.abrir}>
          <IconMenu2 size={18} stroke={1.75} />
        </button>
        <h1>Plantillas</h1>
        <span className="cabecera__cuenta">{PLANTILLAS_MCP.length}</span>
      </header>
      <div className="rejilla">
        {PLANTILLAS_MCP.map((id) => (
          <TarjetaPlantilla key={id} id={id} carpetas={carpetas} alUsar={(carpeta) => setUsando({ id, carpeta })} />
        ))}
      </div>
      {usando && <ElegirPlantilla carpeta={usando.carpeta} inicial={usando.id} alCerrar={cerrar} />}
    </>
  );
}

function TarjetaPlantilla({
  id,
  carpetas,
  alUsar,
}: {
  id: IdPlantilla;
  carpetas: Carpeta[];
  alUsar: (carpeta: string | null) => void;
}) {
  const info = PLANTILLAS_INFO[id];
  const [enCarpeta, setEnCarpeta] = useState(false);
  return (
    <article className="tarjeta" data-plantilla={id} title={info.cuando}>
      {/* como una pizarra: la tarjeta la ABRE (en solo lectura: VisorPlantilla.tsx) */}
      <Link href={`/plantilla/${id}`} className="tarjeta__imagen" prefetch={false} aria-label={`Ver «${info.nombre}»`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- una miniatura fija de public/ */}
        <img src={`/plantillas/${id}.png`} alt="" />
      </Link>
      <div className="tarjeta__pie">
        <div className="tarjeta__textos">
          <span className="tarjeta__nombre">{info.nombre}</span>
          <div className="tarjeta__detalle">{info.corto}</div>
        </div>
        <Desplegable etiqueta={`Opciones de «${info.nombre}»`} icono={<IconDots size={16} />}>
          {(cerrarMenu) => (
            <>
              <Link href={`/plantilla/${id}`} prefetch={false} className="menu-flotante__item" role="menuitem" onClick={cerrarMenu}>
                <IconExternalLink size={16} stroke={1.75} />
                Ver la plantilla
              </Link>
              <button
                className="menu-flotante__item"
                role="menuitem"
                onClick={() => {
                  cerrarMenu();
                  alUsar(null);
                }}
              >
                <IconPlus size={16} stroke={1.75} />
                Usar esta plantilla
              </button>
              {carpetas.length > 0 && (
                <button className="menu-flotante__item" role="menuitem" aria-expanded={enCarpeta} onClick={() => setEnCarpeta((m) => !m)}>
                  <IconFolderShare size={16} stroke={1.75} />
                  Usar en una carpeta
                  <IconChevronRight size={14} style={{ marginLeft: "auto", transform: enCarpeta ? "rotate(90deg)" : undefined }} />
                </button>
              )}
              {enCarpeta &&
                // Plan 28: el árbol de carpetas, cada subcarpeta sangrada bajo su madre
                carpetasEnOrden(carpetas).map(({ carpeta: c, nivel }) => (
                  <button
                    key={c.id}
                    className="menu-flotante__item menu-flotante__item--sub"
                    style={{ paddingLeft: 36 + nivel * 12 }}
                    role="menuitem"
                    onClick={() => {
                      cerrarMenu();
                      setEnCarpeta(false);
                      alUsar(c.id);
                    }}
                  >
                    {c.nombre}
                  </button>
                ))}
            </>
          )}
        </Desplegable>
      </div>
    </article>
  );
}
