import React from 'react';
export interface TouchIdDeductInfo {
    /** true while the fingerprint block is active (deducting width). */
    active: boolean;
    /** Target width the block occupies when active (0 otherwise). */
    blockWidth: number;
    /** Live spring value of the deducted width, per frame while animating. */
    liveDeduct: number;
}
/**
 * The Touch ID unlock fingerprint block + stuck-prompt overlay. It does NOT
 * render the page slot — it reports the width it's deducting (and whether it's
 * active) through `onDeduct` so the layout can size its own children column
 * alongside it. Renders as a fragment so its children stay direct siblings of
 * the layout's children slot.
 */
export declare function TouchIdGate({ width, height, onDeduct }: {
    width: number;
    height: number;
    onDeduct?: (info: TouchIdDeductInfo) => void;
}): React.JSX.Element;
