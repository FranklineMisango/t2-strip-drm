"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PreviewDisplay = void 0;
const load_addon_1 = require("./load-addon");
const input_1 = require("./input");
const logger_1 = require("../logger");
const log = (0, logger_1.createLogger)('display');
function loadNative() {
    return (0, load_addon_1.loadAddon)();
}
/**
 * In-memory Cairo framebuffer for the browser dev preview — same native
 * CairoRenderer as DrmDisplay, minus the DRM device. Requires no /dev/dri,
 * no root, no Touch Bar hardware.
 *
 * Set `onFrame` to receive the RGBA bytes after every completed render —
 * src/dev/preview-server.ts uses this to broadcast frames over WebSocket.
 */
class PreviewDisplay {
    handle;
    closed = false;
    width;
    height;
    /** Called with the freshly-rendered frame after render/renderBinary/drawBars. */
    onFrame;
    constructor(width = input_1.DEFAULT_DISPLAY_W, height = input_1.DEFAULT_DISPLAY_H) {
        const native = loadNative();
        this.handle = new native.PreviewDisplay(width, height);
        const info = this.handle.setup();
        this.width = info.width;
        this.height = info.height;
        log.info(`preview display ready: ${this.width}×${this.height} (no hardware)`);
    }
    emitFrame() {
        if (!this.onFrame)
            return;
        this.onFrame(this.handle.getFrameBuffer(), this.width, this.height);
    }
    // clips are accepted for interface compatibility with DrmDisplay but unused —
    // there's no partial-scanout hardware quirk to work around in preview mode,
    // and the browser always redraws the whole canvas from the latest frame.
    render(commands, _clips) {
        this.handle.render(commands);
        this.emitFrame();
    }
    renderBinary(frame, _clips) {
        this.handle.renderBinary(frame.data, frame.strings, frame.buffers);
        this.emitFrame();
    }
    drawBars(opts) {
        this.handle.drawBars(opts);
        this.emitFrame();
    }
    screenshot(filePath) {
        this.handle.screenshot(filePath);
    }
    close() {
        if (this.closed)
            return;
        this.closed = true;
        try {
            this.handle.close();
        }
        catch { /* already closed */ }
    }
    /** No-op: there's no device to lose/reopen in preview mode. */
    reopen() { }
}
exports.PreviewDisplay = PreviewDisplay;
