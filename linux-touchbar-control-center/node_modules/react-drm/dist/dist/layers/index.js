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
exports.LayerHost = void 0;
exports.useLayers = useLayers;
const react_1 = __importStar(require("react"));
const react_drm_1 = require("react-drm");
const configLoader_1 = require("../lib/utils/configLoader");
// Backward-compat: accept a plain LayerAnimation string (applies to both sides).
function resolveOpts(raw) {
    if (!raw)
        return {};
    if (typeof raw === 'string')
        return {
            fromLayerSwitch: { outAnim: raw },
            toLayerSwitch: { inAnim: raw },
        };
    return raw;
}
const Ctx = (0, react_1.createContext)({ current: '', go: () => { }, next: () => { }, prev: () => { } });
function useLayers() { return (0, react_1.useContext)(Ctx); }
// ── Style helpers ──────────────────────────────────────────────────────────────
function easing(anim) {
    return anim === 'fade' ? react_drm_1.easings.easeOutQuad : react_drm_1.easings.easeInOutQuad;
}
/**
 * Style for a layer at presence p (1 = fully on screen, 0 = fully off).
 * Entering layers run p 0→1, leaving layers 1→0; slides exit toward the
 * opposite side they entered from, so the offset sign flips per phase.
 * Fade layers sit offscreen at exactly p=0 — useTransition mounts a delayed
 * entering layer immediately, and its full-alpha overlay would otherwise
 * black out the leaving layer below before the fade-in even starts.
 */
