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
exports.default = RootLayout;
const react_1 = __importStar(require("react"));
const react_drm_1 = require("react-drm");
const configLoader_1 = require("../lib/utils/configLoader");
const EscKey_1 = require("../components/EscKey");
const SafeArea_1 = require("../components/SafeArea");
const BootScreen_1 = require("../components/BootScreen");
const useBootSequence_1 = require("../lib/hooks/useBootSequence");
const usePomodoro_1 = require("../lib/hooks/usePomodoro");
const useLayerToggle_1 = require("../lib/hooks/useLayerToggle");
const useSystemLockNavigation_1 = require("../lib/hooks/useSystemLockNavigation");
const TouchIdGate_1 = require("../components/TouchIdGate");
// No layoutConfig/initial here anymore — app/page.tsx (this segment's own
// sibling page) is root's default automatically, see loadRoutes.ts.
// Overlays toggled by a global hardware shortcut, not by navigating there —
// listed once so each binding's home fallback (below) knows not to flip
// straight into the other one.
const OVERLAYS = ['dock', 'fnkeys', 'custom-layer'];
function RootLayout({ width, height, children, current }) {
    (0, useLayerToggle_1.useLayerToggle)(configLoader_1.DOCK.shortcut.key, 'dock', {
        mode: configLoader_1.DOCK.shortcut.mode, longMs: configLoader_1.DOCK.shortcut.longMs, doubleMs: configLoader_1.DOCK.shortcut.doubleMs,
        home: 'splitted', overlays: OVERLAYS,
    });
    (0, useLayerToggle_1.useLayerToggle)('fn', 'fnkeys', {
        mode: configLoader_1.FN_LAYER.mode, longMs: configLoader_1.FN_LAYER.longMs, doubleMs: configLoader_1.FN_LAYER.doubleMs,
        home: 'splitted', overlays: OVERLAYS,
    });
    (0, useLayerToggle_1.useLayerToggle)(configLoader_1.CUSTOM_LAYER.shortcut.key, 'custom-layer', {
        mode: configLoader_1.CUSTOM_LAYER.shortcut.mode, longMs: configLoader_1.CUSTOM_LAYER.shortcut.longMs, doubleMs: configLoader_1.CUSTOM_LAYER.shortcut.doubleMs,
        home: 'splitted', overlays: OVERLAYS,
    });
    const { booted, opacity } = (0, useBootSequence_1.useBootSequence)();
    (0, usePomodoro_1.usePomodoroEngine)();
    const { isLocked } = (0, useSystemLockNavigation_1.useSystemLockNavigation)();
    // Width the Touch ID block currently deducts from the layer area (live while
    // animating out/in) — fed by TouchIdGate via onDeduct so children re-lay out
    // mid-animation, not just snap to the final value.
    const [deduct, setDeduct] = (0, react_1.useState)({ active: false, blockWidth: 0, liveDeduct: 0 });
    if (!booted) {
        return react_1.default.createElement(BootScreen_1.BootScreen, { width: width, height: height, opacity: opacity });
    }
    // Wide Touch Bars (no physical Esc key) report a wider panel — show a fixed
    // Esc at the far left and inset the layer area by its width. Only in 'all'
    // mode; 'fn' mode renders Esc inside the Fn-key layer instead.
    const showEsc = width >= configLoader_1.ESC_KEY.minWidth && configLoader_1.ESC_KEY.onLayers === 'all';
    return (react_1.default.createElement(SafeArea_1.SafeArea, { width: width, height: height, fontFamily: configLoader_1.THEME.fontFamily }, (w, h) => {
        const layerW = showEsc ? w - configLoader_1.ESC_KEY.width - configLoader_1.ESC_KEY.gap : w;
        const layerHost = (react_1.default.createElement(react_drm_1.motion.Box, { initial: { width: layerW - deduct.blockWidth }, animate: { width: layerW - deduct.blockWidth }, transition: { duration: [400, 400], ease: react_drm_1.easings.easeInBack, delay: deduct.active ? 0 : isLocked ? 0 : 1000 }, style: { width: isLocked ? layerW : undefined, height: h, overflow: 'hidden' } }, children(layerW - (isLocked ? 0 : deduct.liveDeduct), h)));
        const touchId = !isLocked ? react_1.default.createElement(TouchIdGate_1.TouchIdGate, { width: w, height: h, onDeduct: setDeduct }) : null;
        if (!showEsc) {
            return (react_1.default.createElement(react_drm_1.Box, { style: { width: w, height: h, alignItems: 'stretch' } },
                layerHost,
                touchId));
        }
        return (react_1.default.createElement(react_drm_1.Box, { style: { width: w, height: h, alignItems: 'stretch', gap: configLoader_1.ESC_KEY.gap } },
            react_1.default.createElement(EscKey_1.EscKey, { width: configLoader_1.ESC_KEY.width, height: h }),
            layerHost,
            touchId));
    }));
}
