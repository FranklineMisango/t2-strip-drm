"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.volumeAtom = void 0;
const jotai_1 = require("jotai");
const volume_1 = require("../lib/services/volume");
/**
 * Live system volume (0–1), shared between the audio slider layer and the
 * splitted layer's volume button (long-press-and-drag reads/writes this
 * directly, without waiting for the slider to mount).
 */
exports.volumeAtom = (0, jotai_1.atom)((0, volume_1.readVolume)());
