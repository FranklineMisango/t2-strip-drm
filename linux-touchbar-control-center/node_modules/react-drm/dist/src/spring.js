"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeFluidObserver = exports.addFluidObserver = exports.springConfig = exports.easings = exports.springTo = exports.useSprings = exports.useTransition = exports.useSpringValue = exports.useSpring = exports.animated = void 0;
exports.setAnimationFrameRate = setAnimationFrameRate;
const core_1 = require("@react-spring/core");
const animated_1 = require("@react-spring/animated");
const Box_1 = require("./components/Box");
const Text_1 = require("./components/Text");
const invalidate_1 = require("./renderer/invalidate");
const LAYOUT_STYLE_KEYS = new Set([
    'width', 'height', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight',
    'margin', 'marginHorizontal', 'marginVertical', 'marginLeft', 'marginRight', 'marginTop', 'marginBottom',
    'padding', 'paddingHorizontal', 'paddingVertical', 'paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom',
    'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'flexDirection', 'flexWrap',
    'justifyContent', 'alignItems', 'alignSelf', 'alignContent', 'gap', 'rowGap', 'columnGap',
    'position', 'left', 'right', 'top', 'bottom',
]);
const LAYOUT_PROP_KEYS = new Set(['x', 'y', 'width', 'height']);
const DEBUG_MOTION = process.env.REACT_DRM_LOG_LEVEL === 'debug';
const debugLastWidth = new WeakMap();
// Node has no requestAnimationFrame — drive react-spring's frame loop with a
// timer. rafz only schedules while animations are active, so this idles free.
// Default 30 fps until the renderer retargets it to the display's flush rate.
core_1.Globals.assign({
    requestAnimationFrame: (cb) => setTimeout(() => cb(performance.now()), 33),
});
/** Match the spring tick to the display's actual flush rate (renderer.ts calls
 * this with RenderOptions.flushFps): a faster tick than the flush cap computes
 * frames that get discarded anyway (wasted CPU on continuous animations), a
 * slower one would needlessly limit animation smoothness — e.g. T2 flushes at
 * 60 fps and keeps its 60 fps animations this way, T1 stays at its 30 fps cap. */
function setAnimationFrameRate(fps) {
    const ms = Math.max(8, Math.round(1000 / Math.max(1, fps)));
    core_1.Globals.assign({
        requestAnimationFrame: (cb) => setTimeout(() => cb(performance.now()), ms),
    });
}
// Animated components write each frame straight into the scene node (the host
// instance behind the forwarded ref) and request a repaint — no React render.
const host = (0, animated_1.createHost)({ Box: Box_1.Box, Text: Text_1.Text }, {
    applyAnimatedValues(instance, props) {
        if (!instance || typeof instance !== 'object' || !('type' in instance))
            return false;
        const node = instance;
        const { style, children: _children, ...rest } = props;
        let needsLayout = false;
        if (style) {
            for (const key of Object.keys(style)) {
                if (LAYOUT_STYLE_KEYS.has(key)) {
                    needsLayout = true;
                    break;
                }
            }
        }
        for (const key of Object.keys(rest)) {
            if (LAYOUT_PROP_KEYS.has(key)) {
                needsLayout = true;
                break;
            }
        }
        if (style)
            node.style = { ...node.style, ...style };
        for (const [k, v] of Object.entries(rest))
            if (v !== undefined)
                node[k] = v;
        if (DEBUG_MOTION) {
            const w = rest.width;
            if (typeof w === 'number' && debugLastWidth.get(node) !== w) {
                debugLastWidth.set(node, w);
                console.log(`[motion] t=${performance.now().toFixed(0)} width=${w}`);
            }
        }
        (0, invalidate_1.invalidate)(needsLayout);
        return true;
    },
});
exports.animated = host.animated;
var core_2 = require("@react-spring/core");
Object.defineProperty(exports, "useSpring", { enumerable: true, get: function () { return core_2.useSpring; } });
Object.defineProperty(exports, "useSpringValue", { enumerable: true, get: function () { return core_2.useSpringValue; } });
Object.defineProperty(exports, "useTransition", { enumerable: true, get: function () { return core_2.useTransition; } });
Object.defineProperty(exports, "useSprings", { enumerable: true, get: function () { return core_2.useSprings; } });
Object.defineProperty(exports, "springTo", { enumerable: true, get: function () { return core_2.to; } });
Object.defineProperty(exports, "easings", { enumerable: true, get: function () { return core_2.easings; } });
Object.defineProperty(exports, "springConfig", { enumerable: true, get: function () { return core_2.config; } });
var shared_1 = require("@react-spring/shared");
Object.defineProperty(exports, "addFluidObserver", { enumerable: true, get: function () { return shared_1.addFluidObserver; } });
Object.defineProperty(exports, "removeFluidObserver", { enumerable: true, get: function () { return shared_1.removeFluidObserver; } });
