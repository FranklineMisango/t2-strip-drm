import type { CustomWidget, CustomWidgetType, CustomLayerDragGhost } from 'react-drm';
export interface CustomLayerState {
    widgets: CustomWidget[];
    dirty: boolean;
    ghost: CustomLayerDragGhost | null;
    barWidth: number;
    barHeight: number;
    leftInset: number;
}
type Listener = (state: CustomLayerState) => void;
/**
 * Single in-memory owner of the Custom Layer's widget list, for the whole
 * Touch Bar process. Two write paths, deliberately different:
 *  - config-gui-originated changes (drag-commit, remove) only touch
 *    `pending` — nothing reaches disk until an explicit save() (config-gui's
 *    Save button), matching the original spec's Save/Reset requirement.
 *  - on-device changes (long-press drag, on-device remove) persist
 *    immediately via save() — there's no "come back to config-gui to make it
 *    stick" round trip for an edit made standing at the Touch Bar itself.
 */
export declare class CustomLayerStore {
    private barWidth;
    private barHeight;
    private leftInset;
    private saved;
    private pending;
    private ghost;
    private listeners;
    constructor(barWidth: number, barHeight: number, leftInset?: number);
    getState(): CustomLayerState;
    subscribe(fn: Listener): () => void;
    private emit;
    private clampPosition;
    dragStart(widgetType: CustomWidgetType): void;
    dragMove(x: number, y: number): void;
    dragEnd(commit: boolean): void;
    /** Staged only — persisted on the next save(). */
    remove(id: string): void;
    private applyResize;
    /** Staged only — persisted on the next save(). config-gui's resize control. */
    resize(id: string, width: number): void;
    save(): void;
    reset(): void;
    moveExisting(id: string, x: number, y: number): void;
    removeAndPersist(id: string): void;
    /** On-device resize handle — persists immediately, same as moveExisting. */
    resizeExisting(id: string, width: number): void;
    private persist;
}
export declare function initCustomLayerStore(barWidth: number, barHeight: number, leftInset?: number): CustomLayerStore;
export declare function getCustomLayerStore(): CustomLayerStore;
export {};
