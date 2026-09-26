import "./PizarraFontSize.scss";
export declare const PIZARRA_FONT_SIZES: readonly [10, 12, 14, 16, 18, 24, 36, 48, 64, 80, 144, 288];
export declare const PIZARRA_FONT_SIZE_MIN = 1;
export declare const PIZARRA_FONT_SIZE_MAX = 999;
export declare const PizarraFontSize: ({ value, onChange, }: {
    /** null = hay varios textos con tamaños distintos */
    value: number | null;
    onChange: (fontSize: number) => void;
}) => import("react/jsx-runtime").JSX.Element;
