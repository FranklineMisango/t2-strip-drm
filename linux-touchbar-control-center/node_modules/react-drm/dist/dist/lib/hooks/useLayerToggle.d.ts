import type { KeyId } from 'react-drm';
export interface LayerToggleOptions {
    /** 'toggle' (long-press) / 'double-tap' flip to `layer` and back on repeat;
     *  'hold' shows `layer` only while `key` is physically held. Default 'toggle'. */
    mode?: 'hold' | 'toggle' | 'double-tap';
    longMs?: number;
    doubleMs?: number;
    /** Return target when toggling off from a layer that's itself in
     *  `overlays` (so flipping between two overlay toggles lands home, not
     *  ping-pong). Ignored in 'hold' mode. Defaults to whatever was active
     *  right before this toggle turned on. */
    home?: string;
    /** Every overlay-toggle layer sharing this host, this one included — used
     *  only for the `home` fallback above. */
    overlays?: string[];
    /** Which branch's host this drives, e.g. '' for root or 'splitted' for its
     *  nested host — see router-registry.ts. Defaults to '' (root). */
    path?: string;
}
/**
 * Drives one key → layer toggle/hold binding against the route registry's
 * global go()/current — not a locally-scoped handle, so it needs no ref or
 * prop threaded to it. Not part of the routing system itself — call it
 * directly wherever the binding conceptually belongs (e.g. app/layout.tsx
 * for a global hardware shortcut).
 */
export declare function useLayerToggle(key: KeyId, layer: string, { mode, longMs, doubleMs, home, overlays, path }?: LayerToggleOptions): void;
