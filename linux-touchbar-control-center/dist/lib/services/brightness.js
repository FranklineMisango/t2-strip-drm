"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.KEYBOARD_DEVICE = exports.DISPLAY_DEVICE = void 0;
exports.readBrightness = readBrightness;
exports.createLatestWinsSetter = createLatestWinsSetter;
exports.getLastWriteAt = getLastWriteAt;
exports.isWriteSettling = isWriteSettling;
exports.applyBrightness = applyBrightness;
const child_process_1 = require("child_process");
const fs_1 = __importDefault(require("fs"));
const react_drm_1 = require("react-drm");
// Device names vary by hardware: the panel backlight is gmux_backlight on
// dual-GPU Macs but intel_backlight on single-GPU ones (e.g. 2020 13" Intel),
// and the keyboard LED is exposed as ':white:kbd_backlight'. Auto-detect instead
// of hardcoding so the sliders work across machines and don't spam "Device not
// found" from the poll loop. Display candidate list mirrors tiny-dfr's
// find_display_backlight().
function findDevice(base, match) {
    try {
        return fs_1.default.readdirSync(base).find(match) ?? null;
    }
    catch {
        return null;
    }
}
exports.DISPLAY_DEVICE = findDevice('/sys/class/backlight', n => react_drm_1.DISPLAY_BACKLIGHT_NAMES.some(c => n.includes(c)));
exports.KEYBOARD_DEVICE = findDevice('/sys/class/leds', n => n.includes('kbd_backlight'));
// Direct sysfs fast path: /sys/class/backlight or /sys/class/leds, whichever
// exposes the device. Reading/writing sysfs is synchronous and ordered — no
// subprocess spawn latency, no process reordering. The udev rules grant group
// write for the panel backlight (gmux_backlight); when a device is not
// writable we fall back to brightnessctl below.
function sysfsPaths(device) {
    for (const base of ['/sys/class/backlight', '/sys/class/leds']) {
        const value = `${base}/${device}/brightness`;
        const max = `${base}/${device}/max_brightness`;
        try {
            if (fs_1.default.existsSync(value) && fs_1.default.existsSync(max))
                return { value, max };
        }
        catch { /* fall through to the other base */ }
    }
    return null;
}
function readBrightness(device) {
    if (!device)
        return 0.5;
    const p = sysfsPaths(device);
    if (p) {
        try {
            const cur = parseInt(fs_1.default.readFileSync(p.value, 'utf8'), 10);
            const max = parseInt(fs_1.default.readFileSync(p.max, 'utf8'), 10);
            if (max > 0)
                return Math.min(1, cur / max);
        }
        catch { /* fall back to brightnessctl below */ }
    }
    try {
        const cur = parseInt((0, child_process_1.execFileSync)('brightnessctl', ['--device', device, 'get'], { encoding: 'utf8' }).trim());
        const max = parseInt((0, child_process_1.execFileSync)('brightnessctl', ['--device', device, 'max'], { encoding: 'utf8' }).trim());
        return max > 0 ? Math.min(1, cur / max) : 0.5;
    }
    catch {
        return 0.5;
    }
}
// Latest-write-wins coalescing as a testable primitive: at most ONE write in
// flight; later calls replace the pending target instead of starting another
// write. A process-per-move storm reorders writes (the 500 ms poll then reads
// a stale value and snaps the slider back) — this is the fix for the
// "slider jumps back" behaviour. Tests: tests/brightness.test.ts.
function createLatestWinsSetter(write) {
    let pending = null;
    let inflight = false;
    return (value) => {
        pending = value;
        if (inflight)
            return; // the in-flight write picks up `pending` when done
        const flush = () => {
            const next = pending;
            if (next === null) {
                inflight = false;
                return;
            }
            pending = null;
            inflight = true;
            write(next, () => {
                // Calls that arrived while this write ran updated `pending` — flush
                // them now, so the final value always matches the last move.
                if (pending !== null)
                    flush();
                else
                    inflight = false;
            });
        };
        flush();
    };
}
const setters = new Map();
const lastWriteAt = new Map();
/** Timestamp of the last write to a device — the poll in the slider layer
 * dead-bands against it so a just-written value is not read back stale. */
function getLastWriteAt(device) {
    return device ? (lastWriteAt.get(device) ?? 0) : 0;
}
/** True while a write is still settling — the poll skips readback adoption. */
function isWriteSettling(lastWriteAtMs, nowMs, windowMs = 1000) {
    return nowMs - lastWriteAtMs <= windowMs;
}
function applyBrightness(device, pct, minimumPct) {
    if (!device)
        return;
    // Direct sysfs write when permitted: synchronous and ordered, no process —
    // the coalescing setter below only serves the brightnessctl fallback.
    const p = sysfsPaths(device);
    if (p) {
        lastWriteAt.set(device, Date.now());
        try {
            const max = parseInt(fs_1.default.readFileSync(p.max, 'utf8'), 10);
            if (max > 0) {
                const raw = Math.round(Math.max(minimumPct, Math.round(pct * 100)) * max / 100);
                fs_1.default.writeFileSync(p.value, String(raw));
                return;
            }
        }
        catch { /* not writable directly — brightnessctl fallback below */ }
    }
    lastWriteAt.set(device, Date.now());
    let setter = setters.get(device);
    if (!setter) {
        setter = createLatestWinsSetter((value, done) => {
            (0, child_process_1.execFile)('brightnessctl', ['--device', device, 'set', `${value}%`], () => done());
        });
        setters.set(device, setter);
    }
    setter(Math.max(minimumPct, Math.round(pct * 100)));
}
