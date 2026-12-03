"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GamesLayer = GamesLayer;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
const md_1 = require("react-icons/md");
const BackButton_1 = require("../components/BackButton");
const _1 = require(".");
function GamesLayer({ width, height }) {
    const { go } = (0, _1.useLayers)();
    return (react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, gap: 6 } },
        react_1.default.createElement(BackButton_1.BackButton, { to: "splitted", animation: "slide-right" }),
        react_1.default.createElement(react_drm_1.Button, { color: "#1a1a2e", activeColor: "#16213e", style: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 10 }, onClick: () => go('dino', 'slide-left') },
            react_1.default.createElement(md_1.MdSportsEsports, { style: { width: 28, height: 28 }, fill: "#4ade80", stroke: "none" }),
            react_1.default.createElement(react_drm_1.Text, { color: "#4ade80", fontSize: 16, fontFamily: "IosevkaTerm Nerd Font" }, "DINO")),
        react_1.default.createElement(react_drm_1.Button, { color: "#1a1a2e", activeColor: "#16213e", style: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 10 }, onClick: () => go('piano', 'slide-left') },
            react_1.default.createElement(md_1.MdPiano, { style: { width: 28, height: 28 }, fill: "#a78bfa", stroke: "none" }),
            react_1.default.createElement(react_drm_1.Text, { color: "#a78bfa", fontSize: 16, fontFamily: "IosevkaTerm Nerd Font" }, "PIANO")),
        react_1.default.createElement(react_drm_1.Button, { color: "#1a1a2e", activeColor: "#16213e", style: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 10 }, onClick: () => go('pong', 'slide-left') },
            react_1.default.createElement(md_1.MdSportsTennis, { style: { width: 28, height: 28 }, fill: "#38bdf8", stroke: "none" }),
            react_1.default.createElement(react_drm_1.Text, { color: "#38bdf8", fontSize: 16, fontFamily: "IosevkaTerm Nerd Font" }, "PONG"))));
}
