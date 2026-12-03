import type { SceneNode } from './types';
import type { LayoutBox } from './layout';
export interface LayoutRef {
    current: ReadonlyMap<SceneNode, LayoutBox>;
}
export declare const LayoutContext: import("react").Context<LayoutRef>;
