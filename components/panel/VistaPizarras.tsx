"use client";

import { IconLayoutGrid, IconList, IconMenu2, IconPlus, IconTrashX } from "@tabler/icons-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { accionVaciarPapelera } from "@/app/acciones";
import { ElegirPlantilla } from "./ElegirPlantilla";
import { normalizar } from "@/lib/fechas";
import type { Carpeta, PizarraResumen } from "@/lib/tipos-pizarra";
import { ElementoPizarra } from "./ElementoPizarra";
import { usePanel } from "./Proveedor";
import { usePreferencia } from "./usePreferencia";

const FORMAS = ["tarjetas", "lista"] as const;
const ORDENES = ["recientes", "nombre"] as const;

/**
 * Una vista del panel: Inicio, Favoritos, una carpeta o la Papelera. Todas
 * iguales salvo el título, el vacío y los botones de la papelera.
 * Buscar (?q=) y ordenar se hacen aquí, sobre la lista ligera que ya llegó
 * (Golden Rule #8: nunca con documentos).
 */
export function VistaPizarras({
  titulo,
  pizarras,
  carpetas,
  carpetaActual = null,
  enPapelera = false,
  vacio,
}: {
  titulo: string;
  pizarras: PizarraResumen[];
  carpetas: Carpeta[];
  carpetaActual?: string | null;
  enPapelera?: boolean;
  vacio: { icono: React.ReactNode; titulo: string; texto: string; conBoton?: boolean };
}) {
  const { ejecutar, confirmar, ocupado, lateral } = usePanel();
  const busqueda = useSearchParams().get("q") ?? "";
  const [forma, setForma] = usePreferencia("pizarra:panel:forma", "tarjetas", FORMAS);
  const [orden, setOrden] = usePreferencia("pizarra:panel:orden", "recientes", ORDENES);

  const buscado = normalizar(busqueda);
  const visibles = pizarras
    .filter((p) => !buscado || normalizar(p.nombre).includes(buscado))
    .sort((a, b) => (orden === "nombre" ? a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }) : 0));
  // (En «recientes» se respeta el orden en que llegan: el servidor ya las manda
  // por última edición, o por fecha de borrado en la papelera.)

  // Plan 20 (2 A): «Nueva pizarra» pregunta: en blanco o con una plantilla (y su estilo)
  const [eligiendo, setEligiendo] = useState(false);
  const nueva = () => setEligiendo(true);
  const cerrarEleccion = useCallback(() => setEligiendo(false), []);

  const vaciar = async () => {
    const si = await confirmar({
      titulo: "¿Vaciar la papelera?",
      texto: `Se borran para siempre ${pizarras.length === 1 ? "1 pizarra" : `${pizarras.length} pizarras`}, con todas sus imágenes. No se puede deshacer.`,
      boton: "Vaciar papelera",
      peligro: true,
    });
    if (si) ejecutar(() => accionVaciarPapelera());
  };

  return (
    <>
      <header className="cabecera">
        {/* Solo en el móvil (CSS): abre la barra lateral escondida. */}
        <button
          type="button"
          className="icono-boton cabecera__menu"
          aria-label="Abrir el menú"
          title="Abrir el menú"
          onClick={lateral.abrir}
        >
          <IconMenu2 size={18} stroke={1.75} />
        </button>
        <h1>{titulo}</h1>
        {pizarras.length > 0 && <span className="cabecera__cuenta">{pizarras.length}</span>}
        <div className="cabecera__acciones">
          {pizarras.length > 0 && (
            <>
              <select
                // la marca del autorrelleno de Chrome del iPhone (como el buscador)
                suppressHydrationWarning
                className="selector"
                aria-label="Ordenar"
                value={orden}
                onChange={(e) => setOrden(e.target.value as (typeof ORDENES)[number])}
              >
                {/* En la papelera, «Recientes» = las últimas que se tiraron. */}
                <option value="recientes">Recientes</option>
                <option value="nombre">Nombre</option>
              </select>
              <div className="segmentos" role="group" aria-label="Cómo se ven">
                <button
                  type="button"
                  aria-pressed={forma === "tarjetas"}
                  aria-label="Ver como tarjetas"
                  title="Ver como tarjetas"
                  onClick={() => setForma("tarjetas")}
                >
                  <IconLayoutGrid size={16} stroke={1.75} />
                </button>
                <button
                  type="button"
                  aria-pressed={forma === "lista"}
                  aria-label="Ver como lista"
                  title="Ver como lista"
                  onClick={() => setForma("lista")}
                >
                  <IconList size={16} stroke={1.75} />
                </button>
              </div>
            </>
          )}
          {enPapelera
            ? pizarras.length > 0 && (
                <button type="button" className="boton boton--borde" onClick={() => void vaciar()} disabled={ocupado}>
                  <IconTrashX size={16} stroke={1.75} />
                  Vaciar papelera
                </button>
              )
            : (
                <button type="button" className="boton boton--principal" onClick={nueva} disabled={ocupado}>
                  <IconPlus size={16} stroke={2} />
                  Nueva pizarra
                </button>
              )}
        </div>
      </header>

      {pizarras.length === 0 ? (
        <div className="vacio">
          <div>
            <div className="vacio__icono" style={{ margin: "0 auto 14px" }}>
              {vacio.icono}
            </div>
            <h2>{vacio.titulo}</h2>
            <p>{vacio.texto}</p>
            {vacio.conBoton && (
              <button type="button" className="boton boton--principal" onClick={nueva} disabled={ocupado}>
                <IconPlus size={16} stroke={2} />
                Nueva pizarra
              </button>
            )}
          </div>
        </div>
      ) : visibles.length === 0 ? (
        <div className="vacio">
          <div>
            <h2>Ninguna pizarra se llama así</h2>
            <p>Prueba con otra palabra: «{busqueda}» no aparece aquí.</p>
          </div>
        </div>
      ) : forma === "tarjetas" ? (
        <div className="rejilla">
          {visibles.map((p) => (
            <ElementoPizarra key={p.id} pizarra={p} carpetas={carpetas} forma="tarjeta" enPapelera={enPapelera} />
          ))}
        </div>
      ) : (
        <div className="lista">
          <div className="fila lista__cabecera" aria-hidden="true">
            <span>Nombre</span>
            <span>Carpeta</span>
            <span>{enPapelera ? "Borrada" : "Editada"}</span>
            <span />
          </div>
          {visibles.map((p) => (
            <ElementoPizarra key={p.id} pizarra={p} carpetas={carpetas} forma="fila" enPapelera={enPapelera} />
          ))}
        </div>
      )}
      {eligiendo && <ElegirPlantilla carpeta={carpetaActual} alCerrar={cerrarEleccion} />}
    </>
  );
}
