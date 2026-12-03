import React from 'react';
/**
 * The one widget here that's a control, not just a readout — tap to toggle.
 * A nested Button, same as the earlier per-widget remove/exit controls —
 * the outer DraggableWidget Button has no onClick of its own, so this tap
 * is captured cleanly regardless of edit mode. Transparent fill so it reads
 * as a plain icon rather than a button-within-a-button.
 */
export declare function MicMute(): React.JSX.Element;
