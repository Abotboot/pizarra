import type { ExcalidrawFontFaceDescriptor } from "../Fonts";
import type { FontMetadata } from "../FontMetadata";
export type PizarraFont = {
    name: string;
    family: number;
    metrics: FontMetadata["metrics"];
    faces: ExcalidrawFontFaceDescriptor[];
};
export declare const PIZARRA_FONTS: PizarraFont[];
