import React from 'react';
import type { LayerConfig, LayoutChildren } from '../../lib/routes/loadRoutes';
export declare const layerConfig: LayerConfig;
export default function SplittedLayout({ width, height, children, path }: {
    width: number;
    height: number;
    children: LayoutChildren;
    path: string;
}): React.JSX.Element;
