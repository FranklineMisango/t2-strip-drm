import React from 'react';
import type { LayerConfig } from '../../lib/routes/loadRoutes';
export declare const layerConfig: LayerConfig;
/**
 * The system app launcher layer: every installed application as a horizontal,
 * alphabet-scrollable row, with a swipe-to-A–Z navigator. The back button lives
 * in its own reserved slot (fully outside the launcher field's touch surface),
 * which owns all input starting at `offsetX`.
 */
export default function Launcher({ width, height }: {
    width: number;
    height: number;
}): React.JSX.Element;
