"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.systemLockStore = exports.SystemLockStore = void 0;
exports.getSystemLock = getSystemLock;
exports.subscribeSystemLock = subscribeSystemLock;
exports.onSystemLockChange = onSystemLockChange;
exports.onSystemLock = onSystemLock;
exports.onSystemUnlock = onSystemUnlock;
const react_drm_1 = require("react-drm");
const watcher_1 = require("./watcher");
const logind_1 = require("./logind");
const log = (0, react_drm_1.createLogger)('systemLock');
// One shared logind watcher for every consumer, refcounted so the D-Bus
// connection is only open while someone is subscribed.
class SystemLockStore {
    makeAdapter;
    listeners = new Set();
    watcher = null;
    adapter = null;
    starting = false;
    current = { isLocked: null, sessionId: null };
    constructor(makeAdapter = logind_1.createLogindAdapter) {
        this.makeAdapter = makeAdapter;
    }
    getState() {
        return { ...this.current };
    }
    /** Subscribe to state changes; returns an unsubscribe function. */
    subscribe(listener) {
        this.listeners.add(listener);
        this.ensureStarted();
        listener({ ...this.current }, 'change'); // immediate snapshot, like subscribeActiveWindow
        return () => {
            this.listeners.delete(listener);
            if (this.listeners.size === 0)
                this.stopWatcher();
        };
    }
    /** Subscribe to the lock transition (LockedHint false → true). */
    onLock(cb) {
        return this.subscribe((_state, kind) => { if (kind === 'lock')
            cb(); });
    }
    /** Subscribe to the unlock transition (LockedHint true → false). */
    onUnlock(cb) {
        return this.subscribe((_state, kind) => { if (kind === 'unlock')
            cb(); });
    }
    /** Subscribe to every state change. */
    onChange(cb) {
        return this.subscribe(state => cb(state));
    }
    broadcast(state, kind) {
        this.current = state;
        for (const listener of this.listeners) {
            try {
                listener(state, kind);
            }
            catch { /* a subscriber must not kill the watcher */ }
        }
    }
    ensureStarted() {
        if (this.watcher || this.starting)
            return;
        this.starting = true;
        const adapter = this.makeAdapter();
        const watcher = new watcher_1.SystemLockWatcher(adapter, (state, kind) => this.broadcast(state, kind));
        this.watcher = watcher;
        this.adapter = adapter;
        watcher.start()
            .then(() => {
            if (this.watcher === watcher && this.listeners.size === 0)
                this.stopWatcher(); // left mid-start
        })
            .catch(err => {
            log.warn('logind lock watch unavailable:', err instanceof Error ? err.message : err);
            if (this.watcher === watcher)
                this.stopWatcher();
        })
            .finally(() => { this.starting = false; });
    }
    stopWatcher() {
        const watcher = this.watcher;
        const adapter = this.adapter;
        this.watcher = null;
        this.adapter = null;
        this.current = { isLocked: null, sessionId: null };
        void watcher?.dispose();
        adapter?.close();
    }
}
exports.SystemLockStore = SystemLockStore;
/** Shared instance for the whole app (refcounted, closes the bus when idle). */
exports.systemLockStore = new SystemLockStore();
function getSystemLock() {
    return exports.systemLockStore.getState();
}
function subscribeSystemLock(listener) {
    return exports.systemLockStore.subscribe(listener);
}
/** Subscribe to every state change; returns an unsubscribe function. */
function onSystemLockChange(cb) {
    return exports.systemLockStore.onChange(cb);
}
/** Subscribe to the lock transition (LockedHint false → true). */
function onSystemLock(cb) {
    return exports.systemLockStore.onLock(cb);
}
/** Subscribe to the unlock transition (LockedHint true → false). */
function onSystemUnlock(cb) {
    return exports.systemLockStore.onUnlock(cb);
}
