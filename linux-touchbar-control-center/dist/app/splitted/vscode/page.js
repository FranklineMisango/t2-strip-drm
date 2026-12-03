"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.layerConfig = void 0;
exports.default = VsCodePanel;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
exports.layerConfig = { animation: 'fade' };
const md_1 = require("react-icons/md");
const vsc_1 = require("react-icons/vsc");
const useActiveWindow_1 = require("../../../lib/hooks/useActiveWindow");
const useVsCodeKeys_1 = require("../../../lib/hooks/useVsCodeKeys");
const theme_1 = require("../../../lib/theme");
const DIM = theme_1.SELECTED_THEME.textPrimary;
const GROUP_GAP = 12;
const BTN_W = 100;
const ICON_SZ = 30;
// Plain gray, matching BrowserPanel/KonsolePanel/DolphinPanel/VlcPanel — every
// other panel in this app uses the same uniform button color, so this stays
// consistent rather than being the one panel with per-group accent tinting.
// Start/Stop keep their own semantic green/red (not decorative — the same
// green=go/red=stop convention every IDE's debug toolbar uses); STOP_CLR
// matches the danger color BrowserPanel already uses for its close button.
const BTN_BG = theme_1.SELECTED_THEME.surface;
const BTN_ACTIVE_BG = theme_1.SELECTED_THEME.surfaceVariant;
const GROUPS = {
    run: { color: BTN_BG, activeColor: BTN_ACTIVE_BG },
    edit: { color: BTN_BG, activeColor: BTN_ACTIVE_BG },
    commands: { color: BTN_BG, activeColor: BTN_ACTIVE_BG },
};
const START_CLR = { color: BTN_BG, activeColor: BTN_ACTIVE_BG };
const STOP_CLR = { color: BTN_BG, activeColor: BTN_ACTIVE_BG };
function VsCodePanel({ width, height }) {
    const { class: windowClass } = (0, useActiveWindow_1.useActiveWindow)();
    const { run, stop, stepOver, stepInto, stepOut, undo, redo, find, commandPalette, settings, } = (0, useVsCodeKeys_1.useVsCodeKeys)(windowClass);
    function Btn({ onClick, children, group, color, activeColor, radiusLeft = false, radiusRight = false, }) {
        return (react_1.default.createElement(react_drm_1.Button, { color: color ?? GROUPS[group].color, activeColor: activeColor ?? GROUPS[group].activeColor, style: {
                alignItems: 'center',
                justifyContent: 'center',
                width: BTN_W - (theme_1.SELECTED_THEME.borderWidth * 2),
                height: height - (theme_1.SELECTED_THEME.borderWidth * 2),
                marginVertical: theme_1.SELECTED_THEME.borderWidth,
                marginLeft: radiusLeft ? theme_1.SELECTED_THEME.borderWidth : 0,
                marginRight: radiusRight ? theme_1.SELECTED_THEME.borderWidth : 0,
                borderTopLeftRadius: radiusLeft ? 10 : 0,
                borderBottomLeftRadius: radiusLeft ? 10 : 0,
                borderTopRightRadius: radiusRight ? 10 : 0,
                borderBottomRightRadius: radiusRight ? 10 : 0,
            }, onClick: onClick }, children));
    }
    return (react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, flexDirection: 'row', gap: GROUP_GAP } },
        react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', gap: theme_1.SELECTED_THEME.borderWidth, backgroundColor: theme_1.SELECTED_THEME.border, borderWidth: theme_1.SELECTED_THEME.borderWidth, borderColor: theme_1.SELECTED_THEME.border, borderRadius: 10 } },
            react_1.default.createElement(Btn, { onClick: run, group: "run", color: START_CLR.color, activeColor: START_CLR.activeColor, radiusLeft: true },
                react_1.default.createElement(vsc_1.VscDebugStart, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DIM, stroke: "none" })),
            react_1.default.createElement(Btn, { onClick: stop, group: "run", color: STOP_CLR.color, activeColor: STOP_CLR.activeColor },
                react_1.default.createElement(vsc_1.VscDebugStop, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DIM, stroke: "none" })),
            react_1.default.createElement(Btn, { onClick: stepOver, group: "run" },
                react_1.default.createElement(vsc_1.VscDebugStepOver, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DIM, stroke: "none" })),
            react_1.default.createElement(Btn, { onClick: stepInto, group: "run" },
                react_1.default.createElement(vsc_1.VscDebugStepInto, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DIM, stroke: "none" })),
            react_1.default.createElement(Btn, { onClick: stepOut, group: "run", radiusRight: true },
                react_1.default.createElement(vsc_1.VscDebugStepOut, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DIM, stroke: "none" }))),
        react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', gap: theme_1.SELECTED_THEME.borderWidth, backgroundColor: theme_1.SELECTED_THEME.border, borderWidth: theme_1.SELECTED_THEME.borderWidth, borderColor: theme_1.SELECTED_THEME.border, borderRadius: 10 } },
            react_1.default.createElement(Btn, { onClick: undo, group: "edit", radiusLeft: true },
                react_1.default.createElement(md_1.MdUndo, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DIM, stroke: "none" })),
            react_1.default.createElement(Btn, { onClick: redo, group: "edit" },
                react_1.default.createElement(md_1.MdRedo, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DIM, stroke: "none" })),
            react_1.default.createElement(Btn, { onClick: find, group: "edit", radiusRight: true },
                react_1.default.createElement(md_1.MdSearch, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DIM, stroke: "none" }))),
        react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', gap: theme_1.SELECTED_THEME.borderWidth, backgroundColor: theme_1.SELECTED_THEME.border, borderWidth: theme_1.SELECTED_THEME.borderWidth, borderColor: theme_1.SELECTED_THEME.border, borderRadius: 10 } },
            react_1.default.createElement(Btn, { onClick: commandPalette, group: "commands", radiusLeft: true },
                react_1.default.createElement(md_1.MdKeyboardCommandKey, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DIM, stroke: "none" })),
            react_1.default.createElement(Btn, { onClick: settings, group: "commands", radiusRight: true },
                react_1.default.createElement(vsc_1.VscGear, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DIM, stroke: "none" })))));
}
