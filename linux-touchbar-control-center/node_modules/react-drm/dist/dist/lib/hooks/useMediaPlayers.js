"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.useMediaPlayers = useMediaPlayers;
const react_1 = require("react");
const dbus_next_1 = __importDefault(require("dbus-next"));
// Modern Chromium builds expose browser media sessions directly. Plasma
// Browser Integration remains a fallback for browsers without native MPRIS2.
const PLAYER_CONFIGS = [
    { prefix: 'org.mpris.MediaPlayer2.spotify', name: 'spotify' },
    { prefix: 'org.mpris.MediaPlayer2.firefox', name: 'firefox' },
    { prefix: 'org.mpris.MediaPlayer2.brave', name: 'chrome' },
    { prefix: 'org.mpris.MediaPlayer2.chromium', name: 'chrome' },
    { prefix: 'org.mpris.MediaPlayer2.plasma-browser-integration', name: 'chrome' },
];
const OBJ = '/org/mpris/MediaPlayer2';
const PLAYER = 'org.mpris.MediaPlayer2.Player';
const PROPS = 'org.freedesktop.DBus.Properties';
// dbus-next's getProxyObject() normally introspects the remote object to learn
// its interfaces before getInterface() can resolve one. Chromium's MPRIS
// bridge answers Introspect() with an empty <node/> (confirmed via dbus-send)
// even though it responds to real Properties calls fine — so introspection-based
// discovery silently never finds PROPS there, and PropertiesChanged never fires.
// Properties is a fixed, spec-defined interface (identical on every D-Bus
// service), so passing this hand-written XML skips remote introspection
// entirely and works regardless of how broken a given player's Introspect() is.
const PROPS_INTROSPECTION = `<node>
  <interface name="org.freedesktop.DBus.Properties">
    <method name="Get">
      <arg name="interface_name" type="s" direction="in"/>
      <arg name="property_name" type="s" direction="in"/>
      <arg name="value" type="v" direction="out"/>
    </method>
    <method name="GetAll">
      <arg name="interface_name" type="s" direction="in"/>
      <arg name="properties" type="a{sv}" direction="out"/>
    </method>
    <signal name="PropertiesChanged">
      <arg name="interface_name" type="s"/>
      <arg name="changed_properties" type="a{sv}"/>
      <arg name="invalidated_properties" type="as"/>
    </signal>
  </interface>
</node>`;
const IDLE = { title: '', artist: '', status: 'Stopped', artUrl: '', length: 0, position: 0, trackId: '' };
function readMeta(meta) {
    const m = meta ?? {};
    const artistRaw = m['xesam:artist']?.value;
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
        artUrl: m['mpris:artUrl']?.value ?? '',
        // mpris:length is an int64 → dbus-next gives a BigInt; coerce to Number (µs).
        length: Number(m['mpris:length']?.value ?? 0),
        trackId: m['mpris:trackid']?.value ?? '',
    };
}
/**
 * Tracks supported MPRIS2 players, including Spotify, Firefox and
 * Chromium-based browsers.
 * Returns visibility flags and an array of control/status objects.
 */
