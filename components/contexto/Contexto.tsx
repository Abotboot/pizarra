"use client";

import { IconPlus, IconTrash, IconX } from "@tabler/icons-react";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  APARTADOS,
  avisoAnticuado,
  conIds,
  contextoVacio,
  hayContexto,
  LIMITES,
  lineaAutoria,
  NOMBRE_APARTADO,
  TIPOS_FUENTE,
  type Apartado,
  type Contexto as DatosContexto,
  type Fuente,
} from "@/lib/contexto";
import { setApuntesAbiertos } from "../apuntes/abierto";
import { useVersionBarra } from "../barraSitio";
import { CampoTexto } from "../comunes/CampoTexto";
import { devolverFocoALaPizarra } from "../comunes/foco";
import { ListaDesplegable } from "../comunes/ListaDesplegable";
import { IconoContexto } from "../iconosBarra";
import { PreguntaCopia } from "../paginas/PreguntaCopia";
import { limiteAbajo, limiteArriba } from "../panelesIzquierda";
import { setBordeContexto, setContextoAbierto, useContextoAbierto } from "./abierto";
import {
  cargarContexto,
  crearGuardadoContexto,
  descartarContextoDeAqui,
  type Carga,
  type EstadoContexto,
} from "./guardarContexto";
import "./contexto.css";

/**
 * «CONTEXTO» (Plan 23, 2026-10-02): cómo y por qué se montó la pizarra. De dónde
 * salió el contenido (el enlace y el texto de un vídeo, un artículo…), qué pidió
 * la persona, las decisiones, lo que se dejó fuera y lo que se añadió. Para que,
 * meses después, una persona o una IA pueda preguntar por ella sin tener la
 * conversación original. Lo escribe sola la IA al terminar de montar (el MCP:
 * `contexto_escribir`) y se edita a mano aquí.
 *
 * Su botón va en la fila 2 de la franja de las páginas, detrás de «Apuntes»; el
 * panel, en el MISMO sitio que los Apuntes (abrir uno cierra el otro). Como ellos:
 * solo en el ordenador y fuera del modo zen, y a la vista con una página bloqueada
 * (el Contexto es de la pizarra, no de la página).
 *
 * - Va APARTE del dibujo y de los Apuntes (columna `contexto`, su ruta y su
 *   guardado: `guardarContexto.ts`, copia del patrón de los Apuntes).
 * - Se pide al servidor CADA VEZ que se abre (no al abrir la pizarra: privacidad,
 *   regla de oro #9): lo que la IA escribió entre medias aparece. Si hay algo sin
 *   subir, no se recarga encima.
 * - Lo que se escribe aquí NO llega a la pizarra: el panel para en su caja las
 *   teclas y copiar/cortar/pegar.
 * - Si la IA (u otra pestaña) guarda mientras se escribe, se pregunta AL MOMENTO
 *   con cuál quedarse (`PreguntaCopia`).
 */

type Sitio = { contenedor: HTMLElement; left: number; top: number; alto: number };

const ANCHO = 360;
const HUECO = 8;

const TIPOS: Record<(typeof TIPOS_FUENTE)[number], string> = {
  video: "Vídeo",
  articulo: "Artículo",
  documento: "Documento",
  conversacion: "Conversación",
  nota: "Nota",
  otro: "Otra cosa",
};
const GRUPOS_TIPO = [{ opciones: TIPOS_FUENTE.map((valor) => ({ valor: valor as string, texto: TIPOS[valor] })) }];

const AYUDA_APARTADO: Record<Apartado, string> = {
  peticion: "Lo que pidió la persona, con sus palabras",
  decisiones: "Una por línea, con su motivo. Por ejemplo: Una sola página, sin plantilla: cabe entera",
  fuera: "Lo que se dejó fuera a propósito, y por qué",
  anadido: "Lo que se añadió y NO viene de la fuente: títulos, ejemplos, el orden…",
};

const numero = (n: number) => n.toLocaleString("es-ES");

type Vista =
  | { fase: "inicio" }
  | { fase: "cargando" }
  | { fase: "error"; motivo: "migracion" | "papelera" | "sin-conexion" }
  | { fase: "listo" };

