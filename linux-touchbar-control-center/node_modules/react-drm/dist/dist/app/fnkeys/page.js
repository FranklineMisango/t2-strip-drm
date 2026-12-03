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
exports.default = FnKeys;
const react_1 = __importStar(require("react"));
const react_drm_1 = require("react-drm");
const theme_1 = require("../../lib/theme");
const keyInjector_1 = require("../../lib/services/keyInjector");
const heldKey_1 = require("../../lib/services/heldKey");
const configLoader_1 = require("../../lib/utils/configLoader");
exports.layerConfig = {
    leaving: { outAnim: 'fade', duration: 0 },
    entering: { inAnim: 'fade', duration: 0 },
};
const KEYS = ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'];
const keyStyle = {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopLeftRadius: 10,
    borderBottomLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
    borderColor: theme_1.SELECTED_THEME.border,
    borderWidth: theme_1.SELECTED_THEME.borderWidth,
};
function HeldKey({ label, keyCode }) {
    const handlers = (0, react_1.useMemo)(() => (0, heldKey_1.createHeldKeyHandlers)(keyInjector_1.keys, keyCode), [keyCode]);
    return (react_1.default.createElement(react_drm_1.Button, { color: theme_1.SELECTED_THEME.surface, activeColor: theme_1.SELECTED_THEME.surfaceVariant, style: keyStyle, ...handlers },
        react_1.default.createElement(react_drm_1.Text, { fontSize: 24, style: { fontWeight: '700', color: theme_1.SELECTED_THEME.textPrimary } }, label)));
}
function FnKeys({ width, height }) {
    // On wide displays without a physical Esc key, 'fn' mode adds Esc as the
    // first key in this row (sized like the F-keys). Uses the auto-detected
    // display width so the threshold matches App's 'all'-mode check.
    const { width: displayWidth } = (0, react_1.useContext)(react_drm_1.DisplaySizeContext);
    const showEsc = displayWidth >= configLoader_1.ESC_KEY.minWidth && configLoader_1.ESC_KEY.onLayers === 'fn';
    return (react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, alignItems: 'stretch', gap: 6, paddingHorizontal: 8 } },
        showEsc && (react_1.default.createElement(HeldKey, { key: "esc", label: "esc", keyCode: react_drm_1.KEY.ESC })),
        KEYS.map((key, i) => (react_1.default.createElement(HeldKey, { key: key, label: key, keyCode: react_drm_1.FKEY_CODES[i] }))),
        configLoader_1.FN_KEYS.extra.map(k => (react_1.default.createElement(HeldKey, { key: k.label, label: k.label, keyCode: k.key })))));
}
