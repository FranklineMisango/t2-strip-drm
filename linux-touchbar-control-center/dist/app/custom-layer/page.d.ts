import React from 'react';
import type { LayerConfig } from '../../lib/routes/loadRoutes';
export declare const layerConfig: LayerConfig;
/**
 * Prototype "Custom Layer" screen. Renders the store's committed pending
 * widgets, a live drag ghost while config-gui is dragging one in, and
 * supports repositioning/removing existing widgets directly on-device
 * (long-press to enter edit mode). Purely additive: never touches
 * config.ts / config.blueprint.ts, and the store is this screen's only
 * dependency beyond existing react-drm primitives.
 */
export default function CustomLayerPage({ width, height }: {
    width: number;
    height: number;
}): React.JSX.Element;
