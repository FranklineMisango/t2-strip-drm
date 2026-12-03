"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HOME_LAYER = exports.LOCK_LAYER = void 0;
exports.currentRoute = currentRoute;
exports.resolveLockNavigation = resolveLockNavigation;
const router_registry_1 = require("../../lib/routes/router-registry");
exports.LOCK_LAYER = 'lock';
exports.HOME_LAYER = 'splitted';
/**
 * Full route of the deepest registered branch rooted at the app root, e.g.
 * 'splitted/browser' — the exact place to restore after an unlock. Each
 * branch's LayerHost is registered under its own path (RouteBranch), so
 * walking `router.current` down the tree yields the current layer at every
 * level, not just the root one.
 */
function currentRoute() {
    const segments = [];
    let prefix = '';
    for (;;) {
        const router = (0, router_registry_1.routerAt)(prefix);
        if (!router)
            return segments.join('/');
        const name = router.current;
        if (!name)
            return segments.join('/');
        segments.push(name);
        prefix = prefix ? `${prefix}/${name}` : name;
    }
}
/**
 * Pure lock→layer mapping, tested independently of React. On lock, remember
 * the current layer (unless it already is the lock layer) before redirecting.
 * On unlock, restore the remembered layer, falling back to the home layer.
 */
function resolveLockNavigation(isLocked, previous, current) {
    if (isLocked) {
        const remember = current && current !== exports.LOCK_LAYER ? current : previous;
        return { kind: 'lock', goto: exports.LOCK_LAYER, remember };
    }
    const back = previous && previous !== exports.LOCK_LAYER ? previous : exports.HOME_LAYER;
    return { kind: 'unlock', goto: back };
}
