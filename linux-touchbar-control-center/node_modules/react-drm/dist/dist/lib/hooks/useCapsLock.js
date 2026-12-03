"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useCapsLock = useCapsLock;
const react_1 = require("react");
const fs_1 = require("fs");
// Caps Lock has no D-Bus/compositor-level API worth relying on — the kernel's
// own LED sysfs interface is the most portable source (works the same under
// niri/Wayland/console, no X11/XKB dependency). Directory name varies by
// keyboard (e.g. "input1::capslock"), so scan for it rather than hardcode.
let ledPath;
function findLed() {
    if (ledPath !== undefined)
        return ledPath;
    try {
        const dir = (0, fs_1.readdirSync)('/sys/class/leds').find(d => d.endsWith('::capslock'));
        ledPath = dir ? `/sys/class/leds/${dir}/brightness` : null;
    }
    catch {
        ledPath = null;
    }
    return ledPath;
}
function readCapsLock() {
    const path = findLed();
    if (!path)
        return false;
    try {
        return (0, fs_1.readFileSync)(path, 'utf8').trim() !== '0';
    }
    catch {
        return false;
    }
}
const POLL_MS = 500;
/** Whether Caps Lock is currently on. Always false if the LED can't be found. */
function useCapsLock() {
    const [on, setOn] = (0, react_1.useState)(() => readCapsLock());
    (0, react_1.useEffect)(() => {
        const id = setInterval(() => setOn(readCapsLock()), POLL_MS);
        return () => clearInterval(id);
    }, []);
    return on;
}
