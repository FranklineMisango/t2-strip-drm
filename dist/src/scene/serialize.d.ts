import type { SceneNode, RootContainer } from './types';
import type { LayoutBox } from './layout';
export type DrawCommand = {
    cmd: 'clear';
    r: number;
    g: number;
    b: number;
} | {
    cmd: 'fill_rect';
    x: number;
    y: number;
    w: number;
    h: number;
    r: number;
    g: number;
    b: number;
    a: number;
    tl: number;
    tr: number;
    br: number;
    bl: number;
} | {
    cmd: 'stroke_rect';
    x: number;
    y: number;
    w: number;
    h: number;
    r: number;
    g: number;
    b: number;
    a: number;
    tl: number;
    tr: number;
    br: number;
    bl: number;
    lineWidth: number;
    borderStyle: string;
} | {
    cmd: 'shadow';
    x: number;
    y: number;
    w: number;
    h: number;
    tl: number;
    tr: number;
    br: number;
    bl: number;
    r: number;
    g: number;
    b: number;
    a: number;
    dx: number;
    dy: number;
    blur: number;
    inset: boolean;
} | {
    cmd: 'clip_push';
    x: number;
    y: number;
    w: number;
    h: number;
    tl: number;
    tr: number;
    br: number;
    bl: number;
} | {
    cmd: 'clip_pop';
} | {
    cmd: 'transform_push';
    cx: number;
    cy: number;
    rotate: number;
} | {
    cmd: 'transform_pop';
} | {
    cmd: 'text';
    x: number;
    y: number;
    r: number;
    g: number;
    b: number;
    a: number;
    size: number;
    family: string;
    text: string;
    bold: boolean;
    italic: boolean;
    align: string;
    containerX: number;
    containerW: number;
    lineHeight: number;
} | {
    cmd: 'draw_svg';
    x: number;
    y: number;
    w: number;
    h: number;
    a: number;
    src: string;
} | {
    cmd: 'draw_image';
    x: number;
    y: number;
    w: number;
    h: number;
    sw: number;
    sh: number;
    data: Buffer;
    tl: number;
    tr: number;
    br: number;
    bl: number;
} | {
    cmd: 'overlay';
    a: number;
};
/**
 * Cheap structural signature of a frame for blit deduplication.
 * Returns null when the frame contains an animated image (draw_image / GIF) —
 * those mutate their Buffer in place, so we never dedup them.
 */
export declare function frameSignature(cmds: DrawCommand[]): string | null;
export interface Rect {
    x: number;
    y: number;
    w: number;
    h: number;
}
export declare function damageRects(prev: DrawCommand[] | null, next: DrawCommand[]): Rect[] | null;
export declare function parseColor(color: string): [number, number, number, number];
export declare function serializeScene(root: RootContainer, layout: ReadonlyMap<SceneNode, LayoutBox>): DrawCommand[];
/** Integer command-type codes packed into the binary buffer. */
export declare const CMD_TYPE: {
    readonly CLEAR: 0;
    readonly FILL_RECT: 1;
    readonly STROKE_RECT: 2;
    readonly SHADOW: 3;
    readonly CLIP_PUSH: 4;
    readonly CLIP_POP: 5;
    readonly TEXT: 6;
    readonly DRAW_SVG: 7;
    readonly DRAW_IMAGE: 8;
    readonly OVERLAY: 9;
    readonly TRANSFORM_PUSH: 10;
    readonly TRANSFORM_POP: 11;
};
/** Float64 words per command slot. */
export declare const BINARY_STRIDE = 22;
export interface BinaryFrame {
    data: Float32Array;
    strings: string[];
    buffers: Buffer[];
}
/**
 * Encode DrawCommand[] into a compact BinaryFrame.
 * shiftX / shiftY are applied to the x/y fields of positional commands in-place,
 * eliminating the shiftCmds() intermediate array allocation.
 */
export declare function toBinaryBuffer(cmds: DrawCommand[], shiftX?: number, shiftY?: number): BinaryFrame;
