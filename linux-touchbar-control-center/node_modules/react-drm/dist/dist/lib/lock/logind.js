"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createLogindAdapter = createLogindAdapter;
const dbus_next_1 = __importDefault(require("dbus-next"));
// systemd-logind transport over D-Bus (dbus-next). Owns the system-bus
// connection and the org.freedesktop.login1 session proxies, and nothing else:
// it just exposes raw session properties, session list, and session
// life-cycle / PropertiesChanged events. The selection logic lives in the
// watcher.
const LOGIN1_SERVICE = 'org.freedesktop.login1';
const LOGIN1_MANAGER_PATH = '/org/freedesktop/login1';
const LOGIN1_MANAGER_IFACE = 'org.freedesktop.login1.Manager';
const LOGIN1_SESSION_IFACE = 'org.freedesktop.login1.Session';
const DBUS_PROPERTIES_IFACE = 'org.freedesktop.DBus.Properties';
class LogindSessionHandleImpl {
    id;
    path;
    props;
    constructor(obj, id, path) {
        this.id = id;
        this.path = path;
        this.props = obj.getInterface(DBUS_PROPERTIES_IFACE);
    }
    async read() {
        const getProp = (name) => this.props.Get(LOGIN1_SESSION_IFACE, name)
            .then(v => v?.value)
            .catch(() => undefined);
        const [active, remote, klass, type, lockedHint] = await Promise.all([
            getProp('Active'), getProp('Remote'), getProp('Class'), getProp('Type'), getProp('LockedHint'),
        ]);
        return {
            id: this.id,
            active: active === true,
            remote: remote === true,
            klass: String(klass ?? ''),
            type: String(type ?? ''),
            lockedHint: lockedHint === true,
        };
    }
    onPropertiesChanged(cb) {
        const handler = (_iface, changed, _invalidated) => {
            const changes = {};
            if (changed && typeof changed === 'object') {
                if (changed.Active)
                    changes.active = changed.Active.value === true;
                if (changed.LockedHint)
                    changes.lockedHint = changed.LockedHint.value === true;
            }
            cb(changes);
        };
        this.props.on('PropertiesChanged', handler);
        return () => { this.props.off('PropertiesChanged', handler); };
    }
    close() {
        this.props.removeAllListeners('PropertiesChanged');
    }
}
function createLogindAdapter(bus) {
    const system = bus ?? dbus_next_1.default.systemBus();
    const handles = new Map();
    const addedHandlers = new Set();
    const removedHandlers = new Set();
    let manager = null;
    let initPromise = null;
    async function ensureHandle(id, path) {
        let handle = handles.get(id);
        if (!handle) {
            const obj = await system.getProxyObject(LOGIN1_SERVICE, path);
            handle = new LogindSessionHandleImpl(obj, id, path);
            handles.set(id, handle);
        }
        return handle;
    }
    async function init() {
        if (initPromise)
            return initPromise;
        initPromise = (async () => {
            const obj = await system.getProxyObject(LOGIN1_SERVICE, LOGIN1_MANAGER_PATH);
            manager = obj.getInterface(LOGIN1_MANAGER_IFACE);
            manager.on('SessionNew', (id, path) => {
                ensureHandle(id, path).then(handle => {
                    for (const cb of addedHandlers) {
                        try {
                            cb(handle);
                        }
                        catch { /* subscriber error */ }
                    }
                }).catch(() => { });
            });
            manager.on('SessionRemoved', (id) => {
                const handle = handles.get(id);
                if (handle) {
                    handles.delete(id);
                    handle.close();
                }
                for (const cb of removedHandlers) {
                    try {
                        cb(id);
                    }
                    catch { /* subscriber error */ }
                }
            });
        })();
        return initPromise;
    }
    return {
        async listSessions() {
            await init();
            if (!manager)
                throw new Error('logind manager unavailable');
            const raw = (await manager.ListSessions());
            for (const [id, , , , path] of raw)
                await ensureHandle(id, path);
            return [...handles.values()];
        },
        onSessionAdded(cb) {
            addedHandlers.add(cb);
            void init().catch(() => { });
            return () => { addedHandlers.delete(cb); };
        },
        onSessionRemoved(cb) {
            removedHandlers.add(cb);
            void init().catch(() => { });
            return () => { removedHandlers.delete(cb); };
        },
        close() {
            initPromise = null;
            addedHandlers.clear();
            removedHandlers.clear();
            manager = null;
            for (const handle of handles.values())
                handle.close();
            handles.clear();
            system.disconnect();
        },
    };
}
