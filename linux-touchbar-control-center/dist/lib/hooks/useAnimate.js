"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ease = void 0;
exports.useAnimate = useAnimate;
const react_1 = require("react");
exports.ease = {
    linear: (t) => t,
    in: (t) => t * t,
    out: (t) => t * (2 - t),
    inOut: (t) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
};
/**
 * Smoothly animates a number from its current value to `target` over `duration` ms.
 *
 * const opacity = useAnimate(isVisible ? 1 : 0, 300, ease.out);
 */
function useAnimate(target, duration, easing = exports.ease.out) {
    const [value, setValue] = (0, react_1.useState)(target);
    const from = (0, react_1.useRef)(target);
    const startRef = (0, react_1.useRef)(null);
    const prevTarget = (0, react_1.useRef)(target);
    (0, react_1.useEffect)(() => {
        if (target === prevTarget.current)
            return;
        prevTarget.current = target;
        from.current = value;
        startRef.current = null;
        const id = setInterval(() => {
            if (startRef.current === null)
                startRef.current = Date.now();
            const t = Math.min(1, (Date.now() - startRef.current) / duration);
            setValue(from.current + (target - from.current) * easing(t));
            if (t >= 1)
                clearInterval(id);
        }, 16);
        return () => clearInterval(id);
    }, [target, duration]);
    return value;
}
