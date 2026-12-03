"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SafeArea = SafeArea;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
function SafeArea({ width, height, fontFamily, children }) {
    return (react_1.default.createElement(react_drm_1.Box, { style: {
            paddingTop: react_drm_1.SAFE_INSET_Y,
            paddingBottom: react_drm_1.SAFE_INSET_Y,
            paddingLeft: react_drm_1.SAFE_INSET_X,
            paddingRight: react_drm_1.SAFE_INSET_X,
            // backgroundColor:"white",
            width, height,
            ...(fontFamily ? { fontFamily } : {}),
        } }, children(width - react_drm_1.SAFE_INSET_X * 2, height - react_drm_1.SAFE_INSET_Y * 2)));
}
