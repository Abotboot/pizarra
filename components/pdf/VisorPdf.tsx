"use client";

import type * as PdfJs from "pdfjs-dist";
import { IconArrowBackUp, IconExternalLink, IconLayoutSidebarRight, IconLoader2, IconX } from "@tabler/icons-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type WheelEvent as EventoRueda } from "react";
import type { ModoPdf } from "./abierto";
import { abrirPdf, pintarPagina, proporcionPagina, soltarPdf } from "./pdf";
import { devolverFocoALaPizarra } from "../comunes/foco";
import {
  anclaDePagina,
  anclaEn,
  aPintar,
  altoTotal,
  anchoDePintado,
  cajasPaginas,
  HUECO_PAGINAS,
  paginaActual,
  scrollDeAncla,
  type Ancla,
} from "./paginas";
import "./pdf.css";

/**
 * El VISOR de un PDF (Plan 22, 2026-10-01): una cabecera y las páginas una
 * debajo de otra, que se bajan con la rueda, el dedo o el teclado. El mismo
 * cuerpo para «encima de la ficha» (A, en components/adjuntar/CapaAdjuntos.tsx)
 * y «al lado» (C, en PanelPdf.tsx); cambian la cabecera y dónde va.
 *
 * Solo se PINTAN las páginas que se ven y dos más por cada lado (como mucho 12:
 * components/pdf/paginas.ts); las demás son un hueco gris de su tamaño. Se
 * pintan a un ancho por escalones: al hacer zoom en la pizarra no se repintan
 * en cada paso.
 *
 * Lo que se teclea o se copia dentro no llega a la pizarra (como los «Apuntes»).
 */
