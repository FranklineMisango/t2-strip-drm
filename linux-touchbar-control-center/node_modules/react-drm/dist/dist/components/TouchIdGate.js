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
exports.TouchIdGate = TouchIdGate;
const react_1 = __importStar(require("react"));
const react_drm_1 = require("react-drm");
const useUnlockStatus_1 = require("../lib/hooks/useUnlockStatus");
const fa6_1 = require("react-icons/fa6");
const md_1 = require("react-icons/md");
const theme_1 = require("../lib/theme");
const ICON_SIZE = 30;
const FINGER_ICON_SIZE = 45;
const TOUCH_ID_WIDTH = 100;
const TRANSITION = { duration: 100, ease: react_drm_1.easings.easeInOutQuad, repeatDelay: 10 };
const LOADING_TRANSITION = { duration: 500, repeat: 1 };
const FAIL_UNLOCK_CUSTOMIZE_OF_FINGER = { left: [-5, 0, 5, 0, -5, 0, 5, 0, -5, 0], rotate: [-20, 0, 20, 0, 20, 0, 20, 0, 20, 0] };
const LOADING_UNLOCK_CUSTOMIZE_OF_FINGER = { opacity: [1, 0, 1, 0, 1, 0, 1] };
const SUCCESS_UNLOCK_CUSTOMIZE_OF_FINGER = { top: [-8, 1, 3, -3, -1, 2, -1, -1, 1, 0] };
function CustomizeMap(status) {
    if (status === 'success')
        return { animation: SUCCESS_UNLOCK_CUSTOMIZE_OF_FINGER, style: { color: theme_1.SELECTED_THEME.success } };
    if (status === 'fail')
        return { animation: FAIL_UNLOCK_CUSTOMIZE_OF_FINGER, style: { color: theme_1.SELECTED_THEME.error } };
    if (status === 'loading')
        return { animation: LOADING_UNLOCK_CUSTOMIZE_OF_FINGER, style: { color: theme_1.SELECTED_THEME.primary } };
    return { style: { color: theme_1.SELECTED_THEME.textPrimary } };
}
/**
 * The Touch ID unlock fingerprint block + stuck-prompt overlay. It does NOT
 * render the page slot — it reports the width it's deducting (and whether it's
 * active) through `onDeduct` so the layout can size its own children column
 * alongside it. Renders as a fragment so its children stay direct siblings of
 * the layout's children slot.
 */
function TouchIdGate({ width, height, onDeduct }) {
    const unlockStatus = (0, useUnlockStatus_1.useUnlockStatus)();
    const [hideMe, setHideMe] = (0, react_1.useState)(true);
    (0, react_1.useEffect)(() => {
        if (unlockStatus.isActive) {
            setHideMe(false);
        }
    }, [unlockStatus.isActive]);
    // Live spring for the touch block's deducted width — bridges the per-frame
    // spring value up to onDeduct so the layout's children column can re-lay
    // out mid-animation, not just snap to the final value.
    const TOUCH_BLOCK_WIDTH = unlockStatus.isActive ? TOUCH_ID_WIDTH : 0;
    const deductSpring = (0, react_drm_1.useSpringValue)(TOUCH_BLOCK_WIDTH, { delay: unlockStatus.isActive ? 0 : 1000, config: { duration: 400, easing: react_drm_1.easings.easeInBack } });
    const [liveDeduct, setLiveDeduct] = (0, react_1.useState)(TOUCH_BLOCK_WIDTH);
    (0, react_1.useEffect)(() => {
        deductSpring.start(TOUCH_BLOCK_WIDTH, { delay: unlockStatus.isActive ? 0 : 1000 });
    }, [TOUCH_BLOCK_WIDTH, deductSpring]);
    (0, react_1.useEffect)(() => {
        const obs = {
            eventObserved(e) {
                if ('value' in e)
                    setLiveDeduct(e.value);
            },
        };
        (0, react_drm_1.addFluidObserver)(deductSpring, obs);
        return () => (0, react_drm_1.removeFluidObserver)(deductSpring, obs);
    }, [deductSpring]);
    // Only touch the parent when something actually changed, so the callback
    // fires on real transitions/frames, not on every parent render.
    const prev = (0, react_1.useRef)({ active: false, blockWidth: 0, liveDeduct: 0 });
    (0, react_1.useEffect)(() => {
        const info = { active: unlockStatus.isActive, blockWidth: TOUCH_BLOCK_WIDTH, liveDeduct };
        const p = prev.current;
        if (info.active !== p.active || info.blockWidth !== p.blockWidth || info.liveDeduct !== p.liveDeduct) {
            prev.current = info;
            onDeduct?.(info);
        }
    }, [unlockStatus.isActive, TOUCH_BLOCK_WIDTH, liveDeduct, onDeduct]);
    const touchBlock = !hideMe ? (react_1.default.createElement(react_drm_1.motion.Box, { initial: { width: TOUCH_BLOCK_WIDTH }, animate: { width: [TOUCH_BLOCK_WIDTH] }, onKeyframeComplete: () => {
            if (!unlockStatus.isActive) {
                setHideMe(true);
            }
        }, transition: { duration: 800, ease: react_drm_1.easings.easeOutCubic, delay: unlockStatus.isActive ? 0 : 1000 }, style: {
            alignSelf: 'flex-end',
            height, justifyContent: 'flex-end', overflow: 'hidden',
        } },
        react_1.default.createElement(react_drm_1.Box, { style: { gap: 2, paddingHorizontal: 10, alignItems: 'center' } },
            react_1.default.createElement(react_drm_1.Box, { style: { alignItems: 'center', paddingBottom: 2 } },
                react_1.default.createElement(react_drm_1.motion.Box, { key: '' + unlockStatus.status + unlockStatus.tries, initial: { rotate: 0, left: 0 }, animate: CustomizeMap(unlockStatus.status).animation, animateOnMount: true, transition: unlockStatus.status === 'loading' ? LOADING_TRANSITION : TRANSITION, style: { position: 'relative', width: FINGER_ICON_SIZE, height: FINGER_ICON_SIZE } }, react_1.default.createElement(md_1.MdOutlineFingerprint, { style: { width: FINGER_ICON_SIZE, height: FINGER_ICON_SIZE, opacity: 0.7 }, fill: CustomizeMap(unlockStatus.status).style.color, stroke: "none" })),
                react_1.default.createElement(react_drm_1.Text, { style: { fontSize: 15, opacity: 0.7 } }, " ")),
            react_1.default.createElement(react_drm_1.motion.Box, { style: { position: 'relative', alignItems: 'center', justifyContent: 'center' }, animate: { left: [0, 10, 0] }, transition: { duration: 1000, ease: react_drm_1.easings.easeInOutQuad, repeat: Infinity, repeatDelay: 0 } },
                react_1.default.createElement(fa6_1.FaArrowRightLong, { style: { width: ICON_SIZE, height: ICON_SIZE }, fill: theme_1.SELECTED_THEME.textPrimary, stroke: "none" }))))) : null;
    // const message = unlockStatus.message ? (
    //   <Box style={{ height, width, position: 'absolute', left: 0, display: 'flex', justifyContent: 'center', backgroundColor: '#000000dd', zIndex: 9999999999999, borderRadius: 10 }}>
    //     <Text>
    //       Touch ID is stuck. Please try again.
    //     </Text>
    //   </Box>
    // ) : null;
    return (react_1.default.createElement(react_1.default.Fragment, null, touchBlock));
}
