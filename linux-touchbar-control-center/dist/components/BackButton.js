"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BackButton = BackButton;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
const md_1 = require("react-icons/md");
const layers_1 = require("../layers");
function BackButton({ to = 'splitted', animation, switchOptions, size = 48, }) {
    const { go } = (0, layers_1.useLayers)();
    return (react_1.default.createElement(react_drm_1.Button, { width: 60, height: 60, color: "#000", activeColor: "#000", style: { alignItems: 'center', justifyContent: 'center' }, onClick: () => go(to, switchOptions ?? animation) },
        react_1.default.createElement(md_1.MdCancel, { style: { width: size, height: size }, fill: "#cccccc", stroke: "none" })));
}
