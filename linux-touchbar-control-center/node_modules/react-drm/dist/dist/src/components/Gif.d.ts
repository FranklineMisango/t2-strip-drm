import React from 'react';
import type { Style } from '../scene/style';
export interface GifProps {
    /** Absolute path to a `.gif` file. */
    src: string;
    width: number;
    height: number;
    x?: number;
    y?: number;
    /** Repeat after the last frame. Default: true. */
    loop?: boolean;
    /** Advance frames. When false the current frame holds. Default: true. */
    playing?: boolean;
    style?: Style;
}
export declare function toPremultBGRA(rgba: Uint8Array, w: number, h: number): Buffer;
/**
 * Plays an animated GIF on the bar. Decoded once on mount; playback swaps the
 * current frame straight into the scene node and requests a repaint (the same
 * out-of-band path the spring adapter uses), so it never goes through React.
 *
 * A playing GIF deliberately does NOT count as user activity — the screen
 * saver can still dim/blank over it. While the screen is off, repaints are
 * dropped by the renderer, so the only cost is the (cheap) buffer swap.
 */
export declare function Gif(props: GifProps): React.ReactElement;
