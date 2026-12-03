import type { Display, DamageRect, BarsOpts } from './binding';
import type { DrawCommand, BinaryFrame } from '../scene/serialize';
/**
 * In-memory Cairo framebuffer for the browser dev preview — same native
 * CairoRenderer as DrmDisplay, minus the DRM device. Requires no /dev/dri,
 * no root, no Touch Bar hardware.
 *
 * Set `onFrame` to receive the RGBA bytes after every completed render —
 * src/dev/preview-server.ts uses this to broadcast frames over WebSocket.
 */
export declare class PreviewDisplay implements Display {
    private handle;
    private closed;
    readonly width: number;
    readonly height: number;
    /** Called with the freshly-rendered frame after render/renderBinary/drawBars. */
    onFrame?: (rgba: Buffer, width: number, height: number) => void;
    constructor(width?: number, height?: number);
    private emitFrame;
    render(commands: DrawCommand[], _clips?: DamageRect[]): void;
    renderBinary(frame: BinaryFrame, _clips?: DamageRect[]): void;
    drawBars(opts: BarsOpts): void;
    screenshot(filePath: string): void;
    close(): void;
    /** No-op: there's no device to lose/reopen in preview mode. */
    reopen(): void;
}
