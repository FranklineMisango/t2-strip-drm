import React from 'react';
/**
 * The launcher layer: GNOME/Dash favorites (with all installed apps as
 * fallback) in a horizontal, virtualized row of glass chips, with a
 * Niagara-style "wave alphabet" on top.
 *
 *  · tap                    → launch the app under your finger.
 *  · hold + swipe           → wave-alphabet mode: the row dims out in place,
 *    an A–Z strip slides up, the letter under your finger swells (the wave)
 *    and the section is previewed behind it. Releasing opens a **filtered
 *    menu** with just that letter's apps.
 *  · plain horizontal drag  → scrolls the app row (with fling momentum).
 *  · filtered menu          → fixed ✕ + "letter · count" header, the section's
 *    apps scroll beside it; tap to launch, ✕ to return, or flick to re-enter
 *    the alphabet and pick again.
 *  · vertical-dominant drags are ignored outright (the bar mustn't scroll
 *    vertically) — see the `axis` commit logic.
 */
export declare function TouchBarLauncher({ width, height, offsetX }: {
    width: number;
    height: number;
    offsetX: number;
}): React.JSX.Element;
