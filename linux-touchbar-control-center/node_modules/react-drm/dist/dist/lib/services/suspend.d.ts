/**
 * In-app Touch Bar lifecycle: suspend/resume handling for every run mode
 * (manual `npm run dev` and react-drm.service alike).
 *
 * Suspend tears down the apple-bce bus (suspend-fix-t2's `rmmod -f
 * apple-bce`), the Touch Bar re-enumerates in config 1 (firmware fn strip)
 * and the app would sit on a dead DRM fd showing nothing — or worse, crash
 * the kernel if it still held the bar through the forced module removal.
 *
 * This watcher holds a logind *delay* inhibitor so quiescing (closing the DRM
 * fd, killing audio PCM holders) finishes BEFORE the module removal, and on
 * resume re-attaches the Touch Bar in-process (wait for re-enumeration,
 * config switch, USB reset when wedged) and reopens the display.
 */
export interface SuspendHooks {
    onSleep?: () => void;
    onResume?: () => void;
}
/**
 * Register hooks to run around system sleep. Keyed so a module re-evaluated
 * by hot-reload replaces its previous registration instead of stacking stale
 * closures. Returns an unregister function.
 */
export declare function registerSuspendHooks(key: string, h: SuspendHooks): () => void;
/**
 * Switch the Touch Bar to config 2 (appletbdrm auto-loads) and wait for the
 * DRM card to appear.
 */
export declare function attachTouchBar(): Promise<void>;
/**
 * Startup attach: nothing else switches the Touch Bar to config 2, and
 * DrmDisplay would fall back to the iGPU card. No-op when the appletbdrm
 * card is already there (e.g. a restart right after a previous run).
 */
export declare function ensureTouchBarAttached(): Promise<void>;
export interface SleepCallbacks {
    /** Quiesce: must finish within logind's inhibitor delay (default 5 s). */
    onSleep: () => void | Promise<void>;
    /** Device is back in config 1; re-attach and reopen here. */
    onResume: () => void | Promise<void>;
}
export declare function watchSleep(cb: SleepCallbacks): Promise<void>;
