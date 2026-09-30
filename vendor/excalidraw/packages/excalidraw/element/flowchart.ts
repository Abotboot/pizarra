import {
  HEADING_DOWN,
  HEADING_LEFT,
  HEADING_RIGHT,
  HEADING_UP,
  compareHeading,
  headingForPointFromElement,
  type Heading,
} from "./heading";
import { bindLinearElement } from "./binding";
// PIZARRA (Plan 17): el negro de las flechas que salen de una forma sin borde
import { PIZARRA_TINTA_OSCURA } from "./pizarraAjuste";
import { LinearElementEditor } from "./linearElementEditor";
import { newArrowElement, newElement, newLinearElement } from "./newElement";
import {
  type ElementsMap,
  type ExcalidrawBindableElement,
  type ExcalidrawElement,
  type ExcalidrawFlowchartNodeElement,
  type ExcalidrawLinearElement,
  type NonDeletedSceneElementsMap,
  type Ordered,
  type OrderedExcalidrawElement,
} from "./types";
import { isPizarraFormaCerrada } from "./pizarraFormaCerrada";
import { pizarraSiluetaDe } from "./pizarraSilueta";
import { pizarraFotoDe } from "./pizarraFoto";
import {
  pizarraConContorno,
  pizarraBordeEnEje,
  pizarraComoCaja,
} from "./pizarraFormaCerradaGeometria";
import { KEYS } from "../keys";
import type { AppState, PendingExcalidrawElements } from "../types";
import { mutateElement } from "./mutateElement";
import { elementOverlapsWithFrame, elementsAreInFrameBounds } from "../frame";
import {
  isBindableElement,
  isElbowArrow,
  isFrameElement,
  isFlowchartNodeElement,
  // PIZARRA (Plan 17)
  isLinearElement,
  isTextElement,
} from "./typeChecks";
// PIZARRA (Plan 17): dónde sale la forma nueva, por el sitio
import { getElementBounds } from "./bounds";
import { esGrupoPlegado, pizarraSinEscondidos } from "./pizarraGrupo";
import type { Bounds } from "./bounds";
import { invariant, toBrandedType } from "../utils";
import { pointFrom, type LocalPoint } from "@excalidraw/math";
import { aabbForElement } from "../shapes";
import { updateElbowArrowPoints } from "./elbowArrow";

type LinkDirection = "up" | "right" | "down" | "left";

// PIZARRA (Plan 7): las formas de dibujo son nodos (tienen «+») aunque para
// Excalidraw sean líneas; para enganchar flechas cuentan como enganchables
const comoEnganchable = (element: ExcalidrawFlowchartNodeElement) =>
  element as unknown as ExcalidrawBindableElement;

const PIZARRA_RUMBO: Record<LinkDirection, readonly [number, number]> = {
  up: [0, -1],
  right: [1, 0],
  down: [0, 1],
  left: [-1, 0],
};

/**
 * PIZARRA (Plan 7): otra forma igual a `modelo` con su CAJA en (x, y). Las de
 * dibujo son líneas: se copian sus puntos y su `customData.pizarraForma` (con
 * `newElement` saldría una línea sin puntos). Las demás, como Excalidraw.
 */
const pizarraNuevoNodo = (
  modelo: ExcalidrawFlowchartNodeElement,
  x: number,
  y: number,
) => {
  const estilo = {
    roundness: modelo.roundness,
    roughness: modelo.roughness,
    backgroundColor: modelo.backgroundColor,
    strokeColor: modelo.strokeColor,
    strokeWidth: modelo.strokeWidth,
    opacity: modelo.opacity,
    fillStyle: modelo.fillStyle,
    strokeStyle: modelo.strokeStyle,
    // PIZARRA (2026-09-30, pedido por Alejandro): la copia del «+», Ctrl +
    // flecha y Tab, girada COMO la de origen (antes salía siempre derecha)
    angle: modelo.angle,
  };
  if (isPizarraFormaCerrada(modelo)) {
    const caja = pizarraComoCaja(modelo);
    return newLinearElement({
      type: "line",
      x: modelo.x + (x - caja.x),
      y: modelo.y + (y - caja.y),
      width: modelo.width,
      height: modelo.height,
      points: (modelo as ExcalidrawLinearElement).points.map((p) =>
        pointFrom<LocalPoint>(p[0], p[1]),
      ),
      ...estilo,
      customData: {
        pizarraForma: modelo.customData?.pizarraForma,
        // PIZARRA (Plan 13): desde una con foto, otro hueco vacío
        ...(pizarraFotoDe(modelo) ? { pizarraFoto: { hueco: true } } : {}),
      },
    });
  }
  return newElement({
    type: modelo.type as "rectangle" | "diamond" | "ellipse",
    x,
    y,
    // TODO: extract this to a util
    width: modelo.width,
    height: modelo.height,
    ...estilo,
    // PIZARRA (Plan 17): con el TOPE de letra de la de origen (su «Tamaño»;
    // antes, solo desde una nota)
    customData: {
      ...pizarraDatosDelNodoNuevo(modelo),
      pizarraTexto: modelo.customData?.pizarraTexto ?? {},
    },
  });
};

