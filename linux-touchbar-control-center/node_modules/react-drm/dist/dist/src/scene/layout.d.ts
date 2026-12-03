import type { TextNode } from './types';
export interface LayoutBox {
    x: number;
    y: number;
    w: number;
    h: number;
}
/**
 * Pixel size of a text node for the layout engine. Width comes from native Pango
 * metrics (the same shaping the renderer uses) so the box matches the rasterized
 * glyphs; the old per-char heuristic under-measured proportional/shaped text and
 * caused overlaps. Falls back to the heuristic if the addon can't be loaded.
 */
export declare function measureText(tn: TextNode): {
    w: number;
    h: number;
};
