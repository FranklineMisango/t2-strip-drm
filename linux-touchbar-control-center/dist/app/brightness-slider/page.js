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
exports.default = BrightnessSliderLayer;
const react_1 = __importStar(require("react"));
const react_drm_1 = require("react-drm");
const md_1 = require("react-icons/md");
const BackButton_1 = require("../../components/BackButton");
const SliderTrack_1 = require("../../components/SliderTrack");
const layers_1 = require("../../layers");
const useBrightness_1 = require("../../lib/hooks/useBrightness");
const brightness_1 = require("../../lib/services/brightness");
const theme_1 = require("../../lib/theme");
exports.layerConfig = {
    leaving: { outAnim: 'fade' },
    entering: { inAnim: 'fade' },
};
const AUTO_HIDE_MS = 5000;
const TRACK_W = 700;
function BrightnessControl({ value, icon, height, dragRef, onChange, onInteractionStart, onInteractionEnd, }) {
    function clamp(v) { return Math.max(0, Math.min(1, v)); }
    function onMove(x) {
        if (!dragRef.current)
            return;
        const next = clamp(dragRef.current.v + (x - dragRef.current.x) / TRACK_W);
        onChange(next);
        dragRef.current = { x, v: next };
    }
    return (react_1.default.createElement(react_drm_1.Box, { style: { flexDirection: 'row', alignItems: 'center', gap: 8 } },
        react_1.default.createElement(react_drm_1.Button, { width: TRACK_W, height: height, color: "transparent", activeColor: "transparent", style: { justifyContent: 'center', alignItems: 'center' }, onTouchStart: (x) => {
                onInteractionStart();
                dragRef.current = { x, v: value };
            }, onTouchMove: onMove, onTouchEnd: () => {
                dragRef.current = null;
                onInteractionEnd();
            } },
            react_1.default.createElement(SliderTrack_1.SliderTrack, { fill: value, width: TRACK_W, icon: icon })),
        react_1.default.createElement(react_drm_1.Text, { style: { width: 52, fontSize: 18, color: theme_1.SELECTED_THEME.textSecondary } }, `${Math.round(value * 100)}%`)));
}
// ── Component ─────────────────────────────────────────────────────────────────
function BrightnessSliderLayer({ width, height }) {
    const { go } = (0, layers_1.useLayers)();
    const { brightness: displayBrightness, setBrightness: updateDisplay, syncBrightness } = (0, useBrightness_1.useDisplayBrightnessControl)();
    const [keyboardBrightness, setKeyboardBrightness] = (0, react_1.useState)(() => (0, useBrightness_1.readBrightness)(useBrightness_1.KEYBOARD_DEVICE));
    const displayDrag = (0, react_1.useRef)(null);
    const keyboardDrag = (0, react_1.useRef)(null);
    const hideTimer = (0, react_1.useRef)(null);
    function clearHideTimer() {
        if (hideTimer.current) {
            clearTimeout(hideTimer.current);
            hideTimer.current = null;
        }
    }
    function scheduleHide() {
        clearHideTimer();
        hideTimer.current = setTimeout(() => {
            displayDrag.current = null;
            keyboardDrag.current = null;
            go('splitted', 'fade');
        }, AUTO_HIDE_MS);
    }
    // Reset the inactivity countdown on every display-brightness change — covers
    // both a drag on this layer's own track and one still being driven by the
    // splitted layer's brightness button (long-press-and-drag), which never
    // touches this track directly so onInteractionStart/End below never fire.
    (0, react_1.useEffect)(() => {
        scheduleHide();
    }, [displayBrightness]);
    (0, react_1.useEffect)(() => {
        scheduleHide();
        const id = setInterval(() => {
            // Settle guard: within 1 s of a write the system readback may still
            // show the pre-drag value — never overwrite the slider with it.
            if (!displayDrag.current && Date.now() - (0, brightness_1.getLastWriteAt)(useBrightness_1.DISPLAY_DEVICE) > 1000) {
                const current = (0, useBrightness_1.readBrightness)(useBrightness_1.DISPLAY_DEVICE);
                syncBrightness(previous => Math.abs(previous - current) > 0.01 ? current : previous);
            }
            if (!keyboardDrag.current && Date.now() - (0, brightness_1.getLastWriteAt)(useBrightness_1.KEYBOARD_DEVICE) > 1000) {
                const current = (0, useBrightness_1.readBrightness)(useBrightness_1.KEYBOARD_DEVICE);
                setKeyboardBrightness(previous => Math.abs(previous - current) > 0.01 ? current : previous);
            }
        }, 500);
        return () => {
            clearHideTimer();
            clearInterval(id);
        };
    }, []);
    function updateKeyboard(value) {
        setKeyboardBrightness(value);
        (0, brightness_1.applyBrightness)(useBrightness_1.KEYBOARD_DEVICE, value, 0);
    }
    const DisplayIcon = displayBrightness < 0.3
        ? md_1.MdBrightness4
        : displayBrightness < 0.7
            ? md_1.MdBrightness6
            : md_1.MdBrightness7;
    return (react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, flexDirection: 'row', alignItems: 'center' } },
        react_1.default.createElement(BackButton_1.BackButton, { to: "splitted", animation: "fade" }),
        react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20 } },
            react_1.default.createElement(BrightnessControl, { value: keyboardBrightness, icon: react_1.default.createElement(md_1.MdKeyboard, { style: { width: 26, height: 26 }, fill: theme_1.SELECTED_THEME.primary, stroke: "none" }), height: height, dragRef: keyboardDrag, onChange: updateKeyboard, onInteractionStart: clearHideTimer, onInteractionEnd: scheduleHide }),
            react_1.default.createElement(BrightnessControl, { value: displayBrightness, icon: react_1.default.createElement(DisplayIcon, { style: { width: 26, height: 26 }, fill: theme_1.SELECTED_THEME.primary, stroke: "none" }), height: height, dragRef: displayDrag, onChange: updateDisplay, onInteractionStart: clearHideTimer, onInteractionEnd: scheduleHide }))));
}
