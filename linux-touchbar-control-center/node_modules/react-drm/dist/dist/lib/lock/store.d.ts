import type { LogindAdapter } from './logind';
import type { SystemLockState, SystemLockListener } from './types';
export declare class SystemLockStore {
    private readonly makeAdapter;
    private readonly listeners;
    private watcher;
    private adapter;
    private starting;
    private current;
    constructor(makeAdapter?: () => LogindAdapter);
    getState(): SystemLockState;
    /** Subscribe to state changes; returns an unsubscribe function. */
    subscribe(listener: SystemLockListener): () => void;
    /** Subscribe to the lock transition (LockedHint false → true). */
    onLock(cb: () => void): () => void;
    /** Subscribe to the unlock transition (LockedHint true → false). */
    onUnlock(cb: () => void): () => void;
    /** Subscribe to every state change. */
    onChange(cb: (state: SystemLockState) => void): () => void;
    private broadcast;
    private ensureStarted;
    private stopWatcher;
}
/** Shared instance for the whole app (refcounted, closes the bus when idle). */
export declare const systemLockStore: SystemLockStore;
export declare function getSystemLock(): SystemLockState;
export declare function subscribeSystemLock(listener: SystemLockListener): () => void;
/** Subscribe to every state change; returns an unsubscribe function. */
export declare function onSystemLockChange(cb: (state: SystemLockState) => void): () => void;
/** Subscribe to the lock transition (LockedHint false → true). */
export declare function onSystemLock(cb: () => void): () => void;
/** Subscribe to the unlock transition (LockedHint true → false). */
export declare function onSystemUnlock(cb: () => void): () => void;
