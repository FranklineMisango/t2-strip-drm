export declare function setRepaint(fn: ((needsLayout?: boolean) => void) | null): void;
/** Request a repaint after mutating scene nodes directly. Batched per tick. */
export declare function invalidate(needsLayout?: boolean): void;
