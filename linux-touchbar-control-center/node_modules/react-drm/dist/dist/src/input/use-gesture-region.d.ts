import type { GestureRegion } from './touch-registry';
/**
 * Registers a rectangular gesture region with the renderer's TouchRegistry.
 * Fires onTouchStart / onTouchMove / onTouchEnd / onClick when the region
 * is touched — no TouchReader setup required.
 *
 * Callbacks are read from a ref so you can pass inline functions without
 * causing the region to re-register on every render.
 * The region re-registers only when x / y / width / height change.
 *
 * Usage:
 *   useGestureRegion({
 *     x: 0, y: 0, width, height,
 *     onTouchStart: (x, y) => press(x, y),
 *     onTouchMove:  (x, y) => slide(x, y),
 *     onTouchEnd:   ()     => release(),
 *   });
 */
export declare function useGestureRegion(opts: GestureRegion): void;