function useMediaPlayers() {
    const [services, setServices] = (0, react_1.useState)([]);
    const [states, setStates] = (0, react_1.useState)({});
    const [loading, setLoading] = (0, react_1.useState)(true);
    const busRef = (0, react_1.useRef)(null);
    // ── Track matching MPRIS service names on the session bus ──────────────────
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
                if (!alive)
                    return;
                const match = PLAYER_CONFIGS.find(c => name.startsWith(c.prefix));
                if (!match)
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
            names.forEach(name => {
                const match = PLAYER_CONFIGS.find(c => name.startsWith(c.prefix));
                if (match)
                    svcs.add(name);
            });
            sync();
        })().catch(() => { }).finally(() => { if (alive)
            setLoading(false); });
        return () => { alive = false; busRef.current = null; bus.disconnect(); };
    }, []);
    // ── Subscribe to every detected player and keep state in sync ──────────────
    (0, react_1.useEffect)(() => {
        const bus = busRef.current;
        if (!bus || services.length === 0)
            return;
        let alive = true;
        const cleanups = [];
        services.forEach(service => {
            (async () => {
                const applyAll = async () => {
                    try {
                        const reply = await bus.call(new dbus_next_1.default.Message({
                            destination: service,
                            path: OBJ,
                            interface: PROPS,
                            member: 'GetAll',
                            signature: 's',
                            body: [PLAYER],
                        }));
                        if (!reply)
                            return;
                        const all = reply.body[0];
                        if (!alive)
                            return;
                        const meta = all.Metadata?.value;
                        setStates(prev => ({
                            ...prev,
                            [service]: {
                                ...readMeta(meta),
                                status: all.PlaybackStatus?.value ?? 'Stopped',
                                position: Number(all.Position?.value ?? 0),
                            },
                        }));
                    }
                    catch { /* player closed */ }
                };
                // Position-only refresh, mirroring useVlc.ts's pattern: MPRIS players emit
                // PropertiesChanged for Metadata/PlaybackStatus, but the spec explicitly
                // doesn't require it for Position (it changes continuously during
                // playback, so a signal per tick would be worse than polling). Skipping
                // the update when the change is below the poll's own resolution avoids
                // a re-render for a number that only jittered by rounding.
                const applyPosition = async () => {
                    try {
                        const reply = await bus.call(new dbus_next_1.default.Message({
                            destination: service, path: OBJ, interface: PROPS,
                            member: 'Get', signature: 'ss', body: [PLAYER, 'Position'],
                        }));
                        if (!reply || !alive)
                            return;
                        const pos = Number(reply.body[0]?.value ?? 0);
                        setStates(prev => {
                            const cur = prev[service];
                            if (!cur || Math.abs(cur.position - pos) < 50_000)
                                return prev;
                            return { ...prev, [service]: { ...cur, position: pos } };
                        });
                    }
                    catch { /* player closed */ }
                };
                await applyAll(); // seed full state once
                // Live updates from here: PropertiesChanged replaces the old 1s GetAll
                // poll for Metadata/PlaybackStatus (near-zero cost when nothing changes,
                // instead of re-fetching everything every second regardless of state);
                // Position keeps its own lightweight poll since MPRIS doesn't push it.
                const obj = await bus.getProxyObject(service, OBJ, PROPS_INTROSPECTION);
                if (!alive)
                    return;
                const propsIface = obj.getInterface(PROPS);
                // PropertiesChanged is (interface, changed_properties, invalidated_properties)
                // — not every player pushes the new value in `changed`. Some (Chromium's
                // native MPRIS bridge, unlike KDE's plasma-browser-integration) instead
                // list the property name in `invalidated`, meaning "this changed, go
                // re-fetch it yourself" with no value included. Falling back to a full
                // GetAll for anything invalidated covers both styles.
                const onChanged = (iface, changed, invalidated) => {
                    if (!alive || iface !== PLAYER)
                        return;
                    if (invalidated?.some(p => p === 'Metadata' || p === 'PlaybackStatus')) {
                        void applyAll();
                        return;
                    }
                    setStates(prev => {
                        const cur = prev[service] ?? IDLE;
                        const next = { ...cur };
                        if (changed.Metadata)
                            Object.assign(next, readMeta(changed.Metadata.value));
                        if (changed.PlaybackStatus)
                            next.status = changed.PlaybackStatus.value ?? 'Stopped';
                        if (changed.Position)
                            next.position = Number(changed.Position.value ?? next.position);
                        return { ...prev, [service]: next };
                    });
                };
                propsIface.on('PropertiesChanged', onChanged);
                cleanups.push(() => propsIface.off('PropertiesChanged', onChanged));
                const poll = setInterval(() => { void applyPosition(); }, 1000);
                cleanups.push(() => clearInterval(poll));
            })().catch(() => { });
        });
        return () => {
            alive = false;
            cleanups.forEach(c => c());
        };
    }, [services]);
    const send = (0, react_1.useCallback)((service, member) => {
        const bus = busRef.current;
        const svc = service ?? services[0];
        if (!bus || !svc)
            return;
        bus.call(new dbus_next_1.default.Message({
            destination: svc, path: OBJ, interface: PLAYER, member,
        })).catch(() => { });
    }, [services]);
    const playPause = (0, react_1.useCallback)((service) => send(service, 'PlayPause'), [send]);
    const next = (0, react_1.useCallback)((service) => send(service, 'Next'), [send]);
    const previous = (0, react_1.useCallback)((service) => send(service, 'Previous'), [send]);
    // Absolute seek via MPRIS Player.SetPosition(o trackId, x positionµs).
    const seek = (0, react_1.useCallback)((service, positionUs) => {
        const bus = busRef.current;
        const svc = service ?? services[0];
        const tid = svc ? states[svc]?.trackId : undefined;
        if (!bus || !svc || !tid)
            return;
        bus.call(new dbus_next_1.default.Message({
            destination: svc, path: OBJ, interface: PLAYER, member: 'SetPosition',
            signature: 'ox', body: [tid, BigInt(Math.max(0, Math.round(positionUs)))],
        })).catch(() => { });
    }, [services, states]);
    const players = (0, react_1.useMemo)(() => {
        return services.map(service => {
            const match = PLAYER_CONFIGS.find(c => service.startsWith(c.prefix));
            return {
                service,
                name: match?.name ?? 'spotify',
                state: states[service] ?? IDLE,
                playPause: () => playPause(service),
                next: () => next(service),
                previous: () => previous(service),
                seek: (positionUs) => seek(service, positionUs),
            };
        });
    }, [services, states, playPause, next, previous, seek]);
    const show = players.length > 0;
    return { show, hide: !show, loading, players };
}
