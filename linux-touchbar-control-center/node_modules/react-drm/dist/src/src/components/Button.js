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
exports.useButtonGesture = useButtonGesture;
exports.Button = Button;
const react_1 = __importStar(require("react"));
const Box_1 = require("./Box");
const touch_registry_1 = require("../input/touch-registry");
const layout_context_1 = require("../scene/layout-context");
const scroll_context_1 = require("../scene/scroll-context");
/**
 * Registers a button's touch/press gesture (tap, long-press, the pressed
 * visual's short entry/exit delay) against the shared touch registry.
 * Extracted so both `Button` and `motion.Button` can share this — only the
 * rendering (plain color swap vs. spring-animated) differs between them.
 */
function useButtonGesture({ x, y, width, height, hitSlop, onClick, onLongPress, longPressDelay = 500, onTouchStart, onTouchMove, onTouchEnd, onTouchCancel, }) {
    const [active, setActive] = (0, react_1.useState)(false);
    const registry = (0, react_1.useContext)(touch_registry_1.TouchRegistryContext);
    const layoutCtx = (0, react_1.useContext)(layout_context_1.LayoutContext);
    const scrollOff = (0, react_1.useContext)(scroll_context_1.ScrollOffsetContext);
    const id = (0, react_1.useRef)(Symbol());
    const nodeRef = (0, react_1.useRef)(null);
    const pressTimerRef = (0, react_1.useRef)(null);
    const longPressTimerRef = (0, react_1.useRef)(null);
    const longPressFiredRef = (0, react_1.useRef)(false);
    (0, react_1.useLayoutEffect)(() => {
        if (!registry)
            return;
        const key = id.current;
        const node = nodeRef.current;
        registry.registerGesture(key, {
            x: 0, y: 0, width: 0, height: 0,
            hitSlop,
            node: nodeRef.current ?? undefined,
            // Called at touch time — layout is already current so flex positions are correct.
            // Subtract cumulative scroll offset so hit area matches visual position.
            getBounds: () => {
                const lb = node ? layoutCtx.current.get(node) : undefined;
                return lb
                    ? { x: lb.x - scrollOff, y: lb.y, width: lb.w, height: lb.h }
                    : { x: x ?? 0, y: y ?? 0, width: width ?? 0, height: height ?? 0 };
            },
            // Delay the pressed visual slightly so a scroll passing over the button
            // never lights it up; the registry cancels us before the delay elapses.
            onTouchStart: (tx, ty) => {
                pressTimerRef.current = setTimeout(() => { pressTimerRef.current = null; setActive(true); }, 80);
                longPressFiredRef.current = false;
                if (onLongPress) {
                    longPressTimerRef.current = setTimeout(() => {
                        longPressTimerRef.current = null;
                        longPressFiredRef.current = true;
                        onLongPress();
                    }, longPressDelay);
                }
                onTouchStart?.(tx, ty);
            },
            // Fire the action when the finger lifts (registry checks bounds before calling).
            // Skipped if a long press already fired for this touch.
            onClick: () => {
                if (longPressFiredRef.current) {
                    longPressFiredRef.current = false;
                    return;
                }
                onClick?.();
            },
            onTouchMove,
            // Reset highlight shortly after lift; taps quicker than the press delay
            // still get a brief flash of feedback.
            onTouchEnd: (tx, ty) => {
                if (pressTimerRef.current) {
                    clearTimeout(pressTimerRef.current);
                    pressTimerRef.current = null;
                    setActive(true);
                }
                if (longPressTimerRef.current) {
                    clearTimeout(longPressTimerRef.current);
                    longPressTimerRef.current = null;
                }
                setTimeout(() => setActive(false), 100);
                onTouchEnd?.(tx, ty);
            },
            // Gesture turned into a scroll/drag — never show (or immediately drop) the highlight.
            onTouchCancel: () => {
                if (pressTimerRef.current) {
                    clearTimeout(pressTimerRef.current);
                    pressTimerRef.current = null;
                }
                if (longPressTimerRef.current) {
                    clearTimeout(longPressTimerRef.current);
                    longPressTimerRef.current = null;
                }
                longPressFiredRef.current = false;
                setActive(false);
                onTouchCancel?.();
            },
        });
        return () => registry.unregisterGesture(key);
    });
    return { active, nodeRef };
}
function Button({ x, y, width, height, color = '#2a2a3e', activeColor = '#4a90d9', borderColor, activeBorderColor, borderWidth, opacity, activeOpacity, borderRadius, hitSlop, style, activeStyle, onClick, onLongPress, longPressDelay = 500, onTouchStart, onTouchMove, onTouchEnd, onTouchCancel, children, }) {
    const { active, nodeRef } = useButtonGesture({
        x, y, width, height, hitSlop,
        onClick, onLongPress, longPressDelay,
        onTouchStart, onTouchMove, onTouchEnd, onTouchCancel,
    });
    const baseStyle = active && activeStyle ? activeStyle : style;
    const effectiveStyle = {
        ...(borderRadius !== undefined && { borderRadius }),
        ...(opacity !== undefined && { opacity: active && activeOpacity !== undefined ? activeOpacity : opacity }),
        ...baseStyle,
    };
    return (react_1.default.createElement(Box_1.Box, { ref: nodeRef, x: x, y: y, width: width, height: height, color: active ? activeColor : color, borderColor: active && activeBorderColor ? activeBorderColor : borderColor, borderWidth: borderWidth, style: effectiveStyle }, children));
}
