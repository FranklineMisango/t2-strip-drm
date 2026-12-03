import type { ActiveWindow } from './types';
type Listener = (w: ActiveWindow) => void;
export declare function getActiveWindow(): ActiveWindow;
export declare function subscribeActiveWindow(listener: Listener): () => void;
export {};
