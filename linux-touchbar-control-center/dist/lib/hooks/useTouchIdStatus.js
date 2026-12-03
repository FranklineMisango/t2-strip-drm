"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.touchIdStore = void 0;
exports.useTouchIdPrompt = useTouchIdPrompt;
const react_1 = require("react");
const dbus_next_1 = __importDefault(require("dbus-next"));
const NAME = 'org.kait2en.TouchId';
const PATH = '/org/kait2en/TouchId';
const IFACE = 'org.kait2en.TouchId';
// The bridge emits a bare signal without an object server, so introspection
// would find nothing. Hand the proxy the interface XML directly, the same way
// useMediaPlayers copes with players that answer Introspect() with an empty
// node.
const INTROSPECTION = `<node>
  <interface name="org.kait2en.TouchId">
    <signal name="Changed">
      <arg name="state" type="s"/>
    </signal>
  </interface>
</node>`;
const KNOWN = ['idle', 'waiting', 'scanning', 'matched', 'retry', 'failed'];
function normalize(raw) {
    return KNOWN.includes(raw) ? raw : 'idle';
}
// One shared D-Bus subscription for every consumer, refcounted so the bus
// connection is only open while someone is subscribed — mirrors the
// SystemLockStore pattern so the lock page and the root-layout gate can never
// drift (each consuming its own bus/subscription would otherwise double-count
// retry tries in whichever store derived from them).
class TouchIdStore {
    listeners = new Set();
    current = 'idle';
    bus = null;
    iface = null;
    starting = false;
    get() {
        return this.current;
    }
    subscribe(listener) {
        this.listeners.add(listener);
        listener(this.current);
        this.ensureStarted();
        return () => {
            this.listeners.delete(listener);
            if (this.listeners.size === 0)
                this.stop();
        };
    }
    emit(state) {
        this.current = state;
        for (const l of this.listeners) {
            try {
                l(state);
            }
            catch { /* a subscriber must not kill the watcher */ }
        }
    }
    ensureStarted() {
        if (this.iface || this.starting)
            return;
        this.starting = true;
        const bus = dbus_next_1.default.systemBus();
        this.bus = bus;
        void bus.getProxyObject(NAME, PATH, INTROSPECTION)
            .then(obj => {
            if (!this.bus)
                return; // stopped mid-start
            const iface = obj.getInterface(IFACE);
            this.iface = iface;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            iface.on('Changed', (raw) => this.emit(normalize(raw)));
        })
            .catch(() => { })
            .finally(() => { this.starting = false; });
    }
    stop() {
        if (this.iface) {
            this.iface.removeListener('Changed', () => { });
            this.iface = null;
        }
        this.bus?.disconnect();
        this.bus = null;
        this.current = 'idle';
    }
}
/** Shared instance for every consumer. */
exports.touchIdStore = new TouchIdStore();
function useTouchIdPrompt() {
    const [state, setState] = (0, react_1.useState)(() => exports.touchIdStore.get());
    (0, react_1.useEffect)(() => exports.touchIdStore.subscribe(setState), []);
    return state;
}
