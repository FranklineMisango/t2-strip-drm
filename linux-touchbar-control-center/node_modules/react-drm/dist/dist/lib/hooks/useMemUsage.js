"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useMemUsage = useMemUsage;
const react_1 = require("react");
const fs_1 = require("fs");
function readMem() {
    const txt = (0, fs_1.readFileSync)('/proc/meminfo', 'utf8');
    const kv = (k) => parseInt(txt.match(new RegExp(`^${k}:\\s+(\\d+)`, 'm'))?.[1] ?? '0');
    const totalKiB = kv('MemTotal');
    const usedKiB = totalKiB - kv('MemAvailable');
    return {
        usedGiB: usedKiB / 1024 / 1024,
        totalGiB: totalKiB / 1024 / 1024,
        pct: totalKiB > 0 ? Math.round((usedKiB / totalKiB) * 100) : 0,
    };
}
const POLL_MS = 3000;
function useMemUsage() {
    const [mem, setMem] = (0, react_1.useState)(() => readMem());
    (0, react_1.useEffect)(() => {
        const id = setInterval(() => setMem(readMem()), POLL_MS);
        return () => clearInterval(id);
    }, []);
    return mem;
}
