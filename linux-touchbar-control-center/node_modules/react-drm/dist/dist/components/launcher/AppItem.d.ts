import React from 'react';
export interface AppItemProps {
    name: string;
    iconSrc: string | null;
    left: number;
    top: number;
    width: number;
    height: number;
    pressed: boolean;
    /** Alpha-mode "aimed at" chip — the first app of the letter under the finger. */
    active?: boolean;
    iconSize: number;
    font: string;
}
/**
 * One alphabet slot in the launcher row: a translucent glass chip (hairline
 * border, soft drop shadow). Intentionally a plain Box (no own gesture) —
 * taps/drags are owned by the single launcher gesture surface so scroll vs.
 * alphabet-swipe disambiguation stays in one place.
 */
export declare const AppItem: React.NamedExoticComponent<AppItemProps>;
