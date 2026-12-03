"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const react_drm_1 = require("react-drm");
const configLoader_1 = require("./lib/utils/configLoader");
const suspend_1 = require("./lib/services/suspend");
const react_drm_2 = require("react-drm");
const customLayer_1 = require("./lib/customLayer");
const log = (0, react_drm_2.createLogger)('react-drm');
// Show what the resolved .env hardware profile produced. Import-block order
// matters: react-drm loads the repo .env first (src/native/env.ts), so these
// values are the seeded ones, not just the compiled defaults.
log.info('hardware profile:', JSON.stringify({
    TB_BACKLIGHT_NAMES: react_drm_1.TB_BACKLIGHT_NAMES,
    DISPLAY_BACKLIGHT_NAMES: react_drm_1.DISPLAY_BACKLIGHT_NAMES,
    TOUCHBAR_DRM_DRIVERS: react_drm_1.TOUCHBAR_DRM_DRIVERS,
    USB: `${react_drm_1.TOUCHBAR_USB_VENDOR_ID}:${react_drm_1.TOUCHBAR_USB_PRODUCT_ID}`,
    TOUCHBAR_USB_BRIDGE: react_drm_1.TOUCHBAR_USB_BRIDGE,
    BOOT_LOGO: process.env.REACT_DRM_BOOT_LOGO || '(unset)',
}, null, 2));
// The app owns the Touch Bar lifecycle in every run mode — manual `npm run
// dev` and react-drm.service alike: attach at startup, quiesce before system
// sleep, re-attach + resume after. SLEEP.enabled in config.ts turns it off.
// None of this applies to the browser preview backend — there's no physical
// Touch Bar to attach/detach, and waiting on one would just stall startup.
const isPreview = process.env.REACT_DRM_BACKEND === 'preview';
async function main() {
    if (configLoader_1.SLEEP.enabled && !isPreview) {
        await (0, suspend_1.ensureTouchBarAttached)().catch(e => {
            log.warn('Touch Bar attach failed:', e instanceof Error ? e.message : e);
        });
    }
    // In preview mode there's no physical keyboard to read — use a no-op stub
    // so the render pipeline can still run without /dev/input/eventX.
    const keyboard = isPreview
        ? { onKey: () => () => { }, stop: () => { } }
        : new react_drm_1.KeyboardReader();
    const display = (0, react_drm_1.createDisplay)(process.argv[2]);
    // Custom Layer prototype: owns its own widget list + config-gui bridge,
    // entirely separate from config.ts/config.blueprint.ts. Started
    // unconditionally (not preview-only) since config-gui needs a live target
    // to drag onto in normal operation, not just during dev preview.
    // Layer width accounts for the EscKey on wide Touch Bars (same logic as
    // app/layout.tsx's root layout).
    const showEsc = display.width >= configLoader_1.ESC_KEY.minWidth && configLoader_1.ESC_KEY.onLayers === 'all';
    const layerWidth = showEsc ? display.width - configLoader_1.ESC_KEY.width - configLoader_1.ESC_KEY.gap : display.width;
    const customLayer = (0, customLayer_1.startCustomLayer)(layerWidth, display.height);
    // Save what the touchbar currently shows as a PNG when all combo keys are
    // held. Fires once per press — re-arms only after a combo key is released.
    const screenshotCodes = configLoader_1.SCREENSHOT.keys.map(react_drm_1.resolveKeyCode);
    const heldCodes = new Set();
    let screenshotArmed = true;
    keyboard.onKey((code, value) => {
        if (!screenshotCodes.includes(code))
            return;
        if (value === 0) {
            heldCodes.delete(code);
            screenshotArmed = true;
            return;
        }
        heldCodes.add(code);
        if (!screenshotArmed || !screenshotCodes.every(c => heldCodes.has(c)))
            return;
        screenshotArmed = false;
        try {
            fs_1.default.mkdirSync(configLoader_1.SCREENSHOT.dir, { recursive: true });
            const file = path_1.default.join(configLoader_1.SCREENSHOT.dir, `touchbar-${new Date().toISOString().replace(/[:.]/g, '-')}.png`);
            display.screenshot(file);
            log.info(`screenshot saved: ${file}`);
        }
        catch (e) {
            log.error('screenshot failed:', e instanceof Error ? e.message : e);
        }
    });
    const isT1 = process.env.REACT_DRM_USB_PRODUCT?.toLowerCase() === '8600';
    const flushFpsEnv = Number(process.env.REACT_DRM_FLUSH_FPS);
    const flushFps = Number.isFinite(flushFpsEnv) && flushFpsEnv > 0
        ? flushFpsEnv
        : isT1 ? Math.min(configLoader_1.DISPLAY.flushFps, 30) : configLoader_1.DISPLAY.flushFps;
    const partialFlush = process.env.REACT_DRM_PARTIAL_FLUSH === undefined
        // T1 does NOT opt into partial band blits implicitly: on the 2170×60 panel
        // a band flush left stale pixels behind after a dock reorder (icons doubled
        // / gaps when moving an icon from the middle to the end — verified A/B with
        // REACT_DRM_PARTIAL_FLUSH=0 on 2026-11-10). Full-frame blits at the 30 fps
        // cap are cheap on this size; T2 still honors DISPLAY.partialFlush.
        ? configLoader_1.DISPLAY.partialFlush
        : process.env.REACT_DRM_PARTIAL_FLUSH !== '0';
    const result = (0, react_drm_1.renderHot)(path_1.default.resolve(__dirname, 'App'), display, {
        dimSecs: configLoader_1.DISPLAY.dimSecs,
        offSecs: configLoader_1.DISPLAY.offSecs,
        pixelShiftSecs: configLoader_1.DISPLAY.pixelShiftSecs,
        keyboardReader: keyboard,
        appProps: { keyboard },
        activeBrightness: configLoader_1.DISPLAY.activeBrightness,
        flushFps,
        partialFlush,
        touchEnabled: !isPreview,
        //  adaptiveBrightness: true
    });
    if (configLoader_1.SLEEP.enabled && !isPreview) {
        (0, suspend_1.watchSleep)({
            onSleep: () => result.suspend(),
            onResume: async () => {
                await (0, suspend_1.attachTouchBar)();
                // KeyboardReader already auto-reconnects on device loss. Forcing a
                // fresh udev enumeration here races the BCE/T2 resume path and can
                // abort inside libudev before the input tree is stable again.
                result.resume();
            },
        }).catch(e => {
            log.warn('sleep watcher unavailable:', e instanceof Error ? e.message : e);
        });
    }
    if (isPreview) {
        (0, react_drm_1.startPreviewServer)(display, result);
    }
    function shutdown() {
        try {
            customLayer.stop();
        }
        catch { }
        try {
            result.unmount();
        }
        catch { }
        process.kill(process.pid, 'SIGKILL');
    }
    process.on('SIGINT', shutdown);
    // When a game component sets stdin to raw mode, Ctrl+C is delivered as 0x03
    // instead of SIGINT. This handler catches it from any layer.
    if (process.stdin.isTTY) {
        process.stdin.on('data', (chunk) => { if (chunk[0] === 3)
            shutdown(); });
    }
}
main().catch(e => {
    log.error('startup failed:', e instanceof Error ? e.message : e);
    process.exit(1);
});
