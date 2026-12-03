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
exports.motion = exports.MotionButton = exports.MotionBox = void 0;
const react_1 = __importStar(require("react"));
const spring_1 = require("./spring");
const core_1 = require("@react-spring/core");
const Button_1 = require("./components/Button");
const motion_presets_1 = require("./motion-presets");
// A per-key transition map has object values ({ width: {...}, default: {...} });
// a single transition holds only primitives — numbers for tension/friction/
// duration/mass, a function for ease. Detecting it by value shape (rather than
// "no tension AND no friction") means a plain `{ duration, ease }` tween is not
// mistaken for a per-key map and silently dropped. Arrays (keyframe-aligned
// duration/ease) are deliberately excluded — `typeof [] === 'object'` would
// otherwise misclassify such a single transition.
function isPerKeyTransition(t) {
    if (Array.isArray(t))
        return false; // array form = one transition per keyframe segment
    return Object.values(t).some(v => v !== null && typeof v === 'object' && !Array.isArray(v));
}
function resolveTransition(t, key) {
    if (!t)
        return motion_presets_1.SPRING.snappy;
    // Array form never reaches here (configFor indexes it by step) — defensive.
    if (Array.isArray(t))
        return t[t.length - 1];
    if (!isPerKeyTransition(t))
        return t;
    return t[key] ?? t.default ?? motion_presets_1.SPRING.snappy;
}
// The "single" transition for whole-animation settings (delay/repeat): the
// plain transition, or the LAST element of the array form (an array is clamped
// to its final element once keyframes run out). Per-key maps have no single
// representative → undefined.
function singleTransition(t) {
    if (!t || isPerKeyTransition(t))
        return undefined;
    return Array.isArray(t) ? t[t.length - 1] : t;
}
// Keyframe-aligned fields (duration/ease arrays) flattened to a single value.
// `step` selects an array element by KEYFRAME INDEX (clamping to the last for
// exhausted arrays); omit it (or it's -1) to take the final element — the
// resting state a spring settles into when no sequence is running.
function scalarize(t, step = -1) {
    const at = (v) => Array.isArray(v) ? v[step === -1 ? Math.max(0, v.length - 1) : Math.min(step, v.length - 1)] : v;
    return { ...t, duration: at(t.duration), ease: at(t.ease) };
}
function transitionToSpringConfig(t) {
    return t.duration !== undefined
        ? { duration: t.duration, easing: t.ease }
        : { tension: t.tension, friction: t.friction, mass: t.mass };
}
// Resolves a transition to a per-spring react-spring config. `step` is only
// meaningful inside a keyframe sequence — the array form indexes THAT segment
// (clamped to the last element); single/per-key transitions step their inline
// duration/ease arrays instead. Outside a sequence (-1) everything rests on
// its final element.
function configFor(transition, key, step = -1) {
    if (Array.isArray(transition)) {
        const idx = step === -1 ? Math.max(0, transition.length - 1) : Math.min(step, transition.length - 1);
        return transitionToSpringConfig(transition[idx]);
    }
    return transitionToSpringConfig(scalarize(resolveTransition(transition, key), step));
}
const BOX_KEYS = ['x', 'y', 'width', 'height', 'color', 'borderColor', 'borderWidth'];
// Splits a spring's live value bag into animated.Box's direct props (x, y,
// width, height, color, ...) vs. its `style` object (opacity, borderRadius,
// rotate, top/left/right/bottom, ...) — Box takes the former as top-level
// props, the latter only exist on Style. See components/Box.tsx / scene/style.ts.
function splitSpringStyle(values) {
    const boxProps = {};
    const style = {};
    for (const [key, value] of Object.entries(values)) {
        if (BOX_KEYS.includes(key))
            boxProps[key] = value;
        else
            style[key] = value;
    }
    return { boxProps, style };
}
// react-spring's `loop` (and the from/to it bounces between) is a whole-spring
// setting, not per-key — so a single motion.Box can't have one property loop
// forever while another animates once and stops. In practice that's rarely
// needed: a property whose target never changes just re-settles on the same
// value every "cycle", which is a no-op. Only the top-level/default repeat
// config drives looping; per-key repeat overrides aren't supported.
function resolveLoop(transition) {
    const t = singleTransition(transition)
        ?? (transition && isPerKeyTransition(transition) ? transition.default : undefined);
    if (!t?.repeat)
        return undefined;
    return t.repeatType === 'reverse' ? { reverse: true } : true;
}
function useMotionSpring(animate, initial, transition, onAnimationStart, onAnimationComplete, animateOnMount, onKeyframeComplete) {
    // Per-key react-spring config: array duration/ease fields flatten to their
    // resting (last) elements whenever a sequence isn't running.
    const springConfig = (key) => configFor(transition, key);
    const loop = resolveLoop(transition);
    // react-spring's Controller requires every key to be present in the very
    // first useSpring() call — touching a key later via .set()/.start() that
    // wasn't part of that initial shape throws (verified empirically). Since
    // `animate` and `initial` can each carry different keys, and which one is
    // "current" can change (e.g. a Button's whileTap target swapping in), seed
    // the union of both up front. The seeded VALUES here don't matter — the
    // mount effect below immediately overwrites them via set()/start(); only
    // their presence as known keys does.
    const seedKeys = { ...animate, ...initial };
    // An array value anywhere in `animate` marks a keyframe sequence (Motion's
    // keyframes: animate={{ width: [w/1.7, 0] }}) — played as one chained
    // animation, settling on the LAST element. Shorter/exact arrays per key are
    // padded by holding each key's final element once it's exhausted.
    const isKeyframes = Object.values(animate ?? {}).some(v => Array.isArray(v));
    const keyframeLen = isKeyframes
        ? Math.max(1, ...Object.values(animate).map(v => Array.isArray(v) ? v.length : 1))
        : 1;
    function buildFrames(v) {
        const source = v;
        const frames = [];
        for (let i = 0; i < keyframeLen; i++) {
            const frame = {};
            for (const k of Object.keys(source)) {
                const val = source[k];
                if (val === undefined)
                    continue;
                frame[k] = Array.isArray(val) ? val[Math.min(i, val.length - 1)] : val;
            }
            frames.push(frame);
        }
        return frames;
    }
    const springSeed = isKeyframes ? buildFrames(animate)[keyframeLen - 1] : seedKeys;
    const [springValues, api] = (0, core_1.useSpring)(() => ({ ...springSeed, config: springConfig }));
    // No `animate` target means this instance is purely static — settle once
    // to `initial` and never move again, rather than treating it as "nothing
    // to animate toward" and skipping the mount-time paint entirely.
    const target = animate ?? initial;
    const isStatic = !animate;
    // JSON.stringify keys the effect on value content, not object identity —
    // `animate`/`transition` are plain objects callers create fresh each
    // render (same as Motion's own `animate` prop), so referential equality
    // would re-trigger the spring on every render.
    const targetKey = JSON.stringify(target);
    const transitionKey = JSON.stringify(transition);
    // `animate` targets may equal what the instance already sits at on the
    // FIRST mount (e.g. a collapsed panel whose `animate` defaults to 0 while
    // it should visibly hold its `initial` width until the caller flips a
    // target). Defer the mount animation in that case — paint `initial` and
    // only animate once `animate` actually CHANGES.
    const mountedRef = (0, react_1.useRef)(false);
    (0, react_1.useEffect)(() => {
        if (!target)
            return;
        if (isStatic) {
            // .set() assigns immediately and reliably notifies the host
            // (applyAnimatedValues in spring.ts — what actually writes into the
            // real scene node). .start()  with immediate:true does NOT: react-
            // spring treats "start to the value it's already at" as a no-op and
            // skips the notification entirely, so a purely static instance would
            // never paint at all (verified empirically — this is not a hypothetical).
            onAnimationStart?.();
            api.set(target);
            onAnimationComplete?.();
            return;
        }
        if (!mountedRef.current) {
            mountedRef.current = true;
            if (!animateOnMount && initial) {
                onAnimationStart?.();
                api.set(initial);
                onAnimationComplete?.();
                return;
            }
        }
        // react-spring's own onStart/onRest drive the callbacks: onStart only
        // fires when a real animation actually begins moving (a start() toward
        // the value a spring is already settled at is a `noop` — no onStart), and
        // onRest fires on completion, cancellation AND noop. Only report
        // "complete" when it finished (`result.finished`), so a cancelled or
        // never-started animation can't falsely flip an isAnimating flag off.
        const base = {
            // A reverse loop needs an explicit `from` to bounce back to — without
            // it react-spring has nowhere to return to and just settles once.
            // `initial` is that other endpoint (mirrors how the seed above works).
            from: loop && initial ? initial : undefined,
            config: springConfig,
            loop,
            delay: loop
                ? singleTransition(transition)?.repeatDelay
                : singleTransition(transition)?.delay,
            onStart: onAnimationStart,
            onRest: (result) => { if (result.finished)
                onAnimationComplete?.(); },
        };
        // Keyframe sequences (`to` array) are chained into ONE animation that
        // settles on the last frame — the caller's `animate={{ width: [w/1.7, 0] }}`
        // becomes "widen, then shrink, then rest at 0". Per-key arrays of unequal
        // length hold each key's last value once exhausted (buildFrames padding).
        // React-spring applies configs per chained frame, so each segment gets the
        // transition resolved at ITS index — keyframe-aligned duration/ease arrays
        // (transition={{ duration: [200, 800] }}) shape each segment individually.
        if (isKeyframes) {
            const frames = buildFrames(target);
            const withConfig = frames.map((frame, step) => {
                const keys = Object.keys(target);
                // A chained frame carries ONE config for the whole step; when keys
                // resolve to differing transitions the first animated key wins (the
                // per-key + per-frame nesting isn't expressible in a single spring).
                const cfg = configFor(transition, keys[0] ?? '', step);
                return {
                    ...frame,
                    config: cfg,
                    // Each to-frame is started as its own spring step, so a frame-level
                    // onRest fires exactly when THAT segment settles — giving callers a
                    // per-frame callback (onKeyframeComplete) before the final
                    // whole-sequence onAnimationComplete.
                    onRest: (result) => {
                        if (result.finished)
                            onKeyframeComplete?.(step);
                    },
                };
            });
            api.start({
                ...base,
                to: withConfig,
            });
        }
        else {
            api.start({
                ...base,
                // `target` is a plain MotionValues object; spread it as scalar values.
                // Overload resolution needs a cast here because MotionValues also
                // allows keyframe arrays used by the isKeyframes branch above.
                ...target,
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [targetKey, transitionKey, isKeyframes]);
    return springValues;
}
function MotionBoxImpl({ initial, animate, transition, onAnimationStart, onAnimationComplete, animateOnMount, onKeyframeComplete, style, children, ...rest }, ref) {
    const springValues = useMotionSpring(animate, initial, transition, onAnimationStart, onAnimationComplete, animateOnMount, onKeyframeComplete);
    const { boxProps, style: springStyle } = splitSpringStyle(springValues);
    return react_1.default.createElement(spring_1.animated.Box, { ref, ...rest, ...boxProps, style: { ...style, ...springStyle } }, children);
}
exports.MotionBox = react_1.default.forwardRef(MotionBoxImpl);
function MotionButtonImpl({ initial, animate, whileTap, transition, style, children, onActiveChange, ...gestureOptions }, forwardedRef) {
    const { active, nodeRef } = (0, Button_1.useButtonGesture)(gestureOptions);
    (0, react_1.useEffect)(() => { onActiveChange?.(active); }, [active, onActiveChange]);
    const target = active && whileTap ? { ...animate, ...whileTap } : animate;
    const springValues = useMotionSpring(target, initial, transition);
    const { boxProps, style: springStyle } = splitSpringStyle(springValues);
    const setRef = (node) => {
        nodeRef.current = node;
        if (typeof forwardedRef === 'function')
            forwardedRef(node);
        else if (forwardedRef)
            forwardedRef.current = node;
    };
    return react_1.default.createElement(spring_1.animated.Box, { ref: setRef, x: gestureOptions.x, y: gestureOptions.y, width: gestureOptions.width, height: gestureOptions.height, ...boxProps, style: { ...style, ...springStyle } }, children);
}
exports.MotionButton = react_1.default.forwardRef(MotionButtonImpl);
/** Motion(Framer Motion)-shaped animation primitives on top of this
 *  renderer's own react-spring foundation (see spring.ts) — `Box`/`Button`
 *  are unchanged and unaffected; `motion.Box`/`motion.Button` are the opt-in
 *  animated variants, matching motion.dev's own initial/animate/whileTap/
 *  transition shape, including transition.repeat/repeatType for loops and
 *  per-key transitions. There's no equivalent of Motion's `useTransform`
 *  (one value driving several differently-computed outputs) — everything
 *  here is a flat target value, same as the real animate prop. */
exports.motion = {
    Box: exports.MotionBox,
    Button: exports.MotionButton,
};
