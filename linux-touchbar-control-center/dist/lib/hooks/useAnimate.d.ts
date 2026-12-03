type Easing = (t: number) => number;
export declare const ease: {
    linear: (t: number) => number;
    in: (t: number) => number;
    out: (t: number) => number;
    inOut: (t: number) => number;
};
/**
 * Smoothly animates a number from its current value to `target` over `duration` ms.
 *
 * const opacity = useAnimate(isVisible ? 1 : 0, 300, ease.out);
 */
export declare function useAnimate(target: number, duration: number, easing?: Easing): number;
export {};
