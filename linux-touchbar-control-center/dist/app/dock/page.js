"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.layerConfig = void 0;
exports.default = DockLayer;
const react_1 = __importStar(require("react"));
const react_drm_1 = require("react-drm");
const BackButton_1 = require("../../components/BackButton");
const useActiveWindow_1 = require("../../lib/hooks/useActiveWindow");
const launch_1 = require("../../lib/services/launch");
const apps_1 = require("../../lib/services/apps");
const configLoader_1 = require("../../lib/utils/configLoader");
/** Map an AppInfo (from getDockApps/getInstalledApps) into a DockEntry. */
function toDockEntry(app) {
    return {
        id: app.id,
        name: app.name,
        iconSrc: app.iconSrc,
        command: app.command,
        args: app.args,
        // Derive WM class from the desktop id (e.g. `firefox.desktop` → `firefox`).
        matchClass: app.id.replace(/\.desktop$/, ''),
    };
}
/** Does the focused window class belong to this dock app? Drives the dot. */
function isEntryRunning(entry, runningIds, activeClass) {
    if (runningIds.includes(entry.id))
        return true;
    // Fallback: match the desktop id (stripped of .desktop) against the WM class
    const base = entry.id.replace(/\.desktop$/, '').toLowerCase();
    const cls = activeClass.toLowerCase();
    if (base && cls.includes(base))
        return true;
    return false;
}
// Low friction → the value overshoots and rings, so the icon bounces up and
// down a couple of times (macOS/Plank launch bounce) instead of a flat lift.
const BOUNCE = { tension: 600, friction: 8 };
// Continuous breathing pulse for running/focused apps — bounces between
// `initial` and `animate` forever via repeat/repeatType, all icons using the
// same duration so they breathe in sync (matches the previous shared-value
// version's look without sharing a value).
const PULSE = { duration: 1100, repeat: Infinity, repeatType: 'reverse' };
/** One dock slot. Every effect here is its own motion.Box `animate` target
 *  keyed off `pressed`/`running` — no shared spring, no .to() derivation. */
function DockIcon({ entry, running, slot, iconSize, lift, indicator, indicatorBottom }) {
    const [pressed, setPressed] = (0, react_1.useState)(false);
    const glowSize = pressed ? slot : Math.round(0.55 * slot);
    const pillW = pressed ? indicator.size + 12 : indicator.size;
    const pillColor = pressed ? 'rgba(125, 211, 252, 0.9)' : 'rgba(125, 211, 252, 0)';
    return (react_1.default.createElement(react_drm_1.Box, { style: { width: slot, alignItems: 'center', justifyContent: 'center' } },
        react_1.default.createElement(react_drm_1.motion.Button, { width: slot, height: slot, style: { flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 14, overflow: 'hidden' }, onActiveChange: setPressed, onClick: () => (0, launch_1.focusOrLaunch)(entry.command, entry.args, entry.matchClass, entry.id) },
            running && (react_1.default.createElement(react_drm_1.motion.Box, { style: { position: 'absolute' }, initial: { height: Math.round(0.7 * slot), top: Math.round((slot - 0.7 * slot) / 2), borderRadius: Math.round(0.7 * slot / 2) }, animate: { height: Math.round(0.95 * slot), top: Math.round((slot - 0.95 * slot) / 2), borderRadius: Math.round(0.95 * slot / 2) }, transition: PULSE })),
            react_1.default.createElement(react_drm_1.motion.Box, { style: { position: 'absolute' }, animate: { height: glowSize, top: Math.round((slot - glowSize) / 2), borderRadius: Math.round(glowSize / 2) }, transition: BOUNCE }),
            react_1.default.createElement(react_drm_1.motion.Box, { style: { position: 'relative', width: iconSize, height: iconSize, alignItems: 'center', justifyContent: 'center' }, animate: { top: pressed ? -lift : 0 }, transition: BOUNCE }, entry.iconSrc
                ? react_1.default.createElement(react_drm_1.Svg, { src: entry.iconSrc, width: iconSize, height: iconSize, style: { width: iconSize, height: iconSize } })
                : (react_1.default.createElement(react_drm_1.Box, { style: {
                        width: iconSize,
                        height: iconSize,
                        borderRadius: Math.round(iconSize / 2),
                        backgroundColor: '#334155',
                        alignItems: 'center',
                        justifyContent: 'center',
                    } },
                    react_1.default.createElement(react_drm_1.Text, { style: { color: '#e2e8f0', fontSize: Math.round(iconSize * 0.5), fontFamily: 'IosevkaTerm Nerd Font' } }, (entry.name || entry.id).trim().charAt(0).toUpperCase())))),
            running ? (react_1.default.createElement(react_drm_1.motion.Box, { style: { position: 'absolute', bottom: indicatorBottom, borderRadius: indicator.size / 2 }, initial: { width: pillW, height: indicator.size, left: Math.round((slot - pillW) / 2), color: 'rgba(125, 211, 252, 0.55)' }, animate: { width: pillW, height: indicator.size, left: Math.round((slot - pillW) / 2), color: 'rgba(125, 211, 252, 1)' }, transition: PULSE })) : (react_1.default.createElement(react_drm_1.motion.Box, { style: { position: 'absolute', bottom: indicatorBottom, height: indicator.size, borderRadius: indicator.size / 2 }, animate: { width: pillW, left: Math.round((slot - pillW) / 2), color: pillColor }, transition: BOUNCE })))));
}
exports.layerConfig = {
    leaving: { outAnim: 'slide-down' },
    entering: { inAnim: 'slide-up' },
};
/**
 * Plank-style app dock: a translucent rounded panel of icons centered on the
 * bar. The app list is sourced live from your Ubuntu Dock favorites
 * (gsettings org.gnome.shell favorite-apps) via getDockApps(), plus any
 * currently-running unpinned apps. Tapping launches the app; the pressed icon
 * lifts with a spring and a dot marks the app matching the focused window.
 * Reordering your Ubuntu Dock is reflected immediately via gsettings monitor.
 */
