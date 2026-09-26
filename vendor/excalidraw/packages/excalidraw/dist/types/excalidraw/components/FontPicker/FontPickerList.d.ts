import type { JSX } from "react";
import React from "react";
import { DropDownMenuItemBadgeType } from "../dropdownMenu/DropdownMenuItem";
import { type FontFamilyValues } from "../../element/types";
import type { ValueOf } from "../../utility-types";
import type { PizarraFontCategory } from "../../fonts/Pizarra/familias";
export interface FontDescriptor {
    value: number;
    icon: JSX.Element;
    text: string;
    deprecated?: true;
    badge?: {
        type: ValueOf<typeof DropDownMenuItemBadgeType>;
        placeholder: string;
    };
    /** PIZARRA: grupo de las fuentes añadidas (las de Excalidraw no tienen) */
    category?: PizarraFontCategory;
}
interface FontPickerListProps {
    selectedFontFamily: FontFamilyValues | null;
    hoveredFontFamily: FontFamilyValues | null;
    onSelect: (value: number) => void;
    onHover: (value: number) => void;
    onLeave: () => void;
    onOpen: () => void;
    onClose: () => void;
}
export declare const FontPickerList: React.MemoExoticComponent<({ selectedFontFamily, hoveredFontFamily, onSelect, onHover, onLeave, onOpen, onClose, }: FontPickerListProps) => import("react/jsx-runtime").JSX.Element>;
export {};
