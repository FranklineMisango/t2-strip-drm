"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DrmDisplay = void 0;
exports.usbReset = usbReset;
exports.createDisplay = createDisplay;
const fs_1 = __importDefault(require("fs"));
const load_addon_1 = require("./load-addon");
const hardware_1 = require("./hardware");
const logger_1 = require("../logger");
const log = (0, logger_1.createLogger)('display');
const TOUCHBAR_DRM_RE = new RegExp(`DRIVER=(${hardware_1.TOUCHBAR_DRM_DRIVERS.join('|')})`, 'i');
function resolveCardPath(devicePath) {
    if (devicePath)
        return devicePath;
    const envPath = process.env.REACT_DRM_DEVICE_PATH;
    if (envPath)
        return envPath;
    // Prefer the Touch Bar DRM card if present.
    try {
        const cards = fs_1.default.readdirSync('/sys/class/drm').filter(n => /^card\d+$/.test(n));
        for (const card of cards) {
            const uevent = fs_1.default.readFileSync(`/sys/class/drm/${card}/device/uevent`, 'utf8');
            if (TOUCHBAR_DRM_RE.test(uevent))
                return `/dev/dri/${card}`;
        }
    }
    catch (_) { /* fall through */ }
    return '/dev/dri/card1';
}
// Lazy-load the native addon — fails with a clear message if not built yet.
function loadNative() {
    return (0, load_addon_1.loadAddon)();
}
/**
 * USBDEVFS_RESET ioctl on a USB device node (`/dev/bus/usb/BBB/DDD`).
 * Wakes the Touch Bar firmware's display interface out of its idle sleep —
 * the state where every transfer (including config switches) fails with
 * ETIMEDOUT. Needs write access to the node (see system/99-react-drm.rules).
 */
function usbReset(devnode) {
    loadNative().usbReset(devnode);
}
class DrmDisplay {
    handle;
    devicePath;
    closed = false;
    width;
    height;
    constructor(devicePath) {
        this.devicePath = devicePath;
        const native = loadNative();
        const resolvedPath = resolveCardPath(devicePath);
        this.handle = new native.DrmDisplay(resolvedPath);
        const info = this.handle.setup();
        this.width = info.width;
        this.height = info.height;
        log.info(`DRM display ready: ${this.width}×${this.height} on ${resolvedPath}`);
    }
    // clips: damage rects (logical coords) for partial flush. Omit → whole-FB.
    render(commands, clips) {
        this.handle.render(commands, clips);
    }
    // Binary render path: passes a Float64Array command buffer + string/buffer
    // tables to native, cutting N-API property-lookup overhead vs the JS-object path.
    renderBinary(frame, clips) {
        this.handle.renderBinary(frame.data, frame.strings, frame.buffers, clips);
    }
    // Draw an audio-bar strip natively + flush only its full-height band.
    // Bypasses the React commit loop (no layout/serialize) for cheap bar updates.
    drawBars(opts) {
        this.handle.drawBars(opts);
    }
    /** Write the currently displayed frame to a PNG file (logical orientation). */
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
        catch { /* fd may already be dead (device gone) */ }
    }
    /**
     * Reopen the display after the device was lost and came back (e.g. the
     * Touch Bar re-enumerates after suspend). Re-resolves the card path — the
     * card number can change across re-enumeration.
     */
    reopen() {
        this.close();
        const native = loadNative();
        const resolvedPath = resolveCardPath(this.devicePath);
        this.handle = new native.DrmDisplay(resolvedPath);
        const info = this.handle.setup();
        this.closed = false;
        if (info.width !== this.width || info.height !== this.height) {
            log.warn(`size changed on reopen: ${info.width}×${info.height} (was ${this.width}×${this.height})`);
        }
        log.info(`DRM display reopened on ${resolvedPath}`);
    }
}
exports.DrmDisplay = DrmDisplay;
/**
 * Construct the display backend selected by REACT_DRM_BACKEND:
 *   'drm'     (default) — real Touch Bar over DRM/KMS.
 *   'preview' — in-memory framebuffer streamed to a browser, for development
 *               on a desktop with no Touch Bar / DRM device / root. See
 *               src/dev/preview-server.ts.
 */
function createDisplay(devicePath) {
    const backend = process.env.REACT_DRM_BACKEND ?? 'drm';
    if (backend === 'preview') {
        // Lazy require: keeps the native DRM path free of any preview-only code paths.
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { PreviewDisplay } = require('./preview-display');
        return new PreviewDisplay();
    }
    if (backend !== 'drm') {
        log.warn(`unknown REACT_DRM_BACKEND=${backend}, falling back to 'drm'`);
    }
    return new DrmDisplay(devicePath);
}
