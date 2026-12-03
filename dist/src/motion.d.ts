import React from 'react';
import type { BoxProps } from './components/Box';
import type { ButtonGestureOptions } from './components/Button';
export interface MotionValues {
    x?: number | number[];
    y?: number | number[];
    width?: number | number[];
    height?: number | number[];
    color?: string;
    borderColor?: string;
    borderWidth?: number | number[];
    opacity?: number | number[];
    borderRadius?: number | number[];
    rotate?: number | number[];
    top?: number | number[];
    left?: number | number[];
    right?: number | number[];
    bottom?: number | number[];
}
export type Easing = (t: number) => number;
export interface MotionTransition {
    tension?: number;
    friction?: number;
    mass?: number;
    /** Switches this transition from spring physics to a fixed-duration tween
     *  (ms) — matches Motion's own type: 'tween' vs type: 'spring' split,
     *  determined the same way: which fields you set. Takes priority over
     *  tension/friction/mass when present. May be an ARRAY aligned to keyframe
     *  count (animate={{ width: [a, b, c] }}) to give each segment its own
     *  duration — same as Motion's transition duration arrays. */
    duration?: number | number[];
    /** Tween easing. May be an array aligned to keyframe count, like Motion's
     *  ease arrays (ease: [easeOutQuad, easeInOutQuad]). */
    ease?: Easing | Easing[];
    /** Delay (ms) before the animation starts. Ignored while `repeat` is set —
     *  loops use `repeatDelay` instead. Applies to the whole animation, not
     *  per key. */
    delay?: number;
    repeat?: number;
    repeatType?: 'loop' | 'reverse';
    repeatDelay?: number;
}
export type MotionTransitionProp = MotionTransition | MotionTransition[] | (Partial<Record<keyof MotionValues, MotionTransition>> & {
    default?: MotionTransition;
});
export interface MotionBoxProps extends Omit<BoxProps, 'x' | 'y' | 'width' | 'height' | 'color' | 'borderColor' | 'borderWidth'> {
    initial?: MotionValues;
    animate?: MotionValues;
    transition?: MotionTransitionProp;
    /** Fires each time an animation (re)starts — i.e. whenever the `animate`
     *  target changes and the spring begins moving. Use it with
     *  onAnimationComplete to track a "pending"/in-progress state. */
    onAnimationStart?: () => void;
    /** Fires when the animation settles at its target (spring no longer
     *  moving), mirrored on the `initial` settle for static instances. */
    onAnimationComplete?: () => void;
    /** Default true. When false, the component holds `initial` on mount and
     *  plays no animation until the `animate` target CHANGES — useful for
     *  content that should sit at a natural size until the first interaction
     *  (e.g. a peek panel that finally collapses to 0 only after expanding). */
    animateOnMount?: boolean;
    /** Fires when EACH keyframe segment settles, in order (0-based frame
     *  index), before the final onAnimationComplete. Only for chained
     *  keyframes (animate={{ width: [a, b, c] }}). */
    onKeyframeComplete?: (frameIndex: number) => void;
}
export declare const MotionBox: React.ForwardRefExoticComponent<MotionBoxProps & React.RefAttributes<unknown>>;
export interface MotionButtonProps extends ButtonGestureOptions {
    initial?: MotionValues;
    animate?: MotionValues;
    /** Style applied while pressed — springs back to `animate` on release. */
    whileTap?: MotionValues;
    transition?: MotionTransitionProp;
    style?: BoxProps['style'];
    children?: React.ReactNode;
    /** Fires whenever pressed state toggles — for driving sibling/child
     *  motion.Box elements (which can't reach a parent Button's internal press
     *  state on their own) off the same gesture, instead of wiring separate
     *  onTouchStart/onTouchEnd/onTouchCancel by hand. */
    onActiveChange?: (active: boolean) => void;
}
export declare const MotionButton: React.ForwardRefExoticComponent<MotionButtonProps & React.RefAttributes<unknown>>;
/** Motion(Framer Motion)-shaped animation primitives on top of this
 *  renderer's own react-spring foundation (see spring.ts) — `Box`/`Button`
 *  are unchanged and unaffected; `motion.Box`/`motion.Button` are the opt-in
 *  animated variants, matching motion.dev's own initial/animate/whileTap/
 *  transition shape, including transition.repeat/repeatType for loops and
 *  per-key transitions. There's no equivalent of Motion's `useTransform`
 *  (one value driving several differently-computed outputs) — everything
 *  here is a flat target value, same as the real animate prop. */
export declare const motion: {
    Box: React.ForwardRefExoticComponent<MotionBoxProps>;
    Button: React.ForwardRefExoticComponent<MotionButtonProps>;
};
