"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.detectSession = detectSession;
const fs_1 = __importDefault(require("fs"));
const dbus_next_1 = __importDefault(require("dbus-next"));
const hyprland_1 = require("./hyprland");
const niri_1 = require("./niri");
// Candidate runtime dirs: the env one, the invoking user's when under sudo,
// then everything in /run/user as a last resort.
function runtimeDirs() {
    const dirs = new Set();
    if (process.env.XDG_RUNTIME_DIR)
        dirs.add(process.env.XDG_RUNTIME_DIR);
    if (process.env.SUDO_UID)
        dirs.add(`/run/user/${process.env.SUDO_UID}`);
    try {
        for (const e of fs_1.default.readdirSync('/run/user'))
            dirs.add(`/run/user/${e}`);
    }
    catch { /**/ }
    return [...dirs];
}
function hasWaylandSocket() {
    if (process.env.WAYLAND_DISPLAY)
        return true;
    for (const dir of runtimeDirs()) {
        try {
            if (fs_1.default.readdirSync(dir).some(f => /^wayland-\d+$/.test(f)))
                return true;
        }
        catch { /**/ }
    }
    return false;
}
function hasX11Socket() {
    if (process.env.DISPLAY)
        return true;
    try {
        return fs_1.default.readdirSync('/tmp/.X11-unix').length > 0;
    }
    catch {
        return false;
    }
}
// gnome-shell owns this name on both Wayland and Xorg sessions.
async function gnomeShellRunning() {
    let bus;
    try {
        bus = dbus_next_1.default.sessionBus();
    }
    catch {
        return false;
    }
    try {
        const obj = await bus.getProxyObject('org.freedesktop.DBus', '/org/freedesktop/DBus');
        const iface = obj.getInterface('org.freedesktop.DBus');
        return Boolean(await iface.NameHasOwner('org.gnome.Shell'));
    }
    catch {
        return false;
    }
    finally {
        bus.disconnect();
    }
}
// kwin_wayland/kwin_x11 owns this name on both Wayland and Xorg sessions.
async function kwinRunning() {
    let bus;
    try {
        bus = dbus_next_1.default.sessionBus();
    }
    catch {
        return false;
    }
    try {
        const obj = await bus.getProxyObject('org.freedesktop.DBus', '/org/freedesktop/DBus');
        const iface = obj.getInterface('org.freedesktop.DBus');
        return Boolean(await iface.NameHasOwner('org.kde.KWin'));
    }
    catch {
        return false;
    }
    finally {
        bus.disconnect();
    }
}
async function detectDesktop() {
    if ((0, hyprland_1.findHyprDir)())
        return 'hyprland';
    if ((0, niri_1.findNiriSocket)())
        return 'niri';
    const xdg = (process.env.XDG_CURRENT_DESKTOP ?? '').toLowerCase();
    if (xdg.includes('gnome') || await gnomeShellRunning())
        return 'gnome';
    if (xdg.includes('kde') || xdg.includes('plasma') || await kwinRunning())
        return 'plasma';
    return 'unknown';
}
async function detectSession() {
    if (hasWaylandSocket())
        return { type: 'wayland', desktop: await detectDesktop() };
    if (hasX11Socket())
        return { type: 'xorg', desktop: await detectDesktop() };
    return { type: 'unknown', desktop: 'unknown' };
}
