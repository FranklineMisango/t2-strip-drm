"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useSystemLockNavigation = useSystemLockNavigation;
const react_1 = require("react");
const router_registry_1 = require("../../lib/routes/router-registry");
const store_1 = require("../../lib/lock/store");
const navigation_1 = require("../../lib/lock/navigation");
/**
 * Drives lock → layer navigation from the system lock state.
 *
 * Lives in a hook but is meant to be called from a component that stays
 * mounted while children switch (the root layout): the layout survives
 * navigation, so this real subscription outlives any single layer — a page or
 * layer-scoped hook would unmount the moment it navigates away and miss lock
 * events. go() waits for the registration of any level's host, so calling it
 * on the very first render is safe.
 */
function useSystemLockNavigation() {
    const [lockState, setLockState] = (0, react_1.useState)(() => (0, store_1.getSystemLock)());
    (0, react_1.useEffect)(() => {
        let previous = null;
        let prevIsLocked = null;
        let unlockTimer = null;
        const handleLockState = (state) => {
            setLockState(state);
            const isLocked = state.isLocked;
            if (isLocked === prevIsLocked)
                return;
            const prev = prevIsLocked;
            prevIsLocked = isLocked;
            if (isLocked === null)
                return; // no active session — stay put
            if (isLocked) {
                const current = (0, navigation_1.currentRoute)();
                if (current && current !== navigation_1.LOCK_LAYER)
                    previous = current;
                (0, router_registry_1.go)(navigation_1.LOCK_LAYER, 'fade');
            }
            else if (prev === null) {
                // Boot, unlocked — the initial destination.
                (0, router_registry_1.go)(process.env.INITIAL_ROUTE || 'splitted');
            }
            else if (prev === true) {
                // Genuine unlock — restore the pre-lock layer after a short hold.
                const back = previous && previous !== navigation_1.LOCK_LAYER ? previous : navigation_1.HOME_LAYER;
                previous = null;
                if (unlockTimer)
                    clearTimeout(unlockTimer);
                unlockTimer = setTimeout(() => (0, router_registry_1.go)(back, 'fade'), 0);
            }
        };
        const unsub = (0, store_1.subscribeSystemLock)(handleLockState);
        return () => {
            unsub();
            if (unlockTimer)
                clearTimeout(unlockTimer);
        };
    }, []);
    return { isLocked: lockState.isLocked };
}
