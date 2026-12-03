import React from 'react';
import type { Style } from '../scene/style';
export interface SwipeZoneProps {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    onSwipeLeft?: (dx: number) => void;
    onSwipeRight?: (dx: number) => void;
    onScrollStart?: () => void;
    onScrollMove?: (dx: number) => void;
    onScrollEnd?: (velocity: number) => void;
    threshold?: number;
    color?: string;
    style?: Style;
    children?: React.ReactNode;
}
export declare function SwipeZone({ width, height, onSwipeLeft, onSwipeRight, onScrollStart, onScrollMove, onScrollEnd, threshold, color, style, children, }: SwipeZoneProps): React.JSX.Element;
