// PIZARRA: el tamaño de la letra como en Miro: una casilla para escribir el
// número y, al lado, la lista de tamaños de Miro (sacada de su propio código
// el 2026-09-26: la de su control de tamaño de texto).
import * as Popover from "@radix-ui/react-popover";
import clsx from "clsx";
import { useEffect, useState } from "react";

import { useExcalidrawContainer } from "./App";
import { PropertiesPopover } from "./PropertiesPopover";
import { ChevronDownIcon } from "./pizarraIcons";

import "./PizarraFontSize.scss";

export const PIZARRA_FONT_SIZES = [
  10, 12, 14, 16, 18, 24, 36, 48, 64, 80, 144, 288,
] as const;
export const PIZARRA_FONT_SIZE_MIN = 1;
export const PIZARRA_FONT_SIZE_MAX = 999;

export const PizarraFontSize = ({
  value,
  onChange,
}: {
  /** null = hay varios textos con tamaños distintos */
  value: number | null;
  onChange: (fontSize: number) => void;
}) => {
  const { container } = useExcalidrawContainer();
  const [draft, setDraft] = useState(value === null ? "" : String(value));
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setDraft(value === null ? "" : String(value));
  }, [value]);

  const commit = () => {
    const next = Math.round(Number(draft));
    if (!draft.trim() || !Number.isFinite(next) || next < PIZARRA_FONT_SIZE_MIN) {
      setDraft(value === null ? "" : String(value));
      return;
    }
    const clamped = Math.min(PIZARRA_FONT_SIZE_MAX, next);
    setDraft(String(clamped));
    if (clamped !== value) {
      onChange(clamped);
    }
  };

  return (
    <div className="pizarra-font-size">
      <input
        type="number"
        className="pizarra-font-size__input"
        min={PIZARRA_FONT_SIZE_MIN}
        max={PIZARRA_FONT_SIZE_MAX}
        value={draft}
        placeholder="—"
        aria-label="Tamaño de la letra"
        title="Tamaño de la letra"
        data-testid="pizarra-font-size-input"
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            commit();
            event.currentTarget.blur();
          } else if (event.key === "Escape") {
            setDraft(value === null ? "" : String(value));
            event.currentTarget.blur();
          }
        }}
      />
      <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
        <Popover.Trigger asChild>
          <button
            type="button"
            className="pizarra-font-size__trigger properties-trigger"
            title="Tamaños"
            aria-label="Ver los tamaños"
            data-testid="pizarra-font-size-trigger"
          >
            {ChevronDownIcon}
          </button>
        </Popover.Trigger>
        {isOpen && (
          <PropertiesPopover
            className="properties-content"
            container={container}
            style={{ width: "auto" }}
            onClose={() => setIsOpen(false)}
          >
            <div className="pizarra-font-size__list" role="listbox">
              {PIZARRA_FONT_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  role="option"
                  aria-selected={size === value}
                  className={clsx("pizarra-font-size__option", {
                    active: size === value,
                  })}
                  data-testid={`pizarra-font-size-${size}`}
                  onClick={() => {
                    onChange(size);
                    setIsOpen(false);
                  }}
                >
                  {size}
                </button>
              ))}
            </div>
          </PropertiesPopover>
        )}
      </Popover.Root>
    </div>
  );
};
