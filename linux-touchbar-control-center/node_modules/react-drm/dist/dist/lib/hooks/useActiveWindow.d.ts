import type { ActiveWindow } from '../../lib/activeWindow/types';
export type { ActiveWindow };
/**
 * The compositor's focused window (title, class, pid). All consumers share
 * one backend connection (Hyprland socket, GNOME extension D-Bus, …) — see
 * linux-touchbar-control-center/lib/activeWindow/ for the backends and ACTIVE_WINDOW in config.ts.
 */
export declare function useActiveWindow(): ActiveWindow;
