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
exports.ScrollRow = ScrollRow;
const react_1 = __importStar(require("react"));
const Box_1 = require("./Box");
const touch_registry_1 = require("../input/touch-registry");
const layout_context_1 = require("../scene/layout-context");
/**
 * Horizontally scrollable container with live finger tracking and momentum.
 * Works like React Native's horizontal ScrollView.
 * The outer box clips at its layout width; the inner content row shifts via marginLeft.
 */
function ScrollRow({ contentWidth, style, children }) {
    const registry = (0, react_1.useContext)(touch_registry_1.TouchRegistryContext);
    const layoutCtx = (0, react_1.useContext)(layout_context_1.LayoutContext);
    const id = (0, react_1.useRef)(Symbol());
    const nodeRef = (0, react_1.useRef)(null);
    const [offsetX, setOffsetX] = (0, react_1.useState)(0);
    const offsetRef = (0, react_1.useRef)(0);
    const startOffRef = (0, react_1.useRef)(0);
    const maxOffRef = (0, react_1.useRef)(0);
    const animRef = (0, react_1.useRef)(null);
    offsetRef.current = offsetX;
    (0, react_1.useLayoutEffect)(() => {
        if (!registry)
            return;
        const key = id.current;
        const lb = nodeRef.current ? layoutCtx.current.get(nodeRef.current) : undefined;
        maxOffRef.current = Math.max(0, contentWidth - (lb?.w ?? 0));
        registry.registerSwipe(key, {
            x: lb?.x ?? 0,
            y: lb?.y ?? 0,
            width: lb?.w ?? 0,
            height: lb?.h ?? 0,
            onScrollStart() {
                if (animRef.current) {
                    clearInterval(animRef.current);
                    animRef.current = null;
                }
                startOffRef.current = offsetRef.current;
            },
            onScrollMove(dx) {
                const next = Math.max(0, Math.min(startOffRef.current - dx, maxOffRef.current));
                offsetRef.current = next;
                setOffsetX(next);
            },
            onScrollEnd(velocityX) {
                let vel = -velocityX; // offset moves opposite to finger
                if (Math.abs(vel) < 0.5)
                    return;
                if (animRef.current)
                    clearInterval(animRef.current);
                animRef.current = setInterval(() => {
                    vel *= 0.92; // friction
                    if (Math.abs(vel) < 0.3) {
                        clearInterval(animRef.current);
                        animRef.current = null;
                        return;
                    }
                    const next = Math.max(0, Math.min(offsetRef.current + vel, maxOffRef.current));
                    offsetRef.current = next;
                    setOffsetX(next);
                }, 16);
            },
        });
        return () => registry.unregisterSwipe(key);
    });
    (0, react_1.useLayoutEffect)(() => () => {
        if (animRef.current) {
            clearInterval(animRef.current);
            animRef.current = null;
        }
    }, []);
    return (react_1.default.createElement(Box_1.Box, { ref: nodeRef, color: "transparent", style: { ...style, flexDirection: 'row', overflow: 'hidden' } },
        react_1.default.createElement(Box_1.Box, { style: { width: contentWidth, flexDirection: 'row', marginLeft: -offsetX } }, children)));
}
