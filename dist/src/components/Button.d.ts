import React from 'react';
import type { Style } from '../scene/style';
import type { BoxNode } from '../scene/types';
export interface ButtonGestureOptions {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    /** Extra pixels to expand the tap hit area on each side. */
    hitSlop?: number;
    onClick?: () => void;
    /** Fires once the button has been held for `longPressDelay`. Suppresses the onClick that would otherwise fire on release. */
    onLongPress?: () => void;
    /** Hold duration in ms before onLongPress fires. Default: 500. */
    longPressDelay?: number;
    onTouchStart?: (x: number, y: number) => void;
    onTouchMove?: (x: number, y: number) => void;
    onTouchEnd?: (x: number, y: number) => void;
    onTouchCancel?: () => void;
}
/**
 * Registers a button's touch/press gesture (tap, long-press, the pressed
 * visual's short entry/exit delay) against the shared touch registry.
 * Extracted so both `Button` and `motion.Button` can share this — only the
 * rendering (plain color swap vs. spring-animated) differs between them.
 */
export declare function useButtonGesture({ x, y, width, height, hitSlop, onClick, onLongPress, longPressDelay, onTouchStart, onTouchMove, onTouchEnd, onTouchCancel, }: ButtonGestureOptions): {
    active: boolean;
    nodeRef: React.MutableRefObject<BoxNode | null>;
};
export interface ButtonProps {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    color?: string;
    activeColor?: string;
    borderColor?: string;
    activeBorderColor?: string;
    borderWidth?: number;
    opacity?: number;
    activeOpacity?: number;
    borderRadius?: number;
    /** Extra pixels to expand the tap hit area on each side. */
    hitSlop?: number;
    style?: Style;
    activeStyle?: Style;
    children?: React.ReactNode;
    onClick?: () => void;
    /** Fires once the button has been held for `longPressDelay`. Suppresses the onClick that would otherwise fire on release. */
    onLongPress?: () => void;
    /** Hold duration in ms before onLongPress fires. Default: 500. */
    longPressDelay?: number;
    onTouchStart?: (x: number, y: number) => void;
    onTouchMove?: (x: number, y: number) => void;
    onTouchEnd?: (x: number, y: number) => void;
    onTouchCancel?: () => void;
}
export declare function Button({ x, y, width, height, color, activeColor, borderColor, activeBorderColor, borderWidth, opacity, activeOpacity, borderRadius, hitSlop, style, activeStyle, onClick, onLongPress, longPressDelay, onTouchStart, onTouchMove, onTouchEnd, onTouchCancel, children, }: ButtonProps): React.ReactElement;
