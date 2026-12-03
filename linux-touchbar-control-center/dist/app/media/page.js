"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.layerConfig = void 0;
exports.default = MediaScreen;
const react_1 = __importDefault(require("react"));
const path_1 = __importDefault(require("path"));
const react_drm_1 = require("react-drm");
const md_1 = require("react-icons/md");
const BackButton_1 = require("../../components/BackButton");
const keyInjector_1 = require("../../lib/services/keyInjector");
const theme_1 = require("../../lib/theme");
exports.layerConfig = {
    leaving: { outAnim: 'slide-right' },
    entering: { inAnim: 'slide-left' },
};
// app/media/page.tsx sits two levels under its own root in both trees
// (linux-touchbar-control-center/app/media in dev, dist/app/media once
// built, with assets/ copied alongside dist/ at build time) — same relative
// depth either way, so one formula covers both instead of a dev/built branch.
const KBD_ILLUM_DOWN_ICON = path_1.default.join(__dirname, '..', '..', 'assets', 'kbd_illum_down.svg');
const KBD_ILLUM_UP_ICON = path_1.default.join(__dirname, '..', '..', 'assets', 'kbd_illum_up.svg');
function run(action) {
    switch (action) {
        case 'BrightnessDown': return keyInjector_1.keys.pressKey(react_drm_1.KEY.BRIGHTNESSDOWN);
        case 'BrightnessUp': return keyInjector_1.keys.pressKey(react_drm_1.KEY.BRIGHTNESSUP);
        case 'MicMute': return keyInjector_1.keys.pressKey(react_drm_1.KEY.MICMUTE);
        case 'Search': return keyInjector_1.keys.pressKey(react_drm_1.KEY.SEARCH);
        case 'IllumDown': return keyInjector_1.keys.pressKey(react_drm_1.KEY.KBDILLUMDOWN);
        case 'IllumUp': return keyInjector_1.keys.pressKey(react_drm_1.KEY.KBDILLUMUP);
        case 'PreviousSong': return keyInjector_1.keys.pressKey(react_drm_1.KEY.PREVIOUSSONG);
        case 'PlayPause': return keyInjector_1.keys.pressKey(react_drm_1.KEY.PLAYPAUSE);
        case 'NextSong': return keyInjector_1.keys.pressKey(react_drm_1.KEY.NEXTSONG);
        case 'Mute': return keyInjector_1.keys.pressKey(react_drm_1.KEY.MUTE);
        case 'VolumeDown': return keyInjector_1.keys.pressKey(react_drm_1.KEY.VOLUMEDOWN);
        case 'VolumeUp': return keyInjector_1.keys.pressKey(react_drm_1.KEY.VOLUMEUP);
        case 'AllApplications': return keyInjector_1.keys.pressKey(react_drm_1.KEY.LEFTMETA);
    }
}
// ── Component ──────────────────────────────────────────────────────────────────
const ICON_SIZE = 30;
function ToolBtn({ onClick, children }) {
    return (react_1.default.createElement(react_drm_1.Button, { color: theme_1.SELECTED_THEME.surface, activeColor: theme_1.SELECTED_THEME.surfaceVariant, style: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderColor: theme_1.SELECTED_THEME.border, borderWidth: theme_1.SELECTED_THEME.borderWidth }, onClick: onClick }, children));
}
function MediaScreen({ width, height }) {
    return (react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, gap: 30 } },
        react_1.default.createElement(BackButton_1.BackButton, { animation: "slide-right" }),
        react_1.default.createElement(react_drm_1.Box, { style: { flexGrow: 2, gap: 6 } },
            react_1.default.createElement(ToolBtn, { onClick: () => run('BrightnessDown') },
                react_1.default.createElement(md_1.MdBrightness4, { style: { width: ICON_SIZE, height: ICON_SIZE }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" })),
            react_1.default.createElement(ToolBtn, { onClick: () => run('BrightnessUp') },
                react_1.default.createElement(md_1.MdBrightness7, { style: { width: ICON_SIZE, height: ICON_SIZE }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" }))),
        react_1.default.createElement(react_drm_1.Box, { style: { flexGrow: 1 } },
            react_1.default.createElement(ToolBtn, { onClick: () => run('MicMute') },
                react_1.default.createElement(md_1.MdMicOff, { style: { width: ICON_SIZE, height: ICON_SIZE }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" }))),
        react_1.default.createElement(react_drm_1.Box, { style: { flexGrow: 1 } },
            react_1.default.createElement(ToolBtn, { onClick: () => run('Search') },
                react_1.default.createElement(md_1.MdSearch, { style: { width: ICON_SIZE, height: ICON_SIZE }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" }))),
        react_1.default.createElement(react_drm_1.Box, { style: { flexGrow: 2, gap: 6 } },
            react_1.default.createElement(ToolBtn, { onClick: () => run('IllumDown') },
                react_1.default.createElement(react_drm_1.Svg, { src: KBD_ILLUM_DOWN_ICON, width: ICON_SIZE, height: ICON_SIZE })),
            react_1.default.createElement(ToolBtn, { onClick: () => run('IllumUp') },
                react_1.default.createElement(react_drm_1.Svg, { src: KBD_ILLUM_UP_ICON, width: ICON_SIZE, height: ICON_SIZE }))),
        react_1.default.createElement(react_drm_1.Box, { style: { flexGrow: 3, gap: 6 } },
            react_1.default.createElement(ToolBtn, { onClick: () => run('PreviousSong') },
                react_1.default.createElement(md_1.MdSkipPrevious, { style: { width: ICON_SIZE, height: ICON_SIZE }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" })),
            react_1.default.createElement(ToolBtn, { onClick: () => run('PlayPause') },
                react_1.default.createElement(md_1.MdPlayArrow, { style: { width: ICON_SIZE, height: ICON_SIZE }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" })),
            react_1.default.createElement(ToolBtn, { onClick: () => run('NextSong') },
                react_1.default.createElement(md_1.MdSkipNext, { style: { width: ICON_SIZE, height: ICON_SIZE }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" }))),
        react_1.default.createElement(react_drm_1.Box, { style: { flexGrow: 3, gap: 6 } },
            react_1.default.createElement(ToolBtn, { onClick: () => run('Mute') },
                react_1.default.createElement(md_1.MdVolumeOff, { style: { width: ICON_SIZE, height: ICON_SIZE }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" })),
            react_1.default.createElement(ToolBtn, { onClick: () => run('VolumeDown') },
                react_1.default.createElement(md_1.MdVolumeDown, { style: { width: ICON_SIZE, height: ICON_SIZE }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" })),
            react_1.default.createElement(ToolBtn, { onClick: () => run('VolumeUp') },
                react_1.default.createElement(md_1.MdVolumeUp, { style: { width: ICON_SIZE, height: ICON_SIZE }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" }))),
        react_1.default.createElement(react_drm_1.Box, { style: { flexGrow: 1 } },
            react_1.default.createElement(ToolBtn, { onClick: () => run('AllApplications') },
                react_1.default.createElement(md_1.MdApps, { style: { width: ICON_SIZE, height: ICON_SIZE }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" })))));
}
