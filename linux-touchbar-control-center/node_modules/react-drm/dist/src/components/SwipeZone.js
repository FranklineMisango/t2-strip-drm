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
exports.SwipeZone = SwipeZone;
const react_1 = __importStar(require("react"));
const Box_1 = require("./Box");
const touch_registry_1 = require("../input/touch-registry");
const layout_context_1 = require("../scene/layout-context");
function SwipeZone({ width = 0, height = 0, onSwipeLeft, onSwipeRight, onScrollStart, onScrollMove, onScrollEnd, threshold = 80, color = 'transparent', style, children, }) {
    const registry = (0, react_1.useContext)(touch_registry_1.TouchRegistryContext);
    const layoutCtx = (0, react_1.useContext)(layout_context_1.LayoutContext);
    const id = (0, react_1.useRef)(Symbol());
    const nodeRef = (0, react_1.useRef)(null);
    // register ONLY when dependencies change
    (0, react_1.useLayoutEffect)(() => {
        if (!registry)
            return;
        const key = id.current;
        const node = nodeRef.current;
        const lb = node ? layoutCtx.current.get(node) : undefined;
        registry.registerSwipe(key, {
            x: lb?.x ?? 0,
            y: lb?.y ?? 0,
            width: lb?.w ?? width,
            height: lb?.h ?? height,
            onSwipeLeft,
            onSwipeRight,
            onScrollStart,
            onScrollMove,
            onScrollEnd,
            threshold,
        });
        return () => registry.unregisterSwipe(key);
    }, [
        registry,
        layoutCtx,
        width,
        height,
        threshold,
        onSwipeLeft,
        onSwipeRight,
        onScrollMove,
        onScrollStart,
        onScrollEnd,
    ]);
    return (react_1.default.createElement(Box_1.Box, { ref: nodeRef, color: color, style: style }, children));
}
