export declare const DISPLAY_DEVICE: string | null;
export declare const KEYBOARD_DEVICE: string | null;
export declare function readBrightness(device: string | null): number;
export declare function createLatestWinsSetter(write: (value: number, done: () => void) => void): (value: number) => void;
/** Timestamp of the last write to a device — the poll in the slider layer
 * dead-bands against it so a just-written value is not read back stale. */
export declare function getLastWriteAt(device: string | null): number;
/** True while a write is still settling — the poll skips readback adoption. */
export declare function isWriteSettling(lastWriteAtMs: number, nowMs: number, windowMs?: number): boolean;
export declare function applyBrightness(device: string | null, pct: number, minimumPct: number): void;