/**
 * PIZARRA (Plan 13): lo de la Pizarra que hereda la forma nueva de un «+» o de
 * Ctrl + flecha: su silueta (y cómo está volteada) y, si tiene foto, otro
 * hueco vacío.
 */
const pizarraDatosDelNodoNuevo = (modelo: ExcalidrawFlowchartNodeElement) => {
  const silueta = pizarraSiluetaDe(modelo);
  const foto = pizarraFotoDe(modelo);
  if (!silueta && !foto) {
    return undefined;
  }
  const volteo = modelo.customData?.pizarraSiluetaVolteo;
  return {
    ...(silueta ? { pizarraSilueta: silueta } : {}),
    ...(silueta && volteo ? { pizarraSiluetaVolteo: volteo } : {}),
    ...(foto ? { pizarraFoto: { hueco: true } } : {}),
  };
};

const VERTICAL_OFFSET = 100;
const HORIZONTAL_OFFSET = 100;

export const getLinkDirectionFromKey = (key: string): LinkDirection => {
  switch (key) {
    case KEYS.ARROW_UP:
      return "up";
    case KEYS.ARROW_DOWN:
      return "down";
    case KEYS.ARROW_RIGHT:
      return "right";
    case KEYS.ARROW_LEFT:
      return "left";
    default:
      return "right";
  }
};

const getNodeRelatives = (
  type: "predecessors" | "successors",
  node: ExcalidrawBindableElement,
  elementsMap: ElementsMap,
  direction: LinkDirection,
) => {
  const items = [...elementsMap.values()].reduce(
    (acc: { relative: ExcalidrawBindableElement; heading: Heading }[], el) => {
      let oppositeBinding;
      if (
        isElbowArrow(el) &&
        // we want check existence of the opposite binding, in the direction
        // we're interested in
        (oppositeBinding =
          el[type === "predecessors" ? "startBinding" : "endBinding"]) &&
        // similarly, we need to filter only arrows bound to target node
        el[type === "predecessors" ? "endBinding" : "startBinding"]
          ?.elementId === node.id
      ) {
        const relative = elementsMap.get(oppositeBinding.elementId);

        if (!relative) {
          return acc;
        }

        invariant(
          isBindableElement(relative),
          "not an ExcalidrawBindableElement",
        );

        const edgePoint = (
          type === "predecessors" ? el.points[el.points.length - 1] : [0, 0]
        ) as Readonly<LocalPoint>;

        const heading = headingForPointFromElement(node, aabbForElement(node), [
          edgePoint[0] + el.x,
          edgePoint[1] + el.y,
        ] as Readonly<LocalPoint>);

        acc.push({
          relative,
          heading,
        });
      }
      return acc;
    },
    [],
  );

  switch (direction) {
    case "up":
      return items
        .filter((item) => compareHeading(item.heading, HEADING_UP))
        .map((item) => item.relative);
    case "down":
      return items
        .filter((item) => compareHeading(item.heading, HEADING_DOWN))
        .map((item) => item.relative);
    case "right":
      return items
        .filter((item) => compareHeading(item.heading, HEADING_RIGHT))
        .map((item) => item.relative);
    case "left":
      return items
        .filter((item) => compareHeading(item.heading, HEADING_LEFT))
        .map((item) => item.relative);
  }
};

const getSuccessors = (
  node: ExcalidrawBindableElement,
  elementsMap: ElementsMap,
  direction: LinkDirection,
) => {
  return getNodeRelatives("successors", node, elementsMap, direction);
};

