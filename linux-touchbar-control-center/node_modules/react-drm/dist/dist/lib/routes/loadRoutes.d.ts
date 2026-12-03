import type React from 'react';
import type { LayerAnimation, FromLayerSwitch, ToLayerSwitch } from 'react-drm';
export interface LayerConfig {
    animation?: LayerAnimation;
    entering?: ToLayerSwitch;
    leaving?: FromLayerSwitch;
    enterDelay?: number;
    duration?: number;
}
export type LayoutChildren = (width: number, height: number) => React.ReactNode;
export interface LoadedLayout {
    component: React.ComponentType<{
        width: number;
        height: number;
        children: LayoutChildren;
        /** This branch's own registry path (e.g. 'splitted') — for addressing its
         *  own children with go(`${path}/${name}`) without hardcoding the name a
         *  second time in the layout file. '' at root. */
        path: string;
        /** Currently active child layer name in this branch's LayerHost (e.g.
         *  'splitted' at root), or '' before the host has mounted. */
        current: string;
    }>;
}
/** One entry from a folder's children scan. Branches (folders with their own
 *  layout.tsx) carry no component here — RouteBranch mounts those itself,
 *  recursively, rather than rendering them as a plain leaf. */
export interface RouteChild {
    name: string;
    isBranch: boolean;
    component: React.ComponentType<{
        width: number;
        height: number;
    }> | null;
    config: LayerConfig;
}
/** Name given to a branch's own sibling page.tsx when it has one — Next.js
 *  addresses that page by "no further path segment"; this engine needs an
 *  actual name since navigation here is always go(name), never a URL. */
export declare const DEFAULT_CHILD_NAME = "index";
export declare function loadRouteChildren(...segments: string[]): Promise<RouteChild[]>;
/** The segment's own layout.tsx (not its children's) — null if it's a leaf. */
export declare function loadLayout(...segments: string[]): Promise<LoadedLayout | null>;
