"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.useVlc = useVlc;
const react_1 = require("react");
const dbus_next_1 = __importDefault(require("dbus-next"));
const useActiveWindow_1 = require("./useActiveWindow");
// VLC speaks MPRIS2. It registers org.mpris.MediaPlayer2.vlc, and extra
// instances get a .instanceN suffix — so we track every name under that prefix
// and target the focused one by matching the compositor's active-window pid
// (resolved via GetConnectionUnixProcessID), mirroring useDolphin's approach.
//
// MPRIS events are used for status/metadata changes. Position is refreshed by
// a lightweight poll so external seeks (e.g. from VLC UI) are reflected
// reliably without relying on signal quality.
const PREFIX = 'org.mpris.MediaPlayer2.vlc';
const OBJ = '/org/mpris/MediaPlayer2';
const PLAYER = 'org.mpris.MediaPlayer2.Player';
const PROPS = 'org.freedesktop.DBus.Properties';
const IDLE = { title: '', artist: '', status: 'Stopped', positionUs: 0, lengthUs: 0 };
const num = (v) => (typeof v === 'bigint' ? Number(v) : typeof v === 'number' ? v : 0);
/** Pull title/artist/length out of an MPRIS Metadata a{sv} dict. */
function readMeta(meta) {
    const m = meta ?? {};
    const artistRaw = m['xesam:artist']?.value;
    // Local files often lack xesam:title — fall back to the filename from the url.
    let title = m['xesam:title']?.value ?? '';
    if (!title) {
        const url = m['xesam:url']?.value;
        const base = url?.split('/').pop();
        if (base) {
            try {
                title = decodeURIComponent(base);
            }
            catch {
                title = base;
            }
        }
    }
    return {
        title,
        artist: Array.isArray(artistRaw) ? artistRaw.join(', ') : (artistRaw ?? ''),
        lengthUs: num(m['mpris:length']?.value),
    };
}
function useVlc() {
    const [connected, setConnected] = (0, react_1.useState)(false);
    const [state, setState] = (0, react_1.useState)(IDLE);
    const [services, setServices] = (0, react_1.useState)([]);
    const [target, setTarget] = (0, react_1.useState)(null);
    const { pid: activePid } = (0, useActiveWindow_1.useActiveWindow)();
    const busRef = (0, react_1.useRef)(null);
    const targetRef = (0, react_1.useRef)(null);
    const trackIdRef = (0, react_1.useRef)(''); // mpris:trackid of the current track (for SetPosition)
    // ── Track every VLC MPRIS name on the bus ────────────────────────────────
    (0, react_1.useEffect)(() => {
        let alive = true;
        const bus = dbus_next_1.default.sessionBus();
        busRef.current = bus;
        const svcs = new Set();
        const sync = () => alive && setServices([...svcs]);
        (async () => {
            const dobj = await bus.getProxyObject('org.freedesktop.DBus', '/org/freedesktop/DBus');
            const diface = dobj.getInterface('org.freedesktop.DBus');
            diface.on('NameOwnerChanged', (name, _old, newOwner) => {
                if (!alive || !name.startsWith(PREFIX))
                    return;
                if (newOwner)
                    svcs.add(name);
                else
                    svcs.delete(name);
                sync();
            });
            const names = await diface.ListNames();
            if (!alive)
                return;
            names.filter(n => n.startsWith(PREFIX)).forEach(n => svcs.add(n));
            sync();
        })().catch(() => { });
        return () => { alive = false; busRef.current = null; bus.disconnect(); };
    }, []);
    // ── Resolve which instance is focused (by pid) ───────────────────────────
    (0, react_1.useEffect)(() => {
        let alive = true;
        const bus = busRef.current;
        if (!bus || services.length === 0) {
            setTarget(null);
            return;
        }
        if (services.length === 1) {
            setTarget(services[0]);
            return;
        }
        (async () => {
            for (const svc of services) {
                const reply = await bus.call(new dbus_next_1.default.Message({
                    destination: 'org.freedesktop.DBus', path: '/org/freedesktop/DBus',
                    interface: 'org.freedesktop.DBus', member: 'GetConnectionUnixProcessID',
                    signature: 's', body: [svc],
                })).catch(() => null);
                if (alive && reply && Number(reply.body[0]) === activePid) {
                    setTarget(svc);
                    return;
                }
            }
            if (alive)
                setTarget(services[0]); // focused pid not matched — fall back
        })();
        return () => { alive = false; };
    }, [services, activePid]);
    // ── Subscribe to the focused instance's signals ──────────────────────────
    (0, react_1.useEffect)(() => {
        const bus = busRef.current;
        if (!bus || !target) {
            setConnected(false);
            setState(IDLE);
            return;
        }
        let alive = true;
        setConnected(true);
        // One-shot Get of Position to re-anchor after a metadata/status event.
        const anchorPosition = async () => {
            try {
                const reply = await bus.call(new dbus_next_1.default.Message({
                    destination: target, path: OBJ, interface: PROPS,
                    member: 'Get', signature: 'ss', body: [PLAYER, 'Position'],
                }));
                if (alive) {
                    const pos = num(reply?.body[0]?.value);
                    setState(prev => (Math.abs(prev.positionUs - pos) >= 50_000 ? { ...prev, positionUs: pos } : prev));
                }
            }
            catch { /* instance closing */ }
        };
        const posPoll = setInterval(() => { void anchorPosition(); }, 250);
        (async () => {
            const obj = await bus.getProxyObject(target, OBJ);
            if (!alive)
                return;
            const props = obj.getInterface(PROPS);
            const player = obj.getInterface(PLAYER);
            // Initial full read.
            const all = await props.GetAll(PLAYER);
            if (!alive)
                return;
            const meta0 = all.Metadata?.value;
            trackIdRef.current = meta0?.['mpris:trackid']?.value ?? '';
            setState({
                ...readMeta(meta0),
                status: all.PlaybackStatus?.value ?? 'Stopped',
                positionUs: num(all.Position?.value),
            });
            void anchorPosition();
            // Status / metadata changes.
            props.on('PropertiesChanged', (iface, changed, invalidated) => {
                if (!alive || iface !== PLAYER)
                    return;
                let metaChanged = false;
                setState(prev => {
                    const next = { ...prev };
                    if (changed.PlaybackStatus)
                        next.status = changed.PlaybackStatus.value;
                    if (changed.Metadata) {
                        const m = changed.Metadata.value;
                        trackIdRef.current = m['mpris:trackid']?.value ?? '';
                        Object.assign(next, readMeta(m));
                        metaChanged = true;
                    }
                    if (changed.Position)
                        next.positionUs = num(changed.Position.value);
                    return next;
                });
                // A new track / play-pause resets where position should anchor.
                if (metaChanged || changed.PlaybackStatus || invalidated?.includes('Position'))
                    anchorPosition();
            });
            // Seeks are reflected by polling Position; keep this listener as a fast path.
            player.on('Seeked', () => { void anchorPosition(); });
        })().catch(() => { });
        return () => {
            alive = false;
            clearInterval(posPoll);
            bus.getProxyObject(target, OBJ).then(obj => {
                obj.getInterface(PROPS).removeAllListeners('PropertiesChanged');
                obj.getInterface(PLAYER).removeAllListeners('Seeked');
            }).catch(() => { });
        };
    }, [target]);
    targetRef.current = target;
    /** Toggle play/pause on the focused instance (MPRIS Player.PlayPause). */
    const playPause = (0, react_1.useCallback)(() => {
        const bus = busRef.current, svc = targetRef.current;
        if (!bus || !svc)
            return;
        bus.call(new dbus_next_1.default.Message({
            destination: svc, path: OBJ, interface: PLAYER, member: 'PlayPause',
        })).catch(() => { });
    }, []);
    /** Seek to an absolute position (µs) via MPRIS Player.SetPosition(trackId, x). */
    const seek = (0, react_1.useCallback)((positionUs) => {
        const bus = busRef.current, svc = targetRef.current, tid = trackIdRef.current;
        if (!bus || !svc || !tid)
            return;
        const targetUs = Math.max(0, Math.round(positionUs));
        bus.call(new dbus_next_1.default.Message({
            destination: svc, path: OBJ, interface: PLAYER, member: 'SetPosition',
            signature: 'ox', body: [tid, BigInt(targetUs)],
        }))
            .then(async () => {
            // Re-anchor to VLC's exact value; some streams clamp/adjust the target.
            try {
                const reply = await bus.call(new dbus_next_1.default.Message({
                    destination: svc, path: OBJ, interface: PROPS,
                    member: 'Get', signature: 'ss', body: [PLAYER, 'Position'],
                }));
                setState(prev => ({ ...prev, positionUs: num(reply?.body[0]?.value) }));
            }
            catch { /* instance changed or closed */ }
        })
            .catch(() => { });
    }, []);
    return { connected, ...state, playPause, seek };
}
