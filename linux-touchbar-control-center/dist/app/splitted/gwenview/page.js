"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.layerConfig = void 0;
exports.default = GwenviewPanel;
const react_1 = __importStar(require("react"));
exports.layerConfig = { animation: 'fade' };
const react_drm_1 = require("react-drm");
const md_1 = require("react-icons/md");
const useGwenview_1 = require("../../../lib/hooks/useGwenview");
const theme_1 = require("../../../lib/theme");
const DIM = theme_1.SELECTED_THEME.textPrimary;
const TRASH_CLR = theme_1.SELECTED_THEME.error;
const GROUP_GAP = 12;
const BTN_W = 100;
const ICON_SZ = 30;
const TRASH_CONFIRM_MS = 3000; // same window BrowserPanel uses for its close-tab confirm
function GwenviewPanel({ width, height }) {
    const { filename, prev, next, zoomIn, zoomOut, rotateLeft, rotateRight, slideshow, trash, } = (0, useGwenview_1.useGwenview)();
    const [confirmTrash, setConfirmTrash] = (0, react_1.useState)(false);
    const trashTimer = (0, react_1.useRef)(null);
    (0, react_1.useEffect)(() => () => {
        if (trashTimer.current)
            clearTimeout(trashTimer.current);
    }, []);
    function armTrash() {
        if (confirmTrash) {
            if (trashTimer.current)
                clearTimeout(trashTimer.current);
            trashTimer.current = null;
            setConfirmTrash(false);
            trash();
            return;
        }
        setConfirmTrash(true);
        trashTimer.current = setTimeout(() => {
            trashTimer.current = null;
            setConfirmTrash(false);
        }, TRASH_CONFIRM_MS);
    }
    function Btn({ onClick, children, color = theme_1.SELECTED_THEME.surface, activeColor = theme_1.SELECTED_THEME.surfaceVariant, radiusLeft = false, radiusRight = false, }) {
        return (react_1.default.createElement(react_drm_1.Button, { color: color, activeColor: activeColor, style: {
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
            react_1.default.createElement(Btn, { onClick: prev, radiusLeft: true },
                react_1.default.createElement(md_1.MdChevronLeft, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DIM, stroke: "none" })),
            react_1.default.createElement(Btn, { onClick: next, radiusRight: true },
                react_1.default.createElement(md_1.MdChevronRight, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DIM, stroke: "none" }))),
        react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', gap: theme_1.SELECTED_THEME.borderWidth, backgroundColor: theme_1.SELECTED_THEME.border, borderWidth: theme_1.SELECTED_THEME.borderWidth, borderColor: theme_1.SELECTED_THEME.border, borderRadius: 10 } },
            react_1.default.createElement(Btn, { onClick: zoomIn, radiusLeft: true },
                react_1.default.createElement(md_1.MdZoomIn, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DIM, stroke: "none" })),
            react_1.default.createElement(Btn, { onClick: zoomOut },
                react_1.default.createElement(md_1.MdZoomOut, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DIM, stroke: "none" })),
            react_1.default.createElement(Btn, { onClick: rotateLeft },
                react_1.default.createElement(md_1.MdRotateLeft, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DIM, stroke: "none" })),
            react_1.default.createElement(Btn, { onClick: rotateRight, radiusRight: true },
                react_1.default.createElement(md_1.MdRotateRight, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DIM, stroke: "none" }))),
        react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', gap: theme_1.SELECTED_THEME.borderWidth, backgroundColor: theme_1.SELECTED_THEME.border, borderWidth: theme_1.SELECTED_THEME.borderWidth, borderColor: theme_1.SELECTED_THEME.border, borderRadius: 10 } },
            react_1.default.createElement(Btn, { onClick: slideshow, radiusLeft: true },
                react_1.default.createElement(md_1.MdSlideshow, { style: { width: ICON_SZ, height: ICON_SZ }, fill: DIM, stroke: "none" })),
            react_1.default.createElement(Btn, { onClick: armTrash, color: confirmTrash ? '#7f1d1d' : undefined, activeColor: confirmTrash ? '#991b1b' : undefined, radiusRight: true }, confirmTrash ? (react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 } },
                react_1.default.createElement(md_1.MdCheck, { style: { width: 24, height: 24 }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" }),
                react_1.default.createElement(react_drm_1.Text, { color: theme_1.SELECTED_THEME.textPrimary, fontSize: 14 }, "TRASH?"))) : (react_1.default.createElement(md_1.MdDelete, { style: { width: ICON_SZ, height: ICON_SZ }, fill: TRASH_CLR, stroke: "none" })))),
        react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'center', paddingLeft: 8 } },
            react_1.default.createElement(react_drm_1.Text, { color: DIM, fontSize: 12 }, filename || '…'))));
}
