"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.layerConfig = void 0;
exports.default = ActiveWindowPanel;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
const layers_1 = require("../../layers");
const useActiveWindow_1 = require("../../lib/hooks/useActiveWindow");
exports.layerConfig = { animation: 'fade' };
// const APP_ROOT = process.cwd();
// const BOOT_GIF_PATH = path.join(APP_ROOT, 'public', 'wildcat2.gif');
const ACCENT = {
    firefox: '#f97316',
    'firefox-esr': '#f97316',
    chromium: '#4285f4',
    'google-chrome': '#4285f4',
    brave: '#fb923c',
    code: '#3b82f6',
    'code-oss': '#3b82f6',
    vscodium: '#3b82f6',
    kitty: '#22c55e',
    alacritty: '#22c55e',
    foot: '#22c55e',
    wezterm: '#22c55e',
    spotify: '#1db954',
    discord: '#5865f2',
    steam: '#4a9dd4',
    thunar: '#64b5f6',
    nautilus: '#64b5f6',
    'org.kde.dolphin': '#1d99f3',
    obsidian: '#7c3aed',
    mpv: '#f59e0b',
    vlc: '#f97316',
    telegram: '#29b6f6',
    telegramdesktop: '#29b6f6',
    gimp: '#9b59b6',
    inkscape: '#e8a020',
    blender: '#ea7600',
};
function accentColor(cls) {
    return ACCENT[cls.toLowerCase()] ?? '#38bdf8';
}
function ActiveWindowPanel({ width, height }) {
    const { next } = (0, layers_1.useLayers)();
    const { title, class: cls } = (0, useActiveWindow_1.useActiveWindow)();
    const color = accentColor(cls);
    return (react_1.default.createElement(react_drm_1.Button, { width: width, height: height, color: "transparent", activeColor: "transparent" },
        react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, borderRadius: 10, justifyContent: 'center' } },
            react_1.default.createElement(react_drm_1.Box, { style: { width: 200, justifyContent: 'center', flexDirection: 'column' } }))));
}