const MENSAJE_ERROR = {
  migracion: "Falta aplicar la migración 0006 en la base de datos: el Contexto aún no tiene dónde guardarse.",
  papelera: "Esta pizarra está en la papelera.",
  "sin-conexion": "No se pudo cargar el Contexto.",
} as const;

const escondidos = (s: AppState) => s.zenModeEnabled;

/** Una fuente: su tipo, título, enlace y, plegado, su texto entero. */
const TarjetaFuente = memo(function TarjetaFuente({
  fuente,
  numeroDeFuente,
  alCambiar,
  alQuitar,
  deshabilitado,
}: {
  fuente: Fuente;
  numeroDeFuente: number;
  alCambiar: (id: string, parte: Partial<Fuente>) => void;
  alQuitar: (id: string) => void;
  deshabilitado: boolean;
}) {
  const [verTexto, setVerTexto] = useState(false);
  const caracteres = fuente.texto?.length ?? 0;
  const enlaceAbrible = !!fuente.enlace && /^https?:\/\//i.test(fuente.enlace);
  const quien = `Fuente ${numeroDeFuente}`;
  return (
    <div className="pizarra-contexto__fuente">
      <div className="pizarra-contexto__fuente-fila">
        <ListaDesplegable
          valor={fuente.tipo}
          grupos={GRUPOS_TIPO}
          alCambiar={(tipo) => alCambiar(fuente.id, { tipo })}
          nombre={`${quien}: tipo`}
          textoVacio={fuente.tipo}
          enCaja
          apagado={deshabilitado ? "espera a elegir" : undefined}
        />
        <button
          type="button"
          className="pizarra-boton-icono"
          aria-label={`Quitar la ${quien.toLowerCase()}`}
          title="Quitar esta fuente"
          disabled={deshabilitado}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => alQuitar(fuente.id)}
        >
          <IconTrash aria-hidden="true" />
        </button>
      </div>
      <CampoTexto
        corta
        valor={fuente.titulo}
        alCambiar={(titulo) => alCambiar(fuente.id, { titulo })}
        nombre={`${quien}: título`}
        placeholder="Título (por ejemplo, el del vídeo)"
        maxLength={LIMITES.titulo}
        deshabilitado={deshabilitado}
      />
      <CampoTexto
        corta
        valor={fuente.enlace ?? ""}
        alCambiar={(enlace) => alCambiar(fuente.id, { enlace: enlace === "" ? undefined : enlace })}
        nombre={`${quien}: enlace`}
        placeholder="Enlace (si lo hay)"
        maxLength={LIMITES.enlace}
        deshabilitado={deshabilitado}
      />
      {enlaceAbrible && (
        <a className="pizarra-contexto__enlace" href={fuente.enlace} target="_blank" rel="noopener noreferrer">
          Abrir el enlace ↗
        </a>
      )}
      <button
        type="button"
        className="pizarra-contexto__texto-boton"
        aria-expanded={verTexto}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setVerTexto((v) => !v)}
      >
        {caracteres > 0
          ? `Texto completo · ${numero(caracteres)} caracteres · ${verTexto ? "Ocultar" : "Ver"}`
          : verTexto
            ? "Ocultar el texto"
            : "Añadir el texto de la fuente"}
      </button>
      {verTexto && (
        <>
          <CampoTexto
            valor={fuente.texto ?? ""}
            alCambiar={(texto) => alCambiar(fuente.id, { texto: texto === "" ? undefined : texto })}
            nombre={`${quien}: texto completo`}
            placeholder="La transcripción, el artículo… entero"
            maxLength={LIMITES.texto}
            deshabilitado={deshabilitado}
            minFilas={6}
            maxAlto={220}
          />
          <span className="pizarra-contexto__cuenta">
            {numero(caracteres)} / {numero(LIMITES.texto)}
          </span>
        </>
      )}
    </div>
  );
});