export const getPredecessors = (
  node: ExcalidrawBindableElement,
  elementsMap: ElementsMap,
  direction: LinkDirection,
) => {
  return getNodeRelatives("predecessors", node, elementsMap, direction);
};

// PIZARRA (Plan 17): fuera `getOffsets` (colocaba la forma nueva según las
// flechas de sus vecinos; ahora, `pizarraPosicionNodoEnlazado`, por el sitio)

/**
 * PIZARRA (Plan 17): ¿esta cosa OCUPA sitio para la forma nueva de un «+»? Lo
 * que se ve como una pieza: formas, textos sueltos, dibujos, imágenes, piezas
 * y la CARPETA de un grupo plegado. No: flechas y líneas (pasan por encima),
 * grupos abiertos (se entra en ellos), textos de dentro de una forma (ya cuenta
 * su forma) ni lo borrado. Lo escondido en una carpeta ni se mira
 * (`pizarraSinEscondidos`).
 */
const pizarraOcupa = (el: ExcalidrawElement) =>
  !el.isDeleted &&
  (!isFrameElement(el) || esGrupoPlegado(el)) &&
  !(isTextElement(el) && el.containerId) &&
  (!isLinearElement(el) || isPizarraFormaCerrada(el));

/**
 * PIZARRA (Plan 7, rehecho en el Plan 17): la caja donde saldría la forma nueva
 * del «+» hacia ese lado (lo mismo que usa `addNewNode`, sin crear nada; la usa
 * también la vista previa en gris del «+»). Desde el Plan 17 el «+» ya no pone
 * flecha, así que los vecinos no se buscan por sus flechas (como Excalidraw)
 * sino por el SITIO: se prueban, en orden, el hueco de enfrente y los de los
 * lados (+1, −1, +2, −2…, con los mismos saltos de siempre) y sale el primero
 * que no pisa nada.
 */
export const pizarraPosicionNodoEnlazado = (
  element: ExcalidrawFlowchartNodeElement,
  elementsMap: ElementsMap,
  direction: LinkDirection,
) => {
  const caja = pizarraComoCaja(element);
  const ocupadas: Bounds[] = [];
  for (const el of pizarraSinEscondidos([...elementsMap.values()], elementsMap)) {
    if (el.id !== element.id && pizarraOcupa(el)) {
      ocupadas.push(getElementBounds(el, elementsMap));
    }
  }
  const pisa = (x: number, y: number) =>
    ocupadas.some(
      ([x1, y1, x2, y2]) =>
        x < x2 && x + caja.width > x1 && y < y2 && y + caja.height > y1,
    );
  const horizontal = direction === "left" || direction === "right";
  const signo = direction === "left" || direction === "up" ? -1 : 1;
  const frente = horizontal
    ? { x: (HORIZONTAL_OFFSET + caja.width) * signo, y: 0 }
    : { x: 0, y: (VERTICAL_OFFSET + caja.height) * signo };
  const lado = horizontal
    ? { x: 0, y: VERTICAL_OFFSET + caja.height }
    : { x: HORIZONTAL_OFFSET + caja.width, y: 0 };
  // 0, +1, −1, +2, −2… (el mismo orden que usaba Excalidraw con las flechas)
  for (let i = 0; i < 41; i++) {
    const paso = i === 0 ? 0 : i % 2 === 1 ? (i + 1) / 2 : -(i / 2);
    const x = caja.x + frente.x + lado.x * paso;
    const y = caja.y + frente.y + lado.y * paso;
    if (!pisa(x, y)) {
      return { x, y, width: caja.width, height: caja.height };
    }
  }
  return {
    x: caja.x + frente.x,
    y: caja.y + frente.y,
    width: caja.width,
    height: caja.height,
  };
};

const addNewNode = (
  element: ExcalidrawFlowchartNodeElement,
  elementsMap: ElementsMap,
  appState: AppState,
  direction: LinkDirection,
) => {
  // PIZARRA (Plan 7): el sitio, con su caja de verdad; la forma, copiada
  // también si es de dibujo
  const sitio = pizarraPosicionNodoEnlazado(element, elementsMap, direction);
  const nextNode = pizarraNuevoNodo(element, sitio.x, sitio.y);

  invariant(
    isFlowchartNodeElement(nextNode),
    "not an ExcalidrawFlowchartNodeElement",
  );

  // PIZARRA (Plan 17): sin flecha entre las dos (Alejandro: «que sea el propio
  // usuario el que añada la flecha»). Arrastrar el «+» sí une (pizarraConectar)
  return {
    nextNode,
  };
};

