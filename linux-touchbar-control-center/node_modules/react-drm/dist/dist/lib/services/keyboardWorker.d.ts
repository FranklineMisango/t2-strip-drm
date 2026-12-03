/**
 * KeyboardReader that runs in a Worker thread so that blocking evdev reads
 * on /dev/input/eventX cannot freeze the UI thread.
 */
export declare class KeyboardReaderWorker {
    private worker;
    private listeners;
    private stopped;
    constructor(devicePath?: string);
    /** Subscribe to raw key events. Returns an unsubscribe function. */
    onKey(listener: (code: number, value: number) => void): () => void;
    stop(): void;
    isAlive(): boolean;
}
