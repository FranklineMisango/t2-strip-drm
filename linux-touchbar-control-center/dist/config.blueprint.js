"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AMBIENT_STRIP = exports.CUSTOM_LAYER = exports.FN_KEYS = exports.FN_LAYER = exports.DOCK = exports.VSCODE_KEY_OVERRIDES = exports.DEFAULT_VSCODE_KEYS = exports.BROWSER_KEY_OVERRIDES = exports.DEFAULT_BROWSER_KEYS = exports.CAVA = exports.SYSTEMBAR = exports.KONSOLE = exports.DOLPHIN = exports.SCREENSHOT = exports.ACTIVE_WINDOW = exports.THEME = exports.LAYER_TRANSITION = exports.SLEEP = exports.ESC_KEY = exports.DISPLAY = void 0;
exports.browserKeysFor = browserKeysFor;
exports.vscodeKeysFor = vscodeKeysFor;
const node_child_process_1 = require("node:child_process");
const node_process_1 = __importDefault(require("node:process"));
const react_drm_1 = require("react-drm");
const fa6_1 = require("react-icons/fa6");
/**
 * Central configuration for the example app.
 * Anything tunable lives here — add new sections as features grow.
 */
// ─── Display ────────────────────────────────────────────────────────────────
exports.DISPLAY = {
    dimSecs: 30,
    offSecs: 60,
    pixelShiftSecs: 300,
    activeBrightness: 2,
    flushFps: 30,
    partialFlush: true,
};
// ─── On-screen Esc key ───────────────────────────────────────────────────────
exports.ESC_KEY = {
    // Wide Touch Bars (MacBooks without a physical Esc key) report a wider
    // panel — the standard bar is 2008 px, the wide variant 2170 px. Show an
    // on-screen Esc at the far left when the auto-detected display width is at
    // least this. Set to 0 to always show, Infinity to never.
    minWidth: 2170,
    // Where the Esc key shows on wide displays:
    //   'all' — a fixed Esc button at the far left of every layer
    //   'fn'  — Esc shows only in the Fn-key layer, sized like the F-keys
    onLayers: 'all',
    // Only used by 'all' mode (the fixed left button); 'fn' mode sizes Esc
    // like the surrounding F-keys.
    width: 110, // px reserved on the left for the Esc button
    gap: 8, // px between the Esc button and the layer area
};
// ─── Touch Bar lifecycle ─────────────────────────────────────────────────────
exports.SLEEP = {
    // In-app Touch Bar lifecycle: attach at startup, quiesce before system
    // sleep (logind delay inhibitor), re-attach + resume after. Applies to
    // every run mode — manual `npm run dev` and react-drm.service alike.
    enabled: true,
    // How long to wait for the appletbdrm card at startup and after resume
    // (covers re-enumeration, udev permission settling and config-write retries).
    cardWaitSecs: 30,
};
// ─── Layer transitions ──────────────────────────────────────────────────────
exports.LAYER_TRANSITION = {
    outDurationMs: 200, // leaving layer (fade-out / slide-out)
    inDurationMs: 350, // entering layer — slower so the new layer eases in
};
// ─── Theme ───────────────────────────────────────────────────────────────────
exports.THEME = {
    fontFamily: 'IosevkaTerm Nerd Font',
    /** Active colour theme — must match a palette name in lib/themes.ts. */
    theme: 'obsidian',
};
// ─── Active window tracking ─────────────────────────────────────────────────
exports.ACTIVE_WINDOW = {
    // 'auto' detects the session (Xorg vs Wayland, then Hyprland / niri / GNOME /
    // KDE Plasma — sudo-safe, via sockets not env vars) and picks the matching
    // backend. Set a backend name to skip detection and force one.
    backend: 'auto',
};
// ─── Screenshots ────────────────────────────────────────────────────────────
// The app usually runs under sudo — save into the real user's home, not /root.
const home = node_process_1.default.env.SUDO_USER ? `/home/${node_process_1.default.env.SUDO_USER}` : (node_process_1.default.env.HOME ?? '.');
// Use nodejs to get the path to the images folder independent from the user's language.
let picturesDir;
try {
    const cmd = node_process_1.default.env.SUDO_USER ? `sudo -u ${node_process_1.default.env.SUDO_USER} xdg-user-dir PICTURES` : 'xdg-user-dir PICTURES';
    picturesDir = (0, node_child_process_1.execSync)(cmd).toString().trim();
}
catch {
    picturesDir = `${home}/Pictures`;
}
exports.SCREENSHOT = {
    keys: ['ctrl', 'alt', 's'],
    dir: `${picturesDir}/touchbar`,
};
// ─── Dolphin panel ──────────────────────────────────────────────────────────
exports.DOLPHIN = {
    maxPlaces: 5, // quick-jump place chips shown in the panel
    pollMs: 1000, // action-state poll interval (dolphin emits no property-change signals)
};
// ─── Konsole panel ──────────────────────────────────────────────────────────
exports.KONSOLE = {
    pollMs: 1000, // tab/session sync interval (konsole emits no D-Bus signals)
};
// ─── System bar ─────────────────────────────────────────────────────────────
exports.SYSTEMBAR = {
    // CPU/mem/net/temp refresh. Each tick is a full systembar re-render+blit, so
    // this drives idle cost; 2s reads fine for a status strip.
    statsPollMs: 2000,
};
// ─── Audio visualizer (CAVA) ────────────────────────────────────────────────
exports.CAVA = {
    // Lower defaults for better overall responsiveness.
    // framerate drives active-audio CPU almost linearly (each frame = a full
    // commit+blit while bars move). 12 is a good CPU/smoothness balance; drop to
    // 10 for even less CPU, raise toward 30 for smoother bars.
    bars: 32,
    framerate: 24,
};
/** Fallback shortcuts, used for any browser without an override below. */
exports.DEFAULT_BROWSER_KEYS = {
    back: [react_drm_1.KEY.LEFTALT, react_drm_1.KEY.LEFT],
    forward: [react_drm_1.KEY.LEFTALT, react_drm_1.KEY.RIGHT],
    reload: [react_drm_1.KEY.LEFTCTRL, react_drm_1.KEY.KEY_R],
    home: [react_drm_1.KEY.LEFTALT, 102],
    newTab: [react_drm_1.KEY.LEFTCTRL, react_drm_1.KEY.KEY_T],
    closeTab: [react_drm_1.KEY.LEFTCTRL, react_drm_1.KEY.KEY_W],
    nextTab: [react_drm_1.KEY.LEFTCTRL, react_drm_1.KEY.TAB],
    prevTab: [react_drm_1.KEY.LEFTCTRL, react_drm_1.KEY.LEFTSHIFT, react_drm_1.KEY.TAB],
};
exports.BROWSER_KEY_OVERRIDES = {
// firefox:       { reload: [KEY.F5] },
// chromium:      { nextTab: [KEY.LEFTCTRL, KEY.PAGEDOWN], prevTab: [KEY.LEFTCTRL, KEY.PAGEUP] },
// 'google-chrome': {},
};
/** Resolve the effective keymap for a window class. */
function browserKeysFor(windowClass) {
    const overrides = exports.BROWSER_KEY_OVERRIDES[windowClass.toLowerCase()] ?? {};
    return { ...exports.DEFAULT_BROWSER_KEYS, ...overrides };
}
/** Fallback shortcuts, used for any VS Code-family window without an override below. */
exports.DEFAULT_VSCODE_KEYS = {
    back: [react_drm_1.KEY.LEFTALT, react_drm_1.KEY.LEFT],
    forward: [react_drm_1.KEY.LEFTALT, react_drm_1.KEY.RIGHT],
    prevEditor: [react_drm_1.KEY.LEFTCTRL, react_drm_1.KEY.PAGEUP],
    nextEditor: [react_drm_1.KEY.LEFTCTRL, react_drm_1.KEY.PAGEDOWN],
    toggleSidebar: [react_drm_1.KEY.LEFTCTRL, react_drm_1.KEY.KEY_B],
    toggleTerminal: [react_drm_1.KEY.LEFTCTRL, react_drm_1.KEY.GRAVE],
    run: [react_drm_1.KEY.F5],
    stop: [react_drm_1.KEY.LEFTSHIFT, react_drm_1.KEY.F5],
    stepOver: [react_drm_1.KEY.F10],
    stepInto: [react_drm_1.KEY.F11],
    stepOut: [react_drm_1.KEY.LEFTSHIFT, react_drm_1.KEY.F11],
    undo: [react_drm_1.KEY.LEFTCTRL, react_drm_1.KEY.KEY_Z],
    redo: [react_drm_1.KEY.LEFTCTRL, react_drm_1.KEY.LEFTSHIFT, react_drm_1.KEY.KEY_Z],
    find: [react_drm_1.KEY.LEFTCTRL, react_drm_1.KEY.KEY_F],
    replace: [react_drm_1.KEY.LEFTCTRL, react_drm_1.KEY.KEY_H],
    commandPalette: [react_drm_1.KEY.LEFTCTRL, react_drm_1.KEY.LEFTSHIFT, react_drm_1.KEY.KEY_P],
    settings: [react_drm_1.KEY.LEFTCTRL, react_drm_1.KEY.KEY_COMMA],
};
exports.VSCODE_KEY_OVERRIDES = {
// codium: {},
};
/** Resolve the effective keymap for a VS Code-family window class. */
function vscodeKeysFor(windowClass) {
    const overrides = exports.VSCODE_KEY_OVERRIDES[windowClass.toLowerCase()] ?? {};
    return { ...exports.DEFAULT_VSCODE_KEYS, ...overrides };
}
/**
 * The Plank-style dock layer. Edit `apps` to pin/unpin entries — each one is a
 * launchable command plus the window classes that count as "this app running",
 * which drives the indicator dot under the icon (matched against the focused
 * window from the active-window backend).
 *
 * Icons use the real app icon from your icon theme via `iconName` (a
 * freedesktop name like `org.kde.dolphin` or `firefox` — usually the `Icon=`
 * value in the app's .desktop file). If that name can't be found in the theme,
 * the dock falls back to the react-icons `icon` glyph.
 */
