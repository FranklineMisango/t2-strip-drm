"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Ram = Ram;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
const md_1 = require("react-icons/md");
const useMemUsage_1 = require("../lib/hooks/useMemUsage");
function colorFor(pct) {
    if (pct >= 85)
        return '#ef4444';
    if (pct >= 60)
        return '#fde047';
    return '#e5e7eb';
}
function Ram() {
    const mem = (0, useMemUsage_1.useMemUsage)();
    const color = colorFor(mem.pct);
    return (react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'center', gap: 5 } },
        react_1.default.createElement(react_drm_1.Box, { style: { width: 18, height: 18, alignItems: 'center', justifyContent: 'center' } },
            react_1.default.createElement(md_1.MdStorage, { style: { width: 18, height: 18 }, fill: color, stroke: "none" })),
        react_1.default.createElement(react_drm_1.Text, { style: { color, fontSize: 14, fontWeight: '600' } }, `${mem.pct}%`)));
}
