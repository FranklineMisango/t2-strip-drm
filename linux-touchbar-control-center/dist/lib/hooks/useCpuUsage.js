"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useCpuUsage = useCpuUsage;
const react_1 = require("react");
const fs_1 = require("fs");
function tickCpu() {
    const lines = (0, fs_1.readFileSync)('/proc/stat', 'utf8').split('\n').filter(l => /^cpu\s/.test(l));
    const n = lines[0].split(/\s+/).slice(1).map(Number);
    return { total: n.reduce((s, v) => s + v, 0), idle: n[3] + (n[4] ?? 0) };
}
const POLL_MS = 2000;
/** Overall CPU usage 0-100, or null until the second sample lands. */
function useCpuUsage() {
    const [pct, setPct] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => {
        let prev = tickCpu();
        const id = setInterval(() => {
            const cur = tickCpu();
            const dt = cur.total - prev.total, di = cur.idle - prev.idle;
            prev = cur;
            setPct(dt > 0 ? Math.max(0, Math.min(100, Math.round(100 * (1 - di / dt)))) : 0);
        }, POLL_MS);
        return () => clearInterval(id);
    }, []);
    return pct;
}