export function Contexto({ api, pizarraId }: { api: ExcalidrawImperativeAPI | null; pizarraId: string }) {
  const abierto = useContextoAbierto();
  const [montado, setMontado] = useState(false);
  const [sitio, setSitio] = useState<Sitio | null>(null);
  const [oculto, setOculto] = useState(false);
  const [estado, setEstado] = useState<EstadoContexto>("guardado");
  const [detalleEstado, setDetalleEstado] = useState<string | undefined>();
  const [vista, setVista] = useState<Vista>({ fase: "inicio" });
  const [c, setC] = useState<DatosContexto>(contextoVacio);
  const [ultimoDibujo, setUltimoDibujo] = useState<string | null>(null);
  // dos preguntas posibles: lo de este navegador va por detrás (`duda`) o alguien guardó mientras se escribía (`conflicto`)
  const [duda, setDuda] = useState<{ mio: DatosContexto; hora: number; base: number } | null>(null);
  const [conflicto, setConflicto] = useState<{ servidor: DatosContexto | null; hora: number } | null>(null);

  const panel = useRef<HTMLDivElement>(null);
  const cRef = useRef<DatosContexto>(c);
  const vistaRef = useRef<Vista>(vista);
  const ponerVista = useCallback((v: Vista) => {
    vistaRef.current = v;
    setVista(v);
  }, []);
  const guardado = useRef<ReturnType<typeof crearGuardadoContexto> | null>(null);
  // para ignorar la respuesta de una carga que ya no es la última
  const cargaActual = useRef(0);

  // Guardar: lo del servidor (fechas y versión) se mezcla sin tocar lo escrito mientras
  const avisos = useRef({
    alCambiarEstado: (e: EstadoContexto, detalle?: string) => {
      setEstado(e);
      setDetalleEstado(detalle);
    },
    alGuardar: (guardadoPorElServidor: DatosContexto) => {
      const siguiente = {
        ...cRef.current,
        rev: guardadoPorElServidor.rev,
        creado: guardadoPorElServidor.creado,
        actualizado: guardadoPorElServidor.actualizado,
      };
      cRef.current = siguiente;
      setC(siguiente);
    },
    alConflicto: (servidor: DatosContexto | null) => setConflicto({ servidor, hora: Date.now() }),
  });

  // Lo que se pone en pantalla cuando llega lo del servidor
  const aplicar = useCallback(
    (carga: Carga) => {
      if (!carga.ok) {
        // con algo ya en pantalla, un fallo al recargar no lo quita
        if (vistaRef.current.fase !== "listo") ponerVista({ fase: "error", motivo: carga.motivo });
        return;
      }
      // lo escrito mientras se pedía va por delante: no se pisa
      if (guardado.current?.hayPendiente()) return;
      setUltimoDibujo(carga.ultimoDibujo);
      if (!guardado.current) {
        guardado.current = crearGuardadoContexto(pizarraId, carga.base, avisos.current);
      }
      cRef.current = carga.contexto;
      setC(carga.contexto);
      if (carga.duda) {
        setDuda({ mio: carga.duda.mio, hora: carga.duda.hora, base: carga.base });
      } else {
        guardado.current.reanudar(carga.base, carga.subir ? carga.contexto : null);
      }
      ponerVista({ fase: "listo" });
    },
    [pizarraId, ponerVista],
  );

  // «Reintentar»
  const recargar = useCallback(async () => {
    const mia = ++cargaActual.current;
    const carga = await cargarContexto(pizarraId);
    if (mia === cargaActual.current) aplicar(carga);
  }, [pizarraId, aplicar]);

  // Pedirlo cada vez que se abre (y nunca antes: regla de oro #9)
  useEffect(() => {
    if (!abierto || !montado) return;
    let activo = true;
    const mia = ++cargaActual.current;
    void cargarContexto(pizarraId).then((carga) => {
      // si se cerró o se pidió otra vez entretanto, esta ya no cuenta
      if (activo && mia === cargaActual.current) aplicar(carga);
    });
    return () => {
      activo = false;
    };
  }, [abierto, montado, pizarraId, aplicar]);

  // Al abrirlo, desde arriba: ahí están el aviso de «cambió después» y quién lo escribió
  useEffect(() => {
    if (!abierto) return;
    panel.current?.querySelector<HTMLElement>(".pizarra-contexto__cuerpo")?.scrollTo({ top: 0 });
  }, [abierto]);

  // Al salir de la pizarra: lo pendiente, ya; y cerrado (el valor vive en el módulo)
  useEffect(
    () => () => {
      guardado.current?.destruir();
      guardado.current = null;
      setContextoAbierto(false);
      setBordeContexto(null);
    },
    [],
  );

  // Modo zen
  useEffect(() => {
    if (!api) return;
    const leer = (s: AppState) => setOculto(escondidos(s));
    leer(api.getAppState());
    return api.onChange((_, s) => leer(s));
  }, [api]);

  // Dónde va: el mismo sitio que los Apuntes (junto a la barra, desde debajo del
  // menú ☰ hasta 16 px del final)
  const versionBarra = useVersionBarra();
  useLayoutEffect(() => {
    if (!montado) return;
    const colocar = () => {
      const contenedor = document.querySelector<HTMLElement>(".excalidraw");
      if (!contenedor) return;
      if (contenedor.classList.contains("excalidraw--mobile")) {
        setSitio(null);
        return;
      }
      const caja = contenedor.getBoundingClientRect();
      const barra = contenedor.querySelector<HTMLElement>(".pizarra-barra")?.getBoundingClientRect();
      const left = Math.round((barra ? barra.right : caja.left + 8) - caja.left + HUECO);
      const top = Math.round(limiteArriba(contenedor) - caja.top);
      const abajo = limiteAbajo(contenedor) - caja.top;
      const nuevo = { contenedor, left, top, alto: Math.max(200, Math.round(abajo - top)) };
      setSitio((antes) =>
        antes &&
        antes.contenedor === nuevo.contenedor &&
        antes.left === nuevo.left &&
        antes.top === nuevo.top &&
        antes.alto === nuevo.alto
          ? antes
          : nuevo,
      );
    };
    colocar();
    const contenedor = document.querySelector<HTMLElement>(".excalidraw");
    const observador = new ResizeObserver(colocar);
    if (contenedor) observador.observe(contenedor);
    // la barra: con botones de 32 mide 40 de ancho en vez de 48
    const barra = contenedor?.querySelector<HTMLElement>(".pizarra-barra");
    if (barra) observador.observe(barra);
    window.addEventListener("resize", colocar);
    return () => {
      observador.disconnect();
      window.removeEventListener("resize", colocar);
    };
  }, [montado, abierto, versionBarra]);

  // Lo que se hace dentro del panel no sale de él: ni teclas (atajos de la
  // pizarra) ni copiar/cortar/pegar (Excalidraw copiaría sus formas). Escape con
  // el foco en el panel o en un botón lo cierra; en un campo lo atiende el campo
  // (CampoTexto) y no llega aquí
  useEffect(() => {
    const caja = panel.current;
    if (!caja) return;
    const parar = (e: Event) => e.stopPropagation();
    const tecla = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === "Escape" && !e.defaultPrevented) {
        setContextoAbierto(false);
        devolverFocoALaPizarra();
      }
    };
    const otros = ["keyup", "keypress", "copy", "cut", "paste"] as const;
    caja.addEventListener("keydown", tecla);
    otros.forEach((t) => caja.addEventListener(t, parar));
    return () => {
      caja.removeEventListener("keydown", tecla);
      otros.forEach((t) => caja.removeEventListener(t, parar));
    };
  }, [sitio]);

  const alternar = () => {
    if (!abierto) {
      setMontado(true);
      // los «Apuntes» van en este mismo sitio: abrir uno cierra el otro
      setApuntesAbiertos(false);
    }
    setContextoAbierto(!abierto);
  };

  const visible = abierto && !oculto;
  // las preguntas van en la franja de las páginas (sus colores, en claro y en oscuro)
  const franja = duda || conflicto ? document.querySelector<HTMLElement>(".pizarra-franja") : null;
  const bloqueado = !!duda || !!conflicto;

  // Ya puesto (o escondido): los paneles de las herramientas se apartan
  const borde = montado && visible && sitio ? sitio.left + ANCHO : null;
  useLayoutEffect(() => setBordeContexto(borde), [borde]);

  // Cualquier cambio: se guarda 1 s después del último
  const cambiar = (siguiente: DatosContexto) => {
    cRef.current = siguiente;
    setC(siguiente);
    guardado.current?.programar(siguiente);
  };
  const cambiarApartado = (apartado: Apartado, valor: string) => cambiar({ ...cRef.current, [apartado]: valor });
  // estables (la tarjeta de una fuente es `memo`): leen siempre lo último
  const cambiarFuente = useCallback((id: string, parte: Partial<Fuente>) => {
    const ahora = cRef.current;
    const fuentes = ahora.fuentes.map((f) => (f.id === id ? { ...f, ...parte } : f));
    // quitar una clave (`undefined`) de verdad, no dejarla vacía
    const limpia = fuentes.map((f) => {
      const copia = { ...f };
      for (const clave of Object.keys(copia)) if (copia[clave] === undefined) delete copia[clave];
      return copia as Fuente;
    });
    const siguiente = { ...ahora, fuentes: limpia };
    cRef.current = siguiente;
    setC(siguiente);
    guardado.current?.programar(siguiente);
  }, []);
  const quitarFuente = useCallback((id: string) => {
    const siguiente = { ...cRef.current, fuentes: cRef.current.fuentes.filter((f) => f.id !== id) };
    cRef.current = siguiente;
    setC(siguiente);
    guardado.current?.programar(siguiente);
  }, []);
  const anadirFuente = () => {
    const ahora = cRef.current;
    if (ahora.fuentes.length >= LIMITES.fuentes) return;
    cambiar({ ...ahora, fuentes: conIds([...ahora.fuentes, { id: "", tipo: "otro", titulo: "" }]) });
  };

  // «¿Con cuál te quedas?»: lo de este navegador (`duda`) o alguien que se adelantó (`conflicto`)
  const resolverDuda = (mio: boolean) => {
    if (!duda) return;
    setDuda(null);
    if (mio) {
      cRef.current = duda.mio;
      setC(duda.mio);
      guardado.current?.reanudar(duda.base, duda.mio);
    } else {
      descartarContextoDeAqui(pizarraId);
      guardado.current?.reanudar(duda.base, null);
    }
  };
  const resolverConflicto = (mio: boolean) => {
    if (!conflicto) return;
    const { servidor } = conflicto;
    setConflicto(null);
    const rev = servidor?.rev ?? 0;
    if (mio) {
      guardado.current?.reanudar(rev, cRef.current);
    } else {
      const nuevo = servidor ?? contextoVacio();
      descartarContextoDeAqui(pizarraId);
      cRef.current = nuevo;
      setC(nuevo);
      guardado.current?.reanudar(rev, null);
    }
  };

  const textoEstado =
    estado === "guardando" || estado === "pendiente"
      ? "Guardando…"
      : estado === "sin-conexion"
        ? "Sin conexión: se guardará al volver"
        : estado === "papelera"
          ? "En la papelera: se guardará al restaurarla"
          : estado === "conflicto"
            ? "Alguien lo cambió a la vez: elige con cuál quedarte"
            : estado === "migracion"
              ? "No se guarda: falta aplicar la migración 0006"
              : estado === "grande"
                ? (detalleEstado ?? "El Contexto es demasiado grande")
                : "Guardado";

  const aviso = vista.fase === "listo" ? avisoAnticuado(c, ultimoDibujo) : null;
  const autoria = vista.fase === "listo" ? lineaAutoria(c) : null;

  return (
    <>
      <button
        type="button"
        className="pizarra-pie__boton"
        aria-expanded={abierto}
        title="Contexto de esta pizarra: cómo y por qué se montó"
        onMouseDown={(e) => e.preventDefault()}
        onClick={alternar}
      >
        <IconoContexto />
        <span>Contexto</span>
      </button>
      {montado &&
        sitio &&
        createPortal(
          <div
            ref={panel}
            className="pizarra-contexto"
            // Excalidraw lo aparta al encajar (vendor `pizarraMargenes`)
            data-pizarra-izquierda=""
            role="dialog"
            aria-label="Contexto"
            tabIndex={-1}
            hidden={!visible}
            style={{ left: sitio.left, top: sitio.top, width: ANCHO, height: sitio.alto }}
          >
            <div className="pizarra-contexto__cabeza">
              <span>Contexto</span>
              <button
                type="button"
                className="pizarra-boton-icono"
                aria-label="Cerrar el contexto"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setContextoAbierto(false)}
              >
                <IconX aria-hidden="true" />
              </button>
            </div>
            <div className="pizarra-contexto__cuerpo">
              {(vista.fase === "inicio" || vista.fase === "cargando") && <div className="pizarra-contexto__cargando">Cargando…</div>}
              {vista.fase === "error" && (
                <div className="pizarra-contexto__error" role="alert">
                  <p>{MENSAJE_ERROR[vista.motivo]}</p>
                  {vista.motivo !== "papelera" && (
                    <button type="button" className="pizarra-boton" onMouseDown={(e) => e.preventDefault()} onClick={() => {
                        ponerVista({ fase: "cargando" });
                        void recargar();
                      }}
                    >
                      Reintentar
                    </button>
                  )}
                </div>
              )}
              {vista.fase === "listo" && (
                <>
                  {aviso && (
                    <div className="pizarra-contexto__aviso" role="status">
                      {aviso}
                    </div>
                  )}
                  {autoria && <p className="pizarra-contexto__autoria">{autoria}</p>}
                  {!hayContexto(c) && (
                    <p className="pizarra-contexto__vacio">
                      Aquí se guarda cómo y por qué se montó esta pizarra, para poder preguntarlo más adelante. La IA lo escribe sola al terminar de montarla; también puedes
                      escribirlo tú.
                    </p>
                  )}

                  <section className="pizarra-contexto__seccion">
                    <h3>De dónde salió</h3>
                    {c.fuentes.map((f, i) => (
                      <TarjetaFuente
                        key={f.id}
                        fuente={f}
                        numeroDeFuente={i + 1}
                        alCambiar={cambiarFuente}
                        alQuitar={quitarFuente}
                        deshabilitado={bloqueado}
                      />
                    ))}
                    <button
                      type="button"
                      className="pizarra-boton"
                      disabled={bloqueado || c.fuentes.length >= LIMITES.fuentes}
                      title={c.fuentes.length >= LIMITES.fuentes ? `Ya hay ${LIMITES.fuentes} fuentes` : undefined}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={anadirFuente}
                    >
                      <IconPlus aria-hidden="true" width={14} height={14} />
                      Añadir fuente
                    </button>
                  </section>

                  {APARTADOS.map((apartado) => (
                    <section key={apartado} className="pizarra-contexto__seccion">
                      <h3>{NOMBRE_APARTADO[apartado]}</h3>
                      <CampoTexto
                        valor={c[apartado]}
                        alCambiar={(v) => cambiarApartado(apartado, v)}
                        nombre={NOMBRE_APARTADO[apartado]}
                        placeholder={AYUDA_APARTADO[apartado]}
                        maxLength={LIMITES.apartado}
                        deshabilitado={bloqueado}
                      />
                      {c[apartado].length > LIMITES.apartado * 0.8 && (
                        <span className="pizarra-contexto__cuenta">
                          {numero(c[apartado].length)} / {numero(LIMITES.apartado)}
                        </span>
                      )}
                    </section>
                  ))}
                </>
              )}
            </div>
            <div className="pizarra-contexto__pie">
              <span data-estado={estado}>{textoEstado}</span>
            </div>
          </div>,
          sitio.contenedor,
        )}
      {duda &&
        franja &&
        createPortal(
          <PreguntaCopia
            titulo="El Contexto cambió desde que lo escribiste aquí"
            texto={(hace) => `Lo que escribiste aquí (${hace}) no llegó a guardarse y, mientras, el Contexto cambió (la IA u otra pestaña). ¿Con cuál te quedas? El otro se pierde.`}
            otra="El guardado"
            mia="El mío"
            hora={duda.hora}
            clave="contexto-duda"
            alElegir={resolverDuda}
          />,
          franja,
        )}
      {conflicto &&
        franja &&
        createPortal(
          <PreguntaCopia
            titulo="El Contexto cambió mientras lo escribías"
            texto={() => "La IA u otra pestaña guardó el Contexto mientras escribías aquí. ¿Con cuál te quedas? El otro se pierde."}
            otra="El guardado"
            mia="El mío"
            hora={conflicto.hora}
            clave="contexto-conflicto"
            alElegir={resolverConflicto}
          />,
          franja,
        )}
    </>
  );
}
