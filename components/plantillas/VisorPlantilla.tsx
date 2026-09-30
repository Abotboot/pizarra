"use client";

import { Excalidraw } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI, ExcalidrawInitialDataState } from "@excalidraw/excalidraw/types";
import { IconArrowLeft } from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import "./visor.css";
import type { IdPlantilla } from "@/lib/mcp/esquemas";

/**
 * Plan 20 (lo pidió Alejandro: «entrar a la plantilla y verla como cualquier
 * otra pizarra, aunque no pueda editarla»): una plantilla de ejemplo abierta a
 * pantalla completa y en SOLO LECTURA (`viewModeEnabled`: moverse y hacer zoom,
 * nada más). Lo dibujado es FIJO: `public/plantillas/<id>.json`, sacado de la
 * propia Pizarra con el estilo Nico y el contenido de ejemplo (cómo rehacerlo,
 * en CLAUDE.md, pruebas P20-). Arriba, lo de una pizarra: «← Plantillas» con su
 * nombre (el mismo botón que «← Mis pizarras») y «Usar esta plantilla», que
 * abre la ventana de «Nueva pizarra» con ella elegida.
 */

type Fija = { version: 1; fondo: string; elementos: ExcalidrawElement[] };

async function cargar(id: IdPlantilla): Promise<ExcalidrawInitialDataState> {
  const r = await fetch(`/plantillas/${id}.json`);
  if (!r.ok) throw new Error(String(r.status));
  const fija = (await r.json()) as Fija;
  return {
    elements: fija.elementos,
    appState: { viewBackgroundColor: fija.fondo, viewModeEnabled: true },
    scrollToContent: true,
  };
}

export default function VisorPlantilla({ id, nombre }: { id: IdPlantilla; nombre: string }) {
  const datos = useMemo(() => cargar(id), [id]);
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    datos.catch(() => setFallo(true));
  }, [datos]);

  // encajado con margen, como «Encajar todo»
  useEffect(() => {
    if (!api) return;
    const t = setTimeout(() => api.scrollToContent(undefined, { fitToViewport: true, viewportZoomFactor: 0.9 }), 50);
    return () => clearTimeout(t);
  }, [api]);

  // la barra va DENTRO de `.excalidraw` (sus estilos son los de ahí dentro);
  // existe en cuanto Excalidraw ha dado su API (solo en el navegador: ssr false)
  const contenedor = api ? document.querySelector<HTMLElement>(".pizarra-visor .excalidraw") : null;

  return (
    <div className="pizarra-visor h-dvh w-screen">
      <Excalidraw
        langCode="es-ES"
        theme="light"
        viewModeEnabled
        initialData={datos}
        excalidrawAPI={setApi}
      />
      {contenedor &&
        createPortal(
          <>
            <div className="pizarra-volver pizarra-visor__volver">
              <Link href="/plantillas" className="dropdown-menu-button pizarra-volver__boton" title="Volver a las plantillas">
                <IconArrowLeft size={16} stroke={1.75} aria-hidden="true" />
                Plantillas
              </Link>
              <span className="pizarra-volver__nombre" title={nombre}>
                {nombre} · solo para ver
              </span>
            </div>
            <Link href={`/plantillas?usar=${id}`} className="pizarra-boton pizarra-boton--principal pizarra-visor__usar">
              Usar esta plantilla
            </Link>
            {fallo && <div className="pizarra-visor__fallo">No se pudo cargar la plantilla.</div>}
          </>,
          contenedor,
        )}
    </div>
  );
}
