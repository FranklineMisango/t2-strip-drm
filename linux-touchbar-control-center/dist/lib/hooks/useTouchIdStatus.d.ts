export type TouchIdState = 'idle' | 'waiting' | 'scanning' | 'matched' | 'retry' | 'failed';
declare class TouchIdStore {
    private listeners;
    private current;
    private bus;
    private iface;
    private starting;
    get(): TouchIdState;
    subscribe(listener: (s: TouchIdState) => void): () => void;
    private emit;
    private ensureStarted;
    private stop;
}
/** Shared instance for every consumer. */
export declare const touchIdStore: TouchIdStore;
export declare function useTouchIdPrompt(): TouchIdState;
export {};
