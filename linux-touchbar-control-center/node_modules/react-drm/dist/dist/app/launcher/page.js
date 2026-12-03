"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.layerConfig = void 0;
exports.default = Launcher;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
const BackButton_1 = require("../../components/BackButton");
const TouchBarLauncher_1 = require("../../components/launcher/TouchBarLauncher");
exports.layerConfig = {
    leaving: { outAnim: 'slide-down' },
    entering: { inAnim: 'slide-up' },
};
const BACK_W = 64; // reserved gutter for the back button
const GUTTER = 14; // breathing room between the back button and the launcher row
const EDGE = 6; // inset of the back button from the bar's left edge
/**
 * The system app launcher layer: every installed application as a horizontal,
 * alphabet-scrollable row, with a swipe-to-A–Z navigator. The back button lives
 * in its own reserved slot (fully outside the launcher field's touch surface),
 * which owns all input starting at `offsetX`.
 */
function Launcher({ width, height }) {
    const launcherLeft = EDGE + BACK_W + GUTTER;
    const launcherWidth = Math.max(0, width - launcherLeft);
    return (react_1.default.createElement(react_drm_1.Box, { style: { width, height, flexDirection: 'row', alignItems: 'center' } },
        react_1.default.createElement(react_drm_1.Box, { style: {
                position: 'absolute', left: EDGE, top: 0, width: BACK_W, height,
                alignItems: 'center', justifyContent: 'center',
            } },
            react_1.default.createElement(BackButton_1.BackButton, { to: "splitted", animation: "slide-down" })),
        react_1.default.createElement(react_drm_1.Box, { style: { position: 'absolute', left: launcherLeft, top: 0, width: launcherWidth, height } },
            react_1.default.createElement(TouchBarLauncher_1.TouchBarLauncher, { width: launcherWidth, height: height, offsetX: launcherLeft }))));
}
