"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  IconAlertCircle,
  IconBrandInstagram,
  IconBrandTiktok,
  IconBrandX,
  IconBrandYoutube,
  IconCheck,
  IconInfoCircle,
  IconLoader2,
} from "@tabler/icons-react";
import { useParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MENSAJES, queEs, reconocerEnlace } from "@/lib/publicaciones";
import { useBordeApuntes } from "../apuntes/abierto";
import { bordePaneles } from "../panelesIzquierda";
import { insertarPublicacion } from "./insertar";
import "./redes.css";

/**
 * El panel de «Redes sociales» (Plan 11; maqueta aprobada: icono A, panel A
 * junto a la barra, como el de Poppy pero sin ventana en el centro). Sale a la
 * derecha de la barra nueva, a la altura del botón, como el de «Adjuntar».
 *
 * La casilla dice al momento qué ha reconocido («Reel de Instagram») y el botón
 * «Añadir a la pizarra» solo se enciende con un enlace que sirve (el de Poppy
 * se enciende con cualquier cosa, medido). Enter añade; Escape cierra.
 * Mientras busca: «Buscando la publicación…». Si algo no va, la frase se queda
 * en el panel y el panel abierto.
 *
 * Se cierra con Escape, pinchando fuera, al elegir otra herramienta y al añadir.
 */

const HUECO = 8;
const NOMBRE_BOTON = "Redes sociales";

export function PanelRedes({
  api,
  contenedor,
  barra,
  alCerrar,
}: {
  api: ExcalidrawImperativeAPI;
  contenedor: HTMLElement;
  barra: HTMLElement;
  alCerrar: () => void;
}) {
  const { id: pizarraId } = useParams<{ id: string }>();
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [enlace, setEnlace] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [problema, setProblema] = useState<string | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);

  // Dónde va: como el panel de «Adjuntar» (con los «Apuntes» abiertos, a su derecha)
  const apuntes = useBordeApuntes();
  useLayoutEffect(() => {
    const colocar = () => {
      const boton = barra.querySelector<HTMLElement>(`[aria-label="${NOMBRE_BOTON}"]`);
      if (!caja.current || !boton) return;
      const c = contenedor.getBoundingClientRect();
      const b = barra.getBoundingClientRect();
      const f = boton.getBoundingClientRect();
      const pie = contenedor.querySelector<HTMLElement>(".layer-ui__wrapper__footer-left");
      const limite = (pie ? pie.getBoundingClientRect().top : c.bottom) - c.top - HUECO;
      const top = Math.round(Math.max(HUECO, Math.min(f.top - c.top, limite - caja.current.offsetHeight)));
      const left = Math.round(bordePaneles(contenedor, b) - c.left + HUECO);
      setPos((antes) => (antes && antes.left === left && antes.top === top ? antes : { left, top }));
    };
    colocar();
    const observador = new ResizeObserver(colocar);
    observador.observe(contenedor);
    if (caja.current) observador.observe(caja.current);
    return () => observador.disconnect();
  }, [barra, contenedor, apuntes]);

  // La casilla, lista para pegar
  useEffect(() => {
    campo.current?.focus({ preventScroll: true });
  }, []);

  // Se cierra con Escape, pinchando fuera (el botón lo cierra él) y al elegir
  // otra herramienta (una tecla, la barra de Excalidraw…)
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") alCerrar();
    };
    const alPulsar = (e: PointerEvent) => {
      const t = e.target as Node | null;
      if (!t || caja.current?.contains(t)) return;
      if (barra.querySelector(`[aria-label="${NOMBRE_BOTON}"]`)?.contains(t)) return;
      alCerrar();
    };
    const dejar = api.onChange((_, s) => {
      const t = s.activeTool.type;
      if (t !== "selection" && t !== "hand") alCerrar();
    });
    document.addEventListener("keydown", alTeclear);
    window.addEventListener("pointerdown", alPulsar, true);
    return () => {
      document.removeEventListener("keydown", alTeclear);
      window.removeEventListener("pointerdown", alPulsar, true);
      dejar();
    };
  }, [api, barra, alCerrar]);

  const reconocido = reconocerEnlace(enlace);
  const vale = reconocido.ok;

  const anadir = async () => {
    if (!vale || buscando) return;
    setBuscando(true);
    setProblema(null);
    const fallo = await insertarPublicacion(api, pizarraId, enlace);
    setBuscando(false);
    if (fallo) {
      setProblema(fallo);
      campo.current?.focus({ preventScroll: true });
      return;
    }
    alCerrar();
    contenedor.focus({ preventScroll: true });
  };

  // La línea de debajo de la casilla: qué ha reconocido, o por qué no vale
  let estado: { tipo: "ok" | "error" | "nada"; texto: string } = { tipo: "nada", texto: "" };
  if (buscando) estado = { tipo: "nada", texto: "Buscando la publicación…" };
  else if (problema) estado = { tipo: "error", texto: problema };
  else if (reconocido.ok) {
    estado = { tipo: "ok", texto: "corto" in reconocido ? "Enlace de TikTok" : queEs(reconocido.red, reconocido.tipo) };
  } else if (reconocido.motivo !== "vacio") estado = { tipo: "error", texto: MENSAJES[reconocido.motivo] };

  return (
    <div
      ref={caja}
      className="pizarra-redes"
      role="group"
      aria-label="Publicación de una red"
      style={pos ? { left: pos.left, top: pos.top } : { visibility: "hidden" }}
    >
      <div className="pizarra-redes__titulo">Publicación de una red</div>
      <div className="pizarra-redes__logos" aria-hidden="true">
        <IconBrandInstagram stroke={1.5} />
        <IconBrandTiktok stroke={1.5} />
        <IconBrandX stroke={1.5} />
        <IconBrandYoutube stroke={1.5} />
      </div>
      <p className="pizarra-redes__frase">Vídeos, reels, carruseles y tuits: se ven y se reproducen en la pizarra.</p>
      <input
        ref={campo}
        className="pizarra-redes__campo"
        type="text"
        inputMode="url"
        autoComplete="off"
        spellCheck={false}
        placeholder="Pega el enlace…"
        aria-label="Enlace de la publicación"
        value={enlace}
        disabled={buscando}
        onChange={(e) => {
          setEnlace(e.target.value);
          setProblema(null);
        }}
        onKeyDown={(e) => {
          // Que las letras no lleguen a la pizarra (atajos)
          e.stopPropagation();
          if (e.key === "Enter") {
            e.preventDefault();
            void anadir();
          } else if (e.key === "Escape") {
            e.preventDefault();
            alCerrar();
            contenedor.focus({ preventScroll: true });
          }
        }}
      />
      <div className="pizarra-redes__estado" data-estado={estado.tipo} role={estado.tipo === "error" ? "alert" : "status"}>
        {buscando ? (
          <IconLoader2 className="pizarra-redes__girando" stroke={1.8} />
        ) : estado.tipo === "ok" ? (
          <IconCheck stroke={2} />
        ) : estado.tipo === "error" ? (
          <IconAlertCircle stroke={1.8} />
        ) : null}
        {estado.texto}
      </div>
      <button
        type="button"
        className="pizarra-redes__anadir"
        disabled={!vale || buscando}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => void anadir()}
      >
        {buscando ? "Buscando…" : "Añadir a la pizarra"}
      </button>
      <div className="pizarra-redes__consejo">
        <IconInfoCircle stroke={1.5} />
        <span>También puedes pegar el enlace directamente en la pizarra con Ctrl+V</span>
      </div>
    </div>
  );
}