export const addNewNodes = (
  startNode: ExcalidrawFlowchartNodeElement,
  elementsMap: ElementsMap,
  appState: AppState,
  direction: LinkDirection,
  numberOfNodes: number,
) => {
  // always start from 0 and distribute evenly
  const newNodes: ExcalidrawElement[] = [];
  // PIZARRA (Plan 7): las formas de dibujo, con su caja de verdad
  const modelo = startNode;
  startNode = pizarraComoCaja(startNode);

  for (let i = 0; i < numberOfNodes; i++) {
    let nextX: number;
    let nextY: number;
    if (direction === "left" || direction === "right") {
      const totalHeight =
        VERTICAL_OFFSET * (numberOfNodes - 1) +
        numberOfNodes * startNode.height;

      const startY = startNode.y + startNode.height / 2 - totalHeight / 2;

      let offsetX = HORIZONTAL_OFFSET + startNode.width;
      if (direction === "left") {
        offsetX *= -1;
      }
      nextX = startNode.x + offsetX;
      const offsetY = (VERTICAL_OFFSET + startNode.height) * i;
      nextY = startY + offsetY;
    } else {
      const totalWidth =
        HORIZONTAL_OFFSET * (numberOfNodes - 1) +
        numberOfNodes * startNode.width;
      const startX = startNode.x + startNode.width / 2 - totalWidth / 2;
      let offsetY = VERTICAL_OFFSET + startNode.height;

      if (direction === "up") {
        offsetY *= -1;
      }
      nextY = startNode.y + offsetY;
      const offsetX = (HORIZONTAL_OFFSET + startNode.width) * i;
      nextX = startX + offsetX;
    }

    const nextNode = pizarraNuevoNodo(modelo, nextX, nextY);

    invariant(
      isFlowchartNodeElement(nextNode),
      "not an ExcalidrawFlowchartNodeElement",
    );

    // PIZARRA (Plan 17): sin flecha (como `addNewNode`)
    newNodes.push(nextNode);
  }

  return newNodes;
};

