"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useKeyPressed = useKeyPressed;
const react_1 = require("react");
const keyboard_context_1 = require("./keyboard-context");
const keyboard_1 = require("../native/keyboard");
/**
 * Returns true while the given key is held down.
 *
 * key — keycode number, numeric string, or name ('fn', 'ctrl', 'F1', …).
 * reader — optional explicit KeyboardReader; falls back to KeyboardContext.
 */
function useKeyPressed(key, reader) {
    const ctxReader = (0, react_1.useContext)(keyboard_context_1.KeyboardContext);
    const src = reader ?? ctxReader;
    const [pressed, setPressed] = (0, react_1.useState)(false);
    (0, react_1.useEffect)(() => {
        if (!src)
            return;
        const code = (0, keyboard_1.resolveKeyCode)(key);
        return src.onKey((c, v) => {
            if (c === code)
                setPressed(v !== 0); // 0=released, 1=down, 2=repeat
        });
    }, [src, typeof key === 'number' ? key : key.toString().toLowerCase()]);
    return pressed;
}
