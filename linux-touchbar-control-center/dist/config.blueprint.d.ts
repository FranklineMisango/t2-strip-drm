import type { KeyId } from 'react-drm';
import type { IconType } from 'react-icons';
/**
 * Central configuration for the example app.
 * Anything tunable lives here — add new sections as features grow.
 */
export declare const DISPLAY: {
    readonly dimSecs: 30;
    readonly offSecs: 60;
    readonly pixelShiftSecs: 300;
    readonly activeBrightness: 2;
    readonly flushFps: 30;
    readonly partialFlush: true;
};
export declare const ESC_KEY: {
    minWidth: number;
    onLayers: 'all' | 'fn';
    width: number;
    gap: number;
};
export declare const SLEEP: {
    readonly enabled: true;
    readonly cardWaitSecs: 30;
};
export declare const LAYER_TRANSITION: {
    readonly outDurationMs: 200;
    readonly inDurationMs: 350;
};
export declare const THEME: {
    readonly fontFamily: string;
    /** Active colour theme — must match a palette name in lib/themes.ts. */
    readonly theme: "obsidian" | "midnight" | "aurora" | "sunset" | "macos" | "adwaitadark" | "darkhighcontrast" | "light" | "nord" | "dracula" | "ubuntu";
};
export declare const ACTIVE_WINDOW: {
    backend: "auto" | "hyprland" | "niri" | "gnome" | "plasma" | "xorg";
};
export declare const SCREENSHOT: {
    keys: KeyId[];
    dir: string;
};
export declare const DOLPHIN: {
    maxPlaces: number;
    pollMs: number;
};
export declare const KONSOLE: {
    pollMs: number;
};
export declare const SYSTEMBAR: {
    statsPollMs: number;
};
export declare const CAVA: {
    readonly bars: 32;
    readonly framerate: 24;
};
/**
 * Each value is an array of Linux keycodes pressed simultaneously,
 * listed in the order they should be held down.
 * All available codes are in the KEY object from 'react-drm'.
 */
export type BrowserKeymap = {
    back: number[];
    forward: number[];
    reload: number[];
    home: number[];
    newTab: number[];
    closeTab: number[];
    nextTab: number[];
    prevTab: number[];
};
/** Fallback shortcuts, used for any browser without an override below. */
export declare const DEFAULT_BROWSER_KEYS: BrowserKeymap;
export declare const BROWSER_KEY_OVERRIDES: Record<string, Partial<BrowserKeymap>>;
/** Resolve the effective keymap for a window class. */
export declare function browserKeysFor(windowClass: string): BrowserKeymap;
export type VsCodeKeymap = {
    back: number[];
    forward: number[];
    prevEditor: number[];
    nextEditor: number[];
    toggleSidebar: number[];
    toggleTerminal: number[];
    run: number[];
    stop: number[];
    stepOver: number[];
    stepInto: number[];
    stepOut: number[];
    undo: number[];
    redo: number[];
    find: number[];
    replace: number[];
    commandPalette: number[];
    settings: number[];
};
/** Fallback shortcuts, used for any VS Code-family window without an override below. */
export declare const DEFAULT_VSCODE_KEYS: VsCodeKeymap;
export declare const VSCODE_KEY_OVERRIDES: Record<string, Partial<VsCodeKeymap>>;
/** Resolve the effective keymap for a VS Code-family window class. */
export declare function vscodeKeysFor(windowClass: string): VsCodeKeymap;
export type DockApp = {
    id: string;
    label: string;
    iconName?: string;
    icon: IconType;
    color: string;
    command: string;
    args?: string[];
    matchClass?: string[];
};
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
export declare const DOCK: {
    iconSize: number;
    slot: number;
    gap: number;
    lift: number;
    icons: {
        theme: string | null;
    };
    panel: {
        color: string;
        radius: number;
        padX: number;
        padY: number;
    };
    indicator: {
        color: string;
        size: number;
    };
    apps: DockApp[];
    shortcut: {
        key: KeyId;
        mode: "hold" | "toggle" | "double-tap";
        longMs: number;
        doubleMs: number;
    };
};
export declare const FN_LAYER: {
    mode: "hold" | "toggle" | "double-tap";
    longMs: number;
    doubleMs: number;
};
export interface FnKeyExtra {
    label: string;
    key: number;
}
export declare const FN_KEYS: {
    extra: FnKeyExtra[];
};
export declare const CUSTOM_LAYER: {
    showButton: boolean;
    shortcut: {
        key: KeyId;
        mode: "hold" | "toggle" | "double-tap";
        longMs: number;
        doubleMs: number;
    };
};
export interface TickerItemConfig {
    /** Display label on the strip (e.g. 'BTC', 'NVDA', 'AAPL'). */
    label: string;
    /** Market type: 'crypto' streams live from Binance WS; 'stock' polls Yahoo Finance (or Finnhub if apiKey set). */
    kind: 'crypto' | 'stock';
    /** Data source symbol (e.g. 'btcusdt' for Binance, 'NVDA' for stock). */
    symbol: string;
    /** TradingView symbol opened in your browser when tapped (e.g. 'BINANCE:BTCUSDT', 'NASDAQ:NVDA'). */
    tradingViewSymbol: string;
}
export declare const AMBIENT_STRIP: {
    /** Right-to-left scrolling market ticker strip. */
    tickers: TickerItemConfig[];
    /** Optional free Finnhub API key (finnhub.io) for real-time US stock quotes; falls back to Yahoo Finance when empty. */
    finnhubApiKey: string;
    /** Marquee scroll speed in pixels per second (0 disables auto-scroll). */
    marqueePxPerSec: number;
    /** Optional Google Calendar / iCloud secret .ics URL for next-event countdown. */
    calendarIcsUrl: string;
    /** Optional 1-tap Alexa button (Voice Monkey API v3 or Home Assistant webhook). */
    alexa: {
        /** Show the Alexa ring button on the ambient strip. */
        enabled: boolean;
        /** Voice Monkey API token (https://voicemonkey.io). Leave empty if using webhookUrl. */
        voiceMonkeyToken: string;
        /** Voice Monkey device/routine name. */
        voiceMonkeyDevice: string;
        /** Or any custom webhook URL (e.g. Home Assistant http://homeassistant.local:8123/api/webhook/...). */
        webhookUrl: string;
    };
};
