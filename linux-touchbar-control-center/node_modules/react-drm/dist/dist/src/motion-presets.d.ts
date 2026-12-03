export interface SpringPreset {
    tension: number;
    friction: number;
    mass?: number;
}
/** Named spring configs so components share one motion vocabulary instead of
 *  each hand-writing its own {tension, friction} numbers. */
export declare const SPRING: {
    /** Quick, controlled — press feedback, toggles. */
    snappy: SpringPreset;
    /** Soft settle — entrances, fades. */
    gentle: SpringPreset;
    /** Playful overshoot before settling. */
    bouncy: SpringPreset;
    /** Near-instant, minimal settle. */
    stiff: SpringPreset;
};
