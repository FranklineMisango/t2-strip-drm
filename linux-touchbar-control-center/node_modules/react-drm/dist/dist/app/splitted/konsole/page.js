"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.layerConfig = void 0;
exports.default = KonsolePanel;
const react_1 = __importDefault(require("react"));
exports.layerConfig = { animation: 'fade' };
const react_drm_1 = require("react-drm");
const md_1 = require("react-icons/md");
const useKonsole_1 = require("../../../lib/hooks/useKonsole");
const theme_1 = require("../../../lib/theme");
const PRIMARY = theme_1.SELECTED_THEME.primary;
const ERROR = theme_1.SELECTED_THEME.error;
const TEXT_PRIMARY = theme_1.SELECTED_THEME.textPrimary;
const DIM = theme_1.SELECTED_THEME.textPrimary;
const CHIP_W = 110;
const CHIP_GAP = 4;
function KonsolePanel({ width, height }) {
    const { connected, tabCount, activeTabIdx, status, suggestions, newTab, closeTab, nextTab, prevTab, sendSuggestion, } = (0, useKonsole_1.useKonsole)();
    const ICON_SZ = 32;
    const DOT_SZ = 8;
    const middleW = Math.round(width * 0.65);
    function Btn({ onClick, children, accent }) {
        return (react_1.default.createElement(react_drm_1.Button, { color: theme_1.SELECTED_THEME.surface, activeColor: theme_1.SELECTED_THEME.surfaceVariant ?? PRIMARY, style: { height, alignItems: 'center', justifyContent: 'center', borderRadius: 10, flex: 1, borderColor: theme_1.SELECTED_THEME.border, borderWidth: theme_1.SELECTED_THEME.borderWidth }, onClick: onClick }, children));
    }
    function Sep() {
        return react_1.default.createElement(react_drm_1.Box, { style: { width: 1, height: height - 16, backgroundColor: theme_1.SELECTED_THEME.border, marginLeft: 2, marginRight: 2 } });
    }
    if (!connected) {
        return (react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, alignItems: 'center', justifyContent: 'center' } },
            react_1.default.createElement(react_drm_1.Text, { color: DIM, fontSize: 12 }, "Konsole not running")));
    }
    const dotColor = status.isRunning ? ERROR : PRIMARY;
    const statusText = status.isRunning ? status.foregroundCmd : status.cwd;
    const CHIP_RENDER_W = CHIP_W * 3;
    const ICON_BOX_W = 24;
    return (react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, flexDirection: 'row', gap: 4 } },
        react_1.default.createElement(Btn, { onClick: prevTab },
            react_1.default.createElement(md_1.MdChevronLeft, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DIM, stroke: "none" })),
        react_1.default.createElement(react_drm_1.Box, { style: { width: 40, alignItems: 'center', justifyContent: 'center' } },
            react_1.default.createElement(react_drm_1.Text, { color: DIM, fontSize: 11 }, tabCount > 0 ? `${activeTabIdx + 1}/${tabCount}` : '–')),
        react_1.default.createElement(Btn, { onClick: nextTab },
            react_1.default.createElement(md_1.MdChevronRight, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DIM, stroke: "none" })),
        react_1.default.createElement(Sep, null),
        suggestions.length > 0 ? (react_1.default.createElement(react_drm_1.Box, { style: { width: middleW, overflow: 'scroll', flexDirection: 'row' } },
            react_1.default.createElement(react_drm_1.Box, { style: { width: ICON_BOX_W, alignItems: 'center', justifyContent: 'center' } },
                react_1.default.createElement(react_drm_1.Text, { color: TEXT_PRIMARY, fontSize: 11 }, "\u276F")),
            suggestions.map((s, i) => {
                return (react_1.default.createElement(react_drm_1.Button, { key: i, color: s.execute ? theme_1.SELECTED_THEME.surface : theme_1.SELECTED_THEME.surfaceVariant, activeColor: theme_1.SELECTED_THEME.surfaceVariant, style: { width: CHIP_RENDER_W, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: CHIP_GAP, borderColor: theme_1.SELECTED_THEME.border, borderWidth: theme_1.SELECTED_THEME.borderWidth }, onClick: () => sendSuggestion(s) },
                    react_1.default.createElement(react_drm_1.Text, { color: theme_1.SELECTED_THEME.textPrimary, fontSize: 13 }, s.cmd.length > 20 ? s.cmd.slice(0, 20) + '…' : s.cmd)));
            }))) : (react_1.default.createElement(react_drm_1.Box, { style: { width: middleW, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 8 } },
            react_1.default.createElement(react_drm_1.Box, { style: { width: DOT_SZ, height: DOT_SZ, borderRadius: DOT_SZ / 2, backgroundColor: dotColor } }),
            react_1.default.createElement(react_drm_1.Text, { color: dotColor, fontSize: 12 }, statusText || '…'))),
        react_1.default.createElement(Sep, null),
        react_1.default.createElement(Btn, { onClick: newTab, accent: PRIMARY },
            react_1.default.createElement(md_1.MdAdd, { style: { width: ICON_SZ, height: ICON_SZ }, fill: theme_1.SELECTED_THEME.success, stroke: "none" })),
        react_1.default.createElement(Btn, { onClick: closeTab, accent: theme_1.SELECTED_THEME.error },
            react_1.default.createElement(md_1.MdClose, { style: { width: ICON_SZ, height: ICON_SZ }, fill: theme_1.SELECTED_THEME.error, stroke: "none" }))));
}