// PIZARRA (Plan 17): el «+» y Ctrl + flecha ya no la usan; se deja exportada
export const createBindingArrow = (
  startBindingElement: ExcalidrawFlowchartNodeElement,
  endBindingElement: ExcalidrawFlowchartNodeElement,
  elementsMap: ElementsMap,
  direction: LinkDirection,
  appState: AppState,
) => {
  let startX: number;
  let startY: number;

  const PADDING = 6;

  switch (direction) {
    case "up": {
      startX = startBindingElement.x + startBindingElement.width / 2;
      startY = startBindingElement.y - PADDING;
      break;
    }
    case "down": {
      startX = startBindingElement.x + startBindingElement.width / 2;
      startY = startBindingElement.y + startBindingElement.height + PADDING;
      break;
    }
    case "right": {
      startX = startBindingElement.x + startBindingElement.width + PADDING;
      startY = startBindingElement.y + startBindingElement.height / 2;
      break;
    }
    case "left": {
      startX = startBindingElement.x - PADDING;
      startY = startBindingElement.y + startBindingElement.height / 2;
      break;
    }
  }

  // PIZARRA (Plan 7): una forma de dibujo empieza en su CONTORNO (el lado
  // inclinado del triángulo), no en el borde de su caja
  if (pizarraConContorno(startBindingElement)) {
    const [dx, dy] = PIZARRA_RUMBO[direction];
    [startX, startY] = pizarraBordeEnEje(startBindingElement, dx, dy, PADDING);
  }

  let endX: number;
  let endY: number;

  switch (direction) {
    case "up": {
      endX = endBindingElement.x + endBindingElement.width / 2 - startX;
      endY = endBindingElement.y + endBindingElement.height - startY + PADDING;
      break;
    }
    case "down": {
      endX = endBindingElement.x + endBindingElement.width / 2 - startX;
      endY = endBindingElement.y - startY - PADDING;
      break;
    }
    case "right": {
      endX = endBindingElement.x - startX - PADDING;
      endY = endBindingElement.y - startY + endBindingElement.height / 2;
      break;
    }
    case "left": {
      endX = endBindingElement.x + endBindingElement.width - startX + PADDING;
      endY = endBindingElement.y - startY + endBindingElement.height / 2;
      break;
    }
  }

  if (pizarraConContorno(endBindingElement)) {
    const [dx, dy] = PIZARRA_RUMBO[direction];
    const [finX, finY] = pizarraBordeEnEje(
      endBindingElement,
      -dx,
      -dy,
      PADDING,
    );
    endX = finX - startX;
    endY = finY - startY;
  }

  const bindingArrow = newArrowElement({
    type: "arrow",
    x: startX,
    y: startY,
    startArrowhead: null,
    endArrowhead: appState.currentItemEndArrowhead,
    // PIZARRA: una forma sin borde: su flecha, negra (si no, invisible)
    strokeColor:
      startBindingElement.strokeColor === "transparent"
        ? PIZARRA_TINTA_OSCURA
        : startBindingElement.strokeColor,
    strokeStyle: startBindingElement.strokeStyle,
    strokeWidth: startBindingElement.strokeWidth,
    opacity: startBindingElement.opacity,
    roughness: startBindingElement.roughness,
    points: [pointFrom(0, 0), pointFrom(endX, endY)],
    elbowed: true,
  });

  bindLinearElement(
    bindingArrow,
    comoEnganchable(startBindingElement),
    "start",
    elementsMap as NonDeletedSceneElementsMap,
  );
  bindLinearElement(
    bindingArrow,
    comoEnganchable(endBindingElement),
    "end",
    elementsMap as NonDeletedSceneElementsMap,
  );

  const changedElements = new Map<string, OrderedExcalidrawElement>();
  changedElements.set(
    startBindingElement.id,
    startBindingElement as OrderedExcalidrawElement,
  );
  changedElements.set(
    endBindingElement.id,
    endBindingElement as OrderedExcalidrawElement,
  );
  changedElements.set(
    bindingArrow.id,
    bindingArrow as OrderedExcalidrawElement,
  );

  LinearElementEditor.movePoints(bindingArrow, [
    {
      index: 1,
      point: bindingArrow.points[1],
    },
  ]);

  const update = updateElbowArrowPoints(
    bindingArrow,
    toBrandedType<NonDeletedSceneElementsMap>(
      new Map([
        ...elementsMap.entries(),
        [startBindingElement.id, startBindingElement],
        [endBindingElement.id, endBindingElement],
        [bindingArrow.id, bindingArrow],
      ] as [string, Ordered<ExcalidrawElement>][]),
    ),
    { points: bindingArrow.points },
  );

  return {
    ...bindingArrow,
    ...update,
  };
};

export class FlowChartNavigator {
  isExploring: boolean = false;
  // nodes that are ONE link away (successor and predecessor both included)
  private sameLevelNodes: ExcalidrawElement[] = [];
  private sameLevelIndex: number = 0;
  // set it to the opposite of the defalut creation direction
  private direction: LinkDirection | null = null;
  // for speedier navigation
  private visitedNodes: Set<ExcalidrawElement["id"]> = new Set();

  clear() {
    this.isExploring = false;
    this.sameLevelNodes = [];
    this.sameLevelIndex = 0;
    this.direction = null;
    this.visitedNodes.clear();
  }