function DockLayer({ width, height }) {
    const { class: activeClass } = (0, useActiveWindow_1.useActiveWindow)();
    const { gap, panel, indicator, iconSize, lift, slot } = configLoader_1.DOCK;
    // --- Dock apps (live from Ubuntu Dock favorites) ------------------------
    const [entries, setEntries] = (0, react_1.useState)([]);
    (0, react_1.useEffect)(() => {
        let alive = true;
        const load = async () => {
            try {
                const apps = await (0, apps_1.getDockApps)();
                if (alive)
                    setEntries(apps.map(toDockEntry));
            }
            catch { /* keep current state */ }
        };
        void load();
        // Poll fallback (30s) in case gsettings monitor is unavailable.
        const timer = setInterval(load, 30000);
        // Event-driven: re-render immediately when the Ubuntu Dock changes.
        let unsub = null;
        try {
            unsub = (0, apps_1.watchFavoriteApps)(() => { if (alive)
                void load(); });
        }
        catch { }
        return () => { alive = false; clearInterval(timer); unsub?.(); };
    }, []);
    // Track running apps via GNOME Shell's WindowMonitorPro for the dot indicator
    const [runningApps, setRunningApps] = (0, react_1.useState)([]);
    (0, react_1.useEffect)(() => {
        let alive = true;
        const refresh = async () => {
            try {
                const next = await (0, apps_1.getRunningApps)();
                if (alive)
                    setRunningApps(next);
            }
            catch { /* keep current state */ }
        };
        void refresh();
        const timer = setInterval(refresh, 30000);
        let unsub = null;
        void (0, apps_1.onRunningAppsChanged)(() => { if (alive)
            void refresh(); })
            .then(fn => { if (alive)
            unsub = fn;
        else
            fn(); });
        return () => { alive = false; clearInterval(timer); unsub?.(); };
    }, []);
    const runningIds = runningApps.map(r => r.id);
    const isAppRunning = (entry) => isEntryRunning(entry, runningIds, activeClass);
    // The button's own box is `slot` tall (bigger than `height` on purpose —
    // a roomier touch target than the physical display), floating centered
    // over the display and so overhanging both edges by (slot-height)/2. The
    // panel's clip band sits `padY` in from the display's true edges. To keep
    // the indicator's distance from the button's bottom edge landing exactly
    // `padY` above the *panel's* visible bottom edge (not the button's own,
    // which is off past the display), that overhang has to be added back in.
    const indicatorBottom = (slot - height) / 2 + panel.padY;
    return (react_1.default.createElement(react_drm_1.Box, { style: { width, height, justifyContent: 'center', alignItems: 'center' } },
        react_1.default.createElement(react_drm_1.Box, { style: { position: 'absolute', left: 6, top: 0, height, alignItems: 'center' } },
            react_1.default.createElement(BackButton_1.BackButton, { to: "splitted", animation: "slide-down", size: iconSize })),
        react_1.default.createElement(react_drm_1.Box, { style: {
                height,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap,
                paddingHorizontal: panel.padX,
                paddingVertical: panel.padY,
                backgroundColor: panel.color,
                borderRadius: panel.radius,
                overflow: 'hidden',
            } }, entries.length === 0 ? (react_1.default.createElement(react_drm_1.Box, { style: { alignItems: 'center', justifyContent: 'center' } },
            react_1.default.createElement(react_drm_1.Text, { style: { color: '#888', fontFamily: 'IosevkaTerm Nerd Font' } }, "No dock apps found. Open your Ubuntu Dock and add some favorites."))) : (entries.map((entry, i) => (react_1.default.createElement(DockIcon, { key: entry.id, entry: entry, running: isAppRunning(entry), slot: slot, iconSize: iconSize, lift: lift, indicator: indicator, indicatorBottom: indicatorBottom })))))));
}
