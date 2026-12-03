import React from 'react';
import type { Style } from '../scene/style';
import type { BoxNode } from '../scene/types';
export interface BoxProps {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    color?: string;
    borderColor?: string;
    borderWidth?: number;
    style?: Style;
    children?: React.ReactNode;
}
export declare const Box: React.ForwardRefExoticComponent<BoxProps & React.RefAttributes<BoxNode>>;
