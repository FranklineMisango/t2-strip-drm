import React from 'react';
import type { LayoutChildren } from '../lib/routes/loadRoutes';
export default function RootLayout({ width, height, children, current }: {
    width: number;
    height: number;
    children: LayoutChildren;
    path: string;
    current: string;
}): React.JSX.Element;
