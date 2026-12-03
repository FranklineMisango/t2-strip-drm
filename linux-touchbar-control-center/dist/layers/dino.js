"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DinoLayer = DinoLayer;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
const BackButton_1 = require("../components/BackButton");
const dino_1 = require("../others/dino");
const BACK_W = 60;
function DinoLayer({ width, height }) {
    const gameW = Math.floor(width / 2) - BACK_W;
    const centerX = BACK_W + Math.floor((width - BACK_W - gameW) / 2);
    return (react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, flexDirection: 'row' } },
        react_1.default.createElement(BackButton_1.BackButton, { to: "games", animation: "slide-right" }),
        react_1.default.createElement(react_drm_1.Box, { x: centerX, y: 0, width: gameW, height: height },
            react_1.default.createElement(dino_1.DinoGame, { width: gameW, height: height }))));
}
