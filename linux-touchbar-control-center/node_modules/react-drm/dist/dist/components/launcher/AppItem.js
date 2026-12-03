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
exports.AppItem = void 0;
const react_1 = __importStar(require("react"));
const react_drm_1 = require("react-drm");
const theme_1 = require("./theme");
const AVATAR_COLORS = [
    '#2563eb', '#7c3aed', '#0891b2', '#be185d', '#b45309', '#15803d',
];
/** Fallback glyph when no theme/path icon resolves: a colored dot with the initial. */
function LetterAvatar({ name, size, font }) {
    const idx = (Math.abs(hash(name)) + 32) % AVATAR_COLORS.length;
    return (react_1.default.createElement(react_drm_1.Box, { style: {
            width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
            backgroundColor: AVATAR_COLORS[idx],
            opacity: 0.92,
        } },
        react_1.default.createElement(react_drm_1.Text, { style: { color: '#0b0f14', fontSize: Math.round(size * 0.55), fontFamily: font, fontWeight: '700' } }, name.trim().charAt(0).toUpperCase())));
}
function hash(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++)
        h = (h * 31 + s.charCodeAt(i)) | 0;
    return h;
}
/**
 * One alphabet slot in the launcher row: a translucent glass chip (hairline
 * border, soft drop shadow). Intentionally a plain Box (no own gesture) —
 * taps/drags are owned by the single launcher gesture surface so scroll vs.
 * alphabet-swipe disambiguation stays in one place.
 */
exports.AppItem = (0, react_1.memo)(function AppItem({ name, iconSrc, left, top, width, height, pressed, active, iconSize, font, }) {
    return (react_1.default.createElement(react_drm_1.Box, { style: {
            position: 'absolute', left, top, width, height,
            flexDirection: 'row', alignItems: 'center', gap: 8,
            paddingHorizontal: 13,
            borderRadius: theme_1.PILL_RADIUS,
            backgroundColor: active ? 'rgba(91, 141, 239, 0.16)' : pressed ? theme_1.PILL_PRESSED : theme_1.PILL_BG,
            borderColor: active ? theme_1.ACCENT : pressed ? theme_1.PILL_BORDER_PRESSED : theme_1.PILL_BORDER,
            borderWidth: 1,
            shadowColor: active ? theme_1.ACCENT : '#000000',
            shadowOffsetY: 1,
            shadowOpacity: active ? 0.4 : pressed ? 0.12 : 0.28,
            shadowRadius: active ? 5 : 3,
            overflow: "hidden"
        } },
        iconSrc
            ? react_1.default.createElement(react_drm_1.Svg, { src: iconSrc, width: iconSize, height: iconSize, style: { width: iconSize, height: iconSize } })
            : react_1.default.createElement(LetterAvatar, { name: name, size: iconSize, font: font }),
        react_1.default.createElement(react_drm_1.Text, { style: { color: active ? '#ffffff' : theme_1.PILL_TEXT, fontSize: 10.5, fontFamily: font, fontWeight: active ? '600' : '500' } }, name)));
});
