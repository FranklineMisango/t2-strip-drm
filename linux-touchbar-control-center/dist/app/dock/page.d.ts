import React from 'react';
import type { LayerConfig } from '../../lib/routes/loadRoutes';
export declare const layerConfig: LayerConfig;
/**
 * Plank-style app dock: a translucent rounded panel of icons centered on the
 * bar. The app list is sourced live from your Ubuntu Dock favorites
 * (gsettings org.gnome.shell favorite-apps) via getDockApps(), plus any
 * currently-running unpinned apps. Tapping launches the app; the pressed icon
 * lifts with a spring and a dot marks the app matching the focused window.
 * Reordering your Ubuntu Dock is reflected immediately via gsettings monitor.
 */
export default function DockLayer({ width, height }: {
    width: number;
    height: number;
}): React.JSX.Element;
