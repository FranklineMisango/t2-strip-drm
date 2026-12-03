export { readVolume } from '../../lib/services/volume';
/** Finger-px of horizontal travel that swings volume across its full 0–1 range. */
export declare const TRACK_W = 700;
export declare function clampVolume(v: number): number;
/**
 * Live volume plus a debounced writer to the audio backend. Shared via
 * `volumeAtom` so the audio slider layer and the splitted layer's volume
 * button (long-press-and-drag) stay in sync regardless of which one is
 * driving the change.
 */
export declare function useVolumeControl(): {
    vol: number;
    setVolume: (v: number) => void;
    syncVolume: (v: number) => void;
};
