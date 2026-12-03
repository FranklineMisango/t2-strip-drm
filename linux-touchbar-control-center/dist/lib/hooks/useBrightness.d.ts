export { readBrightness, DISPLAY_DEVICE, KEYBOARD_DEVICE } from '../../lib/services/brightness';
/** Finger-px of horizontal travel that swings brightness across its full 0–1 range. */
export declare const TRACK_W = 700;
export declare function clamp01(v: number): number;
/**
 * Live display brightness plus a writer to the backlight device. Shared via
 * `displayBrightnessAtom` so the brightness slider layer and the splitted
 * layer's brightness button (long-press-and-drag) stay in sync regardless of
 * which one is driving the change.
 */
export declare function useDisplayBrightnessControl(): {
    brightness: number;
    setBrightness: (v: number) => void;
    syncBrightness: (v: number | ((prev: number) => number)) => void;
};
