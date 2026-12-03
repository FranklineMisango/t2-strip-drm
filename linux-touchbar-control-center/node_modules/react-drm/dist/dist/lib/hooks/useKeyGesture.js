"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useKeyGesture = useKeyGesture;
const react_1 = require("react");
const react_drm_1 = require("react-drm");
/**
 * Detect double-press and long-press gestures on a single physical key, read
 * from the shared KeyboardReader. Handlers are kept in a ref so they can change
 * without re-subscribing. Pass `key === undefined` to disable.
 */
function useKeyGesture(key, handlers, { doubleMs = 350, longMs = 500 } = {}) {
    const reader = (0, react_1.useContext)(react_drm_1.KeyboardContext);
    const hRef = (0, react_1.useRef)(handlers);
    hRef.current = handlers;
    (0, react_1.useEffect)(() => {
        if (!reader || key === undefined)
            return;
        const code = (0, react_drm_1.resolveKeyCode)(key);
        let lastUpAt = 0;
        let longTimer = null;
        let longFired = false;
        const clearLong = () => { if (longTimer) {
            clearTimeout(longTimer);
            longTimer = null;
        } };
        const off = reader.onKey((c, v) => {
            if (c !== code)
                return;
            if (v === 1) { // key down
                longFired = false;
                clearLong();
                longTimer = setTimeout(() => { longFired = true; hRef.current.onLongPress?.(); }, longMs);
            }
            else if (v === 0) { // key up
                clearLong();
                if (longFired) {
                    lastUpAt = 0;
                    return;
                } // already handled as a long-press
                const now = Date.now();
                if (now - lastUpAt <= doubleMs) {
                    lastUpAt = 0;
                    hRef.current.onDoublePress?.();
                }
                else {
                    lastUpAt = now;
                }
            }
            // v === 2 (auto-repeat) ignored
        });
        return () => { clearLong(); off(); };
    }, [reader, key === undefined ? '' : (typeof key === 'number' ? key : key.toString().toLowerCase()), doubleMs, longMs]);
}
