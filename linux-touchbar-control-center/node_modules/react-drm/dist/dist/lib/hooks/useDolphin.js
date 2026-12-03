"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.useDolphin = useDolphin;
const fs_1 = __importDefault(require("fs"));
const react_1 = require("react");
const dbus_next_1 = __importDefault(require("dbus-next"));
const configLoader_1 = require("../../lib/utils/configLoader");
const useActiveWindow_1 = require("./useActiveWindow");
// Dolphin exposes every menu action as a QAction D-Bus object at
// <window>/actions/<name> — trigger() invokes it, properties carry state.
// All calls use low-level Messages: the MainWindow interface has overloaded
// methods (openDirectories) that break dbus-next's proxy introspection.
//
// Each dolphin window is usually its own process (org.kde.dolphin-<pid>),
// and a process can also host several windows (/dolphin/Dolphin_<n>). The
// hook tracks every instance and targets the focused one: the compositor's
// active-window pid names the service directly, and isActiveWindow() picks
// the window when a process hosts more than one.
const WATCHED = {
    canBack: { action: 'go_back', prop: 'enabled' },
    canForward: { action: 'go_forward', prop: 'enabled' },
    hidden: { action: 'show_hidden_files', prop: 'checked' },
    split: { action: 'split_view', prop: 'checked' },
    preview: { action: 'show_preview', prop: 'checked' },
};
const IDLE = { canBack: false, canForward: false, hidden: false, split: false, preview: false };
/** Quick-jump chips come from KDE's own Places sidebar bookmarks. */
function loadPlaces() {
    try {
        const xml = fs_1.default.readFileSync(`${process.env.HOME}/.local/share/user-places.xbel`, 'utf8');
        const places = [];
        const re = /<bookmark[^>]*href="file:\/\/([^"]*)"[^>]*>([\s\S]*?)<\/bookmark>/g;
        for (let m; (m = re.exec(xml)) && places.length < configLoader_1.DOLPHIN.maxPlaces;) {
            if (/IsHidden>true</.test(m[2]))
                continue;
            const title = m[2].match(/<title>([^<]*)<\/title>/)?.[1];
            if (title)
                places.push({ title, path: decodeURIComponent(m[1]) });
        }
        return places;
    }
    catch {
        return [];
    }
}
function useDolphin() {
    const [connected, setConnected] = (0, react_1.useState)(false);
    const [state, setState] = (0, react_1.useState)(IDLE);
    const [places] = (0, react_1.useState)(loadPlaces);
    const { pid: activePid } = (0, useActiveWindow_1.useActiveWindow)();
    const busRef = (0, react_1.useRef)(null);
    const svcsRef = (0, react_1.useRef)(new Set());
    const targetRef = (0, react_1.useRef)(null);
    const pidRef = (0, react_1.useRef)(0);
    pidRef.current = activePid;
    const call = (0, react_1.useCallback)(async (svc, path, iface, member, signature = '', body = []) => {
        const bus = busRef.current;
        if (!bus)
            return null;
        return bus.call(new dbus_next_1.default.Message({ destination: svc, path, interface: iface, member, signature, body }));
    }, []);
    /** Point targetRef at the focused dolphin window. */
    const resolveTarget = (0, react_1.useCallback)(async () => {
        const bus = busRef.current;
        const svcs = svcsRef.current;
        if (svcs.size === 0) {
            targetRef.current = null;
            return;
        }
        // The focused window's pid (from the compositor) names its service
        // directly; other live services are fallbacks for focus transitions.
        const byPid = `org.kde.dolphin-${pidRef.current}`;
        const ordered = svcs.has(byPid) ? [byPid, ...[...svcs].filter(s => s !== byPid)] : [...svcs];
        for (const svc of ordered) {
            try {
                const root = await bus.getProxyObject(svc, '/dolphin');
                const wins = root.nodes.filter(n => /\/Dolphin_\d+$/.test(n));
                if (wins.length === 0)
                    continue;
                let win = wins[0];
                if (wins.length > 1) {
                    // Process hosts several windows — ask which one has focus.
                    for (const w of wins) {
                        const reply = await call(svc, w, 'org.kde.dolphin.MainWindow', 'isActiveWindow').catch(() => null);
                        if (reply?.body[0]) {
                            win = w;
                            break;
                        }
                    }
                }
                targetRef.current = { svc, win };
                return;
            }
            catch {
                continue;
            } // service died mid-scan
        }
        targetRef.current = null;
    }, [call]);
    (0, react_1.useEffect)(() => {
        let alive = true;
        const bus = dbus_next_1.default.sessionBus();
        busRef.current = bus;
        const syncConnected = () => setConnected(svcsRef.current.size > 0);
        async function init() {
            const obj = await bus.getProxyObject('org.freedesktop.DBus', '/org/freedesktop/DBus');
            const iface = obj.getInterface('org.freedesktop.DBus');
            iface.on('NameOwnerChanged', (name, _old, newOwner) => {
                if (!alive || !name.startsWith('org.kde.dolphin-'))
                    return;
                if (newOwner) {
                    svcsRef.current.add(name);
                }
                else {
                    svcsRef.current.delete(name);
                    if (targetRef.current?.svc === name)
                        targetRef.current = null;
                    if (svcsRef.current.size === 0)
                        setState(IDLE);
                }
                syncConnected();
            });
            const names = await iface.ListNames();
            if (!alive)
                return;
            names.filter(n => n.startsWith('org.kde.dolphin-')).forEach(n => svcsRef.current.add(n));
            syncConnected();
        }
        init().catch(() => { });
        // Dolphin's QAction adaptor declares emits-change but never sends
        // PropertiesChanged, so live button state has to be polled.
        const timer = setInterval(async () => {
            if (!alive || svcsRef.current.size === 0)
                return;
            try {
                await resolveTarget();
                const target = targetRef.current;
                if (!target)
                    return;
                const entries = await Promise.all(Object.keys(WATCHED).map(async (key) => {
                    const { action, prop } = WATCHED[key];
                    const reply = await call(target.svc, `${target.win}/actions/${action}`, 'org.freedesktop.DBus.Properties', 'Get', 'ss', ['org.qtproject.Qt.QAction', prop]);
                    return [key, Boolean(reply?.body[0]?.value)];
                }));
                if (!alive)
                    return;
                setState(prev => {
                    const next = Object.fromEntries(entries);
                    return Object.keys(next).some(k => next[k] !== prev[k]) ? next : prev;
                });
            }
            catch { /* window mid-close — NameOwnerChanged will clean up */ }
        }, configLoader_1.DOLPHIN.pollMs);
        return () => {
            alive = false;
            clearInterval(timer);
            bus.disconnect();
        };
    }, [resolveTarget, call]);
    /** Trigger any dolphin action by name on the focused window (no-op on disabled actions). */
    const trigger = (0, react_1.useCallback)((action) => {
        const t = targetRef.current;
        if (t)
            call(t.svc, `${t.win}/actions/${action}`, 'org.qtproject.Qt.QAction', 'trigger').catch(() => { });
    }, [call]);
    /** Open a directory in a new tab — Dolphin's D-Bus offers no way to navigate the current view. */
    const openDir = (0, react_1.useCallback)((path) => {
        const t = targetRef.current;
        if (t)
            call(t.svc, t.win, 'org.kde.dolphin.MainWindow', 'openDirectories', 'asb', [[`file://${path}`], false]).catch(() => { });
    }, [call]);
    return { connected, state, places, trigger, openDir };
}
