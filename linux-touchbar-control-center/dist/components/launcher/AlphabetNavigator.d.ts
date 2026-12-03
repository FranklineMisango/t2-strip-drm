import React from 'react';
export interface AlphabetNavigatorProps {
    width: number;
    height: number;
    active: number;
    visible: boolean;
}
/**
 * The A–Z strip that slides up while the user is swiping. Pure presentation,
 * input lives in TouchBarLauncher. The letters "wave": a translucent accent
 * pill rides the finger (growing from vertical center so the wave never
 * jumps), the glyph under it is the biggest and brightest and gets an accent
 * tick underneath, neighbors taper off in size and color. react-drm can't
 * tween font size, so the glyph falloff is a static 3-step around the active
 * letter — indistinguishable from a true tween at this scale.
 */
export declare function AlphabetNavigator({ width, height, active, visible }: AlphabetNavigatorProps): React.JSX.Element;