export function VisorPdf({
  url,
  nombre,
  modo,
  paginaInicial,
  alPagina,
  alOtroModo,
  alCerrar,
  alRuedaConCtrl,
}: {
  url: string;
  nombre: string;
  modo: ModoPdf;
  /** Desde 1: la que se pone ARRIBA al abrir. */
  paginaInicial: number;
  /** La página que está ARRIBA (desde 1), para volver a ella (al pasar de A a C). */
  alPagina: (n: number) => void;
  alOtroModo: () => void;
  alCerrar: () => void;
  /** Ctrl + rueda encima del visor: el zoom de la pizarra (en la A). */
  alRuedaConCtrl?: (e: EventoRueda) => void;
}) {
  const [doc, setDoc] = useState<PdfJs.PDFDocumentProxy | null>(null);
  const [error, setError] = useState(false);
  const [proporciones, setProporciones] = useState<number[]>([]);
  const [ancho, setAncho] = useState(0);
  const [franja, setFranja] = useState({ desde: 0, hasta: 0 });
  const [pagina, setPagina] = useState(paginaInicial);
  const raiz = useRef<HTMLDivElement>(null);
  const hojas = useRef<HTMLDivElement>(null);
  // La página de ARRIBA y por dónde de ella (components/pdf/paginas.ts), para no
  // perderla si cambia el ancho (zoom) o la forma de una página
  const ancla = useRef<Ancla | null>(null);
  const alPaginaRef = useRef(alPagina);
  const alCerrarRef = useRef(alCerrar);
  useEffect(() => {
    alPaginaRef.current = alPagina;
    alCerrarRef.current = alCerrar;
  }, [alPagina, alCerrar]);

  // ── El documento ──────────────────────────────────────────────────────────
  useEffect(() => {
    let vivo = true;
    abrirPdf(url)
      .then(async (d) => {
        const primera = await proporcionPagina(d, 1);
        if (!vivo) return;
        setProporciones(Array<number>(d.numPages).fill(primera));
        setDoc(d);
      })
      .catch(() => {
        if (vivo) setError(true);
      });
    return () => {
      vivo = false;
      soltarPdf(url);
    };
  }, [url]);

  const cajas = useMemo(() => cajasPaginas(proporciones, ancho), [proporciones, ancho]);

  // ── Medir lo que se ve ────────────────────────────────────────────────────
  const medir = useCallback(() => {
    const el = hojas.current;
    if (!el) return;
    setAncho(Math.max(0, el.clientWidth - HUECO_PAGINAS * 2));
    setFranja({ desde: el.scrollTop, hasta: el.scrollTop + el.clientHeight });
  }, []);
  useLayoutEffect(() => {
    const el = hojas.current;
    if (!el) return;
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, [medir]);

  // Al tener el documento: a la página en la que se dejó, ARRIBA. Y cada vez que
  // cambian las cajas (el ancho, con el zoom; o una página pintada que trae otra
  // forma), al mismo sitio de la misma página: el ancla
  useLayoutEffect(() => {
    const el = hojas.current;
    if (!el || !doc || !ancho || !cajas.length) return;
    const a = ancla.current ?? anclaDePagina(cajas, paginaInicial - 1);
    el.scrollTop = scrollDeAncla(cajas, a);
    ancla.current = a;
    setFranja({ desde: el.scrollTop, hasta: el.scrollTop + el.clientHeight });
    // la inicial solo cuenta al abrir (después manda el ancla)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, cajas]);

  const alDesplazar = () => {
    const el = hojas.current;
    if (!el || !cajas.length) return;
    const desde = el.scrollTop;
    const hasta = desde + el.clientHeight;
    setFranja({ desde, hasta });
    const antes = ancla.current?.pagina;
    ancla.current = anclaEn(cajas, desde);
    if (ancla.current.pagina !== antes) alPaginaRef.current(ancla.current.pagina + 1);
    // el contador: la del medio
    const i = paginaActual(cajas, desde, hasta);
    if (i + 1 !== pagina) setPagina(i + 1);
  };

  // ── Teclas: bajar y subir; nada llega a la pizarra ────────────────────────
  // Con escuchadores del navegador, no de React: para que no lleguen a la
  // pizarra se paran aquí mismo, y React (que escucha arriba del todo) ya no
  // las vería. Así que el visor las atiende antes de pararlas.
  useEffect(() => {
    const caja = raiz.current;
    if (!caja) return;
    const teclear = (e: KeyboardEvent) => {
      e.stopPropagation();
      const el = hojas.current;
      if (!el) return;
      if (e.key === "Escape") {
        e.preventDefault();
        alCerrarRef.current();
        return;
      }
      if (e.target instanceof HTMLElement && e.target.closest("button, a")) return; // Enter y espacio, a su botón
      const pantalla = el.clientHeight * 0.9;
      const pasos: Record<string, number> = {
        ArrowDown: 48,
        ArrowUp: -48,
        PageDown: pantalla,
        PageUp: -pantalla,
        " ": e.shiftKey ? -pantalla : pantalla,
      };
      if (e.key in pasos) {
        e.preventDefault();
        el.scrollTop += pasos[e.key];
      } else if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        el.scrollTop = e.key === "Home" ? 0 : el.scrollHeight;
      }
    };
    const parar = (e: Event) => e.stopPropagation();
    const tipos = ["keyup", "keypress", "copy", "cut", "paste"] as const;
    caja.addEventListener("keydown", teclear);
    tipos.forEach((t) => caja.addEventListener(t, parar));
    return () => {
      caja.removeEventListener("keydown", teclear);
      tipos.forEach((t) => caja.removeEventListener(t, parar));
    };
  }, []);

  // Una página pintada de verdad trae su forma (si no era la de la primera)
  const alMedir = useCallback((i: number, proporcion: number) => {
    setProporciones((antes) => {
      if (!antes[i] || Math.abs(antes[i] - proporcion) / proporcion < 0.005) return antes;
      const nuevas = antes.slice();
      nuevas[i] = proporcion;
      return nuevas;
    });
  }, []);

  // Al abrirse, el foco dentro: las flechas y Av Pág ya bajan el PDF. Al
  // cerrarse, si seguía dentro, a la pizarra: si no, se quedaría en la página y
  // Supr, Ctrl+Z y los atajos no harían nada hasta un clic (revisor, 2026-10-01).
  // Con `useLayoutEffect`: su limpieza llega ANTES de quitar el visor de la página
  useLayoutEffect(() => {
    const caja = raiz.current;
    hojas.current?.focus({ preventScroll: true });
    return () => {
      if (caja?.contains(document.activeElement)) devolverFocoALaPizarra();
    };
  }, []);

  const pintar = aPintar(cajas, franja.desde, franja.hasta);
  const densidad = typeof window === "undefined" ? 1 : window.devicePixelRatio;
  const anchoPx = anchoDePintado(ancho, densidad);
  // Huecos grises: los de alrededor de lo que se ve (un PDF de 1.000 páginas, sin 1.000 cajas)
  const primera = Math.max(0, (pintar[0] ?? 0) - 10);
  const ultima = Math.min(cajas.length - 1, (pintar[pintar.length - 1] ?? 0) + 10);

  return (
    <div
      ref={raiz}
      className="pizarra-pdf"
      data-modo={modo}
      data-pizarra-visor-pdf=""
      role="document"
      aria-label={`PDF «${nombre}»`}
      onWheel={(e) => {
        if (e.ctrlKey || e.metaKey) alRuedaConCtrl?.(e);
      }}
    >
      <div className="pizarra-pdf__cabeza">
        {modo === "lado" && (
          <span className="pizarra-pdf__nombre" title={nombre}>
            {nombre}
          </span>
        )}
        <span className="pizarra-pdf__cuenta" aria-live="polite">
          {doc ? `${pagina} / ${doc.numPages}` : "…"}
        </span>
        {modo === "ficha" && <span className="pizarra-pdf__hueco" />}
        <button
          type="button"
          className="pizarra-boton-icono"
          title={modo === "ficha" ? "Leer al lado" : "Volver a la ficha"}
          aria-label={modo === "ficha" ? "Leer al lado" : "Volver a la ficha"}
          onClick={alOtroModo}
        >
          {modo === "ficha" ? <IconLayoutSidebarRight /> : <IconArrowBackUp />}
        </button>
        <a
          className="pizarra-boton-icono"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          title="Abrir en una pestaña"
          aria-label="Abrir en una pestaña"
        >
          <IconExternalLink />
        </a>
        <button type="button" className="pizarra-boton-icono" title="Cerrar" aria-label="Cerrar el PDF" onClick={alCerrar}>
          <IconX />
        </button>
      </div>
      <div ref={hojas} className="pizarra-pdf__hojas" tabIndex={-1} onScroll={alDesplazar}>
        {error ? (
          <div className="pizarra-pdf__aviso" role="alert">
            No se puede leer este PDF
            <a href={url} target="_blank" rel="noopener noreferrer">
              Abrir en una pestaña
            </a>
          </div>
        ) : !doc ? (
          <div className="pizarra-pdf__cargando" role="status" aria-label="Cargando el PDF">
            <IconLoader2 />
          </div>
        ) : (
          <div className="pizarra-pdf__todas" style={{ height: altoTotal(cajas) }}>
            {cajas.slice(primera, ultima + 1).map((c, j) => {
              const i = primera + j;
              return (
                <div
                  key={i}
                  className="pizarra-pdf__hoja"
                  data-pagina={i + 1}
                  style={{ top: c.top, left: HUECO_PAGINAS, width: ancho, height: c.alto }}
                >
                  {pintar.includes(i) && <Pagina doc={doc} i={i} anchoPx={anchoPx} alMedir={alMedir} />}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function Pagina({
  doc,
  i,
  anchoPx,
  alMedir,
}: {
  doc: PdfJs.PDFDocumentProxy;
  i: number;
  anchoPx: number;
  alMedir: (i: number, proporcion: number) => void;
}) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const [lista, setLista] = useState(false);
  useEffect(() => {
    const c = lienzo.current;
    if (!c) return;
    const tarea = pintarPagina(doc, i + 1, c, anchoPx);
    tarea.hecho
      .then((proporcion) => {
        setLista(true);
        alMedir(i, proporcion);
      })
      .catch(() => {});
    return tarea.cancelar;
  }, [doc, i, anchoPx, alMedir]);
  return <canvas ref={lienzo} className="pizarra-pdf__lienzo" data-lista={lista || undefined} />;
}
