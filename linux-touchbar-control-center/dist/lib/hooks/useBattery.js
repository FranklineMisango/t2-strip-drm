"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.batteryColor = batteryColor;
exports.useBattery = useBattery;
const react_1 = require("react");
const dbus_next_1 = __importDefault(require("dbus-next"));
// Same /sys/class/power_supply reads as app/systembar/page.tsx's readBattery,
// polled instead of read once — battery state changes slowly, so a long
// interval is enough.
const STATE_MAP = {
    1: 'Charging',
    2: 'Discharging',
    3: 'Discharging',
    4: 'Full',
    5: 'Charging',
    6: 'Discharging',
};
function parseBatteryState(stateNum) {
    return (typeof stateNum === 'number' && stateNum in STATE_MAP)
        ? STATE_MAP[stateNum]
        : 'Unknown';
}
function batteryColor(bat) {
    if (bat.state === 'Charging')
        return '#4ade80';
    if (bat.state === 'Full')
        return '#34d399';
    if (bat.pct <= 10)
        return '#ef4444';
    if (bat.pct <= 25)
        return '#f87171';
    if (bat.pct <= 50)
        return '#fde047';
    return '#e5e7eb';
}
const POLL_MS = 30_000;
/** Battery %/state via UPower DBus, or null if there's no battery (desktop machines). */
function useBattery() {
    const [bat, setBat] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => {
        let mounted = true;
        let bus = null;
        let timerId = null;
        async function setup() {
            try {
                bus = dbus_next_1.default.systemBus();
                const upowerObj = await bus.getProxyObject('org.freedesktop.UPower', '/org/freedesktop/UPower');
                const upower = upowerObj.getInterface('org.freedesktop.UPower');
                const devices = await upower.EnumerateDevices();
                let targetProps = null;
                for (const devPath of devices) {
                    try {
                        const devObj = await bus.getProxyObject('org.freedesktop.UPower', devPath);
                        const props = devObj.getInterface('org.freedesktop.DBus.Properties');
                        const all = await props.GetAll('org.freedesktop.UPower.Device');
                        const type = all.Type?.value;
                        if (type !== 2)
                            continue; // Not a battery
                        const isPowerSupply = all.PowerSupply?.value ?? false;
                        const pct = Math.round(all.Percentage?.value ?? 0);
                        const state = parseBatteryState(all.State?.value);
                        if (isPowerSupply) {
                            targetProps = props;
                            if (mounted)
                                setBat({ pct, state });
                            break;
                        }
                        else if (!targetProps) {
                            targetProps = props;
                            if (mounted)
                                setBat({ pct, state });
                        }
                    }
                    catch { /**/ }
                }
                if (!targetProps)
                    return;
                // Listen for property changes on the battery device
                targetProps.on('PropertiesChanged', (_iface, changed) => {
                    if (!mounted)
                        return;
                    setBat(prev => {
                        const newPct = changed.Percentage !== undefined ? Math.round(changed.Percentage.value) : prev?.pct ?? 0;
                        const newState = changed.State !== undefined ? parseBatteryState(changed.State.value) : prev?.state ?? 'Unknown';
                        return { pct: newPct, state: newState };
                    });
                });
                // Periodic poll as safety fallback
                const poll = async () => {
                    if (!mounted || !targetProps)
                        return;
                    try {
                        const all = await targetProps.GetAll('org.freedesktop.UPower.Device');
                        const pct = Math.round(all.Percentage?.value ?? 0);
                        const state = parseBatteryState(all.State?.value);
                        if (mounted)
                            setBat({ pct, state });
                    }
                    catch { /**/ }
                };
                timerId = setInterval(poll, POLL_MS);
            }
            catch (err) {
                console.error('Failed to initialize UPower DBus listener:', err);
            }
        }
        setup();
        return () => {
            mounted = false;
            if (timerId)
                clearInterval(timerId);
            if (bus) {
                try {
                    bus.disconnect();
                }
                catch { /**/ }
            }
        };
    }, []);
    return bat;
}
