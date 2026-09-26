// PIZARRA: iconos de los controles de texto (Tabler, MIT: la misma familia que
// usa Excalidraw). Trazados copiados de @tabler/icons.
import { createIcon } from "./icons";

const tabler = {
  width: 24,
  height: 24,
  fill: "none",
  strokeWidth: 1.75,
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const trazos = (...d: string[]) => (
  <g>
    {d.map((path) => (
      <path key={path} d={path} />
    ))}
  </g>
);

export const BoldIcon = createIcon(
  trazos("M7 5h6a3.5 3.5 0 0 1 0 7h-6l0 -7", "M13 12h1a3.5 3.5 0 0 1 0 7h-7v-7"),
  { ...tabler, strokeWidth: 2.25 },
);

export const ItalicIcon = createIcon(
  trazos("M11 5l6 0", "M7 19l6 0", "M14 5l-4 14"),
  tabler,
);

export const UnderlineIcon = createIcon(
  trazos("M7 5v5a5 5 0 0 0 10 0v-5", "M5 19h14"),
  tabler,
);

export const StrikethroughIcon = createIcon(
  trazos(
    "M5 12l14 0",
    "M16 6.5a4 2 0 0 0 -4 -1.5h-1a3.5 3.5 0 0 0 0 7h2a3.5 3.5 0 0 1 0 7h-1.5a4 2 0 0 1 -4 -1.5",
  ),
  tabler,
);

export const BulletListIcon = createIcon(
  trazos(
    "M9 6l11 0",
    "M9 12l11 0",
    "M9 18l11 0",
    "M5 6l0 .01",
    "M5 12l0 .01",
    "M5 18l0 .01",
  ),
  tabler,
);

export const OrderedListIcon = createIcon(
  trazos(
    "M11 6h9",
    "M11 12h9",
    "M12 18h8",
    "M4 16a2 2 0 1 1 4 0c0 .591 -.5 1 -1 1.5l-3 2.5h4",
    "M6 10v-6l-2 2",
  ),
  tabler,
);

export const TextLinkIcon = createIcon(
  trazos(
    "M9 15l6 -6",
    "M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464",
    "M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463",
  ),
  tabler,
);

export const TextUnlinkIcon = createIcon(
  trazos(
    "M17 22v-2",
    "M9 15l6 -6",
    "M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464",
    "M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463",
    "M20 17h2",
    "M2 7h2",
    "M7 2v2",
  ),
  tabler,
);

export const ChevronDownIcon = createIcon(trazos("M6 9l6 6l6 -6"), tabler);
