"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Cava = Cava;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
const useCavaBars_1 = require("../lib/hooks/useCavaBars");
const config_blueprint_1 = require("../config.blueprint");
const BAR_W = 5;
const GAP = 2;
const MAX_H = 20;
// Same orange (bass) → cyan (treble) gradient as systembar's visualizer.
function colorFor(i, n) {
    const t = n > 1 ? i / (n - 1) : 0;
    const r = Math.round(249 - t * 215);
    const g = Math.round(115 + t * 96);
    const b = Math.round(22 + t * 216);
    const hex = (v) => Math.min(255, Math.max(0, v)).toString(16).padStart(2, '0');
    return `#${hex(r)}${hex(g)}${hex(b)}`;
}
const CAVA_BARS = config_blueprint_1.CAVA.bars;
function Cava({ width }) {
    const { barsRef, bars, isActive, BAR_COLORS } = (0, useCavaBars_1.useCavaBars)();
    console.log(width);
    return (
    // Fixed height, not auto — bar heights change every frame, and letting
    // the container re-size with them would make the whole widget jitter
    // vertically as it re-centers inside DraggableWidget's Button each frame.
    react_1.default.createElement(react_drm_1.Box, { style: { alignItems: 'flex-end', width, paddingHorizontal: 8 } },
        react_1.default.createElement(react_drm_1.Box, { ref: barsRef, style: { alignItems: 'flex-end', gap: GAP } }, bars.map((h, i) => (react_1.default.createElement(react_drm_1.Box, { key: i, style: { width: ((width - 2 * (CAVA_BARS - 1) - 16) / CAVA_BARS), height: h, backgroundColor: isActive ? BAR_COLORS[i] : '#1e293b' } }))))));
}
