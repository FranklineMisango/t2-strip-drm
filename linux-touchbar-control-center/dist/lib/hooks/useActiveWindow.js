"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useActiveWindow = useActiveWindow;
const react_1 = require("react");
const store_1 = require("../../lib/activeWindow/store");
/**
 * The compositor's focused window (title, class, pid). All consumers share
 * one backend connection (Hyprland socket, GNOME extension D-Bus, …) — see
 * linux-touchbar-control-center/lib/activeWindow/ for the backends and ACTIVE_WINDOW in config.ts.
 */
function useActiveWindow() {
    const [win, setWin] = (0, react_1.useState)(store_1.getActiveWindow);
    (0, react_1.useEffect)(() => (0, store_1.subscribeActiveWindow)(setWin), []);
    return win;
}
