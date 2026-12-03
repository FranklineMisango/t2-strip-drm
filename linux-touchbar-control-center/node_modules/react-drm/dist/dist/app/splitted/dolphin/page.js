"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.layerConfig = void 0;
exports.default = DolphinPanel;
const react_1 = __importDefault(require("react"));
const react_drm_1 = require("react-drm");
exports.layerConfig = { animation: 'fade' };
const md_1 = require("react-icons/md");
const useDolphin_1 = require("../../../lib/hooks/useDolphin");
const theme_1 = require("../../../lib/theme");
const ACCENT = theme_1.SELECTED_THEME.primary;
const DIM = theme_1.SELECTED_THEME.textPrimary;
const DISABLED = theme_1.SELECTED_THEME.textDisabled;
const DEL_CLR = theme_1.SELECTED_THEME.error;
const BTN_W = 56;
const CHIP_W = 140;
function DolphinPanel({ width, height }) {
    const { connected, state, places, trigger, openDir } = (0, useDolphin_1.useDolphin)();
    const ICON_SZ = Math.round(height * 0.55);
    if (!connected) {
        return (react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 8, gap: 10 } },
            react_1.default.createElement(react_drm_1.Box, { style: { width: 3, height: 34, borderRadius: 10, backgroundColor: ACCENT } }),
            react_1.default.createElement(react_drm_1.Text, { color: DIM, fontSize: 14 }, "Dolphin \u2014 waiting for D-Bus\u2026")));
    }
    function Btn({ onClick, enabled = true, children }) {
        return (react_1.default.createElement(react_drm_1.Button
        // width={BTN_W}
        , { 
            // width={BTN_W}
            color: theme_1.SELECTED_THEME.surface, activeColor: theme_1.SELECTED_THEME.surfaceVariant, style: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderColor: theme_1.SELECTED_THEME.border, borderWidth: theme_1.SELECTED_THEME.borderWidth }, onClick: enabled ? onClick : () => { } }, children));
    }
    function Sep() {
        return react_1.default.createElement(react_drm_1.Box, { style: { width: 1, height: height - 16, backgroundColor: theme_1.SELECTED_THEME.border, marginLeft: 2, marginRight: 2 } });
    }
    return (react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, flexDirection: 'row', gap: 4 } },
        react_1.default.createElement(Btn, { onClick: () => trigger('go_back'), enabled: state.canBack },
            react_1.default.createElement(md_1.MdArrowBack, { style: { width: ICON_SZ, height: ICON_SZ }, fill: state.canBack ? ACCENT : DISABLED, stroke: "none" })),
        react_1.default.createElement(Btn, { onClick: () => trigger('go_forward'), enabled: state.canForward },
            react_1.default.createElement(md_1.MdArrowForward, { style: { width: ICON_SZ, height: ICON_SZ }, fill: state.canForward ? ACCENT : DISABLED, stroke: "none" })),
        react_1.default.createElement(Btn, { onClick: () => trigger('go_up') },
            react_1.default.createElement(md_1.MdArrowUpward, { style: { width: ICON_SZ, height: ICON_SZ }, fill: ACCENT, stroke: "none" })),
        react_1.default.createElement(Btn, { onClick: () => trigger('go_home') },
            react_1.default.createElement(md_1.MdHome, { style: { width: ICON_SZ, height: ICON_SZ }, fill: ACCENT, stroke: "none" })),
        react_1.default.createElement(Sep, null),
        react_1.default.createElement(Btn, { onClick: () => trigger('show_hidden_files') },
            react_1.default.createElement(md_1.MdVisibility, { style: { width: ICON_SZ, height: ICON_SZ }, fill: state.hidden ? ACCENT : DIM, stroke: "none" })),
        react_1.default.createElement(Sep, null),
        react_1.default.createElement(Btn, { onClick: () => trigger('create_dir') },
            react_1.default.createElement(md_1.MdCreateNewFolder, { style: { width: ICON_SZ, height: ICON_SZ }, fill: theme_1.SELECTED_THEME.success, stroke: "none" })),
        react_1.default.createElement(Btn, { onClick: () => trigger('movetotrash') },
            react_1.default.createElement(md_1.MdDelete, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DEL_CLR, stroke: "none" })),
        react_1.default.createElement(Sep, null),
        places.map(p => (react_1.default.createElement(react_drm_1.Button, { key: p.path, width: CHIP_W, color: theme_1.SELECTED_THEME.surface, activeColor: theme_1.SELECTED_THEME.surfaceVariant, style: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 8, borderWidth: theme_1.SELECTED_THEME.borderWidth, borderColor: theme_1.SELECTED_THEME.border }, onClick: () => openDir(p.path) },
            react_1.default.createElement(md_1.MdFolder, { style: { width: 18, height: 18 }, fill: theme_1.SELECTED_THEME.primary, stroke: "none" }),
            react_1.default.createElement(react_drm_1.Text, { color: theme_1.SELECTED_THEME.textPrimary, fontSize: 13 }, p.title))))));
}
