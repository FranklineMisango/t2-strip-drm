"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ActiveWindowTitle = ActiveWindowTitle;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
const useActiveWindow_1 = require("../lib/hooks/useActiveWindow");
/**
 * Custom Layer's Active Window widget — shows the focused window's title
 * (falls back to its class, then a dash when nothing is focused). Shares
 * the single compositor connection via useActiveWindow(); see lib/activeWindow/
 * and ACTIVE_WINDOW in config.ts.
 */
function ActiveWindowTitle() {
    const { title, class: windowClass } = (0, useActiveWindow_1.useActiveWindow)();
    const label = title || windowClass || '—';
    return (react_1.default.createElement(react_drm_1.Text, { style: { color: '#e5e7eb', fontSize: 13 } }, label));
}
