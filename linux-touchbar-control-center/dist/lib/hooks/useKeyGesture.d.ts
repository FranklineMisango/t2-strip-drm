import type { KeyId } from 'react-drm';
export interface KeyGestureHandlers {
    /** Two quick presses within `doubleMs`. */
    onDoublePress?: () => void;
    /** Key held for at least `longMs`. */
    onLongPress?: () => void;
}
export interface KeyGestureOptions {
    doubleMs?: number;
    longMs?: number;
}
/**
 * Detect double-press and long-press gestures on a single physical key, read
 * from the shared KeyboardReader. Handlers are kept in a ref so they can change
 * without re-subscribing. Pass `key === undefined` to disable.
 */
export declare function useKeyGesture(key: KeyId | undefined, handlers: KeyGestureHandlers, { doubleMs, longMs }?: KeyGestureOptions): void;
