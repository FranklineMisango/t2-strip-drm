import type { DockApp } from '../../lib/utils/configLoader';
/**
 * Launch a desktop app from the Touch Bar process.
 *
 * The control center usually runs as root (react-drm.service / sudo), but GUI
 * apps must start inside the real user's graphical session. When SUDO_USER is
 * set we drop to that user with `runuser` and reconstruct the session env
 * (XDG_RUNTIME_DIR, the user D-Bus bus, and the Wayland/X display) so the app
 * can reach the compositor. Run directly otherwise.
 */
export declare function launch(command: string, args?: string[]): void;
/** Same as {@link launch}, shaped for the dock's config-driven app entries. */
export declare function launchApp(app: DockApp): void;
/**
 * Focus an existing window matching `desktopId` / `wmClass` if one is running,
 * otherwise launch the app. On Wayland/GNOME tries WindowMonitorPro first, then
 * falls back to `wmctrl` / `xdotool` (X11/XWayland), and only launches a new
 * instance if no existing window was found. Returns true if an existing window
 * was focused.
 */
export declare function focusOrLaunch(command: string, args: string[], wmClass?: string, desktopId?: string): boolean;
