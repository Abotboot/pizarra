"use client";

import { estiloDePlantilla, type EstiloPizarra } from "@/lib/estilos/modelo";

/**
 * Plan 20 (editor 3 A): un tablero de ejemplo en pequeño con un estilo, en
 * HTML: el titular y su subtítulo, una etiqueta amarilla, cajas (una
 * destacada), una cifra sobre negro y el remate. Con los colores y las LETRAS
 * del estilo (las de la Pizarra ya están cargadas en la pestaña). Cambia al
 * momento al tocar el editor. No es la pizarra: es para elegir.
 */
export function VistaEstilo({ estilo }: { estilo: EstiloPizarra }) {
  const e = estiloDePlantilla(estilo);
  const titulo = { fontFamily: `"${e.letras.titulo}"`, fontWeight: e.tituloConNegrita ? 700 : 400 };
  const cuerpo = { fontFamily: `"${e.letras.cuerpo}"` };
  const caja = (destacada = false) => ({
    ...cuerpo,
    background: destacada ? e.destacada.relleno : e.caja.relleno,
    border: `1.5px solid ${destacada ? e.destacada.borde : e.caja.borde}`,
    borderRadius: e.caja.esquinas ? 6 : 0,
    padding: "5px 7px",
    fontSize: 11,
    color: e.tinta,
  });
  return (
    <div className="pizarra-estilo-vista" style={{ background: e.fondo, color: e.tinta }} aria-label="Ejemplo con este estilo">
      <div style={{ ...titulo, fontSize: 22, lineHeight: 1.05, textTransform: "uppercase" }}>Lanzar tu curso</div>
      <div style={{ ...titulo, fontSize: 12, color: e.acento, margin: "3px 0 10px" }}>de la idea a las primeras ventas</div>
      <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 5 }}>
          <span
            style={{ ...cuerpo, alignSelf: "flex-start", background: e.etiqueta.relleno, color: e.etiqueta.texto, fontWeight: 700, fontSize: 10, padding: "2px 6px" }}
          >
            FASE 1 · VALIDAR
          </span>
          <div style={caja()}>
            <b>20 llamadas</b> · a tu cliente ideal
          </div>
          <div style={caja()}>Una página con la promesa</div>
          <div style={caja(true)}>
            <b>Sin esto</b> · nadie lo compra
          </div>
        </div>
        <div style={{ ...titulo, background: e.cifra.relleno, color: e.cifra.texto, padding: "6px 9px", borderRadius: e.caja.esquinas ? 6 : 0 }}>
          <div style={{ fontSize: 8, color: e.cifra.etiqueta, fontFamily: cuerpo.fontFamily }}>ALUMNOS</div>
          <div style={{ fontSize: 18 }}>40</div>
        </div>
      </div>
      <div style={{ ...cuerpo, marginTop: 8, background: e.remate.relleno, color: e.remate.texto, fontWeight: 700, fontSize: 11, padding: "6px 8px" }}>
        ENTREGABLE · las primeras 15 ventas
      </div>
    </div>
  );
}
