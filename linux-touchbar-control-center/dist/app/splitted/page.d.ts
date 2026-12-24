import React from 'react';
import type { LayerConfig } from '../../lib/routes/loadRoutes';
export declare const layerConfig: LayerConfig;
/**
 * Default left-hand home strip: animated Morning/Afternoon/Sunset/Night mood
 * pill, live animated weather, macOS-style date/calendar badge, seamless
 * right-to-left stock/crypto marquee, and optional 1-tap Alexa button.
 */
export default function ActiveWindowPanel({ width, height }: {
    width: number;
    height: number;
}): React.JSX.Element;
