"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.audioTrackAnchorAtom = exports.ANCHOR_TRACK_W = void 0;
const jotai_1 = require("jotai");
/**
 * Track width for the anchored (long-press-and-drag) popover — deliberately
 * smaller than the default centered slider's TRACK_W, since this one floats
 * near wherever the finger pressed rather than spanning the layer. Shared by
 * splittedLayer.tsx's drag math and audioSlider.tsx's rendering + its own
 * direct-touch drag, so the knob position stays consistent regardless of
 * which one is currently driving the touch.
 */
exports.ANCHOR_TRACK_W = 300;
/**
 * Where the audio-slider track should render, so it's centered on the
 * button/touch that opened it — null means "use the default centered
 * layout." Set once per open (tap resets it to null, long-press anchors it
 * to the touch x) — not updated live during a drag: the anchor is fixed,
 * only the knob moves within the now-stationary track as fill/volume
 * changes (same delta-based volume calc as always).
 */
exports.audioTrackAnchorAtom = (0, jotai_1.atom)(null);
