"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SPRING = void 0;
/** Named spring configs so components share one motion vocabulary instead of
 *  each hand-writing its own {tension, friction} numbers. */
exports.SPRING = {
    /** Quick, controlled — press feedback, toggles. */
    snappy: { tension: 400, friction: 28 },
    /** Soft settle — entrances, fades. */
    gentle: { tension: 180, friction: 24 },
    /** Playful overshoot before settling. */
    bouncy: { tension: 300, friction: 12 },
    /** Near-instant, minimal settle. */
    stiff: { tension: 500, friction: 40 },
};
