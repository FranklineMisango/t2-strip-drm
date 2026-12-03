import React from 'react';
import type { Style } from '../scene/style';
import type { TextNode } from '../scene/types';
export interface TextProps {
    x?: number;
    y?: number;
    color?: string;
    fontSize?: number;
    fontFamily?: string;
    style?: Style;
    children?: string | number;
}
export declare const Text: React.ForwardRefExoticComponent<TextProps & React.RefAttributes<TextNode>>;
