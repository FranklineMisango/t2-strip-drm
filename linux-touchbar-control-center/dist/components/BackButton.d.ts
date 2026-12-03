import React from 'react';
import type { LayerAnimation, SwitchOptions } from '../layers';
export declare function BackButton({ to, animation, switchOptions, size, }: {
    to?: string;
    animation?: LayerAnimation;
    switchOptions?: SwitchOptions;
    /** Glyph size — the dock passes its icon size; the default matches it, so
     * the close circle is equally tall on every layer. */
    size?: number;
}): React.JSX.Element;
