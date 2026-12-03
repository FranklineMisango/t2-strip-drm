import React from 'react';
/**
 * On-screen Esc key for wide Touch Bars that have no physical Esc.
 * Injects KEY.ESC through the shared KeyInjector, like the Fn-key row.
 */
export declare function EscKey({ width, height }: {
    width: number;
    height: number;
}): React.JSX.Element;
