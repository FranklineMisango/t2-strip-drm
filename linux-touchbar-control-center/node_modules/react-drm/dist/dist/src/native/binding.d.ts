import type { DrawCommand, BinaryFrame } from '../scene/serialize';
export interface DamageRect {
    x: number;
    y: number;
    w: number;
    h: number;
}
export interface BarsOpts {
    x0: number;
    baseY: number;
    barW: number;
    gap: number;
    fullHeight: number;
    bg: [number, number, number];
    heights: number[];
    colors: number[];
}
/**
 * Common surface the renderer drives regardless of where pixels end up —
 * the real Touch Bar (DrmDisplay) or a browser preview (PreviewDisplay).
 * Both are thin wrappers around the same native CairoRenderer; only what
 * owns/exposes the framebuffer differs.
 */
export interface Display {
    readonly width: number;
    readonly height: number;
    render(commands: DrawCommand[], clips?: DamageRect[]): void;
    renderBinary(frame: BinaryFrame, clips?: DamageRect[]): void;
    drawBars(opts: BarsOpts): void;
    screenshot(filePath: string): void;
    close(): void;
    reopen(): void;
}
/**
 * USBDEVFS_RESET ioctl on a USB device node (`/dev/bus/usb/BBB/DDD`).
 * Wakes the Touch Bar firmware's display interface out of its idle sleep —
 * the state where every transfer (including config switches) fails with
 * ETIMEDOUT. Needs write access to the node (see system/99-react-drm.rules).
 */
export declare function usbReset(devnode: string): void;
export declare class DrmDisplay implements Display {
    private handle;
    private readonly devicePath?;
    private closed;
    readonly width: number;
    readonly height: number;
    constructor(devicePath?: string);
    render(commands: DrawCommand[], clips?: DamageRect[]): void;
    renderBinary(frame: BinaryFrame, clips?: DamageRect[]): void;
    drawBars(opts: BarsOpts): void;
    /** Write the currently displayed frame to a PNG file (logical orientation). */
    screenshot(filePath: string): void;
    close(): void;
    /**
     * Reopen the display after the device was lost and came back (e.g. the
     * Touch Bar re-enumerates after suspend). Re-resolves the card path — the
     * card number can change across re-enumeration.
     */
    reopen(): void;
}
/**
 * Construct the display backend selected by REACT_DRM_BACKEND:
 *   'drm'     (default) — real Touch Bar over DRM/KMS.
 *   'preview' — in-memory framebuffer streamed to a browser, for development
 *               on a desktop with no Touch Bar / DRM device / root. See
 *               src/dev/preview-server.ts.
 */
export declare function createDisplay(devicePath?: string): Display;
