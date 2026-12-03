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
exports.default = VlcPanel;
const react_1 = __importStar(require("react"));
exports.layerConfig = { animation: 'fade' };
const react_drm_1 = require("react-drm");
const md_1 = require("react-icons/md");
const useVlc_1 = require("../../../lib/hooks/useVlc");
const theme_1 = require("../../../components/launcher/theme");
const theme_2 = require("../../../lib/theme");
const ACCENT = theme_2.SELECTED_THEME.primary;
/** Microseconds → hh:mm:ss (zero-padded hours). */
function hms(us) {
    const s = Math.max(0, Math.floor(us / 1e6));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}
function VlcPanel({ width, height }) {
    const { status, positionUs, lengthUs, playPause, seek } = (0, useVlc_1.useVlc)();
    const [dragUs, setDragUs] = (0, react_1.useState)(null);
    const shownUs = dragUs ?? positionUs;
    const pct = lengthUs > 0 ? Math.max(0, Math.min(1, shownUs / lengthUs)) : 0;
    // Fixed widths → the recessed bar + inset shadow can be sized exactly in px
    // (percentage left isn't supported), and the row fills `width` precisely.
    const PLAY_W = 110, TIME_W = 96, GAP = 8;
    const trackH = Math.max(10, height - 8); // full height − 16px
    const radius = 10; // small corners
    const barW = Math.max(80, width - PLAY_W - TIME_W * 2 - GAP * 3);
    const fillW = Math.round(barW * pct);
    // Tap-to-seek: turn the touch X into a fraction of the bar's live bounds and
    // seek there (MPRIS SetPosition). Bounds come from the bar node's layout box,
    // the same way Button hit-tests itself.
    const layoutCtx = (0, react_1.useContext)(react_drm_1.LayoutContext);
    const barRef = (0, react_1.useRef)(null);
    const seekAt = (tx) => {
        const lb = barRef.current ? layoutCtx.current.get(barRef.current) : undefined;
        if (!lb || lb.w <= 0 || lengthUs <= 0)
            return;
        const frac = Math.max(0, Math.min(1, (tx - lb.x) / lb.w));
        seek(frac * lengthUs);
    };
    const previewAt = (tx) => {
        const lb = barRef.current ? layoutCtx.current.get(barRef.current) : undefined;
        if (!lb || lb.w <= 0 || lengthUs <= 0)
            return;
        const frac = Math.max(0, Math.min(1, (tx - lb.x) / lb.w));
        setDragUs(Math.round(frac * lengthUs));
    };
    const commitDrag = (tx) => {
        const lb = barRef.current ? layoutCtx.current.get(barRef.current) : undefined;
        if (!lb || lb.w <= 0 || lengthUs <= 0) {
            setDragUs(null);
            return;
        }
        const frac = Math.max(0, Math.min(1, (tx - lb.x) / lb.w));
        const nextUs = Math.round(frac * lengthUs);
        seek(nextUs);
        setDragUs(null);
    };
    return (react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'center', gap: GAP, flex: 1 } },
        react_1.default.createElement(react_drm_1.Button, { width: PLAY_W, height: height, color: theme_2.SELECTED_THEME.surface, activeColor: theme_2.SELECTED_THEME.surfaceVariant, onClick: playPause, style: { alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderColor: theme_2.SELECTED_THEME.border, borderWidth: theme_2.SELECTED_THEME.borderWidth } }, status === 'Playing'
            ? react_1.default.createElement(md_1.MdPause, { style: { width: 32, height: 32 }, fill: theme_2.SELECTED_THEME.textPrimary, stroke: "none" })
            : react_1.default.createElement(md_1.MdPlayArrow, { style: { width: 32, height: 32 }, fill: theme_2.SELECTED_THEME.textPrimary, stroke: "none" })),
        react_1.default.createElement(react_drm_1.Box, { style: { width: TIME_W, alignItems: 'center', justifyContent: 'center' } },
            react_1.default.createElement(react_drm_1.Text, { color: theme_2.SELECTED_THEME.textPrimary, fontSize: 16, fontFamily: theme_1.FONT }, hms(shownUs))),
        react_1.default.createElement(react_drm_1.Button, { width: barW, height: trackH, color: "transparent", activeColor: "transparent", onTouchStart: (tx) => previewAt(tx), onTouchMove: (tx) => previewAt(tx), onTouchEnd: (tx) => commitDrag(tx), onTouchCancel: () => setDragUs(null) },
            react_1.default.createElement(react_drm_1.Box, { ref: barRef, style: { width: barW, height: trackH, borderRadius: radius, backgroundColor: theme_2.SELECTED_THEME.surface, overflow: 'hidden', borderColor: theme_2.SELECTED_THEME.border, borderWidth: theme_2.SELECTED_THEME.borderWidth } },
                react_1.default.createElement(react_drm_1.Box, { style: { position: 'absolute', left: 0, top: 0, width: fillW, height: trackH, borderRadius: radius, backgroundColor: ACCENT } }))),
        react_1.default.createElement(react_drm_1.Box, { style: { width: TIME_W, alignItems: 'center', justifyContent: 'center' } },
            react_1.default.createElement(react_drm_1.Text, { color: theme_2.SELECTED_THEME.textPrimary, fontSize: 16, fontFamily: theme_1.FONT }, hms(lengthUs)))));
}
