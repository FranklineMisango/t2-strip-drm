/**
 * Installed-app discovery for the launcher.
 *
 * Scans the freedesktop `.desktop` files (the same source the system app
 * menu / application drawer is built from) in the usual priority order —
 * user-local first, system-wide last — dedupes by desktop-file id, parses
 * each entry (Name / Exec / Icon) and resolves the icon through the
 * react-drm icon theme. The scan runs once per process and is cached.
 */
export interface AppInfo {
    id: string;
    name: string;
    iconSrc: string | null;
    command: string;
    args: string[];
}
/**
 * Clean an Exec= line from a .desktop file into a command + argv.
 * Drops the .desktop field codes (%f %F %u …) and decodes %% → %, tokenizes
 * respecting quotes. Returns { command: null } when nothing executable is left.
 */
export declare function parseExec(exec: string): {
    command: string | null;
    args: string[];
};
/**
 * All installed apps, alphabetical, deduped by desktop-file id (a user-local
 * file overrides the identically-named system one). Cached after the first call.
 * Returns [] when the system has no Application .desktop entries.
 */
export declare function getInstalledApps(): AppInfo[];
export declare function parseFavoriteApps(output: string): string[];
/** Ubuntu Dock/GNOME Dash favorites in their visible order, with the complete
 * installed-app list as fallback on other desktops. */
export declare function getLauncherApps(): AppInfo[];
export interface RunningApp {
    id: string;
    name: string;
    icon: string;
}
export declare function getRunningApps(): Promise<RunningApp[]>;
/** Subscribe to the extension's RunningAppsChanged signal (fired by Shell's
 * app-state-changed). Returns an unsubscribe function; a no-op when GNOME is
 * unavailable (the caller then keeps its safety poll). */
export declare function onRunningAppsChanged(callback: () => void): Promise<() => void>;
/** Event-driven favorites watching: `gsettings monitor` emits a line on every
 * change of favorite-apps. One long-lived process while the dock is open — a
 * dock reorder in GNOME lands on the bar immediately instead of at the next
 * favorites poll tick. Returns a stop function; no-op without gsettings. */
export declare function watchFavoriteApps(onChange: () => void): () => void;
/** Ubuntu Dock semantics: pinned favorites in visible order, followed by
 * running unpinned apps in GNOME Shell's running-app order. */
export declare function getDockApps(): Promise<AppInfo[]>;
