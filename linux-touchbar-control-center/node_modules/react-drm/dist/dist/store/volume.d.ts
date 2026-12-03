/**
 * Live system volume (0–1), shared between the audio slider layer and the
 * splitted layer's volume button (long-press-and-drag reads/writes this
 * directly, without waiting for the slider to mount).
 */
export declare const volumeAtom: import("jotai").PrimitiveAtom<number> & {
    init: number;
};
