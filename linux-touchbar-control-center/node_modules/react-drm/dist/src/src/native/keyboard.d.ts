export declare const KEY_NAMES: Record<string, number>;
export type KeyId = number | string;
export declare function resolveKeyCode(key: KeyId): number;
export declare function findKeyboardDevices(): string[];
export declare function findPointerDevices(): string[];
export declare function findLidDevice(): string;
export declare function readLidClosed(path: string): boolean;
export declare class KeyboardReader {
    private handle;
    private listeners;
    private readonly explicitPath?;
    private stopped;
    private suspended;
    private reconnectTimer;
    private currentPath;
    constructor(devicePath?: string);
    private openHandle;
    get devicePath(): string;
    private startHandle;
    private scheduleReconnect;
    /**
     * Force a fresh device open and resume event delivery.
     * Useful after system suspend/resume when evdev nodes re-enumerate.
     */
    reconnect(): void;
    /**
     * Release the device fd before system sleep, keeping listeners intact.
     * Called while the device is still alive (on the logind sleep signal), so the
     * close is clean — we never hold an fd across the apple-bce teardown and so
     * never depend on a stale-fd POLLHUP firing on resume. Pair with resume().
     */
    suspend(): void;
    /**
     * Re-open the device fd after resume. If the keyboard hasn't finished
     * re-enumerating yet, falls back to the normal retry loop.
     */
    resume(): void;
    isAlive(): boolean;
    /** Subscribe to raw key events. Returns an unsubscribe function. */
    onKey(listener: (code: number, value: number) => void): () => void;
    /** Subscribe to key pressed/released state for a specific key. Returns unsubscribe. */
    onKeyState(key: KeyId, listener: (pressed: boolean) => void): () => void;
    stop(): void;
}
