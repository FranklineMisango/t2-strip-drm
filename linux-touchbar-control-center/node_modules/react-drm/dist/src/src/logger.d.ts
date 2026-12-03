/**
 * Structured, scoped console logger. Fancy (colored, dotted, column-aligned)
 * when stdout is a real TTY (`npm run dev`); plain aligned text with no
 * escape codes when it isn't (systemd/journald has no TTY, and raw ANSI
 * codes would show up as garbage in `journalctl`).
 *
 * debug/info go through console.log (stdout), warn/error through
 * console.warn/console.error (stderr) — journald assigns log priority based
 * on which stream a service writes to, so this keeps `journalctl -p warning`
 * filtering meaningful even in the non-TTY fallback.
 *
 * DEBUG is silent unless REACT_DRM_LOG_LEVEL=debug (mirrors the existing
 * REACT_DRM_PROFILE / DRM_DAMAGE_LOG env-flag convention).
 */
export type Logger = {
    debug: (...args: unknown[]) => void;
    info: (...args: unknown[]) => void;
    warn: (...args: unknown[]) => void;
    error: (...args: unknown[]) => void;
};
export declare function createLogger(scope: string): Logger;
