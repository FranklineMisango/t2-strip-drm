"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.layerConfig = void 0;
exports.default = SystemBar;
const react_1 = __importStar(require("react"));
const jotai_1 = require("jotai");
const useBattery_1 = require("../../lib/hooks/useBattery");
const pomodoro_1 = require("../../store/pomodoro");
const fs_1 = require("fs");
const child_process_1 = require("child_process");
const react_drm_1 = require("react-drm");
const md_1 = require("react-icons/md");
const configLoader_1 = require("../../lib/utils/configLoader");
const layers_1 = require("../../layers");
const BackButton_1 = require("../../components/BackButton");
const theme_1 = require("../../lib/theme");
exports.layerConfig = {
    leaving: { outAnim: 'slide-down' },
    entering: { inAnim: 'slide-up' },
};
// ── Colors ────────────────────────────────────────────────────────────────────
const BG = theme_1.SELECTED_THEME.background;
const MOD_BG = theme_1.SELECTED_THEME.surface; // module background (slightly lighter)
const SEP_CLR = theme_1.SELECTED_THEME.divider; // separator / border color
function loadColor(pct) {
    if (pct < 80)
        return theme_1.SELECTED_THEME.info;
    if (pct < 95)
        return theme_1.SELECTED_THEME.warning;
    return theme_1.SELECTED_THEME.error;
}
function tempColor(c) {
    if (c < 80)
        return theme_1.SELECTED_THEME.info;
    if (c < 90)
        return theme_1.SELECTED_THEME.warning;
    return theme_1.SELECTED_THEME.error;
}
function batteryRange(pct) {
    if (pct <= 10)
        return 'critical';
    if (pct <= 25)
        return 'low';
    if (pct <= 50)
        return 'medium';
    if (pct <= 85)
        return 'high';
    return 'full';
}
function batColor(bat) {
    const range = batteryRange(bat.pct);
    if (range === 'critical' || range === 'low')
        return theme_1.SELECTED_THEME.error;
    if (range === 'medium')
        return theme_1.SELECTED_THEME.warning;
    return theme_1.SELECTED_THEME.info;
}
function fmtRate(bps) {
    if (bps >= 1e6)
        return (bps / 1e6).toFixed(1) + 'M';
    if (bps >= 1e3)
        return (bps / 1e3).toFixed(0) + 'K';
    return bps + 'B';
}
const NET_WIDTH_TEST = false;
const NET_TEST_RX_BPS = 999_900_000;
const NET_TEST_TX_BPS = 999_900_000;
function sparkPoints(values, width, height) {
    const max = Math.max(1, ...values);
    const step = values.length > 1 ? width / (values.length - 1) : width;
    return values.map((v, i) => {
        const x = i * step;
        const y = height - Math.round((v / max) * height);
        return `${x},${y}`;
    }).join(' ');
}
function fmtGiB(b) { return (b / 1024 ** 3).toFixed(1) + 'G'; }
function fmtIface(iface) {
    const match = iface.match(/^(wlan)(\d+)$/);
    if (!match)
        return iface;
    return `${match[1]}${match[2].padStart(2, '0')}`;
}
function ifaceIcon(iface) {
    if (/^(wlan|wifi|wl)/i.test(iface))
        return md_1.MdWifi;
    if (/^(eth|enp|eno|ens|tap|tun|usb|lan)/i.test(iface))
        return md_1.MdRouter;
    return md_1.MdDeviceHub;
}
const IFACE_SKIP = /^(lo|CloudflareWARP|t2_ncm|docker|veth|br-|virbr)/;
function tickCpu() {
    return (0, fs_1.readFileSync)('/proc/stat', 'utf8').split('\n').filter(l => /^cpu\d/.test(l))
        .map(l => { const n = l.split(/\s+/).slice(1).map(Number); return { total: n.reduce((s, v) => s + v, 0), idle: n[3] + (n[4] ?? 0) }; });
}
function calcUsage(a, b) {
    return b.map((t, i) => { const dt = t.total - a[i].total, di = t.idle - a[i].idle; return dt > 0 ? Math.max(0, Math.min(100, Math.round(100 * (1 - di / dt)))) : 0; });
}
function readMem() {
    const txt = (0, fs_1.readFileSync)('/proc/meminfo', 'utf8');
    const kv = (k) => parseInt(txt.match(new RegExp(`^${k}:\\s+(\\d+)`, 'm'))?.[1] ?? '0');
    const total = kv('MemTotal') * 1024;
    return { used: total - kv('MemAvailable') * 1024, total };
}
function readTemp() {
    try {
        for (const d of (0, fs_1.readdirSync)('/sys/class/hwmon')) {
            try {
                const name = (0, fs_1.readFileSync)(`/sys/class/hwmon/${d}/name`, 'utf8').trim();
                if (/coretemp|k10temp|zenpower|applesmc/.test(name))
                    return Math.round(parseInt((0, fs_1.readFileSync)(`/sys/class/hwmon/${d}/temp1_input`, 'utf8').trim()) / 1000);
            }
            catch { /**/ }
        }
    }
    catch { /**/ }
    for (let i = 0; i < 10; i++) {
        try {
            const c = Math.round(parseInt((0, fs_1.readFileSync)(`/sys/class/thermal/thermal_zone${i}/temp`, 'utf8').trim()) / 1000);
            if (c >= 20 && c <= 110)
                return c;
        }
        catch { /**/ }
    }
    return null;
}
function readFanRpm() {
    try {
        for (const d of (0, fs_1.readdirSync)('/sys/class/hwmon')) {
            try {
                const rpm = parseInt((0, fs_1.readFileSync)(`/sys/class/hwmon/${d}/fan1_input`, 'utf8').trim(), 10);
                if (Number.isFinite(rpm) && rpm >= 0)
                    return rpm;
            }
            catch { /**/ }
        }
    }
    catch { /**/ }
    return null;
}
// The active adapter is the one holding the default route (lowest metric) — NOT the one
// with the most lifetime traffic, otherwise Wi-Fi's since-boot total always wins even when
// you're on Ethernet / phone tether. Falls back to a non-down interface, then to anything.
function activeIface(counters) {
    try {
        const lines = (0, fs_1.readFileSync)('/proc/net/route', 'utf8').split('\n').slice(1);
        let route = null;
        for (const line of lines) {
            const f = line.trim().split(/\s+/);
            if (f.length < 11)
                continue;
            const iface = f[0], dest = f[1], metric = parseInt(f[6], 10);
            if (dest !== '00000000' || IFACE_SKIP.test(iface))
                continue; // 00000000 = default route
            if (!route || metric < route.metric)
                route = { iface, metric };
        }
        if (route)
            return route.iface;
    }
    catch { /* no default route yet — fall through */ }
    let fallback = null;
    let bestBytes = -1;
    for (const [iface, c] of counters) {
        let usable = false;
        try {
            // USB tethers / point-to-point links report operstate 'unknown' even when working.
            const state = (0, fs_1.readFileSync)(`/sys/class/net/${iface}/operstate`, 'utf8').trim();
            usable = state !== 'down' && state !== 'lowerlayerdown';
        }
        catch { /* ignore */ }
        if (usable && c.rx + c.tx > bestBytes) {
            fallback = iface;
            bestBytes = c.rx + c.tx;
        }
    }
    return fallback ?? counters.keys().next().value ?? '?';
}
function tickNet() {
    const counters = new Map();
    const lines = (0, fs_1.readFileSync)('/proc/net/dev', 'utf8').split('\n').slice(2);
    for (const line of lines) {
        const p = line.trim().split(/\s+/), iface = p[0].replace(':', '');
        if (!iface || IFACE_SKIP.test(iface))
            continue;
        counters.set(iface, { rx: parseInt(p[1]), tx: parseInt(p[9]) });
    }
    return { iface: activeIface(counters), counters };
}
function readHostname() { try {
    return (0, fs_1.readFileSync)('/etc/hostname', 'utf8').trim();
}
catch {
    return 'localhost';
} }
function readUptime() {
    try {
        const s = parseFloat((0, fs_1.readFileSync)('/proc/uptime', 'utf8').split(' ')[0] ?? '0');
        const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
        return h > 0 ? `${h}h${m}m` : `${m}m`;
    }
    catch {
        return '';
    }
}
const HOSTNAME = readHostname();
const NUM_CORES = tickCpu().length;
// ── Polybar primitives ────────────────────────────────────────────────────────
// Module wrapper — raised background, horizontal padding, vertically centered
function Mod({ children, width }) {
    return (react_1.default.createElement(react_drm_1.Box, { style: {
            flexDirection: 'row', alignItems: 'center', gap: 8,
            justifyContent: 'center',
            paddingHorizontal: 20,
            alignSelf: 'stretch',
            width,
        } }, children));
}
// Thin vertical separator between modules
function Sep() {
    return react_1.default.createElement(react_drm_1.Box, { style: { width: 1, height: 28, backgroundColor: SEP_CLR } });
}
// Accent label (the small dim prefix like "CPU", "MEM")
function Label({ children }) {
    return react_1.default.createElement(react_drm_1.Text, { style: { color: theme_1.SELECTED_THEME.textSecondary, fontSize: 17 } }, children);
}
// Main value text
function Val({ children, color = theme_1.SELECTED_THEME.textPrimary }) {
    return react_1.default.createElement(react_drm_1.Text, { style: { color, fontSize: 22 } }, children);
}
// Thin inline bar (polybar ramp-like)
function Bar({ fill, color, width = 60 }) {
    return (react_1.default.createElement(react_drm_1.Box, { style: { width, height: 6, backgroundColor: theme_1.SELECTED_THEME.divider } }, fill > 0 && react_1.default.createElement(react_drm_1.Box, { style: { width: Math.round(width * fill), height: 6, backgroundColor: color } })));
}
// Rolling-history length used by the net sparkline.
const HIST_LEN = 24;
// Push v onto a fixed-length ring (drops the oldest). Pure — returns a new array.
function pushHist(hist, v) {
    return [...hist.slice(1), v];
}
// ── Modules ───────────────────────────────────────────────────────────────────
// Modern Apple-Watch-style radial ring gauge for CPU / RAM percentages.
function RadialGaugeTile({ label, pct, color }) {
    const r = 15;
    const circ = 2 * Math.PI * r;
    const clamped = Math.max(0, Math.min(100, pct));
    const dash = ((clamped / 100) * circ).toFixed(1);
    return (react_1.default.createElement(react_drm_1.Box, { style: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            paddingHorizontal: 12,
            height: 48,
            width: 126,
            backgroundColor: theme_1.SELECTED_THEME.surface,
            borderColor: theme_1.SELECTED_THEME.border,
            borderWidth: 1,
            borderRadius: 12,
        } },
        react_1.default.createElement("svg", { width: 36, height: 36, viewBox: "0 0 36 36" },
            react_1.default.createElement("circle", { cx: 18, cy: 18, r: r, fill: "none", stroke: theme_1.SELECTED_THEME.divider, strokeWidth: 3.2 }),
            react_1.default.createElement("circle", { cx: 18, cy: 18, r: r, fill: "none", stroke: color, strokeWidth: 3.2, strokeDasharray: `${dash} ${circ.toFixed(1)}`, strokeLinecap: "round", transform: "rotate(-90 18 18)" }),
            react_1.default.createElement("text", { x: 18, y: 21, textAnchor: "middle", fontSize: 9.5, fontWeight: "700", fill: theme_1.SELECTED_THEME.textPrimary }, `${clamped}`)),
        react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'column', justifyContent: 'center', gap: 1 } },
            react_1.default.createElement(react_drm_1.Text, { style: { color: theme_1.SELECTED_THEME.textSecondary, fontSize: 10, fontWeight: '700' } }, label),
            react_1.default.createElement(react_drm_1.Text, { style: { color, fontSize: 15, fontWeight: '800' } }, `${clamped}%`))));
}
function CpuMod({ cores }) {
    const avg = Math.round(cores.reduce((s, v) => s + v, 0) / cores.length);
    return react_1.default.createElement(RadialGaugeTile, { label: "CPU", pct: avg, color: loadColor(avg) });
}
function MemMod({ used, total }) {
    const pctN = total > 0 ? Math.round((used / total) * 100) : 0;
    return react_1.default.createElement(RadialGaugeTile, { label: "RAM", pct: pctN, color: loadColor(pctN) });
}
function TempMod({ temp, fanRpm }) {
    const color = temp !== null ? tempColor(temp) : theme_1.SELECTED_THEME.textDisabled;
    const barPct = temp !== null ? Math.max(0.08, Math.min(1, (temp - 25) / 75)) : 0;
    return (react_1.default.createElement(react_drm_1.Box, { style: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 7,
            paddingHorizontal: 12,
            height: 48,
            width: 142,
            backgroundColor: theme_1.SELECTED_THEME.surface,
            borderColor: theme_1.SELECTED_THEME.border,
            borderWidth: 1,
            borderRadius: 12,
        } },
        react_1.default.createElement(md_1.MdThermostat, { style: { width: 22, height: 22 }, fill: color, stroke: "none" }),
        react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'column', justifyContent: 'center', gap: 2 } },
            react_1.default.createElement(react_drm_1.Text, { style: { color, fontSize: 15, fontWeight: '800' } }, temp !== null ? `${temp}°C` : 'N/A'),
            react_1.default.createElement(react_drm_1.Box, { style: { width: 64, height: 4, borderRadius: 2, backgroundColor: theme_1.SELECTED_THEME.divider, overflow: 'hidden' } },
                react_1.default.createElement(react_drm_1.Box, { style: { width: Math.round(64 * barPct), height: 4, borderRadius: 2, backgroundColor: color } })),
            fanRpm !== null && (react_1.default.createElement(react_drm_1.Text, { style: { color: theme_1.SELECTED_THEME.textSecondary, fontSize: 9, fontWeight: '600' } }, `${fanRpm} RPM`)))));
}
function NetMod({ rx, tx, iface, rxHist, txHist }) {
    const rxValue = NET_WIDTH_TEST ? NET_TEST_RX_BPS : rx;
    const txValue = NET_WIDTH_TEST ? NET_TEST_TX_BPS : tx;
    const NetIcon = ifaceIcon(iface);
    const chartW = 160;
    const chartH = 44;
    const sharedMax = Math.max(1, ...rxHist, ...txHist);
    const normalize = (v) => Math.round((v / sharedMax) * chartH);
    const rxPts = rxHist.map((v, i) => {
        const x = rxHist.length > 1 ? (i * chartW) / (rxHist.length - 1) : chartW;
        const y = chartH - normalize(v);
        return `${x},${y}`;
    }).join(' ');
    const txPts = txHist.map((v, i) => {
        const x = txHist.length > 1 ? (i * chartW) / (txHist.length - 1) : chartW;
        const y = chartH - normalize(v);
        return `${x},${y}`;
    }).join(' ');
    const rxFillW = Math.round(chartW * Math.min(1, Math.max(0, rxValue / sharedMax)));
    const txFillW = Math.round(chartW * Math.min(1, Math.max(0, txValue / sharedMax)));
    return (react_1.default.createElement(react_drm_1.Box, { style: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 12,
            height: 48,
            width: 256,
            backgroundColor: theme_1.SELECTED_THEME.surface,
            borderColor: theme_1.SELECTED_THEME.border,
            borderWidth: 1,
            borderRadius: 12,
        } },
        react_1.default.createElement(NetIcon, { x: 16, y: 4, style: { width: 18, height: 18 }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" }),
        react_1.default.createElement("svg", { width: chartW, height: chartH, viewBox: `0 0 ${chartW} ${chartH}` },
            react_1.default.createElement("defs", null,
                react_1.default.createElement("linearGradient", { id: "netRxArea", x1: "0", y1: "0", x2: "0", y2: "1" },
                    react_1.default.createElement("stop", { offset: "0%", stopColor: theme_1.SELECTED_THEME.info, stopOpacity: "0.35" }),
                    react_1.default.createElement("stop", { offset: "100%", stopColor: theme_1.SELECTED_THEME.info, stopOpacity: "0.02" }))),
            react_1.default.createElement("rect", { x: 0, y: 0, width: chartW, height: chartH, rx: 5, fill: theme_1.SELECTED_THEME.background }),
            react_1.default.createElement("polygon", { fill: "url(#netRxArea)", points: `0,${chartH} ${rxPts} ${chartW},${chartH}` }),
            react_1.default.createElement("polyline", { fill: "none", stroke: theme_1.SELECTED_THEME.info, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", points: rxPts }),
            react_1.default.createElement("polyline", { fill: "none", stroke: theme_1.SELECTED_THEME.secondary, strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", points: txPts, opacity: 0.85 })),
        react_1.default.createElement(react_drm_1.Box, { style: { gap: 1, flexDirection: 'column' } },
            react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'center', gap: 2 } },
                react_1.default.createElement(md_1.MdArrowDownward, { style: { width: 13, height: 13 }, fill: theme_1.SELECTED_THEME.info, stroke: "none" }),
                react_1.default.createElement(react_drm_1.Text, { style: { color: theme_1.SELECTED_THEME.info, fontSize: 13, fontWeight: '700' } }, fmtRate(rxValue))),
            react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'center', gap: 2 } },
                react_1.default.createElement(md_1.MdArrowUpward, { style: { width: 13, height: 13 }, fill: theme_1.SELECTED_THEME.secondary, stroke: "none" }),
                react_1.default.createElement(react_drm_1.Text, { style: { color: theme_1.SELECTED_THEME.secondary, fontSize: 13, fontWeight: '700' } }, fmtRate(txValue))))));
}
function HostMod({ uptime }) {
    return (react_1.default.createElement(Mod, { width: 240 },
        react_1.default.createElement(react_drm_1.Box, { style: { width: 6, height: 6, backgroundColor: theme_1.SELECTED_THEME.info } }),
        react_1.default.createElement(Val, { color: theme_1.SELECTED_THEME.textPrimary }, HOSTNAME),
        uptime ? react_1.default.createElement(Label, null, `↑${uptime}`) : null));
}
function BatteryIcon({ bat }) {
    const bodyW = 34;
    const bodyH = 16;
    const nubW = 3;
    const nubH = 7;
    const level = Math.max(0, Math.min(100, bat.pct));
    const innerPad = 0;
    const fillW = Math.max(0, Math.round((bodyW - innerPad * 2) * level / 100));
    const color = batColor(bat);
    const range = batteryRange(level);
    const showCritical = range === 'critical' && bat.state !== 'Charging';
    const showCharging = bat.state === 'Charging';
    const showFull = bat.state === 'Full';
    const bodyY = (20 - bodyH) / 2;
    return (react_1.default.createElement("svg", { width: 40, height: 20, viewBox: "0 0 40 20" },
        react_1.default.createElement("defs", null,
            react_1.default.createElement("linearGradient", { id: "batFill", x1: "0", y1: "0", x2: "0", y2: "1" },
                react_1.default.createElement("stop", { offset: "40%", stopColor: color, stopOpacity: "1" }),
                react_1.default.createElement("stop", { offset: "100%", stopColor: color, stopOpacity: "0.92" }))),
        react_1.default.createElement("rect", { x: 35, y: (20 - nubH) / 2, width: nubW, height: nubH, rx: 1, fill: theme_1.SELECTED_THEME.textSecondary }),
        react_1.default.createElement("rect", { x: 0.8, y: bodyY, width: bodyW, height: bodyH, rx: 4.5, fill: theme_1.SELECTED_THEME.shadow, stroke: theme_1.SELECTED_THEME.textPrimary, strokeOpacity: 0.65, strokeWidth: 1.6 }),
        react_1.default.createElement("rect", { x: innerPad + 0.8, y: bodyY + innerPad, width: bodyW - innerPad * 2, height: bodyH - innerPad * 2, rx: 2.8, fill: theme_1.SELECTED_THEME.surface }),
        fillW > 0 && (react_1.default.createElement("rect", { x: innerPad + 0.8, y: bodyY + innerPad, width: fillW, height: bodyH - innerPad * 2, rx: 2.8, fill: "url(#batFill)" })),
        fillW > 2 && (react_1.default.createElement("rect", { x: innerPad + 1.6, y: bodyY + innerPad + 1, width: Math.max(0, fillW - 2), height: Math.max(0, (bodyH - innerPad * 2) / 2 - 1), rx: 2, fill: theme_1.SELECTED_THEME.textPrimary, opacity: 0.14 })),
        showCharging && (react_1.default.createElement("path", { d: "M17.6 5.4 L15 10.1 H18.1 L15.9 14.6 L22.2 8.8 H18.9 L21 5.4 Z", fill: theme_1.SELECTED_THEME.textPrimary, opacity: 0.92 })),
        showFull && (react_1.default.createElement("path", { d: "M13.8 10.2 L16.5 12.9 L21.4 8", stroke: theme_1.SELECTED_THEME.textPrimary, strokeWidth: 1.9, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" })),
        showCritical && (react_1.default.createElement(react_1.default.Fragment, null,
            react_1.default.createElement("rect", { x: 17.2, y: 6.4, width: 1.8, height: 5.1, rx: 0.9, fill: theme_1.SELECTED_THEME.error }),
            react_1.default.createElement("rect", { x: 17.2, y: 12.5, width: 1.8, height: 1.8, rx: 0.9, fill: theme_1.SELECTED_THEME.error }))),
        react_1.default.createElement("circle", { cx: 39, cy: 10, r: 0.8, fill: color, opacity: 0.85 })));
}
function BatMod({ bat }) {
    if (!bat)
        return null;
    const color = batColor(bat);
    const range = batteryRange(bat.pct);
    const stateText = bat.state === 'Charging'
        ? 'CHG'
        : bat.state === 'Full'
            ? 'FULL'
            : range === 'critical'
                ? 'CRIT'
                : range === 'low'
                    ? 'LOW'
                    : range === 'medium'
                        ? 'MED'
                        : 'HIGH';
    return (react_1.default.createElement(Mod, { width: 160 },
        react_1.default.createElement(BatteryIcon, { bat: bat }),
        react_1.default.createElement(Val, { color: color }, `${bat.pct}%`)));
}
// Clock gets a distinct accent bg to stand out (polybar convention)
function ClockMod({ time }) {
    const hh = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const dd = time.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
    return (react_1.default.createElement(react_drm_1.Box, { style: {
            alignItems: 'center',
            // backgroundColor: '#1e1b4b',
            paddingHorizontal: 20,
            justifyContent: 'center',
            // alignSelf: 'stretch',
            gap: 6,
        } },
        react_1.default.createElement(react_drm_1.Text, { style: { color: theme_1.SELECTED_THEME.info, fontSize: 20 } }, hh),
        react_1.default.createElement(react_drm_1.Text, { style: { color: theme_1.SELECTED_THEME.textSecondary, fontSize: 14 } }, dd)));
}
// ── Audio Visualizer ─────────────────────────────────────────────────────────
const CAVA_BARS = configLoader_1.CAVA.bars;
const CAVA_CFG = '/tmp/.react-drm-cava.conf';
const CAVA_MAX_HEIGHT = 34;
try {
    (0, fs_1.writeFileSync)(CAVA_CFG, [
        '[general]',
        `bars = ${CAVA_BARS}`,
        `framerate = ${configLoader_1.CAVA.framerate}`,
        '[input]',
        'method = pulse',
        'source = auto',
        '[output]',
        'method = raw',
        'raw_target = /dev/stdout',
        'data_format = binary',
        'channels = mono',
        'bit_format = 8bit',
    ].join('\n'));
}
catch { /**/ }
// Single accent color for the audio bars (inactive → divider).
const BAR_COLORS = Array.from({ length: CAVA_BARS }, () => theme_1.SELECTED_THEME.info);
const BAR_W = 10;
const GAP = 3;
const hexRgb = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const BAR_RGB = BAR_COLORS.flatMap(hexRgb); // flat r,g,b per bar (active)
const INACTIVE_RGB = Array.from({ length: CAVA_BARS }, () => hexRgb(theme_1.SELECTED_THEME.divider)).flat();
function AudioVisSection() {
    const layoutRef = (0, react_1.useContext)(react_drm_1.LayoutContext);
    const native = (0, react_1.useContext)(react_drm_1.NativeDrawContext);
    const { height: dispH } = (0, react_1.useContext)(react_drm_1.DisplaySizeContext);
    const barsRef = (0, react_1.useRef)(null);
    const heightsRef = (0, react_1.useRef)(new Array(CAVA_BARS).fill(2));
    const [, force] = (0, react_1.useState)(0);
    (0, react_1.useEffect)(() => {
        let partial = Buffer.alloc(0);
        let prev = new Array(CAVA_BARS).fill(2);
        const proc = (0, child_process_1.spawn)('cava', ['-p', CAVA_CFG]);
        proc.stdout?.on('data', (chunk) => {
            partial = partial.length ? Buffer.concat([partial, chunk]) : chunk;
            const whole = partial.length - (partial.length % CAVA_BARS);
            if (whole < CAVA_BARS)
                return;
            const frame = partial.slice(whole - CAVA_BARS, whole); // newest complete frame
            partial = whole < partial.length ? partial.slice(whole) : Buffer.alloc(0);
            const heights = Array.from(frame, v => Math.max(2, Math.round((v / 255) * CAVA_MAX_HEIGHT)));
            if (heights.every((h, i) => h === prev[i]))
                return;
            prev = heights;
            heightsRef.current = heights;
            // Native fast path: draw straight into the FB at the bars' laid-out box
            // (off the React commit loop → no full-tree layout/serialize). The box's
            // bottom edge + centered x are stable (bottom/center-aligned), so coords
            // are correct even between commits.
            const node = barsRef.current;
            const box = node ? layoutRef.current.get(node) : undefined;
            if (native && box) {
                const active = heights.some(h => h > 2);
                native.drawBars({
                    x0: box.x, baseY: box.y + box.h, barW: BAR_W, gap: GAP, fullHeight: dispH,
                    bg: [0, 0, 0], heights, colors: active ? BAR_RGB : INACTIVE_RGB,
                });
            }
            else {
                force(n => n + 1); // no native/layout yet → fall back to a React re-render
            }
        });
        return () => { try {
            proc.kill('SIGTERM');
        }
        catch { /**/ } };
    }, [native, dispH, layoutRef]);
    // React render (from the ref) keeps the bars correct on commits + establishes
    // the layout box native reads; the native path overdraws live between commits.
    const bars = heightsRef.current;
    const isActive = bars.some(h => h > 2);
    return (react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: 8, paddingBottom: 8 } },
        react_1.default.createElement(react_drm_1.Box, { ref: barsRef, style: { alignItems: 'flex-end', gap: GAP } }, bars.map((h, i) => (react_1.default.createElement(react_drm_1.Box, { key: i, style: { width: BAR_W, height: h, backgroundColor: isActive ? BAR_COLORS[i] : theme_1.SELECTED_THEME.divider } }))))));
}
// ── Pomodoro ──────────────────────────────────────────────────────────────────
const POMO_R = 15;
const POMO_CIRC = 2 * Math.PI * POMO_R;
function PomodoroSection() {
    const [elapsed, setElapsed] = (0, jotai_1.useAtom)(pomodoro_1.pomoElapsedAtom);
    const [running, setRunning] = (0, jotai_1.useAtom)(pomodoro_1.pomoRunningAtom);
    const [sessions, setSessions] = (0, jotai_1.useAtom)(pomodoro_1.pomoSessionsAtom);
    const [flash, setFlash] = (0, jotai_1.useAtom)(pomodoro_1.pomoFlashAtom);
    // Ring fills over current 25-min block
    const sessionProgress = elapsed === 0 ? 0 : (elapsed % pomodoro_1.POMO_SESSION) / pomodoro_1.POMO_SESSION;
    const dash = (sessionProgress * POMO_CIRC).toFixed(1);
    const gap = POMO_CIRC.toFixed(1);
    // Stopwatch display: MM:SS up to 99:59, then H:MM
    const totalMins = Math.floor(elapsed / 60);
    const secs = elapsed % 60;
    const display = totalMins < 100
        ? `${String(totalMins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
        : `${Math.floor(totalMins / 60)}:${String(totalMins % 60).padStart(2, '0')}`;
    const ringColor = flash ? theme_1.SELECTED_THEME.success : running ? theme_1.SELECTED_THEME.info : elapsed > 0 ? theme_1.SELECTED_THEME.textSecondary : theme_1.SELECTED_THEME.divider;
    const timeColor = flash ? theme_1.SELECTED_THEME.success : running ? theme_1.SELECTED_THEME.info : elapsed > 0 ? theme_1.SELECTED_THEME.textSecondary : theme_1.SELECTED_THEME.textDisabled;
    const label = flash ? `session ${sessions} done!`
        : !running && elapsed === 0 ? 'tap to start'
            : running ? 'focus' : 'paused';
    const labelColor = flash ? theme_1.SELECTED_THEME.success : theme_1.SELECTED_THEME.textSecondary;
    // Dots: fill per session within each 4-session cycle; flash shows all 4 filled
    const filledDots = flash && sessions % 4 === 0 && sessions > 0 ? 4 : sessions % 4;
    function toggle() { setRunning(r => !r); }
    function reset() { setElapsed(0); setRunning(false); setSessions(0); setFlash(false); }
    return (react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 2, gap: 8 } },
        react_1.default.createElement(react_drm_1.Button, { onClick: toggle, color: "transparent", activeColor: theme_1.SELECTED_THEME.divider, style: { alignItems: 'center', justifyContent: 'center', gap: 8 } },
            react_1.default.createElement("svg", { width: 38, height: 38, viewBox: "0 0 38 38" },
                react_1.default.createElement("circle", { cx: 19, cy: 19, r: POMO_R, fill: "none", stroke: theme_1.SELECTED_THEME.divider, strokeWidth: 3 }),
                react_1.default.createElement("circle", { cx: 19, cy: 19, r: POMO_R, fill: "none", stroke: ringColor, strokeWidth: 3, strokeDasharray: `${dash} ${gap}`, strokeLinecap: "round", transform: "rotate(-90 19 19)" })),
            react_1.default.createElement(react_drm_1.Text, { style: { fontSize: 28, color: timeColor } }, display),
            react_1.default.createElement(react_drm_1.Text, { style: { fontSize: 18, color: labelColor } }, label)),
        (running || elapsed > 0) && (react_1.default.createElement(react_drm_1.Button, { onClick: reset, color: 'transparent', activeColor: theme_1.SELECTED_THEME.divider, width: 38, height: 38, style: { alignItems: 'center', justifyContent: 'center' } },
            react_1.default.createElement(md_1.MdReplay, { style: { width: 38, height: 38 }, fill: theme_1.SELECTED_THEME.textSecondary, stroke: "none" })))));
}
// ── Main ──────────────────────────────────────────────────────────────────────
function SystemBar({ width, height }) {
    const { go } = (0, layers_1.useLayers)();
    const battery = (0, useBattery_1.useBattery)();
    const [s, setS] = (0, react_1.useState)({
        cores: new Array(NUM_CORES).fill(0), mem: readMem(), temp: readTemp(), fanRpm: readFanRpm(),
        netRx: 0, netTx: 0, iface: '',
        rxHist: new Array(HIST_LEN).fill(0), txHist: new Array(HIST_LEN).fill(0),
        uptime: readUptime(), time: new Date(),
    });
    (0, react_1.useEffect)(() => {
        let prevCpu = tickCpu(), prevNet = tickNet(), prevTime = Date.now();
        // All rolling histories live here (not in child effects) so one poll = one
        // commit. A child effect pushing history adds a second render+blit per tick,
        // which showed up as a hitch in the audio bars on the stats timer.
        let rxHist = new Array(HIST_LEN).fill(0), txHist = new Array(HIST_LEN).fill(0);
        const id = setInterval(() => {
            try {
                const nextCpu = tickCpu(), nextNet = tickNet(), now = Date.now();
                const dt = Math.max(0.2, (now - prevTime) / 1000);
                // Rate is computed from the active interface's own prev/next counters, so switching
                // adapters (e.g. unplugging the tether) never subtracts two different interfaces.
                const cur = nextNet.counters.get(nextNet.iface), prev = prevNet.counters.get(nextNet.iface);
                const netRx = cur && prev ? Math.max(0, Math.round((cur.rx - prev.rx) / dt)) : 0;
                const netTx = cur && prev ? Math.max(0, Math.round((cur.tx - prev.tx) / dt)) : 0;
                rxHist = pushHist(rxHist, netRx);
                txHist = pushHist(txHist, netTx);
                setS({
                    cores: calcUsage(prevCpu, nextCpu), mem: readMem(), temp: readTemp(), fanRpm: readFanRpm(),
                    netRx, netTx, iface: nextNet.iface, rxHist, txHist,
                    uptime: readUptime(), time: new Date(),
                });
                prevCpu = nextCpu;
                prevNet = nextNet;
                prevTime = now;
            }
            catch { /**/ }
        }, configLoader_1.SYSTEMBAR.statsPollMs);
        return () => clearInterval(id);
    }, []);
    return (react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, gap: 10 } },
        react_1.default.createElement(BackButton_1.BackButton, { animation: "slide-down" }),
        react_1.default.createElement(Sep, null),
        react_1.default.createElement(PomodoroSection, null),
        react_1.default.createElement(Sep, null),
        react_1.default.createElement(AudioVisSection, null),
        react_1.default.createElement(Sep, null),
        react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'center', gap: 8 } },
            react_1.default.createElement(CpuMod, { cores: s.cores }),
            react_1.default.createElement(MemMod, { used: s.mem.used, total: s.mem.total }),
            react_1.default.createElement(TempMod, { temp: s.temp, fanRpm: s.fanRpm }),
            react_1.default.createElement(NetMod, { rx: s.netRx, tx: s.netTx, iface: s.iface, rxHist: s.rxHist, txHist: s.txHist }),
            battery && react_1.default.createElement(BatMod, { bat: battery }),
            react_1.default.createElement(ClockMod, { time: s.time }))));
}
