/**
 * Resolves the active config: the user's editable `config.ts` (gitignored,
 * not tracked — survives `git pull`) if present, else the tracked
 * `config.blueprint.ts` defaults. `install.sh` seeds `config.ts` from the
 * blueprint on first install; this fallback covers running without having
 * installed yet (e.g. `npm run dev` on a fresh clone).
 *
 * A real error in the user's `config.ts` (syntax error, bad import, etc.)
 * is rethrown rather than silently falling back, so broken edits fail loudly.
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
    onLayers: "all" | "fn";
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
export declare const ACTIVE_WINDOW: {
    backend: "auto" | "hyprland" | "niri" | "gnome" | "plasma" | "xorg";
};
export declare const SCREENSHOT: {
    keys: import("react-drm").KeyId[];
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
export declare const DEFAULT_BROWSER_KEYS: import("../../config.blueprint").BrowserKeymap;
export declare const BROWSER_KEY_OVERRIDES: Record<string, Partial<import("../../config.blueprint").BrowserKeymap>>;
export declare const browserKeysFor: typeof import("../../config.blueprint").browserKeysFor;
export declare const DEFAULT_VSCODE_KEYS: import("../../config.blueprint").VsCodeKeymap;
export declare const VSCODE_KEY_OVERRIDES: Record<string, Partial<import("../../config.blueprint").VsCodeKeymap>>;
export declare const vscodeKeysFor: typeof import("../../config.blueprint").vscodeKeysFor;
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
    apps: import("../../config.blueprint").DockApp[];
    shortcut: {
        key: import("react-drm").KeyId;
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
export declare const FN_KEYS: {
    extra: import("../../config.blueprint").FnKeyExtra[];
};
export declare const CUSTOM_LAYER: {
    showButton: boolean;
    shortcut: {
        key: import("react-drm").KeyId;
        mode: "hold" | "toggle" | "double-tap";
        longMs: number;
        doubleMs: number;
    };
};
export declare const THEME: {
    readonly fontFamily: string;
    readonly theme: "obsidian" | "midnight" | "aurora" | "sunset" | "macos" | "adwaitadark" | "darkhighcontrast" | "light" | "nord" | "dracula" | "ubuntu";
};
export declare const AMBIENT_STRIP: {
    tickers: import("../../config.blueprint").TickerItemConfig[];
    finnhubApiKey: string;
    marqueePxPerSec: number;
    calendarIcsUrl: string;
    alexa: {
        enabled: boolean;
        voiceMonkeyToken: string;
        voiceMonkeyDevice: string;
        webhookUrl: string;
    };
};
export type { BrowserKeymap, VsCodeKeymap, DockApp, FnKeyExtra, TickerItemConfig } from '../../config.blueprint';
