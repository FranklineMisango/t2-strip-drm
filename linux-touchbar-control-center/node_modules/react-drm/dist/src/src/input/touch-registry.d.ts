import type { BoxNode, RootContainer } from '../scene/types';
export interface GestureRegion {
    x: number;
    y: number;
    width: number;
    height: number;
    /** Scene box this region belongs to — lets the registry hit-test in true paint (z) order. */
    node?: BoxNode;
    /** Called at touch time to get current bounds — use this for flex-positioned elements. */
    getBounds?: () => {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    /** Extra pixels to expand the hit area on each side. */
    hitSlop?: number;
    onClick?: () => void;
    onTouchStart?: (x: number, y: number) => void;
    onTouchMove?: (x: number, y: number) => void;
    onTouchEnd?: (x: number, y: number) => void;
    /** Gesture became a drag/scroll — reset pressed visuals, no tap will fire. */
    onTouchCancel?: () => void;
}
export interface TapRegion {
    x: number;
    y: number;
    width: number;
    height: number;
    handler: () => void;
}
export interface SwipeRegion {
    x: number;
    y: number;
    width: number;
    height: number;
    onSwipeLeft?: (dx: number) => void;
    onSwipeRight?: (dx: number) => void;
    /** Minimum horizontal travel to count as a swipe. Default: 80. */
    threshold?: number;
    onScrollStart?: () => void;
    /** dx = total horizontal displacement from drag start (positive = finger moved right) */
    onScrollMove?: (dx: number) => void;
    /** velocityX = signed px/frame (~60fps) at release, for momentum */
    onScrollEnd?: (velocityX: number) => void;
}
export type Region = TapRegion;
export declare class TouchRegistry {
    private readonly getRoot;
    private regions;
    private swipeRegions;
    private activeRegion;
    private touchOrigin;
    private shiftX;
    private shiftY;
    private locked;
    constructor(getRoot?: () => RootContainer | null);
    private activeScrollKey;
    private scrollStartX;
    private prevScrollX;
    private prevScrollTime;
    private lastScrollX;
    private lastScrollTime;
    /** Keep in sync with the pixel-shift orbit so hit-tests use layout coordinates. */
    setShift(dx: number, dy: number): void;
    /** Block new gesture starts (e.g. during layer transitions). */
    setLocked(v: boolean): void;
    register(id: symbol, region: TapRegion): void;
    unregister(id: symbol): void;
    registerGesture(id: symbol, region: GestureRegion): void;
    unregisterGesture(id: symbol): void;
    registerSwipe(id: symbol, region: SwipeRegion): void;
    unregisterSwipe(id: symbol): void;
    touchStart(x: number, y: number): void;
    touchMove(x: number, y: number): void;
    touchEnd(x: number, y: number): void;
    /** Legacy one-shot hit-test — fires tap/onClick only, no gesture tracking. */
    hitTest(x: number, y: number): void;
}
export declare const TouchRegistryContext: import("react").Context<TouchRegistry | null>;
