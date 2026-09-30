"use client";

import { IconPlus } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { accionNuevaPizarra } from "@/app/acciones";
import { ESTILOS_FABRICA } from "@/lib/estilos/modelo";
import { PLANTILLAS_MCP, type IdPlantilla } from "@/lib/mcp/esquemas";
import { PLANTILLAS_INFO } from "@/lib/plantillas/ejemplos";
import { usePanel } from "./Proveedor";

/**
 * Plan 20 (opción 2 A de Alejandro): la ventana de «Nueva pizarra». «En
 * blanco» o una de las 5 plantillas (con su miniatura), y debajo el estilo
 * (Pizarra en blanco y Nico con plantilla, de fábrica; los de la Pizarra y los tuyos). Al crear, se abre la
 * pizarra y, si se eligió plantilla, se monta sola con su contenido de ejemplo
 * (components/plantillas/usePlantillaInicial.ts). La usa también el apartado
 * «Plantillas» («Usar esta plantilla», con esa ya elegida).
 */

type Opcion = { id: string; nombre: string };

export function ElegirPlantilla({
  carpeta,
  inicial = null,
  alCerrar,
}: {
  carpeta: string | null;
  inicial?: IdPlantilla | null;
  alCerrar: () => void;
}) {
  const { ejecutar, ocupado } = usePanel();
  const [plantilla, setPlantilla] = useState<IdPlantilla | null>(inicial);
  // el estilo de fábrica: Pizarra en blanco (como siempre) y Nico con una
  // plantilla (el de sus plantillas); el que se elija a mano, se queda
  const [estilo, setEstilo] = useState(inicial ? "nico" : "pizarra");
  const [estiloAMano, setEstiloAMano] = useState(false);
  const elegir = (p: IdPlantilla | null) => {
    setPlantilla(p);
    if (!estiloAMano) setEstilo(p ? "nico" : "pizarra");
  };
  const [tuyos, setTuyos] = useState<Opcion[]>([]);

  useEffect(() => {
    let vivo = true;
    fetch("/api/estilos", { cache: "no-store" })
      .then(async (r) => (r.ok ? ((await r.json()) as { estilos: Opcion[] }).estilos : []))
      .catch(() => [])
      .then((e) => {
        if (vivo) setTuyos(e.map(({ id, nombre }) => ({ id, nombre })));
      });
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") alCerrar();
    };
    document.addEventListener("keydown", tecla);
    return () => {
      vivo = false;
      document.removeEventListener("keydown", tecla);
    };
  }, [alCerrar]);

  // en blanco y con Pizarra, sin nada (como siempre); si no, el elegido
  const crear = () => ejecutar(() => accionNuevaPizarra(carpeta, plantilla, plantilla || estilo !== "pizarra" ? estilo : null));

  return (
    <div className="confirmar__fondo" onPointerDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <div className="confirmar elegir" role="dialog" aria-label="Nueva pizarra">
        <h2>Nueva pizarra</h2>
        <div className="elegir__rejilla">
          <button type="button" className="elegir__opcion" aria-pressed={plantilla === null} onClick={() => elegir(null)}>
            <span className="elegir__imagen elegir__imagen--blanco">
              <IconPlus size={28} stroke={1.5} />
            </span>
            <span className="elegir__nombre">En blanco</span>
          </button>
          {PLANTILLAS_MCP.map((id) => (
            <button
              key={id}
              type="button"
              className="elegir__opcion"
              aria-pressed={plantilla === id}
              title={PLANTILLAS_INFO[id].cuando}
              onClick={() => elegir(id)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- una miniatura fija de public/ */}
              <img className="elegir__imagen" src={`/plantillas/${id}.png`} alt="" />
              <span className="elegir__nombre">{PLANTILLAS_INFO[id].nombre}</span>
            </button>
          ))}
        </div>
        <label className="elegir__estilo">
          <span>Estilo</span>
          {/* la marca del autorrelleno de Chrome del iPhone (como el buscador): con
              `?usar=` esta ventana llega ya abierta desde el servidor */}
          <select suppressHydrationWarning className="selector" aria-label="Estilo" value={estilo} onChange={(e) => {
              setEstilo(e.target.value);
              setEstiloAMano(true);
            }}>
            <optgroup label="De la Pizarra">
              {ESTILOS_FABRICA.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nombre}
                </option>
              ))}
            </optgroup>
            {tuyos.length > 0 && (
              <optgroup label="Tuyos">
                {tuyos.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nombre}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </label>
        <p className="elegir__nota">{plantilla ? PLANTILLAS_INFO[plantilla].cuando : "Una pizarra vacía, con ese estilo para lo que dibujes."}</p>
        <div className="confirmar__botones">
          <button type="button" className="boton boton--borde" onClick={alCerrar}>
            Cancelar
          </button>
          <button type="button" className="boton boton--principal" onClick={crear} disabled={ocupado}>
            Crear
          </button>
        </div>
      </div>
    </div>
  );
}