exports.DOCK = {
    iconSize: 48, // px — visible icon glyph size
    slot: 70, // px — square tap target; larger than the glyph for touch
    gap: 8, // px — physical space between touch targets
    lift: 10, // px — how far an icon rises while pressed (Plank bounce)
    icons: {
        // App icon theme resolution (used by the dock, and anything else that
        // calls appIconSource). By default the theme is auto-detected from
        // kdeglobals/GTK settings — set `theme` to force a specific one instead
        // (e.g. 'Papirus').
        theme: "WhiteSur",
    },
    panel: {
        color: '#373737', // translucent dock background
        radius: 8,
        padX: 20, // horizontal padding inside the panel
        padY: 4, // vertical padding inside the panel
    },
    indicator: {
        color: '#7dd3fc',
        size: 5, // running/focused dot diameter
    },
    apps: [
        { id: 'files', label: 'Files', iconName: 'org.kde.dolphin', icon: fa6_1.FaFolder, color: '#7dd3fc', command: 'dolphin', matchClass: ['dolphin'] },
        { id: 'terminal', label: 'Terminal', iconName: 'org.kde.konsole', icon: fa6_1.FaTerminal, color: '#cccccc', command: 'konsole', matchClass: ['konsole'] },
        { id: 'firefox', label: 'Firefox', iconName: 'firefox', icon: fa6_1.FaFirefoxBrowser, color: '#ff9d5c', command: 'firefox', matchClass: ['firefox'] },
        { id: 'code', label: 'Code', iconName: 'vscode', icon: fa6_1.FaCode, color: '#60a5fa', command: 'code', matchClass: ['code', 'vscodium'] },
        { id: 'music', label: 'Music', iconName: 'vlc', icon: fa6_1.FaMusic, color: '#c084fc', command: 'vlc', matchClass: ['vlc'] },
        { id: 'github', label: 'GitHub', iconName: 'github', icon: fa6_1.FaGithub, color: '#cccccc', command: 'xdg-open', args: ['https://github.com'] },
        { id: 'settings', label: 'Settings', iconName: 'systemsettings', icon: fa6_1.FaGear, color: '#94a3b8', command: 'systemsettings', matchClass: ['systemsettings'] },
    ],
    // Keyboard gesture that toggles the dock layer on/off — same shape as
    // FN_LAYER below:
    //   'hold'       — momentary: the dock shows only while the key is held.
    //   'toggle'     — long-press the key to show the dock, long-press again to return.
    //   'double-tap' — double-tap the key to show the dock, double-tap again to return.
    //
    // 'ralt' = Right Option/Alt on the MacBook keyboard. Swap to any KEY
    // name from react-drm (e.g. 'rmeta', 'rctrl', 'menu') if you prefer.
    shortcut: {
        key: 'ralt',
        mode: 'double-tap',
        longMs: 900, // hold/long-press duration when mode === 'toggle'
        doubleMs: 350, // max gap between taps when mode === 'double-tap'
    },
};
// ─── Fn-key layer ─────────────────────────────────────────────────────────────
exports.FN_LAYER = {
    // How the Fn key reaches the F-keys layer:
    //   'hold'       — momentary: the layer shows only while Fn is held (original).
    //   'toggle'     — long-press Fn to switch to it, long-press again to return.
    //   'double-tap' — double-tap Fn to switch to it, double-tap again to return.
    // Apple's Fn key emits short down/up pairs on some models; hold is the most
    // predictable default and matches macOS's direct Fn behavior most closely.
    mode: 'hold',
    longMs: 350, // long-press duration when mode === 'toggle'
    doubleMs: 350, // max gap between taps when mode === 'double-tap'
};
exports.FN_KEYS = {
    // Extra keys shown after F1–12 in the Fn-key layer. Add/remove/reorder here;
    // each fires keys.pressKey(key) — see linux-touchbar-control-center/layers/fnKeys.tsx.
    extra: [
        { label: 'prt', key: react_drm_1.KEY.PRINT },
        { label: 'del', key: react_drm_1.KEY.DELETE },
    ],
};
// ─── Custom Layer ────────────────────────────────────────────────────────────
exports.CUSTOM_LAYER = {
    // Show a Custom Layer button in the control center's right panel.
    showButton: false,
    // Keyboard gesture that toggles the custom-layer overlay — same shape as
    // FN_LAYER / DOCK.shortcut:
    //   'hold'       — momentary: the layer shows only while the key is held.
    //   'toggle'     — long-press to show, long-press again to return.
    //   'double-tap' — double-tap to show, double-tap again to return.
    shortcut: {
        key: 'rmeta',
        mode: 'double-tap',
        longMs: 500,
        doubleMs: 350,
    },
};
exports.AMBIENT_STRIP = {
    /** Right-to-left scrolling market ticker strip. */
    tickers: [
        { label: 'BTC', kind: 'crypto', symbol: 'btcusdt', tradingViewSymbol: 'BINANCE:BTCUSDT' },
        { label: 'ETH', kind: 'crypto', symbol: 'ethusdt', tradingViewSymbol: 'BINANCE:ETHUSDT' },
        { label: 'SOL', kind: 'crypto', symbol: 'solusdt', tradingViewSymbol: 'BINANCE:SOLUSDT' },
        { label: 'NVDA', kind: 'stock', symbol: 'NVDA', tradingViewSymbol: 'NASDAQ:NVDA' },
        { label: 'AAPL', kind: 'stock', symbol: 'AAPL', tradingViewSymbol: 'NASDAQ:AAPL' },
        { label: 'TSLA', kind: 'stock', symbol: 'TSLA', tradingViewSymbol: 'NASDAQ:TSLA' },
        { label: 'SPY', kind: 'stock', symbol: 'SPY', tradingViewSymbol: 'AMEX:SPY' },
    ],
    /** Optional free Finnhub API key (finnhub.io) for real-time US stock quotes; falls back to Yahoo Finance when empty. */
    finnhubApiKey: '',
    /** Marquee scroll speed in pixels per second (0 disables auto-scroll). */
    marqueePxPerSec: 115,
    /** Optional Google Calendar / iCloud secret .ics URL for next-event countdown. */
    calendarIcsUrl: '',
    /** Optional 1-tap Alexa button (Voice Monkey API v3 or Home Assistant webhook). */
    alexa: {
        /** Show the Alexa ring button on the ambient strip. */
        enabled: true,
        /** Voice Monkey API token (https://voicemonkey.io). Leave empty if using webhookUrl. */
        voiceMonkeyToken: '',
        /** Voice Monkey device/routine name. */
        voiceMonkeyDevice: '',
        /** Or any custom webhook URL (e.g. Home Assistant http://homeassistant.local:8123/api/webhook/...). */
        webhookUrl: '',
    },
};
