"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useLayerToggle = useLayerToggle;
const react_1 = require("react");
const react_drm_1 = require("react-drm");
const useKeyGesture_1 = require("../../lib/hooks/useKeyGesture");
const router_registry_1 = require("../../lib/routes/router-registry");
/**
 * Drives one key → layer toggle/hold binding against the route registry's
 * global go()/current — not a locally-scoped handle, so it needs no ref or
 * prop threaded to it. Not part of the routing system itself — call it
 * directly wherever the binding conceptually belongs (e.g. app/layout.tsx
 * for a global hardware shortcut).
 */
function useLayerToggle(key, layer, { mode = 'toggle', longMs, doubleMs, home, overlays, path = '' } = {}) {
    const returnTo = (0, react_1.useRef)(null);
    const target = path ? `${path}/${layer}` : layer;
    const toggle = () => {
        const current = (0, router_registry_1.routerAt)(path)?.current;
        if (current === undefined)
            return;
        if (current === layer) {
            const back = returnTo.current;
            returnTo.current = null;
            if (back)
                (0, router_registry_1.go)(path ? `${path}/${back}` : back);
        }
        else {
            const fromOverlay = overlays?.includes(current) ?? false;
            returnTo.current = fromOverlay ? (home ?? null) : current;
            (0, router_registry_1.go)(target);
        }
    };
    (0, useKeyGesture_1.useKeyGesture)(mode === 'hold' ? undefined : key, mode === 'double-tap' ? { onDoublePress: toggle } : { onLongPress: toggle }, { longMs, doubleMs });
    // Momentary hold: show `layer` while held, restore what was showing before
    // on release. Fast fade (not each layer's own transition) — a hold has to
    // feel instant, not wait out a leisurely slide/fade.
    const beforeHold = (0, react_1.useRef)(null);
    const held = (0, react_drm_1.useKeyPressed)(mode === 'hold' ? key : 0);
    (0, react_1.useEffect)(() => {
        if (mode !== 'hold')
            return;
        const current = (0, router_registry_1.routerAt)(path)?.current;
        if (current === undefined)
            return;
        const fastFade = { fromLayerSwitch: { outAnim: 'fade', duration: 5 }, toLayerSwitch: { inAnim: 'fade', duration: 100, showAfter: 0 } };
        if (held) {
            beforeHold.current = current;
            (0, router_registry_1.go)(target, fastFade);
        }
        else {
            (0, router_registry_1.go)(path && beforeHold.current ? `${path}/${beforeHold.current}` : (beforeHold.current ?? current), fastFade);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [held, mode, path]);
}
