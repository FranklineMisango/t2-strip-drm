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
exports.Box = void 0;
const react_1 = __importStar(require("react"));
const touch_registry_1 = require("../input/touch-registry");
const layout_context_1 = require("../scene/layout-context");
const scroll_context_1 = require("../scene/scroll-context");
// Handles overflow: 'scroll' — manages scrollX state and live touch tracking.
const ScrollBox = react_1.default.forwardRef(function ScrollBox(props, ref) {
    const registry = (0, react_1.useContext)(touch_registry_1.TouchRegistryContext);
    const layoutCtx = (0, react_1.useContext)(layout_context_1.LayoutContext);
    const parentScrollOff = (0, react_1.useContext)(scroll_context_1.ScrollOffsetContext);
    const id = (0, react_1.useRef)(Symbol());
    const nodeRef = (0, react_1.useRef)(null);
    const [scrollX, setScrollX] = (0, react_1.useState)(0);
    const scrollRef = (0, react_1.useRef)(0);
    const startOffRef = (0, react_1.useRef)(0);
    const maxOffRef = (0, react_1.useRef)(0);
    const animRef = (0, react_1.useRef)(null);
    scrollRef.current = scrollX;
    (0, react_1.useLayoutEffect)(() => {
        if (!registry)
            return;
        const key = id.current;
        const node = nodeRef.current;
        const lb = node ? layoutCtx.current.get(node) : undefined;
        // Compute maxScrollX from how far children overflow the container
        if (node && lb) {
            let maxChildX = lb.x + lb.w;
            for (const child of node.children) {
                const clb = layoutCtx.current.get(child);
                if (clb)
                    maxChildX = Math.max(maxChildX, clb.x + clb.w);
            }
            maxOffRef.current = Math.max(0, maxChildX - (lb.x + lb.w));
        }
        registry.registerSwipe(key, {
            x: (lb?.x ?? 0) - parentScrollOff,
            y: lb?.y ?? 0,
            width: lb?.w ?? 0,
            height: lb?.h ?? 0,
            onScrollStart() {
                if (animRef.current) {
                    clearInterval(animRef.current);
                    animRef.current = null;
                }
                startOffRef.current = scrollRef.current;
            },
            onScrollMove(dx) {
                const next = Math.max(0, Math.min(startOffRef.current - dx, maxOffRef.current));
                scrollRef.current = next;
                setScrollX(next);
            },
            onScrollEnd(velocityX) {
                let vel = -velocityX;
                if (Math.abs(vel) < 0.5)
                    return;
                if (animRef.current)
                    clearInterval(animRef.current);
                animRef.current = setInterval(() => {
                    vel *= 0.92;
                    if (Math.abs(vel) < 0.3) {
                        clearInterval(animRef.current);
                        animRef.current = null;
                        return;
                    }
                    const next = Math.max(0, Math.min(scrollRef.current + vel, maxOffRef.current));
                    scrollRef.current = next;
                    setScrollX(next);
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
    const setRef = (node) => {
        nodeRef.current = node;
        if (typeof ref === 'function')
            ref(node);
        else if (ref)
            ref.current = node;
    };
    return (react_1.default.createElement(scroll_context_1.ScrollOffsetContext.Provider, { value: parentScrollOff + scrollX }, react_1.default.createElement('box', { ...props, scrollX, ref: setRef })));
});
exports.Box = react_1.default.forwardRef(function Box(props, ref) {
    if (props.style?.overflow === 'scroll') {
        return react_1.default.createElement(ScrollBox, { ...props, ref });
    }
    return react_1.default.createElement('box', { ...props, ref });
});
