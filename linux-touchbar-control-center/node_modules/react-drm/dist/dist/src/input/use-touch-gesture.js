"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useTouchGesture = useTouchGesture;
const react_1 = require("react");
const input_1 = require("../native/input");
const display_context_1 = require("../scene/display-context");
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
function useTouchGesture(opts) {
    const optsRef = (0, react_1.useRef)(opts);
    optsRef.current = opts;
    const { devicePath, swipeThreshold } = opts;
    const { width, height } = (0, react_1.useContext)(display_context_1.DisplaySizeContext);
    (0, react_1.useEffect)(() => {
        let reader;
        try {
            reader = new input_1.TouchReader({ devicePath, width, height });
            reader.startWithGestures({
                swipeThreshold,
                onTouchStart: (x, y) => optsRef.current.onTouchStart?.(x, y),
                onTouchMove: (x, y) => optsRef.current.onTouchMove?.(x, y),
                onTouchEnd: (x, y) => optsRef.current.onTouchEnd?.(x, y),
                onSwipeLeft: (sx, ex, y) => optsRef.current.onSwipeLeft?.(sx, ex, y),
                onSwipeRight: (sx, ex, y) => optsRef.current.onSwipeRight?.(sx, ex, y),
            });
        }
        catch (_) { /* no touch device — silently skip */ }
        return () => reader?.stop();
        // Only recreate the reader if the device, threshold, or display size changes
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [devicePath, swipeThreshold, width, height]);
}
