"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useUnlockStatus = useUnlockStatus;
const react_1 = require("react");
const useTouchIdStatus_1 = require("./useTouchIdStatus");
const INITIAL = {
    isActive: false,
    status: undefined,
    tries: 0,
    message: undefined,
};
/** Deterministic transition from the raw prompt state — derived here, once,
 *  so every consumer converges on the same status and `retry` increments
 *  `tries` exactly once no matter how many components are listening. */
function reduce(prev, s) {
    switch (s) {
        case 'idle':
            return { ...prev, status: undefined, isActive: false };
        case 'waiting':
            return {
                ...prev,
                isActive: true,
                status: undefined,
                message: prev.status === 'loading' ? 'Touch ID is stuck. Please try again.' : undefined,
            };
        case 'scanning':
            return { ...prev, status: 'loading', isActive: true };
        case 'matched':
            return { ...prev, status: 'success', isActive: false };
        case 'retry':
            return { ...prev, isActive: true, status: 'fail', tries: prev.tries + 1 };
        case 'failed':
            return { ...prev, status: 'fail', isActive: false };
    }
}
class UnlockStatusStore {
    state = INITIAL;
    listeners = new Set();
    unsubTouch = null;
    get() {
        return { ...this.state };
    }
    patch(patch) {
        this.commit({ ...this.state, ...patch });
    }
    subscribe(listener) {
        this.listeners.add(listener);
        if (!this.unsubTouch)
            this.unsubTouch = useTouchIdStatus_1.touchIdStore.subscribe(s => this.commit(reduce(this.state, s)));
        listener();
        return () => {
            this.listeners.delete(listener);
            if (this.listeners.size === 0 && this.unsubTouch) {
                this.unsubTouch();
                this.unsubTouch = null;
                this.state = INITIAL;
            }
        };
    }
    commit(next) {
        if (next.isActive === this.state.isActive &&
            next.status === this.state.status &&
            next.tries === this.state.tries &&
            next.message === this.state.message)
            return;
        this.state = next;
        for (const l of this.listeners) {
            try {
                l();
            }
            catch { /* listener error */ }
        }
    }
}
/** Shared instance for every consumer (TouchIdGate + lock page). */
const unlockStatusStore = new UnlockStatusStore();
/** The one state machine for Touch ID — turns the raw D-Bus prompt state into
 *  the shared UI status/tries/message set. Consumed by TouchIdGate and the
 *  lock page so their feedback always matches. */
function useUnlockStatus() {
    const [state, setState] = (0, react_1.useState)(() => unlockStatusStore.get());
    (0, react_1.useEffect)(() => unlockStatusStore.subscribe(() => setState(unlockStatusStore.get())), []);
    return {
        ...state,
        setStatus: (patch) => unlockStatusStore.patch(patch),
    };
}