function presenceStyle(anim, phase, p, w, h) {
    const base = { position: 'absolute', top: 0, width: w, height: h };
    const dir = phase === 'enter' ? 1 : -1;
    const off = (sign, size) => p.to(v => Math.round(sign * (1 - v) * size));
    switch (anim) {
        case 'fade': return { ...base, left: p.to(v => (v <= 0 ? -2 * w : 0)) };
        case 'slide-left': return { ...base, left: off(dir, w) };
        case 'slide-right': return { ...base, left: off(-dir, w) };
        case 'slide-up': return { ...base, left: 0, top: off(dir, h) };
        case 'slide-down': return { ...base, left: 0, top: off(-dir, h) };
    }
}
// ── LayerHost (public) ─────────────────────────────────────────────────────────
exports.LayerHost = (0, react_1.forwardRef)(function LayerHost({ layers, initial, width, height, keyboard }, ref) {
    const inherited = (0, react_1.useContext)(react_drm_1.KeyboardContext);
    const kb = keyboard ?? inherited ?? null;
    return (react_1.default.createElement(react_drm_1.KeyboardContext.Provider, { value: kb },
        react_1.default.createElement(LayerHostInner, { ref: ref, layers: layers, initial: initial, width: width, height: height })));
});
const LayerHostInner = (0, react_1.forwardRef)(function LayerHostInner({ layers, initial, width, height }, ref) {
    const initIdx = initial ? Math.max(0, layers.findIndex(l => l.name === initial)) : 0;
    const [activeIdx, setActiveIdx] = (0, react_1.useState)(initIdx);
    const { lock, unlock } = (0, react_drm_1.useTouchLock)();
    const activeIdxRef = (0, react_1.useRef)(activeIdx);
    activeIdxRef.current = activeIdx;
    // Resolved options for the in-flight switch — read by the enter/leave
    // callbacks below, which useTransition invokes when the active key changes.
    const pendingRef = (0, react_1.useRef)({
        fromAnim: 'fade', fromDuration: configLoader_1.LAYER_TRANSITION.outDurationMs,
        toAnim: 'fade', toDuration: configLoader_1.LAYER_TRANSITION.inDurationMs, showAfter: 0,
    });
    // Which anim/phase each mounted layer is currently running (keyed by name).
    const phaseRef = (0, react_1.useRef)(new Map());
    function switchTo(nextIdx, opts = {}) {
        const curIdx = activeIdxRef.current;
        if (nextIdx === curIdx || !layers[nextIdx])
            return;
        const fromLayer = layers[curIdx];
        const toLayer = layers[nextIdx];
        const fOpts = opts.fromLayerSwitch;
        const tOpts = opts.toLayerSwitch;
        const fromAnim = fOpts?.outAnim ?? fromLayer?.leaving?.outAnim ?? fromLayer?.outAnim ?? fromLayer?.animation ?? 'fade';
        const fromDuration = fOpts?.duration ?? fromLayer?.leaving?.duration ?? fromLayer?.duration ?? configLoader_1.LAYER_TRANSITION.outDurationMs;
        const toAnim = tOpts?.inAnim ?? toLayer?.entering?.inAnim ?? toLayer?.inAnim ?? toLayer?.animation ?? 'fade';
        const toDuration = tOpts?.duration ?? toLayer?.entering?.duration ?? toLayer?.duration ?? configLoader_1.LAYER_TRANSITION.inDurationMs;
        // Fade-on-both-sides defaults to a sequence (fade out, then fade in) —
        // starting both at once reads as an instant cut to black.
        const showAfter = tOpts?.showAfter ?? toLayer?.entering?.showAfter ?? toLayer?.enterDelay ??
            (fromAnim === 'fade' && toAnim === 'fade' ? fromDuration : 0);
        pendingRef.current = { fromAnim, fromDuration, toAnim, toDuration, showAfter };
        lock();
        setActiveIdx(nextIdx);
    }
    const transition = (0, react_drm_1.useTransition)(activeIdx, {
        keys: (i) => layers[i]?.name ?? String(i),
        initial: { p: 1 }, // first layer mounts without animating in
        from: { p: 0 },
        enter: (i) => {
            const { toAnim, toDuration, showAfter } = pendingRef.current;
            phaseRef.current.set(layers[i]?.name ?? String(i), { anim: toAnim, phase: 'enter' });
            return {
                p: 1, delay: showAfter,
                config: { duration: toDuration, easing: easing(toAnim) },
                onRest: () => unlock(),
            };
        },
        leave: (i) => {
            const { fromAnim, fromDuration } = pendingRef.current;
            phaseRef.current.set(layers[i]?.name ?? String(i), { anim: fromAnim, phase: 'leave' });
            return { p: 0, config: { duration: fromDuration, easing: easing(fromAnim) } };
        },
    });
    // Stable identity unless layers/activeIdx actually change — go/next/prev
    // still read activeIdxRef (always live) rather than activeIdx directly, so
    // reusing an older-render's closure here is safe as long as `layers`
    // matches, which the dep array guarantees. Without this memo, ctx gets a
    // new identity on every render (this component re-renders on any prop
    // change, not just navigation), which matters to consumers like
    // RouteBranch that compare identity to know whether anything really
    // changed (see its ref callback).
    const ctx = (0, react_1.useMemo)(() => ({
        current: layers[activeIdx]?.name ?? '',
        go: (name, raw) => { const i = layers.findIndex(l => l.name === name); if (i >= 0)
            switchTo(i, resolveOpts(raw)); },
        next: (raw) => switchTo((activeIdxRef.current + 1) % layers.length, resolveOpts(raw)),
        prev: (raw) => switchTo((activeIdxRef.current - 1 + layers.length) % layers.length, resolveOpts(raw)),
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }), [layers, activeIdx]);
    (0, react_1.useImperativeHandle)(ref, () => ctx, [ctx]);
    const overlayBase = { position: 'absolute', left: 0, top: 0, width, height };
    return (react_1.default.createElement(Ctx.Provider, { value: ctx },
        react_1.default.createElement(react_drm_1.Box, { style: { width, height, overflow: 'hidden' } }, transition((style, i) => {
            const layer = layers[i];
            if (!layer)
                return null;
            const info = phaseRef.current.get(layer.name) ?? { anim: 'fade', phase: 'enter' };
            const Comp = layer.component;
            return (react_1.default.createElement(react_drm_1.animated.Box, { style: presenceStyle(info.anim, info.phase, style.p, width, height) },
                react_1.default.createElement(Comp, { width: width, height: height }),
                info.anim === 'fade' && (
                // Fade via a black overlay — opacity doesn't propagate to
                // children in this renderer, but fill alpha does.
                react_1.default.createElement(react_drm_1.animated.Box, { style: { ...overlayBase, backgroundColor: style.p.to(v => `rgba(0,0,0,${(1 - v).toFixed(3)})`) } }))));
        }))));
});
