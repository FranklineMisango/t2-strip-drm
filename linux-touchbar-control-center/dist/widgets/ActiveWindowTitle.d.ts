import React from 'react';
/**
 * Custom Layer's Active Window widget — shows the focused window's title
 * (falls back to its class, then a dash when nothing is focused). Shares
 * the single compositor connection via useActiveWindow(); see lib/activeWindow/
 * and ACTIVE_WINDOW in config.ts.
 */
export declare function ActiveWindowTitle(): React.JSX.Element;
