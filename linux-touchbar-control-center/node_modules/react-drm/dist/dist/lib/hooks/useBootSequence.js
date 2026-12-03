"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useBootSequence = useBootSequence;
const react_1 = require("react");
const FADE_IN = 700;
const HOLD = 1000;
const FADE_OUT = 700;
const TOTAL = FADE_IN + HOLD + FADE_OUT;
function useBootSequence() {
    const [booted, setBooted] = (0, react_1.useState)(false);
    const [opacity, setOpacity] = (0, react_1.useState)(0);
    (0, react_1.useEffect)(() => {
        const start = Date.now();
        const id = setInterval(() => {
            const e = Date.now() - start;
            if (e >= TOTAL) {
                setBooted(true);
                clearInterval(id);
                return;
            }
            setOpacity(e < FADE_IN ? e / FADE_IN :
                e < FADE_IN + HOLD ? 1 :
                    1 - (e - FADE_IN - HOLD) / FADE_OUT);
        }, 16);
        return () => clearInterval(id);
    }, []);
    return { booted, opacity };
}