  exploreByDirection(
    element: ExcalidrawElement,
    elementsMap: ElementsMap,
    direction: LinkDirection,
  ): ExcalidrawElement["id"] | null {
    if (!isBindableElement(element)) {
      return null;
    }

    // clear if going at a different direction
    if (direction !== this.direction) {
      this.clear();
    }

    // add the current node to the visited
    if (!this.visitedNodes.has(element.id)) {
      this.visitedNodes.add(element.id);
    }

    /**
     * CASE:
     * - already started exploring, AND
     * - there are multiple nodes at the same level, AND
     * - still going at the same direction, AND
     *
     * RESULT:
     * - loop through nodes at the same level
     *
     * WHY:
     * - provides user the capability to loop through nodes at the same level
     */
    if (
      this.isExploring &&
      direction === this.direction &&
      this.sameLevelNodes.length > 1
    ) {
      this.sameLevelIndex =
        (this.sameLevelIndex + 1) % this.sameLevelNodes.length;

      return this.sameLevelNodes[this.sameLevelIndex].id;
    }

    const nodes = [
      ...getSuccessors(element, elementsMap, direction),
      ...getPredecessors(element, elementsMap, direction),
    ];

    /**
     * CASE:
     * - just started exploring at the given direction
     *
     * RESULT:
     * - go to the first node in the given direction
     */
    if (nodes.length > 0) {
      this.sameLevelIndex = 0;
      this.isExploring = true;
      this.sameLevelNodes = nodes;
      this.direction = direction;
      this.visitedNodes.add(nodes[0].id);

      return nodes[0].id;
    }

    /**
     * CASE:
     * - (just started exploring or still going at the same direction) OR
     * - there're no nodes at the given direction
     *
     * RESULT:
     * - go to some other unvisited linked node
     *
     * WHY:
     * - provide a speedier navigation from a given node to some predecessor
     *   without the user having to change arrow key
     */
    if (direction === this.direction || !this.isExploring) {
      if (!this.isExploring) {
        // just started and no other nodes at the given direction
        // so the current node is technically the first visited node
        // (this is needed so that we don't get stuck between looping through )
        this.visitedNodes.add(element.id);
      }

      const otherDirections: LinkDirection[] = [
        "up",
        "right",
        "down",
        "left",
      ].filter((dir): dir is LinkDirection => dir !== direction);

      const otherLinkedNodes = otherDirections
        .map((dir) => [
          ...getSuccessors(element, elementsMap, dir),
          ...getPredecessors(element, elementsMap, dir),
        ])
        .flat()
        .filter((linkedNode) => !this.visitedNodes.has(linkedNode.id));

      for (const linkedNode of otherLinkedNodes) {
        if (!this.visitedNodes.has(linkedNode.id)) {
          this.visitedNodes.add(linkedNode.id);
          this.isExploring = true;
          this.direction = direction;
          return linkedNode.id;
        }
      }
    }

    return null;
  }
}

export class FlowChartCreator {
  isCreatingChart: boolean = false;
  private numberOfNodes: number = 0;
  private direction: LinkDirection | null = "right";
  pendingNodes: PendingExcalidrawElements | null = null;

  createNodes(
    startNode: ExcalidrawFlowchartNodeElement,
    elementsMap: ElementsMap,
    appState: AppState,
    direction: LinkDirection,
  ) {
    if (direction !== this.direction) {
      const { nextNode } = addNewNode(
        startNode,
        elementsMap,
        appState,
        direction,
      );

      this.numberOfNodes = 1;
      this.isCreatingChart = true;
      this.direction = direction;
      this.pendingNodes = [nextNode];
    } else {
      this.numberOfNodes += 1;
      const newNodes = addNewNodes(
        startNode,
        elementsMap,
        appState,
        direction,
        this.numberOfNodes,
      );

      this.isCreatingChart = true;
      this.direction = direction;
      this.pendingNodes = newNodes;
    }

    // add pending nodes to the same frame as the start node
    // if every pending node is at least intersecting with the frame
    if (startNode.frameId) {
      const frame = elementsMap.get(startNode.frameId);

      invariant(
        frame && isFrameElement(frame),
        "not an ExcalidrawFrameElement",
      );

      if (
        frame &&
        this.pendingNodes.every(
          (node) =>
            elementsAreInFrameBounds([node], frame, elementsMap) ||
            elementOverlapsWithFrame(node, frame, elementsMap),
        )
      ) {
        this.pendingNodes = this.pendingNodes.map((node) =>
          mutateElement(
            node,
            {
              frameId: startNode.frameId,
            },
            false,
          ),
        );
      }
    }
  }

  clear() {
    this.isCreatingChart = false;
    this.pendingNodes = null;
    this.direction = null;
    this.numberOfNodes = 0;
  }
}

export const isNodeInFlowchart = (
  element: ExcalidrawFlowchartNodeElement,
  elementsMap: ElementsMap,
) => {
  for (const [, el] of elementsMap) {
    if (
      el.type === "arrow" &&
      (el.startBinding?.elementId === element.id ||
        el.endBinding?.elementId === element.id)
    ) {
      return true;
    }
  }

  return false;
};
