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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.layerConfig = void 0;
exports.default = LockScreen;
const react_1 = __importStar(require("react"));
const path_1 = __importDefault(require("path"));
const react_drm_1 = require("react-drm");
const md_1 = require("react-icons/md");
const keyInjector_1 = require("../../lib/services/keyInjector");
const theme_1 = require("../../lib/theme");
const hi2_1 = require("react-icons/hi2");
const fa6_1 = require("react-icons/fa6");
const useUnlockStatus_1 = require("../../lib/hooks/useUnlockStatus");
exports.layerConfig = {
    leaving: { outAnim: 'fade' },
    entering: { inAnim: 'fade' },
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
        case 'IllumDown': return keyInjector_1.keys.pressKey(react_drm_1.KEY.KBDILLUMDOWN);
        case 'IllumUp': return keyInjector_1.keys.pressKey(react_drm_1.KEY.KBDILLUMUP);
        case 'VolumeDown': return keyInjector_1.keys.pressKey(react_drm_1.KEY.VOLUMEDOWN);
        case 'VolumeUp': return keyInjector_1.keys.pressKey(react_drm_1.KEY.VOLUMEUP);
        case 'NextSong': return keyInjector_1.keys.pressKey(react_drm_1.KEY.NEXTSONG);
        case 'PlayPause': return keyInjector_1.keys.pressKey(react_drm_1.KEY.PLAYPAUSE);
        case 'PreviousSong': return keyInjector_1.keys.pressKey(react_drm_1.KEY.PREVIOUSSONG);
    }
}
// ── Component ──────────────────────────────────────────────────────────────────
const ICON_SIZE = 30;
function ToolBtn({ onClick, children }) {
    return (react_1.default.createElement(react_drm_1.Button, { width: 110, color: theme_1.SELECTED_THEME.surface, activeColor: theme_1.SELECTED_THEME.surfaceVariant, style: { alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderColor: theme_1.SELECTED_THEME.border, borderWidth: theme_1.SELECTED_THEME.borderWidth }, onClick: onClick }, children));
}
function LockScreen({ width, height }) {
    const unlockStatus = (0, useUnlockStatus_1.useUnlockStatus)();
    const TRANSITION = { duration: 100, ease: react_drm_1.easings.easeInOutQuad, repeatDelay: 10 };
    const FAIL_UNLOCK_CUSTOMIZE_OF_FINGER = { left: [-5, 0, 5, 0, -5, 0, 5, 0, -5, 0], rotate: [-20, 0, 20, 0, 20, 0, 20, 0, 20, 0] };
    const SUCCESS_UNLOCK_CUSTOMIZE_OF_FINGER = { top: [-8, 1, 3, -3, -1, 2, -1, -1, 1, 0] };
    function CustomizeMap(status) {
        if (status === "success")
            return { animation: SUCCESS_UNLOCK_CUSTOMIZE_OF_FINGER, style: { color: theme_1.SELECTED_THEME.success } };
        if (status === "fail") {
            return { animation: FAIL_UNLOCK_CUSTOMIZE_OF_FINGER, style: { color: theme_1.SELECTED_THEME.error } };
        }
        if (status === "loading") {
            return { animation: { opacity: [1, 0, 1, 0, 1, 0, 1] }, style: { color: theme_1.SELECTED_THEME.primary } };
        }
        return { style: { color: theme_1.SELECTED_THEME.textPrimary } };
    }
    const [hideMe, setHideMe] = (0, react_1.useState)(true);
    (0, react_1.useEffect)(() => {
        if (unlockStatus.isActive) {
            setHideMe(false);
        }
    }, [unlockStatus.isActive]);
    return (react_1.default.createElement(react_drm_1.Box, { style: { flex: 1, gap: 10 } },
        react_1.default.createElement(react_drm_1.Box, { style: { flexGrow: 1, gap: 24 } },
            react_1.default.createElement(react_drm_1.Box, { style: { gap: 4 } },
                react_1.default.createElement(ToolBtn, { onClick: () => run('BrightnessDown') },
                    react_1.default.createElement(md_1.MdBrightness4, { style: { width: ICON_SIZE, height: ICON_SIZE }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" })),
                react_1.default.createElement(ToolBtn, { onClick: () => run('BrightnessUp') },
                    react_1.default.createElement(md_1.MdBrightness7, { style: { width: ICON_SIZE, height: ICON_SIZE }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" }))),
            react_1.default.createElement(react_drm_1.Box, { style: { gap: 4 } },
                react_1.default.createElement(ToolBtn, { onClick: () => run('IllumDown') },
                    react_1.default.createElement(react_drm_1.Svg, { src: KBD_ILLUM_DOWN_ICON, width: ICON_SIZE, height: ICON_SIZE })),
                react_1.default.createElement(ToolBtn, { onClick: () => run('IllumUp') },
                    react_1.default.createElement(react_drm_1.Svg, { src: KBD_ILLUM_UP_ICON, width: ICON_SIZE, height: ICON_SIZE }))),
            react_1.default.createElement(react_drm_1.Box, { style: { gap: 4 } },
                react_1.default.createElement(ToolBtn, { onClick: () => run('Mute') },
                    react_1.default.createElement(md_1.MdVolumeOff, { style: { width: ICON_SIZE, height: ICON_SIZE }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" })),
                react_1.default.createElement(ToolBtn, { onClick: () => run('VolumeDown') },
                    react_1.default.createElement(md_1.MdVolumeDown, { style: { width: ICON_SIZE, height: ICON_SIZE }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" })),
                react_1.default.createElement(ToolBtn, { onClick: () => run('VolumeUp') },
                    react_1.default.createElement(md_1.MdVolumeUp, { style: { width: ICON_SIZE, height: ICON_SIZE }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" }))),
            react_1.default.createElement(react_drm_1.Box, { style: { gap: 4 } },
                react_1.default.createElement(ToolBtn, { onClick: () => run('PlayPause') },
                    react_1.default.createElement(hi2_1.HiMiniPlayPause, { style: { width: ICON_SIZE, height: ICON_SIZE }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" })))),
        !hideMe && react_1.default.createElement(react_drm_1.Box, { style: { flexGrow: 1, justifyContent: "flex-end" } },
            react_1.default.createElement(react_drm_1.Box, { style: { gap: 8, paddingHorizontal: 20, alignItems: "center" } },
                react_1.default.createElement(react_drm_1.Box, { style: { alignItems: "center", paddingBottom: 2 } },
                    react_1.default.createElement(react_drm_1.Text, { style: { fontSize: 15, opacity: 0.7 } }, "Touch "),
                    react_1.default.createElement(react_drm_1.motion.Box, { key: '' + unlockStatus.status + unlockStatus.tries, initial: { rotate: 0, left: 0 }, animate: CustomizeMap(unlockStatus.status).animation, onKeyframeComplete: (index) => {
                            // console.log(index)
                            if (!unlockStatus.isActive && index === 9) {
                                setHideMe(true);
                            }
                        }, animateOnMount: true, transition: TRANSITION, style: { position: "relative", width: ICON_SIZE, height: ICON_SIZE } },
                        react_1.default.createElement(md_1.MdOutlineFingerprint, { style: { width: ICON_SIZE, height: ICON_SIZE, opacity: 0.7 }, fill: CustomizeMap(unlockStatus.status).style.color, stroke: "none" })),
                    react_1.default.createElement(react_drm_1.Text, { style: { fontSize: 15, opacity: 0.7 } }, " to unlock")),
                react_1.default.createElement(react_drm_1.motion.Box, { style: { position: 'relative', alignItems: 'center', justifyContent: 'center' }, animate: { left: [0, 10, 0] }, transition: { duration: 1000, ease: react_drm_1.easings.easeInOutQuad, repeat: Infinity, repeatDelay: 0 } },
                    react_1.default.createElement(fa6_1.FaArrowRightLong, { style: { width: ICON_SIZE, height: ICON_SIZE }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" }))))));
}
