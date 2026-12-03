import React from 'react';
import type { Style } from '../scene/style';
export interface ScrollRowProps {
    /** Total pixel width of the scrollable content row. */
    contentWidth: number;
    style?: Style;
    children?: React.ReactNode;
}
/**
 * Horizontally scrollable container with live finger tracking and momentum.
 * Works like React Native's horizontal ScrollView.
 * The outer box clips at its layout width; the inner content row shifts via marginLeft.
 */
export declare function ScrollRow({ contentWidth, style, children }: ScrollRowProps): React.ReactElement;
