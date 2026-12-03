/**
 * True when the left-side `mediaMprisList` layer is manually "pinned" / locked.
 * When true, the split layer will not auto-switch the left panel based on the
 * active window.
 */
export declare const mediaMprisListPinnedAtom: import("jotai").PrimitiveAtom<boolean> & {
    init: boolean;
};
