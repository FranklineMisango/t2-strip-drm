import React from 'react';
interface SafeAreaProps {
    width: number;
    height: number;
    fontFamily?: string;
    children: (width: number, height: number) => React.ReactNode;
}
export declare function SafeArea({ width, height, fontFamily, children }: SafeAreaProps): React.JSX.Element;
export {};
