import React from 'react';
import type { KeyboardReader, LayerAnimation, Layer, FromLayerSwitch, ToLayerSwitch, SwitchOptions } from 'react-drm';
export type { LayerAnimation, Layer, FromLayerSwitch, ToLayerSwitch, SwitchOptions };
interface LayerCtx {
    current: string;
    go: (name: string, opts?: LayerAnimation | SwitchOptions) => void;
    next: (opts?: LayerAnimation | SwitchOptions) => void;
    prev: (opts?: LayerAnimation | SwitchOptions) => void;
}
export declare function useLayers(): LayerCtx;
export type LayerHostHandle = LayerCtx;
export declare const LayerHost: React.ForwardRefExoticComponent<{
    layers: Layer[];
    initial?: string;
    width: number;
    height: number;
    keyboard?: KeyboardReader;
} & React.RefAttributes<LayerCtx>>;
