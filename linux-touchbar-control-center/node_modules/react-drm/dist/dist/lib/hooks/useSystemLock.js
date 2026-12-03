"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useSystemLock = useSystemLock;
const react_1 = require("react");
const store_1 = require("../../lib/lock/store");
/**
 * Lock state of the current active graphical Linux session, read from
 * systemd-logind's LockedHint over D-Bus. All consumers share one logind
 * connection (see lib/lock/).
 */
function useSystemLock() {
    const [state, setState] = (0, react_1.useState)(store_1.getSystemLock);
    (0, react_1.useEffect)(() => (0, store_1.subscribeSystemLock)(s => setState(s)), []);
    // Event helpers forward to the shared store; the caller owns the unsubscribe.
    const onLock = (0, react_1.useCallback)((cb) => (0, store_1.onSystemLock)(cb), []);
    const onUnlock = (0, react_1.useCallback)((cb) => (0, store_1.onSystemUnlock)(cb), []);
    const onChange = (0, react_1.useCallback)((cb) => (0, store_1.onSystemLockChange)(cb), []);
    return { isLocked: state.isLocked, sessionId: state.sessionId, onLock, onUnlock, onChange };
}
