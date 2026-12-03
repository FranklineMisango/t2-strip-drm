import { type GestureOptions } from '../native/input';
export interface TouchGestureOptions extends GestureOptions {
    /** Override the input device path. Defaults to auto-detect. */
    devicePath?: string;
}
/**
 * React hook that opens a TouchReader and fires gesture callbacks.
 * The reader is automatically stopped when the component unmounts.
 *
 * Callbacks (onSwipeLeft, onSwipeRight, etc.) are read from a ref so
 * you can pass inline functions without causing the reader to restart.
 *
 * Usage:
 *   useTouchGesture({
 *     onSwipeLeft:  () => setPage(p => p - 1),
 *     onSwipeRight: () => setPage(p => p + 1),
 *     onTouchStart: (x, y) => console.log('touch at', x, y),
 *   });
 */
export declare function useTouchGesture(opts: TouchGestureOptions): void;
