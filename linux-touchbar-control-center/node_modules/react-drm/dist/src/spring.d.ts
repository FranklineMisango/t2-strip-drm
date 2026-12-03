import type React from 'react';
/** Match the spring tick to the display's actual flush rate (renderer.ts calls
 * this with RenderOptions.flushFps): a faster tick than the flush cap computes
 * frames that get discarded anyway (wasted CPU on continuous animations), a
 * slower one would needlessly limit animation smoothness — e.g. T2 flushes at
 * 60 fps and keeps its 60 fps animations this way, T1 stays at its 30 fps cap. */
export declare function setAnimationFrameRate(fps: number): void;
type AnimatedComponent = React.ForwardRefExoticComponent<Record<string, unknown> & {
    style?: Record<string, unknown>;
    children?: React.ReactNode;
}>;
export declare const animated: {
    Box: AnimatedComponent;
    Text: AnimatedComponent;
};
export { useSpring, useSpringValue, useTransition, useSprings, to as springTo, easings, config as springConfig, } from '@react-spring/core';
export type { SpringValue, Interpolation, TransitionFn } from '@react-spring/core';
export { addFluidObserver, removeFluidObserver } from '@react-spring/shared';
export type { FluidObserver, FluidEvent } from '@react-spring/shared';
