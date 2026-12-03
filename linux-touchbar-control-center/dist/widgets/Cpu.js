"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Cpu = Cpu;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
const md_1 = require("react-icons/md");
const useCpuUsage_1 = require("../lib/hooks/useCpuUsage");
function colorFor(pct) {
    if (pct >= 85)
        return '#ef4444';
    if (pct >= 60)
        return '#fde047';
    return '#e5e7eb';
}
function Cpu() {
    const pct = (0, useCpuUsage_1.useCpuUsage)();
    const color = pct === null ? '#64748b' : colorFor(pct);
    return (react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'center', gap: 5 } },
        react_1.default.createElement(react_drm_1.Box, { style: { width: 18, height: 18, alignItems: 'center', justifyContent: 'center' } },
            react_1.default.createElement(md_1.MdMemory, { style: { width: 18, height: 18 }, fill: color, stroke: "none" })),
        react_1.default.createElement(react_drm_1.Text, { style: { color, fontSize: 14, fontWeight: '600' } }, pct === null ? '--%' : `${pct}%`)));
}
