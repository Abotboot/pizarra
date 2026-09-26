"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition } from "react";

/**
 * Lo que comparten todas las piezas del panel:
 *  - `confirmar(...)`: la pregunta antes de algo que no se deshace. Es un aviso
 *    PROPIO, no el `confirm()` del navegador (que bloquea la página y no se
 *    puede probar desde fuera).
 *  - `ejecutar(accion)`: lanza una Server Action y, si falla, lo dice en un
 *    aviso abajo. Nunca en silencio.
 *  - `lateral`: en el MÓVIL la barra lateral está escondida y se abre con el
 *    botón de tres rayas de la cabecera (en el ordenador siempre se ve).
 */

type Pregunta = {
  titulo: string;
  texto: string;
  boton: string;
  peligro?: boolean;
};

type Panel = {
  confirmar: (p: Pregunta) => Promise<boolean>;
  ejecutar: (accion: () => Promise<unknown>) => void;
  ocupado: boolean;
  lateral: { abierta: boolean; abrir: () => void; cerrar: () => void };
};

const Contexto = createContext<Panel | null>(null);

export function usePanel(): Panel {
  const panel = useContext(Contexto);
  if (!panel) throw new Error("usePanel fuera de <ProveedorPanel>");
  return panel;
}

export function ProveedorPanel({ children }: { children: React.ReactNode }) {
  const [pregunta, setPregunta] = useState<(Pregunta & { responder: (si: boolean) => void }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, empezar] = useTransition();
  const botonSi = useRef<HTMLButtonElement>(null);
  const [lateralAbierta, setLateralAbierta] = useState(false);
  const abrirLateral = useCallback(() => setLateralAbierta(true), []);
  const cerrarLateral = useCallback(() => setLateralAbierta(false), []);

  const confirmar = useCallback(
    (p: Pregunta) => new Promise<boolean>((responder) => setPregunta({ ...p, responder })),
    [],
  );

  const ejecutar = useCallback((accion: () => Promise<unknown>) => {
    empezar(async () => {
      try {
        await accion();
      } catch (e) {
        // Un `redirect()` de una Server Action lo resuelve Next navegando: no es un fallo.
        if (e && typeof e === "object" && "digest" in e && String(e.digest).startsWith("NEXT_REDIRECT")) return;
        console.warn("[panel]", e);
        setError(e instanceof Error ? e.message : "Algo ha fallado");
      }
    });
  }, []);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 5000);
    return () => clearTimeout(t);
  }, [error]);

  useEffect(() => {
    if (!pregunta) return;
    botonSi.current?.focus();
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        pregunta.responder(false);
        setPregunta(null);
      }
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [pregunta]);

  useEffect(() => {
    if (!lateralAbierta) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLateralAbierta(false);
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [lateralAbierta]);

  const responder = (si: boolean) => {
    pregunta?.responder(si);
    setPregunta(null);
  };

  const lateral = { abierta: lateralAbierta, abrir: abrirLateral, cerrar: cerrarLateral };

  return (
    <Contexto.Provider value={{ confirmar, ejecutar, ocupado, lateral }}>
      {children}
      {pregunta && (
        <div className="confirmar__fondo" onMouseDown={() => responder(false)}>
          <div
            className="confirmar"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirmar-titulo"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <h2 id="confirmar-titulo">{pregunta.titulo}</h2>
            <p>{pregunta.texto}</p>
            <div className="confirmar__botones">
              <button className="boton boton--borde" onClick={() => responder(false)}>
                Cancelar
              </button>
              <button
                ref={botonSi}
                className={`boton ${pregunta.peligro ? "boton--peligro" : "boton--principal"}`}
                onClick={() => responder(true)}
              >
                {pregunta.boton}
              </button>
            </div>
          </div>
        </div>
      )}
      {error && (
        <div className="aviso-error" role="alert">
          {error}
        </div>
      )}
    </Contexto.Provider>
  );
}
