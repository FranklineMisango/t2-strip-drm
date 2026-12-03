"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TRACK_W = exports.KEYBOARD_DEVICE = exports.DISPLAY_DEVICE = exports.readBrightness = void 0;
exports.clamp01 = clamp01;
exports.useDisplayBrightnessControl = useDisplayBrightnessControl;
const jotai_1 = require("jotai");
const brightness_1 = require("../../store/brightness");
const brightness_2 = require("../../lib/services/brightness");
const child_process_1 = require("child_process");
var brightness_3 = require("../../lib/services/brightness");
Object.defineProperty(exports, "readBrightness", { enumerable: true, get: function () { return brightness_3.readBrightness; } });
Object.defineProperty(exports, "DISPLAY_DEVICE", { enumerable: true, get: function () { return brightness_3.DISPLAY_DEVICE; } });
Object.defineProperty(exports, "KEYBOARD_DEVICE", { enumerable: true, get: function () { return brightness_3.KEYBOARD_DEVICE; } });
/** Finger-px of horizontal travel that swings brightness across its full 0–1 range. */
exports.TRACK_W = 700;
function clamp01(v) {
    return Math.max(0, Math.min(1, v));
}
// Manual slider adjustment owns the backlight from now on — like macOS, a
// manual change turns automatic (ambient) brightness OFF. Otherwise gsd-power
// recomputes the backlight from the ambient sensor ~1 s after every drag and
// the slider snaps back (verified live: a direct sysfs write was overridden
// by the daemon two seconds later).
// idle-dim is part of the same fight: GNOME's idle dim/undim cycle stores its
// own base level and re-asserts it on the next activity transition. With both
// off, a direct write stays stable (verified live: 463 after 8 s).
let autoBrightnessHandled = false;
function disableGnomeAutoBrightness() {
    if (autoBrightnessHandled)
        return;
    autoBrightnessHandled = true;
    try {
        const cur = (0, child_process_1.execFileSync)('gsettings', ['get', 'org.gnome.settings-daemon.plugins.power', 'ambient-enabled'], {
            encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
        }).trim();
        if (cur === 'true') {
            (0, child_process_1.execFile)('gsettings', ['set', 'org.gnome.settings-daemon.plugins.power', 'ambient-enabled', 'false'], () => { });
        }
        (0, child_process_1.execFile)('gsettings', ['set', 'org.gnome.settings-daemon.plugins.power', 'idle-dim', 'false'], () => { });
    }
    catch { /* gsettings unavailable — nothing to disable */ }
}
/**
 * Live display brightness plus a writer to the backlight device. Shared via
 * `displayBrightnessAtom` so the brightness slider layer and the splitted
 * layer's brightness button (long-press-and-drag) stay in sync regardless of
 * which one is driving the change.
 */
function useDisplayBrightnessControl() {
    const [brightness, setAtomValue] = (0, jotai_1.useAtom)(brightness_1.displayBrightnessAtom);
    function setBrightness(v) {
        const clamped = clamp01(v);
        disableGnomeAutoBrightness();
        setAtomValue(clamped);
        (0, brightness_2.applyBrightness)(brightness_2.DISPLAY_DEVICE, clamped, 1);
    }
    // Reflects a value already applied externally (another app, a hardware
    // key) — updates local/shared state only, no write-back to the device.
    // Accepts an updater so callers can dead-band against the previous value
    // (e.g. a poll loop that only wants to react to a real change).
    function syncBrightness(v) {
        setAtomValue(prev => clamp01(typeof v === 'function' ? v(prev) : v));
    }
    return { brightness, setBrightness, syncBrightness };
}
