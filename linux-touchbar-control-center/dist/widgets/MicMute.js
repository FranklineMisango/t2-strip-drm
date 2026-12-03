"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MicMute = MicMute;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
const md_1 = require("react-icons/md");
const useMicMute_1 = require("../lib/hooks/useMicMute");
/**
 * The one widget here that's a control, not just a readout — tap to toggle.
 * A nested Button, same as the earlier per-widget remove/exit controls —
 * the outer DraggableWidget Button has no onClick of its own, so this tap
 * is captured cleanly regardless of edit mode. Transparent fill so it reads
 * as a plain icon rather than a button-within-a-button.
 */
function MicMute() {
    const { muted, toggle } = (0, useMicMute_1.useMicMute)();
    const color = muted ? '#ef4444' : '#4ade80';
    const Icon = muted ? md_1.MdMicOff : md_1.MdMic;
    return (react_1.default.createElement(react_drm_1.Button, { width: 26, height: 26, color: "#00000000", activeColor: "#00000000", style: { alignItems: 'center', justifyContent: 'center' }, onClick: toggle },
        react_1.default.createElement(Icon, { style: { width: 20, height: 20 }, fill: color, stroke: "none" })));
}
