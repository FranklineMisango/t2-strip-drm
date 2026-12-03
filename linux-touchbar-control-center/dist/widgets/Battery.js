"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Battery = Battery;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
const md_1 = require("react-icons/md");
const useBattery_1 = require("../lib/hooks/useBattery");
const BARS = [md_1.MdBattery0Bar, md_1.MdBattery1Bar, md_1.MdBattery2Bar, md_1.MdBattery3Bar, md_1.MdBattery4Bar, md_1.MdBattery5Bar, md_1.MdBattery6Bar];
function Battery() {
    const bat = (0, useBattery_1.useBattery)();
    if (!bat) {
        return (react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'center', gap: 5 } },
            react_1.default.createElement(react_drm_1.Box, { style: { width: 18, height: 18, alignItems: 'center', justifyContent: 'center' } },
                react_1.default.createElement(md_1.MdBatteryUnknown, { style: { width: 18, height: 18 }, fill: "#64748b", stroke: "none" })),
            react_1.default.createElement(react_drm_1.Text, { style: { color: '#64748b', fontSize: 14, fontWeight: '600' } }, "--%")));
    }
    const color = (0, useBattery_1.batteryColor)(bat);
    const Icon = bat.state === 'Charging' ? md_1.MdBatteryChargingFull
        : bat.pct <= 10 ? md_1.MdBatteryAlert
            : BARS[Math.round((bat.pct / 100) * 6)];
    return (react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'center', gap: 5 } },
        react_1.default.createElement(react_drm_1.Box, { style: { width: 18, height: 18, alignItems: 'center', justifyContent: 'center' } },
            react_1.default.createElement(Icon, { style: { width: 18, height: 18 }, fill: color, stroke: "none" })),
        react_1.default.createElement(react_drm_1.Text, { style: { color, fontSize: 14, fontWeight: '600' } }, `${bat.pct}%`)));
}
