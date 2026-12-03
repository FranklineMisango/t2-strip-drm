"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getActiveWindow = getActiveWindow;
exports.subscribeActiveWindow = subscribeActiveWindow;
const types_1 = require("./types");
const hyprland_1 = require("./hyprland");
const niri_1 = require("./niri");
const gnome_1 = require("./gnome");
const plasma_1 = require("./plasma");
const xorg_1 = require("./xorg");
const detect_1 = require("./detect");
const configLoader_1 = require("../../lib/utils/configLoader");
const react_drm_1 = require("react-drm");
const log = (0, react_drm_1.createLogger)('activeWindow');
const BACKENDS = [hyprland_1.hyprland, niri_1.niri, gnome_1.gnome, plasma_1.plasma, xorg_1.xorg]; // fallback probe order when detection is inconclusive
// Map the detected session to backends worth starting. Any Xorg session —
// GNOME included — exposes EWMH window properties over the X protocol, so the
// xprop backend handles it. The gnome (Window Monitor Pro) backend is only for
// GNOME *Wayland*, where the X protocol is blocked and the extension is the
// only window-focus source.
async function backendsForSession() {
    const s = await (0, detect_1.detectSession)();
    // Xorg, whatever the desktop: EWMH props over the X protocol → xprop.
    if (s.type === 'xorg')
        return [xorg_1.xorg];
    // Wayland: each compositor needs its own focus source.
    if (s.desktop === 'hyprland')
        return [hyprland_1.hyprland];
    if (s.desktop === 'niri')
        return [niri_1.niri];
    if (s.desktop === 'gnome')
        return [gnome_1.gnome];
    if (s.desktop === 'plasma')
        return [plasma_1.plasma]; // KWin scripting
    return BACKENDS; // unknown — probe everything
}
let current = types_1.EMPTY;
const listeners = new Set();
let stop = null;
let starting = false;
function push(w) {
    if (w.class === current.class && w.title === current.title && w.pid === current.pid)
        return;
    current = w;
    listeners.forEach(l => l(w));
}
async function ensureStarted() {
    if (stop || starting)
        return;
    starting = true;
    const order = configLoader_1.ACTIVE_WINDOW.backend === 'auto'
        ? await backendsForSession()
        : BACKENDS.filter(b => b.name.startsWith(configLoader_1.ACTIVE_WINDOW.backend));
    for (const backend of order) {
        try {
            const s = await backend.start(push);
            if (s) {
                stop = s;
                break;
            }
        }
        catch { /* try next */ }
    }
    starting = false;
    if (!stop)
        log.warn('no active-window backend available');
    else if (listeners.size === 0) {
        stop();
        stop = null;
        current = types_1.EMPTY;
    } // everyone left mid-start
}
function getActiveWindow() {
    return current;
}
function subscribeActiveWindow(listener) {
    listeners.add(listener);
    void ensureStarted();
    listener(current);
    return () => {
        listeners.delete(listener);
        if (listeners.size === 0 && stop) {
            stop();
            stop = null;
            current = types_1.EMPTY;
        }
    };
}
