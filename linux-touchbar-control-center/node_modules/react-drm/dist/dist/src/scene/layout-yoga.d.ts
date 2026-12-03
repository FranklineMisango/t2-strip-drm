import type { SceneNode, RootContainer } from './types';
import type { LayoutBox } from './layout';
export declare function loadYogaEngine(): Promise<void>;
export declare function yogaReady(): boolean;
export declare function computeLayoutYoga(root: RootContainer, screenW: number, screenH: number): Map<SceneNode, LayoutBox>;
